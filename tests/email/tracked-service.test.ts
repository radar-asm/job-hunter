import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureActionSchema } from '../../src/actions/repository.js';
import { sendTrackedEmail } from '../../src/email/tracked-service.js';

describe('tracked email sending', () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    ensureActionSchema(db);
  });

  afterEach(() => db.close());

  const input = {
    to: 'recruiter@globant.com',
    subject: 'Backend Developer',
    body: 'I am applying for the Backend Developer role.',
    company: 'Globant',
    companyKey: 'globant.com',
    role: 'Backend Developer',
  };

  it('records a confirmed SMTP send with the exact rendered body', async () => {
    const send = vi.fn().mockResolvedValue({
      messageId: '<smtp-123>',
      to: input.to,
      attachmentsCount: 1,
      hasSignature: true,
      textBody: 'plain body',
      htmlBody: '<p>body</p><footer>signature</footer>',
    });

    const result = await sendTrackedEmail(db, input, send);

    expect(result.messageId).toBe('<smtp-123>');
    expect(db.prepare(
      'SELECT channel, company_key, role, recipient_email, subject, body, status, evidence FROM actions',
    ).get()).toEqual({
      channel: 'email',
      company_key: 'globant.com',
      role: 'Backend Developer',
      recipient_email: 'recruiter@globant.com',
      subject: 'Backend Developer',
      body: '<p>body</p><footer>signature</footer>',
      status: 'sent',
      evidence: '<smtp-123>',
    });
  });

  it('does not send to a recruiter already contacted within 30 days', async () => {
    const send = vi.fn().mockResolvedValue({
      messageId: '<smtp-123>',
      to: input.to,
      attachmentsCount: 1,
      hasSignature: false,
      textBody: input.body,
      htmlBody: '<p>body</p>',
    });

    await sendTrackedEmail(db, input, send);
    await expect(sendTrackedEmail(db, input, send)).rejects.toThrow('recruiter_cooldown');

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('records an indeterminate SMTP result as unknown', async () => {
    const send = vi.fn().mockRejectedValue(new Error('socket timeout'));

    await expect(sendTrackedEmail(db, input, send)).rejects.toThrow('socket timeout');

    expect(db.prepare('SELECT status FROM actions').get()).toEqual({ status: 'unknown' });
  });
});
