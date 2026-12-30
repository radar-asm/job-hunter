import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createBrowserPaths } from '../../src/browser/config.js';
import { seedMemorySaver } from '../../src/browser/profile.js';

const roots: string[] = [];
function setup(): ReturnType<typeof createBrowserPaths> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'job-hunter-profile-'));
  roots.push(root);
  return createBrowserPaths({ repoRoot: root });
}
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('browser profile initialization', () => {
  it('sets Chrome Memory Saver without discarding existing Local State properties', () => {
    const paths = setup();
    fs.mkdirSync(paths.profileDir, { recursive: true });
    fs.writeFileSync(path.join(paths.profileDir, 'Local State'), JSON.stringify({ profile: { last_used: 'Default' } }));
    seedMemorySaver(paths);
    const state = JSON.parse(fs.readFileSync(path.join(paths.profileDir, 'Local State'), 'utf8'));
    expect(state.profile.last_used).toBe('Default');
    expect(state.performance_tuning.high_efficiency_mode.state).toBe(2);
  });

  it('does not rewrite Local State when Memory Saver is already enabled', () => {
    const paths = setup();
    fs.mkdirSync(paths.profileDir, { recursive: true });
    const file = path.join(paths.profileDir, 'Local State');
    const original = JSON.stringify({ performance_tuning: { high_efficiency_mode: { state: 2 } } });
    fs.writeFileSync(file, original);
    seedMemorySaver(paths);
    expect(fs.readFileSync(file, 'utf8')).toBe(original);
  });

  it('creates a minimal Local State when the profile has no state file', () => {
    const paths = setup();
    seedMemorySaver(paths);
    expect(JSON.parse(fs.readFileSync(path.join(paths.profileDir, 'Local State'), 'utf8'))).toEqual({
      performance_tuning: { high_efficiency_mode: { state: 2 } },
    });
  });
});
