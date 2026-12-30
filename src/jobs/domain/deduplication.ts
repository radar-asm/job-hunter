import type { DeduplicationResult, NormalizedJob } from './job.js';

interface KeptEntry {
  job: NormalizedJob;
  sources: Set<string>;
}

function mergeJob(current: NormalizedJob, candidate: NormalizedJob): void {
  if ((candidate.description ?? '').length > (current.description ?? '').length) {
    current.description = candidate.description;
  }
  current.requirements = [...new Set([...(current.requirements ?? []), ...(candidate.requirements ?? [])])];
  current.sources = [...new Set([...current.sources, ...candidate.sources])];
  current.lastSeenAt = candidate.lastSeenAt > current.lastSeenAt ? candidate.lastSeenAt : current.lastSeenAt;
}

export function deduplicateJobs(input: NormalizedJob[]): DeduplicationResult {
  const byFingerprint = new Map<string, KeptEntry>();
  const byFallback = new Map<string, KeptEntry>();
  const duplicates: DeduplicationResult['duplicates'] = [];

  for (const candidate of input) {
    const exact = byFingerprint.get(candidate.fingerprint);
    const fallback = byFallback.get(candidate.fallbackFingerprint);
    const crossSourceMatch = fallback && !fallback.sources.has(candidate.source) ? fallback : undefined;
    const matched = exact ?? crossSourceMatch;

    if (matched) {
      mergeJob(matched.job, candidate);
      matched.sources.add(candidate.source);
      byFingerprint.set(candidate.fingerprint, matched);
      duplicates.push({
        duplicate: candidate,
        keptFingerprint: matched.job.fingerprint,
        reason: 'same_fingerprint',
      });
      continue;
    }

    const entry: KeptEntry = {
      job: { ...candidate, sources: [...new Set(candidate.sources)] },
      sources: new Set(candidate.sources),
    };
    byFingerprint.set(candidate.fingerprint, entry);
    if (!byFallback.has(candidate.fallbackFingerprint)) {
      byFallback.set(candidate.fallbackFingerprint, entry);
    }
  }

  return {
    jobs: [...new Set(byFingerprint.values())].map((entry) => entry.job),
    duplicates,
  };
}
