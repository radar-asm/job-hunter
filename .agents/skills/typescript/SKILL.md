---
name: typescript
description: Implement Job Hunter changes using the repository's strict TypeScript and Node.js conventions.
---
# TypeScript engineering

## Runtime and tooling

- Node.js `>=22` (CI currently tests Node 22 and 24).
- TypeScript strict mode, NodeNext module resolution, CommonJS package mode.
- Source modules use explicit `.js` extensions in relative imports.
- `tsx` runs TypeScript entry points.
- `vitest` is the test runner.
- Built-in `node:sqlite` provides SQLite access; do not add another database library without a concrete requirement.

## Project boundaries

- `src/browser/`: browser wrapper, configuration, runtime, security, commands, and site guide loading.
- `src/jobs/`: job discovery, domain normalization/deduplication, CLI, and repository.
- `src/actions/`: shared cross-channel action policy and CLI.
- `src/email/`: SMTP configuration, transport, sending, tracked service, and CLI.
- `tests/`: Vitest tests and deterministic browser fixtures.

Keep business logic in domain/service modules, not CLI argument parsing. Avoid unnecessary abstractions and dependencies.

## Conventions

- Keep strict types; avoid `any` and unchecked casts.
- Validate external data at module boundaries.
- Use parameterized SQL and explicit transaction boundaries.
- Keep browser credentials within the browser boundary.
- Do not log secrets or personal candidate information.
- Preserve existing public interfaces unless the task requires a change.
- Use explicit error messages and deterministic behavior.

## Validation

```bash
npm run typecheck
npm test
```

For browser changes, also run focused browser tests and the Chromium smoke test where the environment supports it. Never replace the existing persistent profile/session behavior without explicit approval.
