# Part 3: Loom Video Script

**Target length:** 5 minutes.
**Goal:** show the tool working end-to-end, and be honest about what's solid vs. rough.

---

## 0:00 – 0:40 | Intro & diagnosis

*(Screen: Home page)*

"Hi, I'm Saymond. For this case I read through the 20 field reports and found three
failure points: 35% arrived with no URL, severity labels were inconsistent and in three
different languages, and reports had no follow-up loop — one sat unprocessed for 12 days.

I built a working tool instead of just a process doc: a structured intake form, a
Telegram channel for quick mobile submissions, a coordinator dashboard, and an automated
daily digest. This is Operation Inbox."

---

## 0:40 – 0:55 | Stack choice (quick, deliberate)

"Quick note on stack: custom Next.js app with SQLite instead of Airtable or a no-code form,
because the validation rules — URL-or-image, duplicate detection — were easier to get right
in code. If this had to ship in a day with no dev environment, Airtable would've been the
faster, more defensible choice. I picked the one that let me show engineering judgment, not
just tool assembly."

---

## 0:55 – 1:45 | The analyst experience — web form

*(Screen: `/submit`)*

"This replaces the WhatsApp group. Description and severity are mandatory, and so is
evidence — but evidence means a URL **or** an attached image, not URL only. A few reports
in the dump — Facebook Marketplace, Wish — came from apps that don't give you a clean link.
Forcing a URL there would just recreate the same failure with extra steps.

*Action: submit a report with an image instead of a URL.*

Severity is four fixed buttons, so there's no more 'URGENTE' or 'creo que es alto' landing
in three different languages.

*Action: paste a URL that's already in the system.*

Duplicate warning fires immediately, telling the analyst who already reported it and when."

---

## 1:45 – 2:30 | The analyst experience — Telegram

*(Screen: Telegram chat with the bot)*

"Not everyone reporting a listing is at a computer. So there's a second intake channel:
a Telegram bot, for someone in the field who just wants to fire off a quick report from
their phone.

*Action: /report → send a voice note describing what you found → send a photo → tap a
severity button.*

That voice note is transcribed automatically — I built that specifically for one report in
the dump: an analyst who found something suspicious, said she'd 'send the link later,' and
never did. Talking is faster than typing when you're standing in a store, so removing that
gap was the point.

Same validation, same database as the web form either way — it's calling the exact same
backend function, just a lighter flow: no platform or country fields, and it grabs the
analyst's name from their Telegram profile instead of asking. That's the tradeoff for speed.
I looked at adding WhatsApp too, but WhatsApp's Business API needs Meta verification that
takes days to weeks — not realistic for this timeline, so I cut it and used Telegram to
cover the same use case."

---

## 2:30 – 3:20 | The coordinator experience (triage)

*(Screen: `/dashboard`)*

"No more three-hour Monday intake session. Everything's here — filterable by severity and
status, exportable as CSV for whoever wants it in a spreadsheet.

*Action: click anywhere on a row to open it.*

Any row opens like a ticket — full description, the image or URL, platform, country,
analyst, timestamps, and a status changer. A flat table you can only read isn't enough to
actually work a case; you need to open one.

*Action: check a couple of boxes, apply a status to both at once.*

That '3 hours every Monday' line in the brief — structured intake already kills most of it,
but opening 20 tickets one at a time to mark them reviewed was still real friction, so rows
are bulk-selectable for status changes and archiving.

*Action: click 'Analizar con IA' on a ticket.*

And one on-demand AI assist, never automatic, never touching severity: it flags language in
the report's own text that might mean the seller is actually an authorized distributor —
report #17 in the dump had exactly that and still got flagged HIGH — and it surfaces other
active reports that look like the same supplier network, like #08 and #12, same SKUs across
two platforms, never cross-referenced before.

I can update status right here too: pending → reviewed → escalated → resolved. That's the
follow-up loop that didn't exist before — report #02 from the dump sat for 12 days with no
confirmation; here, status changes are visible in real time to anyone on the dashboard."

---

## 3:20 – 4:15 | The digest — and being honest about it

*(Screen: `/digest`)*

"The brief asks for a digest with a real delivery mechanism, not just a webpage. You can
filter by a single day or a custom range,

*Action: switch to 'Rango personalizado', pick a date range.*

export whatever's in view as CSV,

*Action: click 'Exportar CSV'.*

or push it out directly — 'Enviar Ahora' sends through every channel that's configured at
once, Slack and email both if I've set both up.

*Action: click 'Enviar Ahora'.*

There's also a daily cron job — 6 PM by default — that fires the same send automatically.
It only runs while this server process stays alive, though. Fine for this demo; not how
I'd deploy it for real. On something like Vercel, which recycles serverless functions
instead of running one process forever, I'd swap this for Vercel Cron or a GitHub Action
hitting this same endpoint on a schedule. I'd rather tell you that than fake a screenshot."

---

## 4:15 – 4:40 | What I'm proud of

"The part I'm most satisfied with is the URL-or-image rule. It's a small thing, but it's
the difference between a form that looks complete and one that actually matches how
analysts work in the field — some marketplace apps just don't give you a shareable link,
and the tool should absorb that reality instead of rejecting the report."

---

## 4:40 – 5:00 | Close

"To summarize: structured intake from two channels, standardized severity, visible
follow-up, and a digest that actually gets pushed out instead of waiting to be read. It's
not production-hardened — no auth on the dashboard yet — but it's a working system solving
the actual bottleneck. Thanks for the time."
