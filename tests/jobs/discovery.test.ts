import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { discoverJobs } from '../../src/jobs/discovery/discover-jobs.js';
import { ensureJobSchema } from '../../src/jobs/repositories/jobs.repository.js';

describe('discoverJobs', () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    ensureJobSchema(db);
  });

  afterEach(() => db.close());

  it('collects from multiple sources, deduplicates, and persists normalized jobs', async () => {
    const result = await discoverJobs(db, [
      {
        name: 'remotive',
        async search() {
          return [{
            source: 'remotive',
            externalId: 'shared-1',
            url: 'https://jobs.example.test/1?utm_source=feed',
            title: 'Senior TypeScript Developer',
            company: 'Acme Inc.',
            location: 'Remote, Argentina',
            description: 'Short',
          }];
        },
      },
      {
        name: 'company-careers',
        async search() {
          return [{
            source: 'company-careers',
            externalId: 'shared-1',
            url: 'https://careers.acme.test/jobs/1',
            title: 'TypeScript Developer',
            company: 'ACME',
            location: 'Remote Argentina',
            description: 'A richer description from the company career site.',
          }];
        },
      },
    ], 'TypeScript remote');

    expect(result).toMatchObject({
      discovered: 2,
      unique: 1,
      inserted: 1,
      updated: 0,
      duplicates: 1,
      failures: [],
    });
    expect(db.prepare('SELECT COUNT(*) AS count FROM jobs').get()).toEqual({ count: 1 });
    expect(db.prepare('SELECT description FROM jobs').get()).toEqual({
      description: 'A richer description from the company career site.',
    });
  });

  it('continues when one source fails and reports its error', async () => {
    const result = await discoverJobs(db, [
      { name: 'broken-source', async search() { throw new Error('source unavailable'); } },
      {
        name: 'healthy-source',
        async search() {
          return [{
            source: 'healthy-source',
            url: 'https://jobs.example.test/2',
            title: 'Backend Engineer',
            company: 'Example',
          }];
        },
      },
    ], 'backend');

    expect(result.inserted).toBe(1);
    expect(result.failures).toEqual([{ source: 'broken-source', message: 'source unavailable' }]);
  });

  it('updates existing jobs on repeated discovery instead of inserting duplicates', async () => {
    const adapter = {
      name: 'fixture',
      async search() {
        return [{
          source: 'fixture',
          externalId: 'stable-42',
          url: 'https://jobs.example.test/42',
          title: 'Platform Engineer',
          company: 'Example',
          description: 'A job description',
        }];
      },
    };

    const first = await discoverJobs(db, [adapter], 'platform');
    const second = await discoverJobs(db, [adapter], 'platform');

    expect(first.inserted).toBe(1);
    expect(second.inserted).toBe(0);
    expect(second.updated).toBe(1);
    expect(db.prepare('SELECT COUNT(*) AS count FROM jobs').get()).toEqual({ count: 1 });
  });
});