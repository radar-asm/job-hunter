# ATS interaction patterns

These are general browser-operating patterns, not application adapters. Site-specific selectors must be revalidated against the live page.

## Before filling

- Verify the employer, role, posting URL, and whether the opening is still active.
- Run the `apply` skill's SQLite preflight immediately before a real attempt.
- Read the candidate profile and verify every field value.
- Inspect the full form and identify required custom questions before typing.
- Never infer salary, authorization, years of experience, or other personal facts.

## Common controls

- Prefer accessible labels and roles over CSS selectors.
- Use a fresh interactive snapshot after navigation or a major page mutation.
- For custom comboboxes, inspect the expanded options and verify the selected value.
- For file inputs, use the visible upload control or the site's documented file input; verify the attached filename.
- For radio groups, verify the selected label, not just the checked state.
- Do not assume a field accepted text because the command returned success; inspect its value or visible rendered state.

## Submission

- Review all fields and attachments before submitting.
- Click Submit only after preflight approval and candidate-data verification.
- Confirm success using an explicit platform confirmation message/state.
- Record `submitted` only after that confirmation.
- If the browser disconnects or the page state is ambiguous after submission, record `unknown`. Never retry automatically.

## Scheduling

Interview scheduling pages can be used to inspect available slots. Present the timezone and the exact slots shown by the site. Do not book, reschedule, or cancel without explicit user approval.
