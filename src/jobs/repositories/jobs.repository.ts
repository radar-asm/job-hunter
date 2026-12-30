import type { DatabaseSync } from 'node:sqlite';
import type { NormalizedJob } from '../domain/job.js';
import { ensureActionSchema } from '../../actions/repository.js';

export interface UpsertJobResult {
  jobId: number;
  inserted: boolean;
}

export function ensureJobSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      external_id TEXT,
      source_url TEXT NOT NULL,
      canonical_url TEXT NOT NULL,
      fingerprint TEXT NOT NULL UNIQUE,
      fallback_fingerprint TEXT NOT NULL,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      normalized_company TEXT NOT NULL,
      normalized_role TEXT NOT NULL,
      normalized_location TEXT NOT NULL DEFAULT '',
      location TEXT,
      work_mode TEXT,
      employment_type TEXT,
      published_at TEXT,
      description TEXT NOT NULL DEFAULT '',
      requirements_json TEXT NOT NULL DEFAULT '[]',
      sources_json TEXT NOT NULL DEFAULT '[]',
      raw_json TEXT NOT NULL DEFAULT '{}',
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_normalized_company_role
      ON jobs(normalized_company, normalized_role);
    CREATE INDEX IF NOT EXISTS idx_jobs_last_seen
      ON jobs(last_seen_at);
  `);

  const jobColumns = db.prepare('PRAGMA table_info(jobs)').all() as Array<{ name: string }>;
  if (!jobColumns.some((column) => column.name === 'fallback_fingerprint')) {
    db.exec("ALTER TABLE jobs ADD COLUMN fallback_fingerprint TEXT NOT NULL DEFAULT ''");
    db.exec('UPDATE jobs SET fallback_fingerprint = fingerprint WHERE fallback_fingerprint = \'\'');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_jobs_fallback_fingerprint ON jobs(fallback_fingerprint)');

  ensureActionSchema(db);
}

export function upsertJob(db: DatabaseSync, job: NormalizedJob): UpsertJobResult {
  const existing = db.prepare(`
    SELECT id, sources_json, description, requirements_json
    FROM jobs
    WHERE fingerprint = ?
       OR (fallback_fingerprint = ? AND source <> ?)
    LIMIT 1
  `).get(job.fingerprint, job.fallbackFingerprint, job.source) as {
    id: number;
    sources_json: string;
    description: string;
    requirements_json: string;
  } | undefined;

  const now = new Date().toISOString();
  const sources = [...new Set([
    ...(existing ? JSON.parse(existing.sources_json) as string[] : []),
    ...(job.sources ?? [job.source]),
  ])];
  const description = (job.description ?? '').length > (existing?.description ?? '').length
    ? job.description ?? ''
    : existing?.description ?? '';
  const incomingRequirements = job.requirements ?? [];
  const previousRequirements = existing ? JSON.parse(existing.requirements_json) as string[] : [];
  const requirements = [...new Set([...previousRequirements, ...incomingRequirements])];
  const rawJson = JSON.stringify(job.raw ?? {});

  if (existing) {
    db.prepare(`
      UPDATE jobs SET
        last_seen_at = CASE WHEN ? > last_seen_at THEN ? ELSE last_seen_at END,
        description = ?,
        requirements_json = ?,
        sources_json = ?,
        raw_json = CASE WHEN ? <> '{}' THEN ? ELSE raw_json END,
        updated_at = ?
      WHERE id = ?
    `).run(
      job.lastSeenAt, job.lastSeenAt, description, JSON.stringify(requirements),
      JSON.stringify(sources), rawJson, rawJson, now, existing.id,
    );
    return { jobId: existing.id, inserted: false };
  }

  const result = db.prepare(`
    INSERT INTO jobs (
      source, external_id, source_url, canonical_url, fingerprint, fallback_fingerprint,
      title, company, normalized_company, normalized_role, normalized_location,
      location, work_mode, employment_type, published_at, description,
      requirements_json, sources_json, raw_json, first_seen_at, last_seen_at,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    job.source, job.externalId, job.url, job.canonicalUrl, job.fingerprint, job.fallbackFingerprint,
    job.title, job.company, job.normalizedCompany, job.normalizedRole, job.normalizedLocation,
    job.location ?? null, job.workMode ?? null, job.employmentType ?? null, job.publishedAt ?? null,
    description, JSON.stringify(requirements), JSON.stringify(sources), rawJson, job.firstSeenAt,
    job.lastSeenAt, now, now,
  );

  return { jobId: Number(result.lastInsertRowid), inserted: true };
}

