// Email delivery for the daily digest — a second delivery channel alongside Slack.
// Generic SMTP via nodemailer (works with Gmail app passwords, Resend, SendGrid SMTP,
// or any other provider) instead of locking into one vendor's API.
//
// Returns null (not a thrown error) when SMTP isn't configured, matching the same
// graceful-skip pattern as lib/notify.js (Slack) and lib/transcribe.js (Groq).

function isConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.DIGEST_EMAIL_TO);
}

async function sendDigestEmail(subject, text) {
  if (!isConfigured()) return null;

  const nodemailer = require('nodemailer');

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: process.env.DIGEST_EMAIL_TO,
    subject,
    text,
  });

  return true;
}

module.exports = { sendDigestEmail, isConfigured };
