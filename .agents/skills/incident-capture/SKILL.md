---
name: incident-capture
description: Capture reproducible failures in Job Hunter CLI, browser, discovery sources, SQLite, or SMTP workflows.
---
# Incident capture

Use this skill when a failure is reproducible or materially affects a workflow. Do not create incident documents for one-off transient noise without evidence.

## Capture

Record only:
- Date/time and environment (OS, Node version, relevant package version).
- Workflow and exact command (redact private arguments).
- Expected result.
- Actual result and exact error.
- Whether the issue reproduces.
- Minimal safe evidence (sanitized logs or synthetic fixture).
- Current impact and a concrete next diagnostic step.

## Privacy

Never include CV contents, personal addresses/phone numbers, email credentials, cookies, tokens, authorization headers, full browser storage, or unredacted candidate records. Prefer synthetic examples.

## Location

Store durable incidents under `.agents/skills/incident-capture/docs/YYYY-MM-DD-short-description.md`. Keep the record concise and update it when the root cause is established. Remove obsolete incident notes when the underlying issue is resolved and the lesson has been transferred to the relevant skill or test.

Do not refer to a separate incident database or nonexistent tracking CLI.
