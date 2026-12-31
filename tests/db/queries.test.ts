import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ensureJobSchema, upsertJob } from '../../src/jobs/repositories/jobs.repository.js';
import { normalizeJob } from '../../src/jobs/domain/normalization.js';
import { getAction, getDatabaseSummary, getJob, listActions, listJobs } from '../../src/db/queries.js';
import { reserveAction } from '../../src/actions/repository.js';

describe('database read queries', () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    ensureJobSchema(db);
    upsertJob(db, normalizeJob({
      source: 'remotive',
      externalId: 'job-1',
      url: 'https://example.com/jobs/1',
      title: 'TypeScript Backend Developer',
      company: 'Example Inc',
      location: 'Remote',
      description: 'Build TypeScript services',
    }));
    reserveAction(db, {
      channel: 'email',
      targetType: 'recipient_email',
      targetKey: 'recruiter@example.com',
      recipientEmail: 'recruiter@example.com',
      companyKey: 'example.com',
      role: 'Backend Developer',
      subject: 'Application',
      body: 'Private candidate content',
    }, { now: new Date('2026-12-30T12:00:00.000Z') });
  });

  afterEach(() => db.close());

  it('searches jobs by text and returns only safe summary fields', () => {
    const jobs = listJobs(db, { query: 'typescript' }) as Array<Record<string, unknown>>;
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.title).toBe('TypeScript Backend Developer');
    expect(jobs[0]).not.toHaveProperty('raw_json');
  });

  it('filters jobs by source using bound parameters', () => {
    expect(listJobs(db, { source: "remotive' OR 1=1 --" })).toEqual([]);
  });

  it('returns one job by ID with useful detail', () => {
    const job = getJob(db, 1) as Record<string, unknown>;
    expect(job.title).toBe('TypeScript Backend Developer');
    expect(getJob(db, 999)).toBeUndefined();
  });

  it('redacts recruiter target and email content from action listings', () => {
    const actions = listActions(db) as Array<Record<string, unknown>>;
    expect(actions[0]?.target_key).toBe('[redacted]');
    expect(actions[0]).not.toHaveProperty('body');
    expect(actions[0]).not.toHaveProperty('recipient_email');
  });

  it('requires explicit opt-in to expose stored email content', () => {
    const action = getAction(db, 1, true) as Record<string, unknown>;
    expect(action.body).toBe('Private candidate content');
    expect(action.recipient_email).toBe('recruiter@example.com');
  });

  it('filters actions by status, channel, and company', () => {
    expect(listActions(db, { channel: 'email', status: 'pending', company: 'example' })).toHaveLength(1);
    expect(listActions(db, { channel: 'easy_apply' })).toEqual([]);
  });

  it('summarizes jobs and actions by status and channel', () => {
    expect(getDatabaseSummary(db)).toEqual({
      jobs: 1,
      actions: 1,
      actionsByStatus: { pending: 1 },
      actionsByChannel: { email: 1 },
    });
  });

  it('validates pagination bounds', () => {
    expect(() => listJobs(db, { limit: 101 })).toThrow('limit must be an integer between 1 and 100');
    expect(() => listActions(db, { offset: -1 })).toThrow('offset must be a non-negative integer');
  });
});
