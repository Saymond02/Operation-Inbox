import { NextResponse } from 'next/server';

async function getDatabase() {
  const { getDb } = require('@/lib/db');
  return getDb();
}

// Triggered two ways:
// 1. Manually — the "Enviar Ahora" button on /digest, for on-demand delivery and demoing.
// 2. Automatically — the daily cron job registered in instrumentation.js.
//
// Sends through every channel that's configured (Slack and/or email). It only fails if
// NEITHER is configured — with one channel working, a missing second channel is a
// skipped delivery, not an error.
export async function POST(request) {
  try {
    const db = await getDatabase();
    const { getDigestData, formatDigestText } = require('@/lib/digest');
    const { sendSlackDigest } = require('@/lib/notify');
    const { sendDigestEmail, isConfigured: isEmailConfigured } = require('@/lib/email');

    const webhookUrl = process.env.SLACK_WEBHOOK_URL;
    const emailConfigured = isEmailConfigured();

    if (!webhookUrl && !emailConfigured) {
      return NextResponse.json(
        {
          error: 'No hay ningún canal de entrega configurado. Configura SLACK_WEBHOOK_URL o las variables SMTP_* '
            + '(ver .env.example) y reinicia el servidor.',
        },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const startDate = searchParams.get('startDate') || date || new Date().toISOString().split('T')[0];
    const endDate = searchParams.get('endDate') || startDate;

    const digestData = getDigestData(db, { startDate, endDate });
    const text = formatDigestText(digestData);

    const channelsSent = [];
    const channelsSkipped = [];

    if (webhookUrl) {
      await sendSlackDigest(webhookUrl, text);
      channelsSent.push('slack');
    } else {
      channelsSkipped.push('slack');
    }

    if (emailConfigured) {
      const subject = startDate === endDate
        ? `Resumen Diario — ${startDate}`
        : `Resumen Diario — ${startDate} a ${endDate}`;
      await sendDigestEmail(subject, text);
      channelsSent.push('email');
    } else {
      channelsSkipped.push('email');
    }

    return NextResponse.json({
      success: true,
      startDate,
      endDate,
      reportsSent: digestData.total,
      channelsSent,
      channelsSkipped,
    });
  } catch (error) {
    console.error('POST /api/digest/send error:', error);
    return NextResponse.json({ error: error.message || 'No se pudo enviar el resumen' }, { status: 500 });
  }
}
