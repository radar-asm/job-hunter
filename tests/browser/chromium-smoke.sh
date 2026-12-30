#!/usr/bin/env bash
set -euo pipefail

fixture_server_pid=""

cleanup() {
  npm run --silent browser -- close || true
  if [[ -n "$fixture_server_pid" ]]; then
    kill "$fixture_server_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT

python3 -m http.server 4173 --bind 127.0.0.1 --directory tests/fixtures >/tmp/job-hunter-smoke-http.log 2>&1 &
fixture_server_pid=$!

for _ in {1..30}; do
  if curl --fail --silent http://127.0.0.1:4173/chromium-smoke.html >/dev/null; then
    break
  fi
  sleep 1
done

if ! curl --fail --silent http://127.0.0.1:4173/chromium-smoke.html >/dev/null; then
  echo "Chromium smoke test failed: local fixture server did not become ready." >&2
  exit 1
fi

npm run --silent browser -- open http://127.0.0.1:4173/chromium-smoke.html --headless

snapshot="$(npm run --silent browser -- exec snapshot)"
printf '%s\n' "$snapshot"

if ! grep -Fq "Browser automation is working." <<<"$snapshot"; then
  echo "Chromium smoke test failed: expected fixture content was not found in the accessibility snapshot." >&2
  exit 1
fi

if ! grep -Fq 'link "Local fixture link"' <<<"$snapshot"; then
  echo "Chromium smoke test failed: expected fixture link was not found in the accessibility snapshot." >&2
  exit 1
fi

echo "Chromium smoke test passed: launch, local navigation, accessibility snapshot, and cleanup."
