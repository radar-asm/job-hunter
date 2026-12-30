---
name: daily
description: Run a deliberate, manual job-search session using the implemented discovery, review, application, and outreach tools.
---
# Daily job-search session

This is an **agent-run checklist**, not a scheduler or an autonomous daily command. Do not claim that Job Hunter runs in the background.

## 1. Prepare

- Read `src/candidate/profile.md` and the active search strategy if present.
- Confirm the CV and contact details are available before attempting any action that needs them.
- Check browser and SMTP configuration only if the session will use those channels.
- Do not expose candidate data in the report or terminal output unless needed.

## 2. Discover

Run the implemented sources:

```bash
npm run jobs -- discover "typescript backend developer"
npm run jobs -- discover "react frontend developer" --source remotive
npm run jobs -- discover "fullstack typescript" --source remoteok --json
```

Supported sources are `remotive`, `remoteok`, and `all`. This command normalizes, deduplicates, and upserts results into the local `jobs` table. It does not search LinkedIn, Google, or arbitrary career pages.

If broader discovery is needed, use the browser manually on relevant sites. Do not imply those results are automatically persisted unless the user explicitly asks and the implemented persistence path is used.

## 3. Review and match

For each relevant posting:
- Verify that the posting is current and the company/job URL is credible.
- Compare required skills, seniority, responsibilities, location/work mode, language, and employment type against the candidate profile.
- Separate explicit requirements from inferred preferences.
- Identify hard blockers and missing information.
- Do not invent a numeric score. The current repository has no automated matching/scoring command.
- Prioritize roles with strong evidence of fit, not merely keyword overlap.

## 4. Select actions

Keep the channels separate:
- LinkedIn Easy Apply: use the browser and the `apply` skill.
- External ATS: use the browser and the `apply` skill.
- Recruiter email: use the `cold-outreach` and `email` skills.

Do not reserve an action while browsing, discovering, or matching. Reserve only immediately before a real attempt. Every application or outbound email must use the shared `actions` ledger.

## 5. Execute and record

- Follow the channel-specific skill.
- Stop for missing candidate data, CAPTCHA, 2FA, account mismatch, or an unclear external outcome.
- Record `submitted` only after visible confirmation; `sent` only after SMTP success; `failed` for definitive failure; `unknown` when the outcome is ambiguous.
- Never automatically retry `unknown`.

## 6. Close the session

Report:
- Sources queried and any source failures.
- Jobs discovered, unique, inserted, updated, and duplicates where available.
- Shortlisted jobs and concise fit rationale.
- Actions submitted/sent, failed, blocked, or unknown.
- Follow-ups requiring human intervention.

Do not report a discovery result as an application, or a click as a successful submission.
