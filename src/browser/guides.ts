import fs from 'node:fs';
import path from 'node:path';
import type { BrowserPaths } from './config.js';

const MESSAGING_SITES = new Set([
  'whatsapp_com',
  'gmail_com',
  'outlook_office_com',
  'teams_com',
  'linkedin_com',
  'discord_com',
]);

const WRITING_RULE_FOOTER = `
---
⚠️ MESSAGING SITE: WRITING RULES
This site is used to draft and send messages on behalf of the user.
Before writing or sending any message, retrieve and verify the user's
defined writing preferences (tone, language, format, spacing, emojis).
If they are not fresh in the current context, read the style sources
configured for this assistant BEFORE drafting.
Never send without completing that check.`;

const PATH_GUIDES: Record<string, string> = {
  'www.google.com/maps': 'google_maps_com/guide.md',
  'google.com/maps': 'google_maps_com/guide.md',
  'maps.google.com': 'google_maps_com/guide.md',
  'calendar.google.com': 'calendar_google_com/calendar-deeplink.md',
};

function parseFrontmatterDomains(filePath: string): string[] {
  let head: string;
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(8192);
    const n = fs.readSync(fd, buf, 0, 8192, 0);
    fs.closeSync(fd);
    head = buf.toString('utf8', 0, n);
  } catch {
    return [];
  }
  const fm = head.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm?.[1]) return [];
  const body = fm[1];
  const dm = body.match(/^domains:[ \t]*(.*)$/m);
  if (!dm) return [];
  const inline = dm[1].trim();
  const clean = (s: string): string => s.trim().replace(/^['"]|['"]$/g, '').toLowerCase();

  if (inline.startsWith('[')) {
    return inline
      .replace(/^\[/, '')
      .replace(/\].*$/, '')
      .split(',')
      .map(clean)
      .filter(Boolean);
  }

  const out: string[] = [];
  for (const line of body.slice(body.indexOf(dm[0]) + dm[0].length).split(/\r?\n/)) {
    if (line.trim() === '') continue;
    const lm = line.match(/^\s*-\s*(\S+)\s*$/);
    if (!lm?.[1]) break;
    out.push(clean(lm[1]));
  }
  return out;
}

function buildDomainIndex(sitesDir: string): Map<string, string> {
  const idx = new Map<string, string>();
  try {
    for (const dir of fs.readdirSync(sitesDir, { withFileTypes: true })) {
      if (!dir.isDirectory() || dir.name.startsWith('.')) continue;
      const dirPath = path.join(sitesDir, dir.name);
      for (const f of fs.readdirSync(dirPath)) {
        if (!f.endsWith('.md')) continue;
        const fp = path.join(dirPath, f);
        for (const d of parseFrontmatterDomains(fp)) {
          if (!idx.has(d)) idx.set(d, fp);
        }
      }
    }
  } catch {
    // sites dir missing -> empty index
  }
  return idx;
}

export function findGuide(rawUrl: string | undefined, sitesDir: string): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    const hostname = u.hostname.toLowerCase().replace(/\.$/, '');
    if (!hostname) return null;
    const pathPrefix = u.pathname.split('/').filter(Boolean)[0] ?? '';

    const pathKey = pathPrefix ? `${hostname}/${pathPrefix}` : hostname;
    const override = PATH_GUIDES[pathKey] ?? PATH_GUIDES[hostname];
    if (override) {
      const p = path.join(sitesDir, override);
      if (fs.existsSync(p)) return p;
    }

    const parts = hostname.split('.');
    const idx = buildDomainIndex(sitesDir);
    for (let i = 0; i < parts.length - 1; i++) {
      const guidePath = idx.get(parts.slice(i).join('.'));
      if (guidePath) return guidePath;
    }

    const host = hostname.replace(/^www\./, '');
    const candidates = [host, host.split('.').slice(1).join('.'), host.split('.')[0]];
    for (const c of candidates) {
      if (!c) continue;
      const dir = path.join(sitesDir, c.replace(/[^a-z0-9_]/g, '_'));
      const guide = path.join(dir, 'guide.md');
      if (fs.existsSync(guide)) return guide;
    }
  } catch {
    return null;
  }
  return null;
}

export function printGuide(rawUrl: string | undefined, paths: BrowserPaths): void {
  const guide = findGuide(rawUrl, paths.sitesDir);
  if (!guide) return;
  try {
    const content = fs.readFileSync(guide, 'utf8');
    const siteSlug = path.relative(paths.sitesDir, guide).split(path.sep)[0] ?? '';
    const footer = MESSAGING_SITES.has(siteSlug) ? WRITING_RULE_FOOTER : '';
    console.log(`\n[browser] Site guide: ${path.relative(paths.repoRoot, guide)}\n${content}${footer}`);
  } catch {
    // ignore unreadable guide
  }
}

export function listGuides(sitesDir: string): string[] {
  try {
    return fs
      .readdirSync(sitesDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && fs.existsSync(path.join(sitesDir, d.name, 'guide.md')))
      .map((d) => d.name);
  } catch {
    return [];
  }
}
