import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ensureActionSchema,
  reserveAction,
  recordAction,
  type ActionDecision,
  type ActionInput,
} from '../../src/actions/repository.js';

function assertAllowed(
  decision: ActionDecision,
): asserts decision is Extract<ActionDecision, { allowed: true }> {
  expect(decision.allowed).toBe(true);
  if (!decision.allowed) throw new Error(`Expected allowed, got ${decision.reason}`);
}

function assertBlocked(
  decision: ActionDecision,
): asserts decision is Extract<ActionDecision, { allowed: false }> {
  expect(decision.allowed).toBe(false);
  if (decision.allowed) throw new Error(`Expected blocked, got actionId=${decision.actionId}`);
}

describe('actions repository anti-spam policy', () => {
  let db: DatabaseSync;
  const now = new Date('2026-12-30T12:00:00.000Z');

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    ensureActionSchema(db);
  });

  afterEach(() => db.close());

  function reserve(overrides: Partial<ActionInput> = {}) {
    return reserveAction(
      db,
      {
        channel: 'easy_apply',
        targetType: 'job_url',
        targetKey: 'job:abc123',
        companyKey: 'globant.com',
        role: 'Backend Developer',
        ...overrides,
      },
      { now },
    );
  }

  it('reserves a new action as pending', () => {
    const result = reserve();
    assertAllowed(result);

    expect(result.actionId).toBeGreaterThan(0);
    expect(db.prepare('SELECT status FROM actions WHERE id = ?').get(result.actionId)).toEqual({
      status: 'pending',
    });
  });

  it('blocks the same job target for 30 days across channels', () => {
    const first = reserve();
    assertAllowed(first);
    recordAction(db, first.actionId, 'submitted');

    const duplicate = reserve({ channel: 'external_form' });

    expect(duplicate).toEqual({
      allowed: false,
      reason: 'job_cooldown',
    });
  });

  it('allows the same job target after 30 days', () => {
    const first = reserve();
    assertAllowed(first);
    recordAction(db, first.actionId, 'submitted');

    const nextMonth = reserveAction(
      db,
      {
        channel: 'external_form',
        targetType: 'job_url',
        targetKey: 'job:abc123',
        companyKey: 'globant.com',
        role: 'Backend Developer',
      },
      { now: new Date('2027-01-30T12:00:01.000Z') },
    );

    expect(nextMonth.allowed).toBe(true);
  });

  it('blocks the same recruiter email for 30 days', () => {
    const first = reserve({
      channel: 'email',
      targetType: 'recipient_email',
      targetKey: 'recruiter@globant.com',
      recipientEmail: 'Recruiter@Globant.com',
    });
    assertAllowed(first);
    recordAction(db, first.actionId, 'sent');

    const duplicate = reserve({
      channel: 'email',
      targetType: 'recipient_email',
      targetKey: 'recruiter@globant.com',
      recipientEmail: 'recruiter@globant.com',
      role: 'Frontend Developer',
    });

    expect(duplicate).toEqual({
      allowed: false,
      reason: 'recruiter_cooldown',
    });
  });

  it('limits a company to one non-failed action per UTC day', () => {
    const first = reserve();
    assertAllowed(first);
    recordAction(db, first.actionId, 'submitted');

    const second = reserve({
      targetKey: 'job:another-job',
      role: 'Frontend Developer',
    });

    expect(second).toEqual({
      allowed: false,
      reason: 'company_daily_limit',
    });
  });

  it('allows another company action on the next UTC day', () => {
    const first = reserve();
    assertAllowed(first);
    recordAction(db, first.actionId, 'submitted');

    const nextDay = reserveAction(
      db,
      {
        channel: 'external_form',
        targetType: 'job_url',
        targetKey: 'job:next-day',
        companyKey: 'globant.com',
        role: 'Frontend Developer',
      },
      { now: new Date('2026-12-31T00:00:00.000Z') },
    );

    expect(nextDay.allowed).toBe(true);
  });

  it('does not activate cooldown for failed actions', () => {
    const first = reserve();
    assertAllowed(first);
    recordAction(db, first.actionId, 'failed');

    expect(reserve({ targetKey: 'job:another-job' }).allowed).toBe(true);
  });

  it('keeps pending and unknown actions blocked', () => {
    const first = reserve();
    assertAllowed(first);
    const second = reserve({ targetKey: 'job:another-job' });
    assertBlocked(second);

    expect(second.reason).toBe('company_daily_limit');

    recordAction(db, first.actionId, 'unknown');
    const sameTarget = reserve();
    assertBlocked(sameTarget);
    expect(sameTarget.reason).toBe('job_cooldown');
  });

  it('persists email content and evidence on the action row', () => {
    const result = reserve({
      channel: 'email',
      targetType: 'recipient_email',
      targetKey: 'recruiter@globant.com',
      recipientEmail: 'recruiter@globant.com',
      subject: 'Backend Developer application',
      body: '<p>My application</p>',
    });
    assertAllowed(result);
    recordAction(db, result.actionId, 'sent', 'smtp-message-123');

    expect(
      db
        .prepare('SELECT recipient_email, subject, body, evidence, status FROM actions WHERE id = ?')
        .get(result.actionId),
    ).toEqual({
      recipient_email: 'recruiter@globant.com',
      subject: 'Backend Developer application',
      body: '<p>My application</p>',
      evidence: 'smtp-message-123',
      status: 'sent',
    });
  });
});
