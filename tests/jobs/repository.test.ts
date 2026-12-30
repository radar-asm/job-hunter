import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ensureJobSchema, upsertJob } from '../../src/jobs/repositories/jobs.repository.js';
import { normalizeJob } from '../../src/jobs/domain/normalization.js';

describe('jobs repository', () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    ensureJobSchema(db);
  });

  afterEach(() => db.close());

  it('persists a discovered job and returns its database ID', () => {
    const result = upsertJob(db, normalizeJob({
      source: 'remotive',
      externalId: 'remote-123',
      url: 'https://remotive.com/remote-jobs/remote-123',
      title: 'TypeScript Developer',
      company: 'Acme',
      location: 'Remote',
    }));

    expect(result.inserted).toBe(true);
    expect(result.jobId).toBeGreaterThan(0);
  });

  it('updates last-seen metadata instead of inserting a duplicate', () => {
    const candidate = normalizeJob({
      source: 'remotive',
      externalId: 'remote-123',
      url: 'https://remotive.com/remote-jobs/remote-123',
      title: 'TypeScript Developer',
      company: 'Acme',
      location: 'Remote',
    });

    const first = upsertJob(db, candidate);
    const second = upsertJob(db, { ...candidate, lastSeenAt: '2026-12-30T12:00:00.000Z' });

    expect(first.jobId).toBe(second.jobId);
    expect(second.inserted).toBe(false);
    expect(db.prepare('SELECT COUNT(*) AS count FROM jobs').get()).toEqual({ count: 1 });
  });

  it('merges source observations when the same job is discovered again', () => {
    const candidate = normalizeJob({
      source: 'remotive',
      externalId: 'shared-777',
      url: 'https://remotive.com/jobs/777',
      title: 'Developer',
      company: 'Acme',
    });
    upsertJob(db, candidate);
    upsertJob(db, { ...candidate, source: 'remoteok', sources: ['remoteok'] });

    const row = db.prepare('SELECT sources_json FROM jobs').get() as { sources_json: string };
    expect(JSON.parse(row.sources_json)).toEqual(['remotive', 'remoteok']);
  });

  it('initializes the shared actions ledger with the job schema', () => {
    const actionsTable = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'actions'",
    ).get();
    expect(actionsTable).toEqual({ name: 'actions' });
  });

  it('drops the obsolete applications table from an existing database', () => {
    db.exec("CREATE TABLE applications (id INTEGER PRIMARY KEY, company TEXT)");
    db.exec("INSERT INTO applications (company) VALUES ('Legacy Corp')");

    ensureJobSchema(db);

    const legacyTable = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'applications'",
    ).get();
    expect(legacyTable).toBeUndefined();
  });

  it('does not create the obsolete users table in a fresh database', () => {
    const usersTable = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'",
    ).get();
    expect(usersTable).toBeUndefined();
  });
});
