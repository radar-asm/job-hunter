export interface JobInput {
  source: string;
  externalId?: string | null;
  url: string;
  title: string;
  company: string;
  location?: string | null;
  workMode?: string | null;
  employmentType?: string | null;
  publishedAt?: string | null;
  description?: string | null;
  requirements?: string[];
  raw?: unknown;
  firstSeenAt?: string;
  lastSeenAt?: string;
}

export interface NormalizedJob extends JobInput {
  externalId: string | null;
  canonicalUrl: string;
  normalizedCompany: string;
  normalizedRole: string;
  normalizedLocation: string;
  fingerprint: string;
  fallbackFingerprint: string;
  sources: string[];
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface JobDuplicate {
  duplicate: NormalizedJob;
  keptFingerprint: string;
  reason: 'same_fingerprint';
}

export interface DeduplicationResult {
  jobs: NormalizedJob[];
  duplicates: JobDuplicate[];
}
