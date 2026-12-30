# Browser setup

## Requirements

- Node.js 22 or newer (the package declares `engines.node >=22`; CI runs Node 22 and 24).
- npm dependencies installed with `npm ci`.
- A supported Chromium/Chrome installation. Install the agent-browser runtime when needed:

```bash
npx agent-browser install
```

On Linux CI, use `npx agent-browser install --with-deps`.

## First run

```bash
npm run browser -- doctor
npm run browser -- open "https://example.com" --headed
npm run browser -- exec snapshot -i
npm run browser -- close
```

The application entry point is `src/index.ts`; do not use the removed legacy `scripts/browser.js` wrapper.

## Local configuration

- The wrapper creates `agent-browser.json` from `.agents/skills/browser-automation/scripts/agent-browser.template.json` on first use when the template is available.
- The default persistent browser profile is `.browser-profile/` in the repository root.
- Local environment overrides may change the profile path; inspect the current environment before assuming its location.
- Keep `.browser-profile/`, `agent-browser.json` when it contains local settings, downloads, screenshots, and auth state out of Git.
- Never run two browser instances against the same profile simultaneously.

## Authentication

Use headed mode for initial login and human verification. Verify the active account before performing any action. Do not send passwords through chat or logs. Do not bypass CAPTCHA, 2FA, or platform security controls.

## Diagnostics

```bash
npm run browser -- doctor
npm run browser -- status
npm run browser -- guides
```

If the wrapper reports an error, preserve the exact sanitized output. Do not switch to a legacy script path or create another browser profile as a workaround.
