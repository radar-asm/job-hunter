import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createBrowserPaths } from '../../src/browser/config.js';
import { enforceCredentialBoundary, resolveDownloadPath, resolveStatePath } from '../../src/browser/security.js';

const roots: string[] = [];
function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'job-hunter-security-'));
  roots.push(root);
  return createBrowserPaths({ repoRoot: root });
}
function fail(message: string): never { throw new Error(message); }
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('browser filesystem and credential boundaries', () => {
  it('places bare download filenames in the downloads directory', () => {
    const paths = setup();
    expect(resolveDownloadPath('resume.pdf', paths, fail)).toBe(path.join(paths.repoRoot, 'downloads', 'resume.pdf'));
  });

  it('rejects download destinations outside the repository', () => {
    expect(() => resolveDownloadPath('../outside.pdf', setup(), fail)).toThrow('must stay inside the repo');
  });

  it('rejects an existing download destination', () => {
    const paths = setup();
    const dest = path.join(paths.repoRoot, 'downloads', 'existing.pdf');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, 'existing');
    expect(() => resolveDownloadPath('existing.pdf', paths, fail)).toThrow('already exists');
  });

  it('allows state files only inside the browser profile', () => {
    const paths = setup();
    expect(resolveStatePath('.browser-profile/backup/state.json', paths, fail)).toBe(path.join(paths.profileDir, 'backup/state.json'));
    expect(() => resolveStatePath('../outside.json', paths, fail)).toThrow('must stay inside .browser-profile');
  });

  it('blocks cookie reads and storage reads while allowing storage writes', () => {
    const paths = setup();
    expect(() => enforceCredentialBoundary(['cookies', 'get'], paths, fail)).toThrow('cookie reads are blocked');
    expect(() => enforceCredentialBoundary(['storage', 'local', 'get'], paths, fail)).toThrow('storage reads are blocked');
    expect(() => enforceCredentialBoundary(['storage', 'local', 'set', 'key', 'value'], paths, fail)).not.toThrow();
    expect(() => enforceCredentialBoundary(['storage', 'local', 'clear'], paths, fail)).not.toThrow();
  });

  it('forces HAR exports to remain inside the browser profile', () => {
    const paths = setup();
    const args = ['network', 'har', 'stop', '.browser-profile/backup.har'];
    enforceCredentialBoundary(args, paths, fail);
    expect(args[3]).toBe(path.join(paths.profileDir, 'backup.har'));
    expect(() => enforceCredentialBoundary(['network', 'har', 'stop', '../outside.har'], paths, fail)).toThrow('must stay inside .browser-profile');
  });

  it('forces state save and load paths to remain inside the browser profile', () => {
    const paths = setup();
    const args = ['state', 'save', '.browser-profile/session.json'];
    enforceCredentialBoundary(args, paths, fail);
    expect(args[2]).toBe(path.join(paths.profileDir, 'session.json'));
    expect(() => enforceCredentialBoundary(['state', 'load', '../session.json'], paths, fail)).toThrow('must stay inside .browser-profile');
  });
});
