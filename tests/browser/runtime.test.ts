import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createBrowserPaths } from '../../src/browser/config.js';
import { createRuntime } from '../../src/browser/runtime.js';

const roots: string[] = [];
const envKeys = ['AGENT_BROWSER_BIN', 'AGENT_BROWSER_CONFIG', 'AGENT_BROWSER_PROFILE', 'AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_OBSERVE', 'TEST_CAPTURE', 'TEST_EXIT_CODE'] as const;
const originalEnv = new Map<string, string | undefined>();
function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'job-hunter-runtime-'));
  roots.push(root);
  const capture = path.join(root, 'capture.json');
  const binary = path.join(root, 'fake-agent-browser');
  fs.writeFileSync(binary, `#!/usr/bin/env node
const fs = require('node:fs');
fs.writeFileSync(process.env.TEST_CAPTURE, JSON.stringify({
  args: process.argv.slice(2),
  config: process.env.AGENT_BROWSER_CONFIG,
  profile: process.env.AGENT_BROWSER_PROFILE,
  namespace: process.env.AGENT_BROWSER_NAMESPACE,
  observe: process.env.AGENT_BROWSER_OBSERVE
}));
process.stdout.write('stub-ok\\n');
process.exit(Number(process.env.TEST_EXIT_CODE || 0));
`);
  fs.chmodSync(binary, 0o755);
  for (const key of envKeys) {
    originalEnv.set(key, process.env[key]);
  }
  process.env.AGENT_BROWSER_BIN = binary;
  process.env.TEST_CAPTURE = capture;
  delete process.env.AGENT_BROWSER_CONFIG;
  delete process.env.AGENT_BROWSER_PROFILE;
  delete process.env.AGENT_BROWSER_NAMESPACE;
  delete process.env.AGENT_BROWSER_OBSERVE;
  delete process.env.TEST_EXIT_CODE;
  return { root, capture, paths: createBrowserPaths({ repoRoot: root }) };
}
afterEach(() => {
  for (const key of envKeys) {
    const value = originalEnv.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  originalEnv.clear();
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('browser runtime', () => {
  it('passes arguments and repository-scoped browser environment to agent-browser', () => {
    const { capture, paths } = setup();
    const runtime = createRuntime(paths);

    expect(runtime.ab(['navigate', 'https://example.com'])).toBe(true);

    const result = JSON.parse(fs.readFileSync(capture, 'utf8'));
    expect(result.args).toEqual(['navigate', 'https://example.com']);
    expect(result.config).toBe(paths.configPath);
    expect(result.profile).toBe(paths.profileDir);
    expect(result.namespace).toBe(path.basename(paths.repoRoot));
    expect(result.observe).toBe('1');
  });

  it('disables observe mode for commands that do not mutate the page', () => {
    const { capture, paths } = setup();

    createRuntime(paths).ab(['snapshot']);

    expect(JSON.parse(fs.readFileSync(capture, 'utf8')).observe).toBe('0');
  });

  it('returns false when agent-browser exits unsuccessfully', () => {
    const { paths } = setup();
    process.env.TEST_EXIT_CODE = '7';

    expect(createRuntime(paths).ab(['doctor'])).toBe(false);
  });
});
