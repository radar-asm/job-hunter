# Job Hunter

A local-first job-search toolkit built with TypeScript, SQLite, and a persistent Chromium browser profile.

Job Hunter helps a candidate discover job postings, review them against a private candidate profile, apply through supported browser workflows, and contact recruiters through tracked SMTP email. It is designed for a single local operator—not as a hosted ATS, CRM, or unattended mass-application bot.

> **Project status:** personal-use tooling under active development. Browser workflows depend on the target site's current UI and may require manual intervention.

## What it does

- **Job discovery:** queries the Remotive and Remote OK public job APIs.
- **Normalization and deduplication:** canonicalizes job URLs and avoids duplicate records.
- **Local persistence:** stores discovered jobs in SQLite.
- **Shared action ledger:** records Easy Apply, external-form, and email attempts in one table, with preflight anti-spam checks.
- **Browser automation:** operates Chromium through `agent-browser`, preserving local authenticated sessions.
- **Tracked recruiter email:** sends through Nodemailer/SMTP and records the result in the action ledger.
- **Agent workflow:** uses `AGENTS.md` and focused skills under `.agents/skills/` to coordinate research and manual steps.

### What it does not do

- It is not a web dashboard, SaaS product, hosted ATS, or multi-user CRM.
- It does not automatically discover jobs from LinkedIn, Google Search, or arbitrary company career sites.
- It does not provide dedicated ATS adapters. LinkedIn and external application sites are browser-assisted workflows.
- It does not automatically score jobs, synchronize inboxes, send LinkedIn messages, or schedule daily runs.
- It does not promise unattended applications. Human review and intervention are expected.

## Requirements

- Node.js **22 or newer**
- npm
- Chromium (managed/started by `agent-browser`)
- An SMTP account only if you intend to use recruiter email

## Installation

```bash
git clone https://github.com/radar-asm/job-hunter.git
cd job-hunter
npm install
```

Run the TypeScript checks and test suite:

```bash
npm run typecheck
npm test
```

## Configure your local candidate profile

Candidate information is private and must never be committed.

1. Copy the example profile:

   ```bash
   mkdir -p src/candidate
   cp profile.example.md src/candidate/profile.md
   ```

2. Replace every fictional value with accurate information. Remove fields that do not apply; do not leave sample data in place.
3. Put your own CV at `src/candidate/CV.pdf`.
4. Keep both files local. The repository's `.gitignore` excludes candidate profile/CV files.

The profile should include professional CV facts plus job-search preferences such as location, work model, work authorization, compensation expectations, availability, and constraints. Salary expectations are for private matching and application forms; they do not belong in the CV by default.

The email service attaches `src/candidate/CV.pdf` by default. Verify the file and recipient before sending.

## Configure SMTP (optional)

The email service reads configuration from a local `.env` file. Do not commit it.

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=you@example.com
SMTP_PASS=your-app-password
SELF_EMAILS=
```

Use an app password or provider-approved SMTP credential where required. Never use your normal account password if the provider requires an app password. The HTML signature is loaded from `src/email/templates/signature.html`.

## Browser setup

The browser wrapper uses the persistent local profile so authenticated sessions can be reused.

```bash
npm run browser -- doctor
npm run browser -- open https://www.linkedin.com --headed
npm run browser -- exec snapshot -i
npm run browser -- close
```

Log in manually when prompted. Do not delete `.browser-profile/` to work around a session issue; it contains local browser state. CAPTCHA, 2FA, consent prompts, and security challenges require human intervention.

## Main commands

### Discover jobs

```bash
npm run jobs -- discover "typescript backend developer"
npm run jobs -- discover "remote frontend engineer" --source remotive
npm run jobs -- discover "nodejs developer" --source remoteok
npm run jobs -- discover "backend developer" --source all --json
```

Supported sources: `remotive`, `remoteok`, and `all`.

### Check whether an application/contact is allowed

Run the preflight immediately before a real attempt. An allowed result reserves a `pending` action and returns its numeric ID.

```bash
npm run actions -- can-contact \
  --channel easy_apply \
  --target-type job_url \
  --job-url "https://company.example/jobs/123" \
  --company-key "company.example" \
  --role "Backend Developer"
```

For an external ATS form, use `--channel external_form`. For recruiter email, use `--channel email` and a normalized recipient email as the target. See `.agents/skills/apply/SKILL.md` and `.agents/skills/cold-outreach/SKILL.md`.

### Record the result of a manual application

Use the numeric `actionId` returned by preflight:

```bash
npm run actions -- record-action 1 --status submitted --evidence "Visible confirmation on the application page"
```

Use `submitted` only when the platform visibly confirms the application. Use `unknown` when the result cannot be established; reconcile it manually before any retry.

### Send a tracked recruiter email

```bash
npm run email -- send \
  --to "recruiter@company.example" \
  --company "Example Company" \
  --company-key "company.example" \
  --role "Backend Developer" \
  --subject "Application — Backend Developer" \
  --body "Hello, ..."
```

The email CLI sends immediately, attaches the local CV by default, and uses the shared action ledger. Review the complete message, recipient, company, role, and CV before running it. Do not use it for bulk outreach.

## Data and privacy

- Default SQLite database: `job-hunter.db` in the current working directory.
- Override the database path with `JOB_HUNTER_DB`.
- `JOBSEEKER_DB` remains as a legacy compatibility alias.
- `jobs` stores discovered postings.
- `actions` stores application and outbound email attempts.

The action policy currently enforces:
- A 30-day cooldown for the same canonical job URL across supported channels.
- A 30-day cooldown for the same recruiter email.
- At most one non-failed action per company per UTC day across supported channels.
- `pending`, `sent`, `submitted`, and `unknown` count against the policy.
- `failed` does not activate a cooldown.
- `unknown` must be reconciled manually; it is not safe to retry automatically.

Keep candidate data, CVs, browser sessions, SQLite files, and SMTP credentials out of Git. Do not put personal information in issues, screenshots, logs, test fixtures, or example files.

## Repository guide

- `AGENTS.md` — canonical operating contract for coding and job-search agents.
- `.agents/README.md` — skill inventory and routing.
- `.agents/skills/` — focused operational and engineering workflows.
- `src/jobs/` — discovery, normalization, deduplication, and job persistence.
- `src/actions/` — shared action ledger and anti-spam policy.
- `src/email/` — SMTP configuration, templates, and tracked sending.
- `src/browser/` — `agent-browser` wrapper and browser commands.
- `tests/` — Vitest coverage.

## Development

Use focused branches and PRs. Keep changes scoped to one domain. For behavior changes, add a failing test first, implement the smallest fix, then run:

```bash
npm run typecheck
npm test
```

Browser changes should also be checked against the live browser wrapper. Never claim an application or email was sent unless the platform/SMTP result confirms it.

## License and provenance

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the project's Job Seeker provenance and applicable third-party license notice.
