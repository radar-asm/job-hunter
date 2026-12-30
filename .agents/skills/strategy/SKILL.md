---
name: strategy
description: Define practical job-search constraints and priorities for the agent-run Job Hunter workflow.
---
# Job-search strategy

## Scope

Strategy is operator guidance read by the agent. The current application does not persist strategy in a `preferences` table, user JSON, or a dedicated strategy service. Do not reference those legacy stores.

Keep active criteria in the local candidate profile or another explicitly ignored local note. Do not put private preferences into tracked Markdown.

## Define the search

Separate criteria into:

### Hard constraints
- Role families and responsibilities the candidate will consider.
- Location/country and work authorization restrictions.
- Remote, hybrid, or onsite requirements.
- Employment type and schedule constraints.
- Mandatory language or technical requirements.
- Minimum compensation only if the user explicitly defines one.

### Preferences
- Preferred stacks and domains.
- Company size/stage.
- Growth/learning opportunities.
- Preferred industries.
- Compensation range when supplied.
- Application channels and outreach tolerance.

Do not silently promote preferences into hard constraints.

## Prioritization

Prefer roles with:
1. Strong evidence of role and technical alignment.
2. Clear company identity and credible job posting.
3. Realistic seniority and location requirements.
4. A current opening with a direct application path.
5. A low-friction, verifiable application process.

Do not optimize for application volume. The shared anti-spam policy limits repeated contact; it does not justify low-quality mass outreach.

## Salary handling

Salary expectations normally do not belong in the CV. Share them only when:
- the application explicitly requires a value,
- the user has supplied the value and approved its use, and
- the value is appropriate for the location/currency and role.

Never infer a salary target from previous offers or public market data.

## Review cadence

Revisit strategy when the user changes goals, repeated searches produce poor-fit results, or market evidence indicates that a constraint is excluding relevant roles. Explain the evidence and ask before changing hard constraints.
