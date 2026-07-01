// Delivery mechanism for the daily digest.
// Chosen over email: a Slack Incoming Webhook is a single URL, free, and takes
// under two minutes to set up (Slack app > Incoming Webhooks > Add to channel) —
// no SMTP credentials, no domain verification. Matches "ship something that
// actually works" over "build the most impressive-looking delivery pipe."

async function sendSlackDigest(webhookUrl, text) {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Slack webhook responded with ${res.status}: ${body}`);
  }
}

module.exports = { sendSlackDigest };
