import type { JobInput } from '../../domain/job.js';
import type { JobSourceAdapter } from '../source.js';

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

interface RemotiveJob {
  id?: number | string;
  title?: string;
  company_name?: string;
  candidate_required_location?: string;
  job_type?: string;
  publication_date?: string;
  url?: string;
  description?: string;
  tags?: string[];
}

interface RemoteOkJob {
  id?: number | string;
  position?: string;
  company?: string;
  location?: string;
  url?: string;
  apply_url?: string;
  date?: string;
  description?: string;
  tags?: string[];
  type?: string;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createRemotiveSource(fetcher: FetchLike = fetch): JobSourceAdapter {
  return {
    name: 'remotive',
    async search(query) {
      const url = new URL('https://remotive.com/api/remote-jobs');
      url.searchParams.set('category', 'software-dev');
      if (query.trim()) url.searchParams.set('search', query.trim());
      const response = await fetcher(url.toString(), { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`Remotive returned HTTP ${response.status}`);
      const payload: unknown = await response.json();
      const jobs = isRecord(payload) && Array.isArray(payload.jobs) ? payload.jobs : [];
      return jobs.flatMap((entry): JobInput[] => {
        if (!isRecord(entry)) return [];
        const job = entry as RemotiveJob;
        const title = asText(job.title);
        const company = asText(job.company_name);
        const url = asText(job.url);
        if (!title || !company || !url) return [];
        return [{
          source: 'remotive',
          externalId: job.id == null ? null : String(job.id),
          url,
          title,
          company,
          location: asText(job.candidate_required_location),
          workMode: 'remote',
          employmentType: asText(job.job_type),
          publishedAt: asText(job.publication_date) || null,
          description: asText(job.description),
          requirements: Array.isArray(job.tags) ? job.tags.filter((tag): tag is string => typeof tag === 'string') : [],
          raw: entry,
        }];
      });
    },
  };
}

export function createRemoteOkSource(fetcher: FetchLike = fetch): JobSourceAdapter {
  return {
    name: 'remoteok',
    async search(query) {
      const response = await fetcher('https://remoteok.com/api', {
        headers: { 'User-Agent': 'job-hunter-local/1.0' },
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`Remote OK returned HTTP ${response.status}`);
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) return [];
      const normalizedQuery = query.trim().toLocaleLowerCase();
      return payload.flatMap((entry): JobInput[] => {
        if (!isRecord(entry)) return [];
        const job = entry as RemoteOkJob;
        const title = asText(job.position);
        const company = asText(job.company);
        const url = asText(job.url) || asText(job.apply_url);
        if (!title || !company || !url) return [];
        const searchable = `${title} ${company} ${asText(job.location)} ${asText(job.description)} ${Array.isArray(job.tags) ? job.tags.join(' ') : ''}`.toLocaleLowerCase();
        if (normalizedQuery && !normalizedQuery.split(/\s+/).every((term) => searchable.includes(term))) return [];
        return [{
          source: 'remoteok',
          externalId: job.id == null ? null : String(job.id),
          url,
          title,
          company,
          location: asText(job.location),
          workMode: 'remote',
          employmentType: asText(job.type) || null,
          publishedAt: asText(job.date) || null,
          description: asText(job.description),
          requirements: Array.isArray(job.tags) ? job.tags.filter((tag): tag is string => typeof tag === 'string') : [],
          raw: entry,
        }];
      });
    },
  };
}
