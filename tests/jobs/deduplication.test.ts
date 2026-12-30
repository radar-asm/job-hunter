import { describe, expect, it } from 'vitest';
import { deduplicateJobs } from '../../src/jobs/domain/deduplication.js';
import { normalizeJob } from '../../src/jobs/domain/normalization.js';

const job = (overrides: Record<string, unknown> = {}) => normalizeJob({
  source: 'greenhouse',
  externalId: 'req-1',
  url: 'https://boards.greenhouse.io/acme/jobs/1',
  title: 'Senior Full Stack Developer',
  company: 'Acme Inc.',
  location: 'Remote, Argentina',
  description: 'Short description',
  ...overrides,
});

describe('deduplicateJobs', () => {
  it('keeps one record for repeated external job identities', () => {
    const result = deduplicateJobs([
      job(),
      job({ source: 'linkedin', externalId: 'req-1', url: 'https://www.linkedin.com/jobs/view/1' }),
    ]);

    expect(result.jobs).toHaveLength(1);
    expect(result.duplicates).toHaveLength(1);
  });

  it('merges source observations and keeps the richer description', () => {
    const result = deduplicateJobs([
      job({ description: 'Short' }),
      job({ source: 'linkedin', externalId: 'req-1', url: 'https://www.linkedin.com/jobs/view/1', description: 'A much longer and more useful job description.' }),
    ]);

    expect(result.jobs[0].description).toBe('A much longer and more useful job description.');
    expect(result.jobs[0].sources).toEqual(expect.arrayContaining(['greenhouse', 'linkedin']));
  });

  it('does not collapse different external job IDs', () => {
    const result = deduplicateJobs([
      job(),
      job({ externalId: 'req-2', url: 'https://boards.greenhouse.io/acme/jobs/2' }),
    ]);

    expect(result.jobs).toHaveLength(2);
  });

  it('uses normalized company, role, and location when no stable source ID exists', () => {
    const result = deduplicateJobs([
      job({ source: 'manual', externalId: undefined, url: 'https://jobs.acme.test/one', title: 'Senior Full Stack Developer' }),
      job({ source: 'manual', externalId: undefined, url: 'https://jobs.acme.test/two', title: 'Full Stack Developer' }),
    ]);

    expect(result.jobs).toHaveLength(1);
  });

  it('does not collapse otherwise similar roles in different locations', () => {
    const result = deduplicateJobs([
      job({ source: 'manual', externalId: undefined, url: 'https://jobs.acme.test/one' }),
      job({ source: 'manual', externalId: undefined, url: 'https://jobs.acme.test/two', location: 'Remote, Uruguay' }),
    ]);

    expect(result.jobs).toHaveLength(2);
  });
});