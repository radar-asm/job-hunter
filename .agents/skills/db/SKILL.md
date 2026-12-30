---
name: db
description: Inspect and safely use Job Hunter's local SQLite jobs and actions tables.
---
# SQLite persistence

## Database location

The CLI resolves the database path in this order:
1. `JOB_HUNTER_DB`
2. Legacy compatibility alias `JOBSEEKER_DB`
3. `job-hunter.db` in the current working directory

Database files, WAL/SHM files, and candidate data are local-only and ignored by Git.

## Current schema

### `jobs`

Created by `ensureJobSchema` in `src/jobs/repositories/jobs.repository.ts`. Stores source, external ID, source/canonical URLs, fingerprints, normalized company/role/location, job fields, requirements, source list, raw payload, and first/last-seen timestamps.

### `actions`

Created by `ensureActionSchema` in `src/actions/repository.ts`. One cross-channel ledger for:
- `easy_apply`
- `external_form`
- `email`

Target types are `job_url` and `recipient_email`. Statuses are `pending`, `sent`, `submitted`, `failed`, and `unknown`.

The old `applications` table is explicitly dropped when `ensureActionSchema` runs. Do not recreate it or build a parallel history table.

## Operational commands

```bash
npm run jobs -- discover "typescript backend developer"
npm run actions -- can-contact --channel easy_apply --target-type job_url --job-url "https://example.com/jobs/123" --company-key "example.com" --role "Backend Developer"
npm run actions -- record-action 1 --status submitted --evidence "Visible confirmation"
```

Use the actual numeric action ID returned by the reservation command.

## Invariants

- Discovery inserts/updates `jobs`; it does not reserve actions.
- Every real application/outbound SMTP attempt reserves an `actions` row before the external side effect.
- Reservations use `BEGIN IMMEDIATE` to check policy and insert atomically.
- Do not bypass a blocked decision.
- Do not retry `unknown` automatically.
- Use the same normalized company key across channels; prefer the company's domain.
- Do not store cookies, passwords, SMTP secrets, or browser state in SQLite.
- Use parameterized SQL for all variable input.
- Do not invent migrations or tables. The current schema is created by repository functions; if schema changes are needed, add tests and a deliberate migration path.
