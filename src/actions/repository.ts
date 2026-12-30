import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { canonicalizeJobUrl, normalizeCompany } from '../jobs/domain/normalization.js';

export type ActionChannel = 'easy_apply' | 'email' | 'external_form';
export type ActionTargetType = 'job_url' | 'recipient_email';
export type ActionStatus = 'pending' | 'sent' | 'submitted' | 'failed' | 'unknown';

export interface ActionInput {
  channel: ActionChannel;
  targetType: ActionTargetType;
  targetKey: string;
  companyKey?: string | null;
  role?: string | null;
  recipientEmail?: string | null;
  subject?: string | null;
  body?: string | null;
}

export interface ActionPolicyOptions {
  now?: Date;
  jobCooldownDays?: number;
  recruiterCooldownDays?: number;
}

export type ActionBlockReason = 'job_cooldown' | 'recruiter_cooldown' | 'company_daily_limit';

export type ActionDecision =
  | { allowed: true; actionId: number }
  | { allowed: false; reason: ActionBlockReason };

export function ensureActionSchema(db: DatabaseSync): void {
  // The legacy applications table is superseded by this cross-channel ledger.
  db.exec('DROP TABLE IF EXISTS applications');
  db.exec(`
    CREATE TABLE IF NOT EXISTS actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL CHECK (channel IN ('easy_apply', 'email', 'external_form')),
      target_type TEXT NOT NULL CHECK (target_type IN ('job_url', 'recipient_email')),
      target_key TEXT NOT NULL,
      company_key TEXT,
      role TEXT,
      recipient_email TEXT,
      subject TEXT,
      body TEXT,
      status TEXT NOT NULL CHECK (
        status IN ('pending', 'sent', 'submitted', 'failed', 'unknown')
      ),
      evidence TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_actions_target_created
      ON actions(target_type, target_key, created_at);
    CREATE INDEX IF NOT EXISTS idx_actions_recipient_created
      ON actions(recipient_email, created_at);
    CREATE INDEX IF NOT EXISTS idx_actions_company_created
      ON actions(company_key, created_at);
  `);
}

export function normalizeCompanyKey(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) throw new Error('Company key is required');

  let hostname = trimmed;
  if (trimmed.includes('://')) {
    try {
      hostname = new URL(trimmed).hostname;
    } catch {
      throw new Error(`Invalid company domain: ${value}`);
    }
  } else {
    hostname = trimmed.split('/')[0] ?? trimmed;
  }

  hostname = hostname.replace(/^www\./, '').replace(/\.$/, '');
  if (hostname.includes('.')) return hostname;
  const normalized = normalizeCompany(hostname);
  if (!normalized) throw new Error('Company key must contain searchable characters');
  return normalized;
}

export function normalizeRecipientEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`Invalid recipient email: ${value}`);
  }
  return email;
}

export function createJobTargetKey(url: string): string {
  const canonicalUrl = canonicalizeJobUrl(url);
  return `sha256:${createHash('sha256').update(canonicalUrl).digest('hex')}`;
}

function normalizedInput(input: ActionInput): ActionInput {
  const targetKey = input.targetType === 'recipient_email'
    ? normalizeRecipientEmail(input.targetKey)
    : input.targetKey.trim();
  if (!targetKey) throw new Error('Action target key is required');

  return {
    ...input,
    targetKey,
    companyKey: input.companyKey ? normalizeCompanyKey(input.companyKey) : null,
    recipientEmail: input.recipientEmail ? normalizeRecipientEmail(input.recipientEmail) : null,
    role: input.role?.trim() || null,
    subject: input.subject ?? null,
    body: input.body ?? null,
  };
}

function findBlockReason(
  db: DatabaseSync,
  input: ActionInput,
  options: ActionPolicyOptions,
): ActionBlockReason | null {
  const now = options.now ?? new Date();
  const jobCutoff = new Date(now.getTime() - (options.jobCooldownDays ?? 30) * 86_400_000).toISOString();
  const recruiterCutoff = new Date(now.getTime() - (options.recruiterCooldownDays ?? 30) * 86_400_000).toISOString();

  if (input.targetType === 'job_url') {
    const duplicate = db.prepare(`
      SELECT 1 FROM actions
      WHERE target_type = 'job_url' AND target_key = ?
        AND status IN ('pending', 'sent', 'submitted', 'unknown')
        AND created_at >= ?
      LIMIT 1
    `).get(input.targetKey, jobCutoff);
    if (duplicate) return 'job_cooldown';
  }

  const recipientEmail = input.recipientEmail ??
    (input.targetType === 'recipient_email' ? input.targetKey : null);
  if (recipientEmail) {
    const duplicateRecipient = db.prepare(`
      SELECT 1 FROM actions
      WHERE (recipient_email = ? OR (target_type = 'recipient_email' AND target_key = ?))
        AND status IN ('pending', 'sent', 'submitted', 'unknown')
        AND created_at >= ?
      LIMIT 1
    `).get(recipientEmail, recipientEmail, recruiterCutoff);
    if (duplicateRecipient) return 'recruiter_cooldown';
  }

  if (input.companyKey) {
    const utcDayStart = `${now.toISOString().slice(0, 10)}T00:00:00.000Z`;
    const companyAction = db.prepare(`
      SELECT 1 FROM actions
      WHERE company_key = ?
        AND status IN ('pending', 'sent', 'submitted', 'unknown')
        AND created_at >= ?
      LIMIT 1
    `).get(input.companyKey, utcDayStart);
    if (companyAction) return 'company_daily_limit';
  }

  return null;
}

export function reserveAction(
  db: DatabaseSync,
  rawInput: ActionInput,
  options: ActionPolicyOptions = {},
): ActionDecision {
  const input = normalizedInput(rawInput);
  const now = options.now ?? new Date();
  db.exec('BEGIN IMMEDIATE');
  try {
    const reason = findBlockReason(db, input, options);
    if (reason) {
      db.exec('COMMIT');
      return { allowed: false, reason };
    }

    const result = db.prepare(`
      INSERT INTO actions (
        channel, target_type, target_key, company_key, role,
        recipient_email, subject, body, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `).run(
      input.channel,
      input.targetType,
      input.targetKey,
      input.companyKey ?? null,
      input.role ?? null,
      input.recipientEmail ?? (input.targetType === 'recipient_email' ? input.targetKey : null),
      input.subject ?? null,
      input.body ?? null,
      now.toISOString(),
    );
    db.exec('COMMIT');
    return { allowed: true, actionId: Number(result.lastInsertRowid) };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function recordAction(
  db: DatabaseSync,
  actionId: number,
  status: ActionStatus,
  evidence?: string | null,
): void {
  const result = db.prepare(`
    UPDATE actions SET status = ?, evidence = ?
    WHERE id = ?
  `).run(status, evidence ?? null, actionId);
  if (Number(result.changes) !== 1) {
    throw new Error(`Action not found: ${actionId}`);
  }
}
