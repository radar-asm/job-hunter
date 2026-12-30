---
name: testing-best-practices
description: Test Job Hunter behavior with Vitest, deterministic fixtures, and explicit side-effect assertions.
---
# Testing best practices

## Stack actually installed

- Vitest 5 for unit and integration tests.
- TypeScript strict typechecking via `npm run typecheck`.
- Node.js 22 and 24 in CI.
- Node built-in `node:sqlite` for database tests.
- Real Chromium smoke test via `tests/browser/chromium-smoke.sh`.

Do not assume Stryker, fast-check, Hypothesis, pytest, mutmut, Playwright, or other test tools are installed. Do not add a testing dependency just to follow a generic testing pattern.

## Test-first workflow

For behavior changes:
1. Reproduce the bug or define the expected behavior in a focused test.
2. Run the test and confirm it fails for the intended reason.
3. Implement the smallest change.
4. Run the focused test.
5. Run `npm run typecheck` and `npm test`.
6. Inspect the diff for unrelated changes.

## What to test

- Domain normalization and canonicalization: valid/invalid URLs, tracking parameters, case, whitespace, and edge cases.
- Deduplication: exact identity, cross-source fallback, field merging, and preservation of distinct postings.
- SQLite repositories: schema creation, insert/update behavior, duplicate handling, and action reservation.
- Anti-spam policy: job cooldown, recruiter cooldown, company daily limit, failed/unknown statuses, UTC boundary, and concurrent reservation behavior.
- SMTP tracking: successful send, definitive rejection, ambiguous failure, and action reservation.
- Browser wrapper: config/profile paths, security boundaries, guide lookup, CLI forwarding, and deterministic local fixture behavior.

## External side effects

- Never send real email or submit real applications in CI.
- Use fake SMTP senders and synthetic candidate/job data.
- Never use the user's real browser profile in CI.
- Do not make ordinary tests depend on live job boards or third-party websites.
- Keep fixtures free of personal information, cookies, credentials, and tokens.
- Test ambiguous outcomes explicitly; never turn an uncertain side effect into a success assertion.

## Useful commands

```bash
npm run typecheck
npm test
npm test -- tests/actions/repository.test.ts
npm run browser -- doctor
bash tests/browser/chromium-smoke.sh
```

The Chromium smoke test requires the browser runtime and dependencies; report clearly when it cannot run. Do not claim mutation-testing coverage unless a mutation-testing tool is actually installed and executed.
