# Part 1: Ops Diagnosis

## The Three Biggest Failure Points

### 1. Unstructured Data — Missing Critical Fields
35% of reports have no URL (7/20), and 40% have no severity tag (8/20). Three reports are voice notes with vague or zero actionable information. One is a standalone image with no context. Without a URL, the coordinator cannot verify or act. Without severity, they cannot prioritize. The current format — free-text WhatsApp messages — imposes no structure, so nothing forces completeness at the point of submission.

### 2. Inconsistent Severity Vocabulary Across Languages
There is no shared severity standard. Analysts use "HIGH", "CRITICAL", "URGENTE" (Portuguese), "creo que es alto" (Spanish), "you guys decide", or nothing at all. Reports #04 and #11 reference the exact same URL but are tagged CRITICAL and MEDIUM respectively — by two different analysts. The coordinator cannot triage reliably when the same listing gets contradictory assessments and when severity labels are expressed in three different languages.

### 3. Zero Visibility and No Follow-Up Loop
Reports enter the WhatsApp thread and disappear. There is no confirmation of receipt, no status tracking, and no mechanism to detect duplicates. Report #02 sat unprocessed for 12 days — the listing was still live when the analyst followed up manually. Report #04 was re-escalated by the analyst herself after 6 days with no response. The coordinator never confirmed receipt of any report. Duplicates (#04/#11) and related reports (#08/#12) are not surfaced — analysts have no way to know what has already been reported or processed.

---

## What I Would Fix First

**Implement a structured intake form with mandatory fields.**

This is the single highest-leverage change because it eliminates failure points 1 and 2 at the source. A simple mobile-friendly web form requiring a URL, text description, and a standardized severity dropdown (Low / Medium / High / Critical) would immediately:
- Prevent the 35% of reports that currently arrive without a URL
- Force consistent severity tagging using the same four categories
- Standardize the submission language (English interface)
- Give each report a unique ID and timestamp for tracking

This is achievable in days, not months, and does not require changing the analysts' devices or communication tools — just replacing where they submit reports.

---

## Proposed Intake Flow

```
1. Analyst discovers a suspicious listing in the field.

2. Analyst opens the intake form (mobile-friendly web link).

3. Analyst fills required fields:
   - URL or image of the listing
   - Text description of the finding
   - Severity: Low / Medium / High / Critical
   - Optional: country, platform, language of the listing

4. System validates all required fields are present.
   → If the URL already exists in the database, the analyst is alerted
     (prevents duplicates like #04/#11).

5. Report is saved to a structured database with a unique ID and timestamp.

6. Coordinator opens the dashboard at any time (not just Mondays).
   → All reports visible in a sortable, filterable table.
   → Reports are color-coded by severity.
   → Coordinator marks reports as "Reviewed" to track progress.

7. Daily digest is generated automatically:
   → Reports from the last 24 hours, grouped by severity (Critical first).
   → Summary stats: total count, distribution by severity.
   → Ready to share via email, Slack, or copy-paste.
```

This flow eliminates the 3-hour Monday intake session, provides real-time visibility, and ensures no report sits unprocessed without the coordinator knowing.
