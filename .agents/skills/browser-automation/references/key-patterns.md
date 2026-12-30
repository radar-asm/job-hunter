# Key Patterns

### Always get fresh refs before interacting

Refs (`@eN`) change after every action (click, fill, navigate, even async updates). Never reuse a ref from a previous snapshot or find.

```bash
npm run browser -- exec find text "Compose"    # get fresh ref
npm run browser -- exec click @e5              # use ref from THIS find
# ref is now stale, get a new one
npm run browser -- exec find label "To"        # get fresh ref
npm run browser -- exec fill @e8 "text"        # use new ref
```

Prefer `find <locator> <value> <action>` (find + act in one call) so no ref crosses calls at all:

```bash
npm run browser -- exec find text "Compose" click
npm run browser -- exec find placeholder "To" fill "user@example.com"
```

### Wait for page load

After `goto` or `click` that triggers navigation, use `wait --fn` or in-page polling (Rule 2):

```bash
npm run browser -- goto "https://example.com"
npm run browser -- exec wait --fn "!!document.querySelector('[data-loaded]')"
```

Or with `eval`:

```bash
npm run browser -- exec eval "(async function(){
  for (let i = 0; i < 50; i++) {
    if (document.querySelector('[data-loaded]')) return 'ready';
    await new Promise(r => setTimeout(r, 200));
  }
  return 'timeout';
})()"
```

For SPA navigation (URL doesn't change but content updates), use `eval` to check:

```bash
npm run browser -- exec eval "document.querySelector('[data-loaded]') ? 'ready' : 'loading'"
```

### Typing into elements

Three tools, in order of preference:

```bash
# 1. keyboard type — real keystrokes into the FOCUSED element (best for editors/chat boxes)
npm run browser -- exec focus "div[role=textbox]"
npm run browser -- exec keyboard type "message text"

# 2. fill <sel|@ref> — clears and sets value (best for plain inputs)
npm run browser -- exec fill "input[type=email]" "user@example.com"

# 3. type <sel> — types into a named element without clearing
npm run browser -- exec type "input[name=q]" "query"
```

### Custom components need eval

Some sites use custom web components (Google Search, LinkedIn tiptap editor, React widgets). `fill` and `type` may not work on them. Use `eval` as fallback:

```bash
# If fill doesn't work on a custom input
npm run browser -- exec eval "(function() {
  const el = document.querySelector('[role=textbox]');
  el.innerHTML = 'text';
  el.dispatchEvent(new Event('input', {bubbles: true}));
})()"
```

**React-controlled inputs need native value setter:**
```bash
npm run browser -- exec eval "(function() {
  const el = document.querySelector('input');
  const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  nativeSetter.call(el, 'your value');
  el.dispatchEvent(new Event('input', { bubbles: true }));
})()"
```

### Buttons that ignore plain .click()

Some buttons (Gmail send, custom UI) require a mousedown -> click -> mouseup sequence:

```bash
npm run browser -- exec eval "(function() {
  const btn = document.querySelector('div[role=button]');
  btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  btn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
})()"
```

### Key names

`press` uses `+` chords with `Control`, `Alt`, `Shift`, `Meta` (not `Ctrl`, `Cmd`, or `ControlOrMeta`):

```bash
npm run browser -- exec press Enter
npm run browser -- exec press "Control+Enter"   # send (Gmail)
npm run browser -- exec press "Meta+Enter"      # send (macOS-style, Teams)
npm run browser -- exec press "Shift+Enter"     # newline in chat
npm run browser -- exec press "Control+x"       # cut
```
