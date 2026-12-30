---
name: discovery
description: Discover, normalize, deduplicate, and persist job postings using the supported Job Hunter source adapters.
---
# Job discovery

## Implemented command

```bash
npm run jobs -- discover "<search terms>"
npm run jobs -- discover "<search terms>" --source remotive
npm run jobs -- discover "<search terms>" --source remoteok
npm run jobs -- discover "<search terms>" --source all --json
```

Supported sources:
- `remotive`: Remotive remote software-development jobs API.
- `remoteok`: Remote OK API; query filtering is performed locally against returned fields.
- `all`: runs both adapters.

There is no current LinkedIn, Google Search, generic ATS, or arbitrary company-career-page discovery adapter. Use browser-based research only when the user asks for broader discovery, and label it as a manual browser workflow.

## Data flow

1. The CLI opens the configured SQLite database (`JOB_HUNTER_DB`, legacy alias `JOBSEEKER_DB`, or `job-hunter.db`).
2. Source adapters return raw job candidates.
3. `normalizeJob` validates and canonicalizes URLs and derives normalized company/role/location values and fingerprints.
4. `deduplicateJobs` merges duplicates within the current batch.
5. `upsertJob` inserts or updates the `jobs` table.
6. The CLI prints counts and source failures.

## Data integrity

- Keep source URL and canonical URL distinct.
- Preserve external source IDs when available.
- Do not merge distinct postings based only on similar titles; use the canonical identity behavior implemented in `src/jobs/domain/normalization.ts` and `deduplication.ts`.
- Never treat missing description/tags as proof that a job is unsuitable.
- Raw source payloads are persisted by the repository; do not print large payloads or private data unnecessarily.
- Discovery never reserves an application/outreach action.

## Output interpretation

- `discovered`: candidates accepted by normalization.
- `unique`: unique jobs after in-batch deduplication.
- `inserted`: new SQLite job rows.
- `updated`: existing rows refreshed.
- `duplicates`: candidates merged during in-batch deduplication.
- `failures`: source or candidate normalization errors.

A successful command does not mean every source returned jobs. Inspect the failure list.
