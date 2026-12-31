import type { DatabaseSync } from 'node:sqlite';

export interface PageOptions {
  limit?: number;
  offset?: number;
}

export interface JobFilters extends PageOptions {
  query?: string;
  source?: string;
}

export interface ActionFilters extends PageOptions {
  channel?: string;
  status?: string;
  company?: string;
}

function page(options: PageOptions): { limit: number; offset: number } {
  const limit = options.limit ?? 20;
  const offset = options.offset ?? 0;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('limit must be an integer between 1 and 100');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('offset must be a non-negative integer');
  }
  return { limit, offset };
}

function hasTable(db: DatabaseSync, table: string): boolean {
  return Boolean(db.prepare(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
  ).get(table));
}

export function listJobs(db: DatabaseSync, filters: JobFilters = {}): unknown[] {
  if (!hasTable(db, 'jobs')) return [];
  const { limit, offset } = page(filters);
  const clauses: string[] = [];
  const values: (string | number)[] = [];

  if (filters.query?.trim()) {
    const query = `%${filters.query.trim()}%`;
    clauses.push('(title LIKE ? OR company LIKE ? OR description LIKE ? OR normalized_role LIKE ?)');
    values.push(query, query, query, query);
  }
  if (filters.source) {
    clauses.push('source = ?');
    values.push(filters.source);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT id, source, external_id, title, company, location, work_mode,
      employment_type, published_at, canonical_url, first_seen_at, last_seen_at
    FROM jobs ${where}
    ORDER BY last_seen_at DESC, id DESC
    LIMIT ? OFFSET ?
  `).all(...values, limit, offset);
}

export function getJob(db: DatabaseSync, id: number): unknown | undefined {
  if (!hasTable(db, 'jobs')) return undefined;
  return db.prepare(`
    SELECT id, source, external_id, source_url, canonical_url, title, company,
      location, work_mode, employment_type, published_at, description,
      requirements_json, sources_json, first_seen_at, last_seen_at, created_at, updated_at
    FROM jobs WHERE id = ?
  `).get(id);
}

export function listActions(db: DatabaseSync, filters: ActionFilters = {}): unknown[] {
  if (!hasTable(db, 'actions')) return [];
  const { limit, offset } = page(filters);
  const clauses: string[] = [];
  const values: (string | number)[] = [];

  if (filters.channel) {
    clauses.push('channel = ?');
    values.push(filters.channel);
  }
  if (filters.status) {
    clauses.push('status = ?');
    values.push(filters.status);
  }
  if (filters.company) {
    clauses.push('company_key LIKE ?');
    values.push(`%${filters.company.trim()}%`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT id, channel, target_type,
      CASE WHEN target_type = 'recipient_email' THEN '[redacted]' ELSE target_key END AS target_key,
      company_key, role, status, evidence, created_at
    FROM actions ${where}
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
  `).all(...values, limit, offset);
}

export function getAction(db: DatabaseSync, id: number, includeContent = false): unknown | undefined {
  if (!hasTable(db, 'actions')) return undefined;
  if (includeContent) {
    return db.prepare('SELECT * FROM actions WHERE id = ?').get(id);
  }
  return db.prepare(`
    SELECT id, channel, target_type,
      CASE WHEN target_type = 'recipient_email' THEN '[redacted]' ELSE target_key END AS target_key,
      company_key, role, status, evidence, created_at
    FROM actions WHERE id = ?
  `).get(id);
}

export function getDatabaseSummary(db: DatabaseSync): {
  jobs: number;
  actions: number;
  actionsByStatus: Record<string, number>;
  actionsByChannel: Record<string, number>;
} {
  const jobs = hasTable(db, 'jobs')
    ? Number((db.prepare('SELECT COUNT(*) AS count FROM jobs').get() as { count: number }).count)
    : 0;
  const actions = hasTable(db, 'actions')
    ? Number((db.prepare('SELECT COUNT(*) AS count FROM actions').get() as { count: number }).count)
    : 0;
  const actionsByStatus: Record<string, number> = {};
  const actionsByChannel: Record<string, number> = {};

  if (hasTable(db, 'actions')) {
    for (const row of db.prepare('SELECT status, COUNT(*) AS count FROM actions GROUP BY status').all() as Array<{status: string; count: number}>) {
      actionsByStatus[row.status] = Number(row.count);
    }
    for (const row of db.prepare('SELECT channel, COUNT(*) AS count FROM actions GROUP BY channel').all() as Array<{channel: string; count: number}>) {
      actionsByChannel[row.channel] = Number(row.count);
    }
  }
  return { jobs, actions, actionsByStatus, actionsByChannel };
}
