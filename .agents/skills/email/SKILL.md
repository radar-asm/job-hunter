---
name: email
description: Compose and send recruiter emails through the configured SMTP service with shared anti-spam tracking.
---
# Tracked email

## Implemented command

```bash
npm run email -- send \
  --to "recruiter@company.com" \
  --company "Company" \
  --company-key "company.com" \
  --role "Backend Developer" \
  --subject "Application — Backend Developer" \
  --body "Hello, ..."
```

Optional: `--job-url "<canonical posting URL>"` ties the email to a specific job; `--html` treats the supplied body as HTML. The current CLI does not expose attachment selection. The sender attaches the default local CV at `src/candidate/CV.pdf`.

## Configuration

The service reads `.env`:
- `SMTP_HOST` (default `smtp.gmail.com`)
- `SMTP_PORT` (default `465`)
- `SMTP_SECURE` (defaults based on port)
- `SMTP_USER`
- `SMTP_PASS`
- `SELF_EMAILS` (comma-separated additional blocked self-addresses)

The HTML signature is loaded from `src/email/templates/signature.html`. Do not copy secrets or personal values into Git.

## Safety and tracking

- Draft and verify recipient, company, role, subject, body, and CV before sending.
- Use the real company domain as `--company-key` where possible.
- The command calls `sendTrackedEmail`, which reserves a `pending` action before SMTP.
- SMTP success records `sent` and the provider message ID.
- Definitive SMTP rejection records `failed`; ambiguous transport errors record `unknown`.
- A blocked action throws `ActionBlockedError`; do not bypass it or send through an alternate route.
- Do not retry an `unknown` send until the mailbox/provider is checked manually.
- Never send bulk or templated spam. Personalize each message with verified facts.
- The service blocks sending to the configured SMTP account and `SELF_EMAILS`.

The current CLI sends immediately; it does not provide a draft queue, preview mode, scheduling, or inbox synchronization. Review the complete content before running it.
