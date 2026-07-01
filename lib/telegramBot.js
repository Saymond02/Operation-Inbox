// Telegram intake channel — a second front door onto the exact same backend as the
// web form (lib/reports.js). Built for the "quick submit from a phone in the field"
// case: an analyst who spots something suspicious and doesn't want to open a browser.
//
// Deliberately narrower than the web form: no platform/country fields, analyst name
// comes from the Telegram profile instead of being typed. That's the tradeoff for speed.
//
// Runs in long-polling mode (no public HTTPS webhook needed), which is why it's fine
// for a local dev demo but would switch to a webhook in a real deployment.

// v1.1.2 ships as an ESM package with a CJS interop shim, so `require(...)` returns
// { default, TelegramBot, ... } instead of the constructor directly.
const TelegramBot = require('node-telegram-bot-api').default;

const STEPS = {
  AWAITING_DESCRIPTION: 'awaiting_description',
  AWAITING_EVIDENCE: 'awaiting_evidence',
  AWAITING_SEVERITY: 'awaiting_severity',
};

const { SEVERITY_LABELS } = require('./labels');

const SEVERITY_BUTTONS = [
  [{ text: `🟢 ${SEVERITY_LABELS.low}`, callback_data: 'severity:low' }, { text: `🟡 ${SEVERITY_LABELS.medium}`, callback_data: 'severity:medium' }],
  [{ text: `🟠 ${SEVERITY_LABELS.high}`, callback_data: 'severity:high' }, { text: `🔴 ${SEVERITY_LABELS.critical}`, callback_data: 'severity:critical' }],
];

function startTelegramBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.log('[telegram] TELEGRAM_BOT_TOKEN no está configurado — el canal de Telegram está desactivado.');
    return;
  }

  const bot = new TelegramBot(token, { polling: true });
  const sessions = new Map(); // chatId -> { step, description, url, image_data, image_mime_type }

  bot.on('polling_error', (err) => console.error('[telegram] polling error:', err.message));

  bot.onText(/\/start|\/report/, (msg) => {
    sessions.set(msg.chat.id, { step: STEPS.AWAITING_DESCRIPTION });
    bot.sendMessage(msg.chat.id,
      'Reporte a Operation Inbox. ¿Qué encontraste? Envía una descripción breve del listado — ' +
      'escríbela o manda una nota de voz.\n\n' +
      'Envía /cancel en cualquier momento para empezar de nuevo.'
    );
  });

  bot.onText(/\/cancel/, (msg) => {
    sessions.delete(msg.chat.id);
    bot.sendMessage(msg.chat.id, 'Cancelado. Envía /report para hacer un nuevo reporte.');
  });

  bot.on('message', async (msg) => {
    if (!msg.text && !msg.photo && !msg.voice) return;
    if (msg.text && msg.text.startsWith('/')) return; // commands handled above

    const session = sessions.get(msg.chat.id);
    if (!session) return; // no active flow — ignore stray messages

    try {
      if (session.step === STEPS.AWAITING_DESCRIPTION) {
        if (msg.voice) {
          const { transcribeVoiceNote } = require('./transcribe');
          bot.sendMessage(msg.chat.id, 'Transcribiendo tu nota de voz...');

          let text;
          try {
            const fileLink = await bot.getFileLink(msg.voice.file_id);
            const res = await fetch(fileLink);
            const buffer = Buffer.from(await res.arrayBuffer());
            text = await transcribeVoiceNote(buffer, 'audio/ogg');
          } catch (transcribeErr) {
            console.error('[telegram] transcription error:', transcribeErr);
            bot.sendMessage(msg.chat.id, 'No se pudo transcribir esa nota de voz. Por favor escribe una descripción breve.');
            return;
          }

          if (!text) {
            bot.sendMessage(msg.chat.id, 'Las notas de voz necesitan GROQ_API_KEY configurado en el servidor. Por favor escribe una descripción breve.');
            return;
          }

          session.description = text;
          session.step = STEPS.AWAITING_EVIDENCE;
          bot.sendMessage(msg.chat.id, `Se escuchó: "${text}"\n\nAhora envía la URL del listado, o manda una foto.`);
          return;
        }

        if (!msg.text) {
          bot.sendMessage(msg.chat.id, 'Por favor envía una descripción de texto, o una nota de voz.');
          return;
        }
        session.description = msg.text;
        session.step = STEPS.AWAITING_EVIDENCE;
        bot.sendMessage(msg.chat.id, 'Entendido. Ahora envía la URL del listado, o manda una foto.');
        return;
      }

      if (session.step === STEPS.AWAITING_EVIDENCE) {
        if (msg.photo && msg.photo.length > 0) {
          const largest = msg.photo[msg.photo.length - 1];
          const fileLink = await bot.getFileLink(largest.file_id);
          const res = await fetch(fileLink);
          const buffer = Buffer.from(await res.arrayBuffer());
          session.image_data = `data:image/jpeg;base64,${buffer.toString('base64')}`;
          session.image_mime_type = 'image/jpeg';
        } else if (msg.text) {
          session.url = msg.text.trim();
        } else {
          bot.sendMessage(msg.chat.id, 'En este paso solo se acepta una URL (como texto) o una foto — las notas de voz no aplican aquí.');
          return;
        }
        session.step = STEPS.AWAITING_SEVERITY;
        bot.sendMessage(msg.chat.id, '¿Qué tan severo es esto?', {
          reply_markup: { inline_keyboard: SEVERITY_BUTTONS },
        });
        return;
      }
    } catch (err) {
      console.error('[telegram] message handling error:', err);
      bot.sendMessage(msg.chat.id, 'Algo salió mal procesando eso. Envía /report para intentar de nuevo.');
      sessions.delete(msg.chat.id);
    }
  });

  bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const session = sessions.get(chatId);
    if (!session || session.step !== STEPS.AWAITING_SEVERITY) {
      bot.answerCallbackQuery(query.id);
      return;
    }

    const severity = query.data.replace('severity:', '');

    try {
      const { getDb } = require('./db');
      const { createReport, ReportValidationError } = require('./reports');
      const db = getDb();

      const analystName = query.from.username ? `@${query.from.username}` : (query.from.first_name || 'Usuario de Telegram');

      const result = createReport(db, {
        url: session.url || null,
        image_data: session.image_data || null,
        image_mime_type: session.image_mime_type || null,
        description: session.description,
        severity,
        analyst_name: `${analystName} (Telegram)`,
      });

      let confirmText = `Reporte #${result.id} enviado. ¡Gracias!`;
      if (result.duplicateWarning) {
        confirmText += `\n\n⚠️ ${result.duplicateWarning.message}`;
      }

      bot.answerCallbackQuery(query.id, { text: 'Enviado' });
      bot.sendMessage(chatId, confirmText);
    } catch (err) {
      const { ReportValidationError } = require('./reports');
      const message = err instanceof ReportValidationError
        ? err.message
        : 'No se pudo enviar el reporte — intenta /report de nuevo.';
      bot.answerCallbackQuery(query.id);
      bot.sendMessage(chatId, message);
      console.error('[telegram] submit error:', err);
    } finally {
      sessions.delete(chatId);
    }
  });

  console.log('[telegram] Bot started (long polling).');
}

module.exports = { startTelegramBot };
