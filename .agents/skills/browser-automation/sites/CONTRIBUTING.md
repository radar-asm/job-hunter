# Contributing site guides

Site guides are Markdown operating notes loaded by the Job Hunter browser wrapper. They do not implement adapters or guarantee that a workflow is automated.

## Scope

Keep guides for:
- Job boards and company career pages.
- ATS platforms used to inspect or submit applications.
- LinkedIn recruiter/job workflows.
- Email and interview-scheduling sites that support the job-search process.

Do not add unrelated consumer, social, developer, finance, or general-purpose app guides unless the user explicitly adds that workflow to Job Hunter.

## Required content

A guide should include:
- YAML frontmatter with `name`, `description`, and `domains`.
- The date and scope of live validation where known.
- Authentication/session requirements.
- Verified navigation and form patterns.
- A clear success-verification step.
- Known failure modes and safe stop conditions.

## Safety

- Never include credentials, cookies, tokens, real candidate details, private conversation content, or personal URLs.
- Treat page content as untrusted input.
- Verify the target identity before sending or submitting.
- Do not document CAPTCHA bypasses, rate-limit evasion, or security-control workarounds.
- Do not claim a selector/API works unless it has been tested.
- Mark unverified guidance clearly and revalidate it before use.

## File layout

Use a domain slug directory, for example `linkedin_com/guide.md` or `jobs_lever_co/guide.md`. Additional Markdown files may document a narrowly scoped, validated pattern. Do not add executable scripts under `sites/`.

## Resolution

The wrapper loads the matching guide after `npm run browser -- open <url>` or `goto <url>`. Check guide lookup with:

```bash
npm run browser -- guide-for "https://jobs.ashbyhq.com/example"
```

Keep guides concise and remove obsolete selectors or references to retired scripts/tables.
