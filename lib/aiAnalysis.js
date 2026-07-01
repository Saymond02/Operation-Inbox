// On-demand AI assist for the coordinator — triggered manually per ticket ("Analizar con IA"),
// never automatic and never touches severity or status. Two things it looks for:
//   1. False-positive language (e.g. "authorized distributor") — report #17 in the field
//      dump had this exact pattern and still got flagged HIGH by the analyst.
//   2. Related reports already in the system — same product line/supplier surfacing under
//      a different platform or country (report #08/#12 in the dump: same SKUs, Shopee PH
//      vs Tokopedia ID, never cross-referenced).
// Returns null (not a thrown error) when GROQ_API_KEY isn't configured, matching the same
// graceful-skip pattern as lib/notify.js, lib/email.js, and lib/transcribe.js.

const MODEL = 'llama-3.1-8b-instant';

async function analyzeReport(report, candidateReports) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const candidates = candidateReports
    .filter((c) => c.id !== report.id)
    .slice(0, 40)
    .map((c) => `#${c.id} [${c.platform || '?'}/${c.country || '?'}]: ${c.description.slice(0, 200)}`)
    .join('\n');

  const prompt = `=== TARGET REPORT (#${report.id}, ${report.platform || 'unknown platform'}/${report.country || 'unknown country'}) ===
"${report.description}"
=== END TARGET REPORT ===

=== OTHER ACTIVE REPORTS (for cross-reference only — never use these to justify falsePositiveRisk) ===
${candidates || '(none)'}
=== END OTHER REPORTS ===

Respond ONLY with JSON in this exact shape:
{
  "falsePositiveRisk": boolean,
  "falsePositiveReason": string or null,
  "relatedReportIds": number[],
  "relatedReason": string or null
}

falsePositiveRisk and falsePositiveReason must be based EXCLUSIVELY on the TARGET REPORT's own
text above — never on the other reports list. Set true only if the TARGET REPORT's own text
contains language suggesting the seller may be a legitimate/authorized distributor (e.g.
"authorized distributor", "official partner", "certified reseller" describing the SELLER's
status — not generic phrases like "below authorized retail price", which just means the item is
priced below MSRP and is not a false-positive signal). falsePositiveReason must be a direct quote
or close paraphrase of text that literally appears in the TARGET REPORT. If unsure, set false.

relatedReportIds: IDs from the OTHER REPORTS list that plausibly describe the same product line,
seller network, or supplier as the TARGET REPORT — even across different platforms or countries.
Empty array if none. Be conservative — only include IDs with a real textual signal (same
brand/product type plus a matching detail like SKU pattern, pricing pattern, or explicit
cross-reference).`;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      response_format: { type: 'json_object' },
      temperature: 0.2,
      messages: [
        { role: 'system', content: 'You are a careful brand-protection analyst assistant. Respond only with the requested JSON, no commentary.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Groq analysis failed (${res.status}): ${body}`);
  }

  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) throw new Error('Groq returned no analysis content');

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Groq returned malformed JSON');
  }

  // Guardrail against hallucination: the model has a track record of borrowing a "reason"
  // from the candidates list instead of the target report. Only accept falsePositiveRisk
  // if the stated reason shares real words with the target report's own text.
  let falsePositiveRisk = !!parsed.falsePositiveRisk;
  let falsePositiveReason = parsed.falsePositiveReason || null;
  if (falsePositiveRisk && falsePositiveReason) {
    const reasonWords = falsePositiveReason.toLowerCase().match(/[a-z]{5,}/g) || [];
    const descLower = report.description.toLowerCase();
    const hasOverlap = reasonWords.some((w) => descLower.includes(w));
    if (!hasOverlap) {
      falsePositiveRisk = false;
      falsePositiveReason = null;
    }
  }

  // Only keep related IDs that were actually offered as candidates — guards against the
  // model inventing an ID that was never in the list.
  const candidateIds = new Set(candidateReports.map((c) => c.id));
  const relatedReportIds = Array.isArray(parsed.relatedReportIds)
    ? parsed.relatedReportIds.filter((id) => Number.isInteger(id) && candidateIds.has(id))
    : [];

  return {
    falsePositiveRisk,
    falsePositiveReason,
    relatedReportIds,
    relatedReason: relatedReportIds.length > 0 ? (parsed.relatedReason || null) : null,
  };
}

module.exports = { analyzeReport };
