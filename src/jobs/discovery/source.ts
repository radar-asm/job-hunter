import type { JobInput } from '../domain/job.js';

export interface JobSourceAdapter {
  readonly name: string;
  search(query: string): Promise<JobInput[]>;
}
