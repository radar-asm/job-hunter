import type { DatabaseSync } from 'node:sqlite';
import { deduplicateJobs } from '../domain/deduplication.js';
import { normalizeJob } from '../domain/normalization.js';
import type { NormalizedJob } from '../domain/job.js';
import type { JobSourceAdapter } from './source.js';
import { upsertJob } from '../repositories/jobs.repository.js';

export interface DiscoverySourceFailure {
  source: string;
  message: string;
}

export interface DiscoverJobsResult {
  discovered: number;
  unique: number;
  inserted: number;
  updated: number;
  duplicates: number;
  jobIds: number[];
  failures: DiscoverySourceFailure[];
}

export async function discoverJobs(
  db: DatabaseSync,
  adapters: JobSourceAdapter[],
  query: string,
): Promise<DiscoverJobsResult> {
  const settled = await Promise.allSettled(adapters.map(async (adapter) => ({
    source: adapter.name,
    jobs: await adapter.search(query),
  })));

  const candidates: NormalizedJob[] = [];
  const failures: DiscoverySourceFailure[] = [];

  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    if (result.status === 'rejected') {
      failures.push({
        source: adapters[index].name,
        message: result.reason instanceof Error ? result.reason.message : String(result.reason),
      });
      continue;
    }

    for (const candidate of result.value.jobs) {
      try {
        candidates.push(normalizeJob(candidate));
      } catch (error) {
        failures.push({
          source: result.value.source,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  const deduplicated = deduplicateJobs(candidates);
  const jobIds: number[] = [];
  let inserted = 0;
  let updated = 0;

  for (const job of deduplicated.jobs) {
    const result = upsertJob(db, job);
    jobIds.push(result.jobId);
    if (result.inserted) inserted += 1;
    else updated += 1;
  }

  return {
    discovered: candidates.length,
    unique: deduplicated.jobs.length,
    inserted,
    updated,
    duplicates: deduplicated.duplicates.length,
    jobIds,
    failures,
  };
}
