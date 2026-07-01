# Operation Inbox — Submission Notes

Internal notes on what was built and the tradeoffs made. Not part of the deliverable —
see [ops_diagnosis.md](./ops_diagnosis.md) for Part 1 and [loom_script.md](./loom_script.md) for the Part 3 script.

## What this is

A Next.js + SQLite app that replaces the WhatsApp intake flow described in the case brief.
The brief's "intake bot" language is satisfied by a web form — the brief explicitly lists
"web form" alongside Telegram/WhatsApp bot as a valid option. A Telegram bot was added
as a second intake channel (see below); WhatsApp was deliberately scoped out.

## Stack decision

Custom Next.js app + SQLite instead of Airtable/Notion/Google Forms. Reasoning:
- The URL-or-image validation and duplicate-URL detection needed custom logic that's
  awkward in a no-code form builder.
- A working app is a more honest signal of "what I'd actually ship" given a technical
  background, versus assembling a no-code stack I wouldn't reach for on the job.
- Tradeoff: this took longer to build than an Airtable form + Zapier/Make automation would
  have. That's the right call for a case study meant to show engineering judgment; it would
  be the wrong call under a real one-day deadline with no dev environment, where Airtable
  would ship faster and the coordinator could self-serve changes without a developer.

## Deliverables

1. **Written diagnosis** — [ops_diagnosis.md](./ops_diagnosis.md).
2. **The tool** — Next.js app, `npm run dev` on `http://localhost:3000`.
   - `/submit` — intake form. Requires description + severity + (URL **or** an attached
     image) — not URL unconditionally, because several reports in the original dump
     (Facebook Marketplace, Wish) came from apps that don't expose a clean shareable link.
     Duplicate URLs are flagged against existing reports on submit.
   - `/dashboard` — filterable table (severity/status/archived), CSV export of the
     filtered view, and a wide ticket-style detail modal opened by clicking anywhere on a
     row — full description, embedded image or linked URL, platform/country/analyst/
     timestamps, and a status changer. Reading truncated table cells isn't enough to
     actually work a case, so opening one shows everything at once. From the ticket you
     can also edit the description/URL/image, archive or restore, or permanently delete —
     archiving takes a report out of the default view and out of the digest without losing
     it; delete is a real `DELETE`, confirmed before it fires. Rows are also checkbox-
     selectable for bulk status changes / bulk archive — directly targets the "3 hours
     every Monday manually classifying" line in the case brief: with structured intake
     already doing most of that work, the remaining friction was opening 20 tickets one
     by one just to mark them reviewed.
   - **AI assist, on-demand only** (`lib/aiAnalysis.js`, via Groq's `llama-3.1-8b-instant`) —
     an "Analizar con IA" button in the ticket modal, never automatic, never touches
     severity or status. It flags two things a coordinator would otherwise have to notice
     by re-reading: (1) false-positive language in the report's own text (report #17 in
     the dump — "Distribuidor Oficial Autorizado" — still got flagged HIGH by the analyst),
     and (2) other active reports that plausibly describe the same product/supplier network
     even across platforms or countries (report #08/#12 — same SKUs, Shopee PH vs.
     Tokopedia ID, never cross-referenced). Related-report chips jump straight to that
     ticket. Deliberately kept separate from severity: the whole point of the mandatory
     severity buttons was to stop delegating that judgment call to a model.
   - `/digest` — reports grouped by severity, filterable by a single day **or** a custom
     date range (not just day-by-day), with three outputs: "Copiar como Texto" (manual
     paste), "Exportar CSV", and "Enviar Ahora" — which pushes through *every configured
     channel at once* (Slack via `SLACK_WEBHOOK_URL`, email via generic SMTP —
     `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`/`DIGEST_EMAIL_TO`). A cron job (`lib/scheduler.js`,
     registered in `instrumentation.js`, 6:00 PM by default) fires the same multi-channel
     send automatically, so the coordinator doesn't have to remember to open the page.
   - Database seeded with all 20 original field reports (`npm run seed`), including the
     7 that never had a URL — they're stored with `url: null` since they predate the
     current mandatory-evidence rule.
   - **Telegram bot** (`lib/telegramBot.js`) — a second intake channel for analysts
     submitting from a phone in the field. Guided flow: description → URL or photo →
     severity (inline buttons). Calls the same `lib/reports.js` validation as the web
     form, so it's one backend with two front doors, not a separate parallel system.
     Narrower than the web form by design: no platform/country fields, and the analyst
     name is pulled from the Telegram profile instead of typed — the tradeoff for a
     channel meant to be fast. Enabled by setting `TELEGRAM_BOT_TOKEN`.
   - **Voice note transcription** (`lib/transcribe.js`) — the description step accepts a
     Telegram voice note instead of typed text, transcribed via Groq's Whisper API. Built
     directly for report #01 in the field dump: an analyst who found something on Shopify,
     said she'd "send the link later," and never did. Removing the gap between spotting
     something and describing it is the point — talking is faster than typing on a phone.
     Set `GROQ_API_KEY` to enable; without it, the bot just asks the analyst to type.
3. **Loom script** — [loom_script.md](./loom_script.md).

## What's rough / left incomplete

- The daily cron only fires while the Next.js process stays running — fine for a demo or a
  single always-on server, but a real production deploy on something like Vercel (which
  recycles serverless functions rather than keeping one alive) would need an external
  scheduler (Vercel Cron, GitHub Actions) hitting `POST /api/digest/send` instead. Didn't
  build that because it needs a real deployment + Slack workspace to test against.
- No auth on `/dashboard` or the API routes — anyone with the URL can view or update
  reports. Fine for a local case-study demo, not fine to ship as-is.
- Duplicate detection is exact-URL-match only; it won't catch the same listing shared via
  two different tracking-parameter variants of the same link.
- The Telegram bot runs in long-polling mode, same lifetime constraint as the digest cron —
  fine locally, would move to a webhook behind a real deployment.
- WhatsApp was considered as a third channel and deliberately cut: WhatsApp Business API
  requires Meta business verification that takes days to weeks, and the Twilio sandbox
  alternative (session expiry, manual opt-in) isn't solid enough to demo. Telegram covers
  the same "quick submit from a phone" use case without that approval lag.
- Telegram voice transcription was tested live end-to-end with a real bot token and Groq
  key from a phone — confirmed working. (One bug found and fixed in the process:
  `node-telegram-bot-api` v1.1.2 ships as ESM with a CJS interop shim, so `require(...)`
  returned `{ default, TelegramBot, ... }` instead of the constructor itself — the bot
  crashed on boot until that was fixed to use `.default`.)
- Google Sheets export was considered instead of/alongside CSV and deliberately cut: it
  needs a Google Cloud project + OAuth or service-account credentials, which can't be
  tested live without a real Google account, and the case brief only asks for "an option"
  to export — CSV satisfies that with zero external dependencies and works immediately.
- Email digest delivery (`lib/email.js`, generic SMTP via nodemailer) was built with the
  same graceful-skip pattern as Slack/Groq/Telegram, and the config-detection logic is
  unit-tested — but it has **not** been tested against a real SMTP server end-to-end,
  since that needs real credentials (Gmail app password, Resend, etc.). Worth sending a
  real test digest before relying on it live.
- An ES/EN language toggle was requested but deferred: every string in every page was
  just hardcoded in Spanish (see `lib/labels.js` for the one exception — enum display
  labels). Adding a real toggle means extracting all of that into a translation
  dictionary — a bigger refactor than the rest of this list combined, and out of scope
  for this deadline.
- Naming was inconsistent between the home page ("Dashboard") and the dashboard's own
  heading ("Panel del Coordinador") — now "Dashboard" everywhere (nav, home, page title),
  since that's the shorter, more common term and Spanish/English mixing for a handful of
  UI nouns was explicitly fine per later feedback.
- The home page felt sparse once the marketing-style copy was stripped out (see earlier
  feedback), so it's now vertically centered with a compact row of links instead of full-
  width cards floating above a mostly empty page — same content, but reads as a deliberate
  minimal layout instead of an unfinished one.
- Two bugs found and fixed while testing the bulk-actions and AI-assist features live
  (not just via unit tests):
  - Bulk "mark as reviewed" failed silently on any of the 7 legacy no-evidence reports,
    because the PATCH route's "needs a URL or image" check re-validated the *existing*
    row on every update, even status-only ones that never touch evidence. Fixed to only
    enforce that rule when the request actually changes `url`/`image_data`.
  - The AI analysis first run hallucinated a false-positive reason by borrowing text from
    a *different* report in the comparison list instead of the target report's own
    description. Fixed with an explicit prompt boundary ("never use the other reports
    list to justify this") plus a code-level guardrail: a false-positive claim is only
    accepted if the stated reason actually shares words with the target report's own text.
