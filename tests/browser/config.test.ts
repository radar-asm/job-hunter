import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createBrowserPaths, ensureConfig } from '../../src/browser/config.js';

const roots: string[] = [];
function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'job-hunter-config-'));
  roots.push(dir);
  return dir;
}
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('browser configuration', () => {
  it('derives profile, config, sites and update-cache paths from the repository root', () => {
    const root = tempDir();
    const paths = createBrowserPaths({ repoRoot: root, skillDir: path.join(root, '.agents/skills/browser-automation') });
    expect(paths.profileDir).toBe(path.join(root, '.browser-profile'));
    expect(paths.configPath).toBe(path.join(root, 'agent-browser.json'));
    expect(paths.sitesDir).toBe(path.join(root, '.agents/skills/browser-automation/sites'));
    expect(paths.configTemplate).toBe(path.join(root, '.agents/skills/browser-automation/scripts/agent-browser.template.json'));
    expect(paths.updateCachePath).toContain(path.join('.browser-automation', 'update-check.json'));
  });

  it('creates the repository config from the template and substitutes the repo namespace', () => {
    const root = tempDir();
    const skillDir = path.join(root, '.agents/skills/browser-automation');
    const scriptsDir = path.join(skillDir, 'scripts');
    fs.mkdirSync(scriptsDir, { recursive: true });
    fs.writeFileSync(path.join(scriptsDir, 'agent-browser.template.json'), '{"namespace":"__REPO_NAME__"}');
    const paths = createBrowserPaths({ repoRoot: root, skillDir });
    ensureConfig(paths);
    expect(JSON.parse(fs.readFileSync(paths.configPath, 'utf8'))).toEqual({ namespace: path.basename(root) });
  });

  it('does not overwrite an existing browser config', () => {
    const root = tempDir();
    const configPath = path.join(root, 'agent-browser.json');
    fs.writeFileSync(configPath, '{"namespace":"custom"}');
    ensureConfig(createBrowserPaths({ repoRoot: root }));
    expect(fs.readFileSync(configPath, 'utf8')).toBe('{"namespace":"custom"}');
  });
});
