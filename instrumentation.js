// Registers background services once when the Next.js server boots:
// the daily digest cron (lib/scheduler.js) and the Telegram intake bot (lib/telegramBot.js).
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return; // better-sqlite3/node-cron/telegram bot need the Node.js runtime

  // Guard against double-registration on dev hot reloads.
  if (globalThis.__digestSchedulerStarted) return;
  globalThis.__digestSchedulerStarted = true;

  const { startDailyDigestScheduler } = require('./lib/scheduler');
  startDailyDigestScheduler();

  const { startTelegramBot } = require('./lib/telegramBot');
  startTelegramBot();
}
