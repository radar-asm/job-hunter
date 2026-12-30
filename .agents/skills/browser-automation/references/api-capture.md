# API Request Capture (Reverse Engineering)

When an app's internal API is undocumented, capture network requests to discover endpoints. Use this only inside the account owner's authenticated browser session and for user-directed automation. agent-browser records requests automatically per session; use `network requests` and `network har` instead of writing interceptor scripts.

## Quick capture

```bash
# 1. Open the app
npm run browser -- open "https://app.example.com" --headed

# 2. Perform the action you want to capture in the UI

# 3. List recorded requests, filtered to what looks like an API call
npm run browser -- exec network requests --filter "api"
npm run browser -- exec network requests --filter "message"
```

## Full detail via HAR

HAR files can contain cookies, authorization headers, CSRF values, tokens, personal data, and response secrets. Record the shortest possible capture, never commit or share it, redact credentials before any persistent note, and delete the file after debugging.

For headers, request bodies, and response bodies, record a HAR file:

```bash
npm run browser -- exec network har start
# ... perform the action in the UI ...
npm run browser -- exec network har stop .browser-profile/capture.har

# Inspect locally with common credential headers redacted. Do not paste raw
# Cookie/Authorization/CSRF/token values into chat, logs, notes, or guides.
jq '.log.entries[] | {
  url: .request.url,
  method: .request.method,
  headers: (.request.headers | map({
    name,
    value: (if (.name | ascii_downcase | test("authorization|cookie|csrf|token|session")) then "<redacted>" else .value end)
  })),
  bodySize: ((.request.postData.text // "") | length)
}' .browser-profile/capture.har
```

If a specific request-body field is needed, inspect only that field explicitly and redact credential-like values before copying anything outside the HAR file.

## Blocking requests during capture

To confirm an endpoint is required (or to stub a response):

```bash
npm run browser -- exec network route "*://*.example.com/api/track*" --abort
npm run browser -- exec network route "*/api/data" --body '{"ok":true}'
npm run browser -- exec network unroute
```

This works for any web app. Use it when:
- The app has no public API documentation
- You need to automate an action not covered by existing scripts
- The API has changed and existing scripts break
