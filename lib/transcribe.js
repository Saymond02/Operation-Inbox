// Voice note transcription for the Telegram intake channel — lets an analyst describe
// a listing by speaking instead of typing (report #01 in the field dump: a voice note
// promising a URL "later" that never arrived — the point is to remove that gap entirely).
//
// Uses Groq's hosted Whisper endpoint: free tier, no card required, and fast enough for
// a bot reply. Returns null (not a thrown error) when GROQ_API_KEY isn't configured, so
// callers can fall back to "please type instead" without treating it as a hard failure.

async function transcribeVoiceNote(buffer, mimeType = 'audio/ogg') {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const formData = new FormData();
  formData.append('file', new Blob([buffer], { type: mimeType }), 'voice.ogg');
  formData.append('model', 'whisper-large-v3-turbo');

  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Groq transcription failed (${res.status}): ${body}`);
  }

  const data = await res.json();
  return data.text?.trim() || null;
}

module.exports = { transcribeVoiceNote };
