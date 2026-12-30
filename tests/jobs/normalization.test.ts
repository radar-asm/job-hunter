import { describe, expect, it } from 'vitest';
import { canonicalizeJobUrl, normalizeCompany, normalizeJob, normalizeLocation, normalizeRole } from '../../src/jobs/domain/normalization.js';

describe('job normalization', () => {
  it('removes tracking parameters and fragments while preserving job identity parameters', () => {
    expect(canonicalizeJobUrl('https://jobs.example.com/roles/123?utm_source=linkedin&gh_jid=123&ref=feed#apply'))
      .toBe('https://jobs.example.com/roles/123?gh_jid=123');
  });

  it('normalizes company names, accents, punctuation, and legal suffixes', () => {
    expect(normalizeCompany('  Acmé Technologies, S.A.  ')).toBe('acme technologies');
  });

  it('normalizes role titles and strips seniority variants for fallback identity', () => {
    expect(normalizeRole('Senior Full-Stack Developer')).toBe('full stack developer');
    expect(normalizeRole('Full Stack Developer')).toBe('full stack developer');
  });

  it('normalizes location text without discarding country or region', () => {
    expect(normalizeLocation('  Buenos Aires, ARGENTINA  ')).toBe('buenos aires argentina');
  });

  it('creates a stable fingerprint from source identity when available', () => {
    const first = normalizeJob({
      source: 'greenhouse',
      externalId: 'job-123',
      url: 'https://boards.greenhouse.io/acme/jobs/123?utm_source=x',
      title: 'Senior Full-Stack Developer',
      company: 'Acme, Inc.',
      location: 'Remote, Argentina',
    });
    const second = normalizeJob({
      source: 'greenhouse',
      externalId: 'job-123',
      url: 'https://boards.greenhouse.io/acme/jobs/123',
      title: 'Full Stack Developer',
      company: 'ACME',
      location: 'Remote Argentina',
    });

    expect(first.fingerprint).toBe(second.fingerprint);
    expect(first.canonicalUrl).toBe(second.canonicalUrl);
  });

  it('namespaces external IDs by source while retaining a cross-source fallback identity', () => {
    const greenhouse = normalizeJob({
      source: 'greenhouse',
      externalId: '42',
      url: 'https://boards.greenhouse.io/acme/jobs/42',
      title: 'Backend Developer',
      company: 'Acme',
      location: 'Remote Argentina',
    });
    const remotive = normalizeJob({
      source: 'remotive',
      externalId: '42',
      url: 'https://remotive.com/jobs/42',
      title: 'Backend Developer',
      company: 'Acme Inc.',
      location: 'Remote, Argentina',
    });

    expect(greenhouse.fingerprint).not.toBe(remotive.fingerprint);
    expect(greenhouse.fallbackFingerprint).toBe(remotive.fallbackFingerprint);
  });

  it('rejects records without a usable company, title, or URL/source identity', () => {
    expect(() => normalizeJob({ source: 'manual', title: '', company: 'Acme', url: '' }))
      .toThrow(/title/i);
  });
});