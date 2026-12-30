import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findGuide, listGuides, printGuide } from '../../src/browser/guides.js';
import { createBrowserPaths } from '../../src/browser/config.js';

const roots: string[] = [];
function setup(): { root: string; sites: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'job-hunter-guides-'));
  roots.push(root);
  const sites = path.join(root, 'sites');
  fs.mkdirSync(sites, { recursive: true });
  return { root, sites };
}
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe('site guides', () => {
  it('resolves declared domains using the most specific matching suffix', () => {
    const { sites } = setup();
    const general = path.join(sites, 'example_com');
    const specific = path.join(sites, 'jobs_example_com');
    fs.mkdirSync(general);
    fs.mkdirSync(specific);
    fs.writeFileSync(path.join(general, 'guide.md'), 'general');
    fs.writeFileSync(path.join(specific, 'jobs.md'), '---\ndomains:\n  - jobs.example.com\n---\nspecific');
    expect(findGuide('https://jobs.example.com/search', sites)).toBe(path.join(specific, 'jobs.md'));
  });

  it('uses explicit hostname and path overrides before domain declarations', () => {
    const { sites } = setup();
    const dir = path.join(sites, 'google_maps_com');
    fs.mkdirSync(dir);
    const guide = path.join(dir, 'guide.md');
    fs.writeFileSync(guide, 'maps');
    expect(findGuide('https://www.google.com/maps/dir', sites)).toBe(guide);
  });

  it('returns null for invalid URLs and unknown domains', () => {
    const { sites } = setup();
    expect(findGuide('not a url', sites)).toBeNull();
    expect(findGuide('https://unknown.invalid', sites)).toBeNull();
    expect(findGuide(undefined, sites)).toBeNull();
  });

  it('lists only site directories that contain guide.md', () => {
    const { sites } = setup();
    fs.mkdirSync(path.join(sites, 'with_guide'));
    fs.mkdirSync(path.join(sites, 'without_guide'));
    fs.writeFileSync(path.join(sites, 'with_guide', 'guide.md'), 'guide');
    expect(listGuides(sites)).toEqual(['with_guide']);
  });

  it('appends the writing rules footer for messaging-site guides', () => {
    const { root, sites } = setup();
    const dir = path.join(sites, 'linkedin_com');
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'guide.md'), 'LinkedIn guide');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    printGuide('https://www.linkedin.com/jobs', createBrowserPaths({ repoRoot: root, sitesDir: sites }));
    expect(log.mock.calls[0]?.[0]).toContain('LinkedIn guide');
    expect(log.mock.calls[0]?.[0]).toContain('MESSAGING SITE: WRITING RULES');
  });
});
