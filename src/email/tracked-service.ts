import type { DatabaseSync } from 'node:sqlite';
import {
  createJobTargetKey,
  recordAction,
  reserveAction,
  type ActionPolicyOptions,
} from '../actions/repository.js';
import {
  sendEmail,
  type SendEmailInput,
  type SendEmailResult,
} from './service.js';

export interface SendTrackedEmailInput extends SendEmailInput {
  company: string;
  companyKey?: string;
  role: string;
  jobUrl?: string;
}

export type EmailSender = (
  input: SendEmailInput,
) => Promise<SendEmailResult>;

export class ActionBlockedError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = 'ActionBlockedError';
  }
}

function isDefinitiveSmtpRejection(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('code' in error)) return false;
  return ['EAUTH', 'EENVELOPE', 'EMESSAGE', 'EINVALID'].includes(
    String((error as { code: unknown }).code),
  );
}

export async function sendTrackedEmail(
  db: DatabaseSync,
  input: SendTrackedEmailInput,
  sender: EmailSender = sendEmail,
  policy: ActionPolicyOptions = {},
): Promise<SendEmailResult> {
  if (!input.company.trim()) throw new Error('Company is required');
  if (!input.role.trim()) throw new Error('Job title is required');

  const targetType = input.jobUrl ? 'job_url' : 'recipient_email';
  const targetKey = input.jobUrl ? createJobTargetKey(input.jobUrl) : input.to;
  const reservation = reserveAction(db, {
    channel: 'email',
    targetType,
    targetKey,
    companyKey: input.companyKey ?? input.company,
    role: input.role,
    recipientEmail: input.to,
    subject: input.subject,
    body: input.body,
  }, policy);

  if (!reservation.allowed) throw new ActionBlockedError(reservation.reason);

  try {
    const result = await sender(input);
    recordAction(db, reservation.actionId, 'sent', result.messageId);
    db.prepare('UPDATE actions SET body = ? WHERE id = ?')
      .run(result.htmlBody, reservation.actionId);
    return result;
  } catch (error) {
    recordAction(
      db,
      reservation.actionId,
      isDefinitiveSmtpRejection(error) ? 'failed' : 'unknown',
      error instanceof Error ? error.message : String(error),
    );
    throw error;
  }
}
