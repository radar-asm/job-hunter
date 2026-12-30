---
name: apply
description: Apply to a verified job through LinkedIn Easy Apply or an external ATS, using the shared SQLite reservation policy.
---
# Application workflow

## Supported execution

Job Hunter does not yet provide a dedicated LinkedIn or ATS application adapter. Applications are executed through the repository browser wrapper and the agent follows this protocol. The SQLite preflight is mandatory, but browser automation does not enforce it internally.

## 1. Verify the job

Before reserving:
- Confirm the job is still open and the company/role match the intended posting.
- Capture the canonical job URL, company domain, and role.
- Read the candidate profile and verify every fact required by the form.
- Confirm the correct browser account is active.
- Do not proceed if required candidate information is missing.

## 2. Reserve immediately before the attempt

For LinkedIn Easy Apply:

```bash
npm run actions -- can-contact \
  --channel easy_apply \
  --target-type job_url \
  --job-url "https://www.linkedin.com/jobs/view/123456/" \
  --company-key "company.com" \
  --role "Backend Developer"
```

For an external ATS, use `--channel external_form` with the same target type and metadata.

A successful preflight atomically inserts a `pending` action and returns an `actionId`. If `allowed` is false, do not open or submit the form. Never reserve during discovery or matching.

## 3. Complete and verify the form

- Use the existing persistent browser profile.
- Follow the site's guide and verify the company, role, and URL.
- Fill only fields supported by verified candidate data.
- Stop and ask the user when a required answer is unavailable or ambiguous.
- Review every field, attachment, and consent before submission.
- Do not bypass CAPTCHA, 2FA, rate limits, or other security controls.

## 4. Record the outcome

```bash
npm run actions -- record-action <actionId> --status submitted --evidence "Visible application confirmation"
```

Use the numeric ID returned by preflight, not the literal placeholder `<actionId>`.

Statuses:
- `submitted`: visible platform confirmation that the application was submitted.
- `failed`: definitive failure before submission or a confirmed rejection.
- `unknown`: interruption or ambiguity after a possible submission.
- A reserved attempt abandoned before submission must be marked `failed` with a concise reason.

A click on Submit is not proof of submission. Never automatically retry `unknown`; reconcile it against the platform first.

## Policy

- Same canonical job URL: 30-day cooldown across channels.
- Same recruiter email: 30-day cooldown.
- Same company: one non-failed action per UTC day across channels.
- `pending`, `sent`, `submitted`, and `unknown` count against policy.
- `failed` does not activate a cooldown.

## Reporting

Report submitted, failed, unknown, and blocked/skipped attempts separately. Include the company, role, and evidence/reason. Do not count pending or unknown actions as confirmed applications.
