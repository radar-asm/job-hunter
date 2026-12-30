import { describe, expect, it, vi } from 'vitest';
import { createRemotiveSource, createRemoteOkSource } from '../../src/jobs/discovery/sources/remote-json.js';

describe('remote JSON job sources', () => {
  it('maps Remotive records into the shared job input contract', async () => {
    const fetcher = vi.fn(async (url: string) => {
      expect(url).toContain('search=typescript');
      return new Response(JSON.stringify({
        jobs: [{
          id: 42,
          title: 'TypeScript Engineer',
          company_name: 'Acme',
          candidate_required_location: 'Worldwide',
          job_type: 'full_time',
          publication_date: '2026-12-29',
          url: 'https://remotive.com/remote-jobs/42',
          description: '<p>Build APIs</p>',
          tags: ['TypeScript', 'Node.js'],
        }],
      }), { status: 200 });
    });

    const jobs = await createRemotiveSource(fetcher).search('typescript');

    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      source: 'remotive',
      externalId: '42',
      title: 'TypeScript Engineer',
      company: 'Acme',
      location: 'Worldwide',
      requirements: ['TypeScript', 'Node.js'],
    });
  });

  it('maps Remote OK records and filters by every query term', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify([
      { legal: 'Remote OK API' },
      {
        id: 99,
        position: 'Backend Engineer',
        company: 'Example',
        location: 'Remote',
        url: 'https://remoteok.com/remote-jobs/99',
        description: 'TypeScript and Node.js services',
        tags: ['typescript', 'node'],
        date: '2026-12-30',
      },
      {
        id: 100,
        position: 'Designer',
        company: 'Studio',
        location: 'Remote',
        url: 'https://remoteok.com/remote-jobs/100',
        description: 'Visual design',
        tags: ['figma'],
      },
    ]), { status: 200 }));

    const jobs = await createRemoteOkSource(fetcher).search('typescript node');

    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      source: 'remoteok',
      externalId: '99',
      title: 'Backend Engineer',
      company: 'Example',
    });
  });

  it('fails explicitly when a source responds with a non-success status', async () => {
    const source = createRemotiveSource(async () => new Response('', { status: 503 }));
    await expect(source.search('developer')).rejects.toThrow('Remotive returned HTTP 503');
  });
});
