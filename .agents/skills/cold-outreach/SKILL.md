---
name: cold-outreach
description: Research and contact recruiters or hiring teams responsibly, using the shared action ledger for supported outbound attempts.
---
# Recruiter and hiring-team outreach

## Scope

Job Hunter does not currently implement a recruiter CRM, contact database, LinkedIn message sender, or inbox synchronization. Research and LinkedIn interaction are manual browser workflows. SMTP sending is implemented through the `email` skill.

## Contact selection

- Prefer a recruiter or hiring contact clearly associated with the target company and role.
- Use public, professional contact information only.
- Verify the person's current company and relevance before drafting.
- Do not infer or guess email addresses. Use only a verified address.
- Prefer a relevant warm introduction where one exists; do not manufacture a referral or imply an existing relationship.
- Do not contact multiple people at the same company on the same UTC day. The shared company limit applies across supported channels.

## Message quality

- One message, one purpose, concise and role-specific.
- State why the role/company is relevant using verified details.
- Do not claim experience, referrals, availability, salary, or qualifications that the candidate has not supplied.
- Do not attach or send a CV until the candidate file has been verified.
- Avoid repeated follow-ups. A non-failed action is subject to the 30-day recruiter-email cooldown and company daily limit.

## Before sending

For SMTP, use the `email` skill. The tracked email service reserves the action automatically.

For a LinkedIn message or another manual external channel, the current ledger cannot represent that channel accurately. The schema only supports `easy_apply`, `external_form`, and `email`; do not mislabel a LinkedIn message as SMTP email. Use this skill to research and draft LinkedIn outreach, but do not claim that it is tracked or sent by Job Hunter. If the user explicitly chooses to send manually, explain that the ledger does not track that channel.

## Follow-up

Do not follow up automatically. Check the previous conversation and action evidence first. If a prior attempt is `unknown`, reconcile it before any retry.
