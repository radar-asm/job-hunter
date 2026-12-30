# Network Inspection & Console

## Network inspection

```bash
npm run browser -- exec network requests                    # list all network requests
npm run browser -- exec network requests --filter "api"   # filter by URL pattern
npm run browser -- exec network requests --clear          # clear the log
npm run browser -- exec network har start                 # start HAR recording
npm run browser -- exec network har stop .browser-profile/net.har     # stop and save HAR inside the credential perimeter
```

Useful for:
- Capturing API calls sites make internally
- Inspecting which headers/body fields an endpoint requires
- Debugging failed requests

HAR files can contain cookies, authorization headers, CSRF values, tokens, and personal data. Treat them as secrets: use the minimum necessary capture, never commit or share them, and delete them after debugging.

## Console

```bash
npm run browser -- exec console          # console messages
npm run browser -- exec console --clear  # clear console buffer
npm run browser -- exec errors           # page errors only
npm run browser -- exec errors --clear   # clear error buffer
```
