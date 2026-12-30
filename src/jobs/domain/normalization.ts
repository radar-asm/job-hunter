import { createHash } from 'node:crypto';
import type { JobInput, NormalizedJob } from './job.js';

const TRACKING_PARAMS = /^(utm_.+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|ref|referrer|source|trk|trackingid)$/i;
const LEGAL_SUFFIXES = /\b(s\.?a\.?s?\.?|inc\.?|llc\.?|ltd\.?|corp\.?|corporation|gmbh|s\.?l\.?|s\.?r\.?l\.?|pty|bv|ag)\b/gi;
const SENIORITY = /\b(senior|sr\.?|lead|principal|staff|junior|jr\.?|head of|director|vp|vice president|iv|iii|ii|mid[- ]?level)\b/gi;

function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase('en')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizeCompany(value: string): string {
  return normalizeText(value.replace(LEGAL_SUFFIXES, ' '));
}

export function normalizeRole(value: string): string {
  return normalizeText(value.replace(SENIORITY, ' '));
}

export function normalizeLocation(value: string): string {
  return normalizeText(value);
}

export function canonicalizeJobUrl(rawUrl: string): string {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid job URL: ${rawUrl}`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Job URL must use HTTP or HTTPS');
  }

  url.hash = '';
  url.hostname = url.hostname.toLowerCase();
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  if ((url.protocol === 'https:' && url.port === '443') || (url.protocol === 'http:' && url.port === '80')) {
    url.port = '';
  }
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
  return url.toString();
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function normalizeJob(input: JobInput): NormalizedJob {
  const title = input.title.trim();
  const company = input.company.trim();
  if (!title) throw new Error('Job title is required');
  if (!company) throw new Error('Job company is required');

  const canonicalUrl = input.url ? canonicalizeJobUrl(input.url) : '';
  const source = input.source.trim().toLowerCase();
  const externalId = input.externalId?.trim() || null;
  if (!source) throw new Error('Job source is required');
  if (!externalId && !canonicalUrl) throw new Error('Job requires a URL or external source ID');

  const normalizedCompany = normalizeCompany(company);
  const normalizedRole = normalizeRole(title);
  const normalizedLocation = normalizeLocation(input.location ?? '');
  const fallbackIdentity = `fallback:${normalizedCompany}|${normalizedRole}|${normalizedLocation}`;
  const identity = externalId ? `external:${source}:${externalId.toLowerCase()}` : fallbackIdentity;

  if (!normalizedCompany || !normalizedRole) {
    throw new Error('Job company and title must contain searchable characters');
  }

  const now = new Date().toISOString();
  return {
    ...input,
    title,
    company,
    source,
    externalId,
    canonicalUrl,
    normalizedCompany,
    normalizedRole,
    normalizedLocation,
    fingerprint: hash(identity),
    fallbackFingerprint: hash(fallbackIdentity),
    sources: [source],
    firstSeenAt: input.firstSeenAt ?? now,
    lastSeenAt: input.lastSeenAt ?? now,
    requirements: input.requirements ?? [],
    description: input.description ?? '',
  };
}
