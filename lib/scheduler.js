const cron = require('node-cron');

// Known limitation: this only fires while the Next.js server process stays alive.
// In a real deployment behind Vercel (which recycles serverless functions instead
// of running a long-lived process) this would be replaced by Vercel Cron or GitHub
// Actions hitting POST /api/digest/send on a schedule instead. Kept simple here
// because the case only needs to prove the delivery path works end-to-end.
function startDailyDigestScheduler() {
  const schedule = process.env.DIGEST_CRON_SCHEDULE || '0 18 * * *'; // 6:00 PM server time by default

  const { isConfigured: isEmailConfigured } = require('./email');
  if (!process.env.SLACK_WEBHOOK_URL && !isEmailConfigured()) {
    console.log('[scheduler] No delivery channel configured (SLACK_WEBHOOK_URL or SMTP_*) — daily digest cron will not send until one is.');
  }

  cron.schedule(schedule, async () => {
    try {
      const { getDb } = require('./db');
      const { getDigestData, formatDigestText } = require('./digest');
      const { sendSlackDigest } = require('./notify');
      const { sendDigestEmail, isConfigured: isEmailConfigured } = require('./email');

      const webhookUrl = process.env.SLACK_WEBHOOK_URL;
      const emailConfigured = isEmailConfigured();
      if (!webhookUrl && !emailConfigured) return;

      const db = getDb();
      const digestData = getDigestData(db);
      const text = formatDigestText(digestData);

      if (webhookUrl) await sendSlackDigest(webhookUrl, text);
      if (emailConfigured) await sendDigestEmail(`Resumen Diario — ${digestData.date}`, text);

      console.log(`[scheduler] Daily digest sent for ${digestData.date} (${digestData.total} reports).`);
    } catch (error) {
      console.error('[scheduler] Failed to send scheduled digest:', error);
    }
  });

  console.log(`[scheduler] Daily digest cron registered: "${schedule}"`);
}

module.exports = { startDailyDigestScheduler };
