# Efficiency Patterns (Save Tokens)

**IMPORTANT: Full snapshots of complex pages (Gmail, LinkedIn, Facebook) are HUGE and get truncated.** Use these patterns instead:

**1. Use `find` to locate elements (no snapshot needed):**
```bash
npm run browser -- exec find text "Redactar"          # find by text
npm run browser -- exec find text "Compose"
npm run browser -- exec find role button --name "Send"
npm run browser -- exec find text "Easy Apply" click  # find + act in one call
```
Returns matching elements with refs. Much smaller than a full snapshot.

**2. Use `eval` to check state or extract data (no snapshot needed):**
```bash
npm run browser -- exec eval "document.title"
npm run browser -- exec eval "document.querySelector('h1')?.textContent"
npm run browser -- exec eval "document.querySelectorAll('tr.zA').length + ' emails'"
```

**3. If you need a snapshot, scope it: interactive-only or a subtree:**
```bash
npm run browser -- exec snapshot -i                    # interactive elements only
npm run browser -- exec snapshot -i -s "#main"         # scoped to a CSS selector
npm run browser -- exec snapshot -c -d 5               # compact, depth-limited
```

**4. Only use full snapshots on simple pages or when you need to understand the overall structure:**
```bash
npm run browser -- exec snapshot              # full snapshot (avoid on complex pages)
```

**Read the page as text when you only need content:**
```bash
npm run browser -- exec read                  # agent-readable text of active tab
```

**Fill + submit via find (one command):**
```bash
npm run browser -- exec find placeholder "Search" fill "search term"
```

**Detect errors without snapshots:**
```bash
npm run browser -- exec errors                # page JS errors
npm run browser -- exec network requests      # check for failed network requests
```

**Extract data with eval + fetch (avoid UI navigation):**
```bash
npm run browser -- exec eval "(async () => { const r = await fetch('/api/data'); return JSON.stringify(await r.json()) })()"
```
