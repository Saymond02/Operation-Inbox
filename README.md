This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Operation Inbox — Ops Lead case study

A structured intake tool replacing an unstructured WhatsApp reporting workflow.
See [ops_diagnosis.md](./ops_diagnosis.md) for the written diagnosis (Part 1).

**Stack:** Next.js (App Router) + SQLite (`better-sqlite3`), no external backend.
Chosen over a no-code option (Airtable/Google Forms) because the case needed
custom validation logic (URL-or-image requirement, duplicate detection) that's
awkward to express in no-code form builders, and the candidate's background is
technical enough that a working app is a more honest demonstration of "ship
what you'd actually ship" than a form wrapper.

**Setup:**
```bash
npm install
npm run seed   # loads the 20 original field reports into data/reports.db
npm run dev
```

**Daily digest delivery (optional):** copy `.env.example` to `.env.local` and set
`SLACK_WEBHOOK_URL` and/or the `SMTP_*` + `DIGEST_EMAIL_TO` variables to enable
automated delivery through Slack and/or email — both can be active at once, and
the "Enviar Ahora" button and the daily cron (6:00 PM by default, `DIGEST_CRON_SCHEDULE`)
send through whichever channel(s) are configured. Without either, the digest still
generates on the `/digest` page. The digest page also supports a custom date range
(not just a single day) and a CSV export of whatever's in view — same export is
available from the dashboard for the currently filtered table. Google Sheets export
was considered and left out: it needs Google OAuth/service-account credentials that
can't be tested live without a real Google account, so CSV (works immediately, no
external auth) was the safer choice under this timeline.

**Telegram intake channel (optional):** the web form is the primary intake path;
Telegram is a second front door for a quick submission from a phone in the field
(guided flow: description → URL or photo → severity, via inline buttons). The
description step also accepts a voice note — it's transcribed via Groq's Whisper
API (`GROQ_API_KEY`) and dropped into the same flow, so an analyst can just talk
instead of typing. Both channels call the same `lib/reports.js` validation, so a
Telegram submission follows the exact same rules as the web form. Set
`TELEGRAM_BOT_TOKEN` in `.env.local` to enable it — get one from @BotFather on
Telegram. WhatsApp was considered and deliberately left out: WhatsApp Business
API requires Meta business verification that takes days to weeks, which doesn't
fit this timeline.

**Dashboard ticket view:** clicking the eye icon on any row opens a full ticket detail
(image preview, full URL, platform, country, analyst, timestamps, and a status changer)
instead of only reading truncated table cells — the filters at the top (severity/status)
still apply before you open one.

**Language:** the UI is in Spanish (the Colombia-based ops team's working language),
with internal enum values (`low/medium/high/critical`, `pending/reviewed/...`) kept in
English as the stable DB/API contract — see `lib/labels.js` for the display mapping. An
ES/EN toggle was requested but deprioritized for this deadline: it would mean extracting
every hardcoded string in every page into a translation dictionary, which is a bigger
lift than the rest of this list combined for a feature the brief doesn't require.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
