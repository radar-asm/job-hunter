---
name: job-matching
description: Evaluate discovered job postings against the verified local candidate profile without inventing scores or qualifications.
---
# Job matching and review

## Current capability

Job Hunter currently normalizes and deduplicates job records, but it does **not** implement an automated matching score, ranking command, or recommendation engine. This skill defines the agent's evidence-based review process only.

## Review each posting

Compare the posting with `src/candidate/profile.md` and the user's explicit current preferences:

1. **Role alignment** — actual responsibilities, not just title keywords.
2. **Technical fit** — required stack versus demonstrated skills; separate mandatory from preferred.
3. **Seniority** — scope, autonomy, ownership, mentoring, and years requested. Do not infer seniority from title alone.
4. **Experience evidence** — identify which candidate projects/jobs substantiate each important requirement.
5. **Location and work mode** — remote eligibility, country restrictions, time zone, hybrid/onsite requirements.
6. **Language** — required spoken/written level and evidence available.
7. **Employment conditions** — contract type, working hours, compensation only when explicitly published or requested.
8. **Posting quality** — current status, identifiable company, credible URL, complete description, and suspicious claims.

## Decision labels

Use a small qualitative outcome:
- **Strong fit**: core requirements are supported by candidate evidence; no material blocker.
- **Possible fit**: some gaps exist, but they are not clearly disqualifying.
- **Weak fit**: several core requirements are unsupported or role scope is materially mismatched.
- **Blocked**: explicit hard requirement cannot be met or the posting is invalid/closed.

Every label must include a short rationale and at least one concrete piece of evidence. Do not generate a percentage or numeric score.

## Accuracy rules

- Never transform a preferred skill into a mandatory requirement.
- Do not assume a missing detail is satisfied.
- Do not fabricate years of experience, proficiency, project impact, degree, certifications, or work authorization.
- Do not reject a role solely because a third-party listing omitted details; inspect the original posting where practical.
- Salary expectations do not belong in the CV. Do not share a salary number unless the user supplied it and the application requires it.

## Output

For shortlisted roles, provide company, role, location/work mode, source URL, decision label, evidence of fit, gaps, and next action. Do not reserve an action until the user/agent is ready to attempt the application or outreach.
