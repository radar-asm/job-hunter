---
name: profile
description: Maintain and use the local candidate profile and CV without exposing or fabricating personal data.
---
# Candidate profile and CV

## Source of truth

Candidate-specific data is local and intentionally ignored by Git:
- `src/candidate/profile.md`
- `src/candidate/CV.pdf`

The repository root contains `profile.example.md` as a fictional, comprehensive template. To initialize a local profile, copy it with `mkdir -p src/candidate && cp profile.example.md src/candidate/profile.md`, then replace every sample value. Never use the Joe Doe sample as real candidate data or commit the copied file.

The files may be absent on a clean checkout. Verify that they exist before relying on them. Do not create placeholder personal details or commit candidate files.

## Use of candidate information

- Read the profile before matching, drafting outreach, or filling forms.
- Use only facts explicitly present in the profile/CV or provided by the user in the current task.
- If the source is incomplete or contradictory, ask the user instead of guessing.
- Keep dates, employer names, titles, technologies, education, achievements, and language levels consistent across CV and forms.
- Distinguish production experience, freelance work, personal projects, and learning projects.
- Do not inflate scope, seniority, impact, or proficiency.
- Do not disclose private contact details unless the task requires them.

## CV rules

- Keep the CV focused on role-relevant experience and verifiable outcomes.
- Do not put salary expectations in the CV by default.
- Do not add unsupported metrics or claims.
- Tailor wording and ordering to a target role without changing underlying facts.
- Preserve a clear distinction between employment, freelance work, and personal/OSS projects.
- Review the generated/edited PDF before sending it.

## Application and email usage

The email service's default attachment path is `src/candidate/CV.pdf`. Verify the exact file exists before sending. The current email CLI does not expose arbitrary attachment selection.

Never store candidate facts in tracked source code, test fixtures, examples, or skill files. If the profile needs updating, make the smallest local edit and ask for confirmation on factual changes.
