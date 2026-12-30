# Agent workflow documentation

This directory contains the operating contract for agents working with Job Hunter.

## Canonical flow

`profile → strategy → discovery → job-matching → apply / cold-outreach → actions ledger → report`

The flow is orchestrated manually by the agent. There is no scheduler or single command that runs the complete pipeline.

## Skill inventory

| Skill | Decision | Responsibility |
|---|---|---|
| `daily` | Keep / rewrite | Manual end-to-end session orchestration. |
| `discovery` | Add | Implemented Remotive and Remote OK discovery CLI. |
| `job-matching` | Keep / rewrite | Manual evidence-based fit assessment; no scoring engine. |
| `apply` | Keep / rewrite | Easy Apply and external ATS protocol with action preflight. |
| `cold-outreach` | Replace old rules + referrals | Recruiter contact workflow and anti-spam policy. |
| `email` | Add | Implemented Nodemailer SMTP command and tracked send. |
| `browser-automation` | Keep / rewrite | TypeScript wrapper, persistent profile, safe browser operation. |
| `profile` | Keep / consolidate polish | Local candidate data, CV and answer integrity. |
| `strategy` | Keep / rewrite | Search constraints and prioritization, stored as local operator guidance. |
| `db` | Keep / rewrite | Actual SQLite `jobs` and `actions` model. |
| `typescript` | Keep / rewrite | Current TypeScript/Node conventions. |
| `testing-best-practices` | Keep / rewrite | Current Vitest-based testing workflow. |
| `incident-capture` | Keep / simplify | Reproducible browser/source/CLI incident records. |

## Retired material

The following old skills/docs were removed because they described unrelated products, unsupported persistence, or duplicated responsibilities:
- `news`: inbox/news workflow not implemented as a Job Hunter domain capability.
- `radar`: unrelated Radar product workflow.
- `referrals`: merged into `cold-outreach`; old contact/message persistence does not exist.
- `polish`: merged into `profile`; old users/preferences schema does not exist.
- `findings`: no distinct current workflow; evidence and results belong in the job/action record or session report.
- `batch-application-lessons.md`: depended on the removed batch/pipeline model.
- `cold-outreach-rules`: replaced by the unified `cold-outreach` skill.

## Documentation rules

- A skill may prescribe an agent workflow over existing tools, but must label manual steps as manual.
- Never imply that a site guide means an API adapter or automated integration exists.
- No skill may refer to removed tables, non-existent scripts, or roadmap-only features as implemented.
- Keep site-specific guides only for job discovery/application or recruiter/email workflows.
- Candidate-specific values and local configuration are intentionally absent from tracked documentation.
