#!/usr/bin/env node
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { discoverJobs } from './discovery/discover-jobs.js';
import { createRemotiveSource, createRemoteOkSource } from './discovery/sources/remote-json.js';
import { ensureJobSchema } from './repositories/jobs.repository.js';

function usage(): void {
  console.log(`Job Hunter jobs CLI

Usage:
  npm run jobs -- discover "<search terms>"

Options:
  --source remotive|remoteok|all   Sources to query (default: all)
  --json                          Print machine-readable result
  --help                          Show this help
`);
}

function option(args: string[], name: string, fallback: string): string {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    usage();
    return;
  }
  if (command !== 'discover') {
    throw new Error(`Unknown jobs command: ${command}`);
  }

  const jsonOutput = args.includes('--json');
  const sourceName = option(args, '--source', 'all');
  const query = args.filter((arg, index) =>
    !arg.startsWith('--') && args[index - 1] !== '--source'
  ).join(' ').trim();

  if (!query) throw new Error('A search query is required');
  if (!['all', 'remotive', 'remoteok'].includes(sourceName)) {
    throw new Error(`Unsupported source: ${sourceName}`);
  }

  const adapters = [
    ...(sourceName === 'all' || sourceName === 'remotive' ? [createRemotiveSource()] : []),
    ...(sourceName === 'all' || sourceName === 'remoteok' ? [createRemoteOkSource()] : []),
  ];

  const databasePath = resolve(process.env.JOB_HUNTER_DB || process.env.JOBSEEKER_DB || 'job-hunter.db');
  const db = new DatabaseSync(databasePath);
  try {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    ensureJobSchema(db);
    const result = await discoverJobs(db, adapters, query);
    if (jsonOutput) {
      console.log(JSON.stringify({ query, databasePath, ...result }, null, 2));
    } else {
      console.log(`Discovery complete for: ${query}`);
      console.log(`Found: ${result.discovered}, unique: ${result.unique}, inserted: ${result.inserted}, updated: ${result.updated}, duplicates: ${result.duplicates}`);
      for (const failure of result.failures) console.error(`Source ${failure.source}: ${failure.message}`);
      console.log(`Database: ${databasePath}`);
    }
    if (result.inserted + result.updated === 0 && result.failures.length === adapters.length) {
      process.exitCode = 1;
    }
  } finally {
    db.close();
  }
}

main().catch((error: unknown) => {
  console.error(`[jobs] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
