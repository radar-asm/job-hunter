#!/usr/bin/env node
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { getAction, getDatabaseSummary, getJob, listActions, listJobs } from './queries.js';

function usage(): void {
  console.log(`Job Hunter database (read-only)

Usage:
  npm run db -- summary
  npm run db -- jobs list [--query <text>] [--source <source>] [--limit <n>] [--offset <n>]
  npm run db -- jobs search <text> [--source <source>] [--limit <n>] [--offset <n>]
  npm run db -- jobs show <id>
  npm run db -- actions list [--channel <channel>] [--status <status>] [--company <text>] [--limit <n>] [--offset <n>]
  npm run db -- actions show <id> [--include-content]

The command never creates or modifies database tables. Action email content is hidden unless --include-content is explicitly supplied.
`);
}

function option(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function numberOption(args: string[], name: string, fallback: number): number {
  const value = option(args, name);
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) throw new Error(`${name} must be an integer`);
  return parsed;
}

function positional(args: string[]): string[] {
  const result: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index]?.startsWith('--')) {
      index += 1;
    } else {
      result.push(args[index] as string);
    }
  }
  return result;
}

function output(data: unknown): void {
  console.log(JSON.stringify(data, null, 2));
}

function main(): void {
  const [area, command, ...args] = process.argv.slice(2);
  if (!area || area === '--help' || area === '-h') {
    usage();
    return;
  }

  const databasePath = resolve(process.env.JOB_HUNTER_DB || process.env.JOBSEEKER_DB || 'job-hunter.db');
  let db: DatabaseSync;
  try {
    db = new DatabaseSync(databasePath, { readOnly: true });
  } catch (error) {
    throw new Error(`Cannot open database in read-only mode at ${databasePath}: ${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    if (area === 'summary' && !command) {
      output({ databasePath, ...getDatabaseSummary(db) });
      return;
    }

    const pagination = {
      limit: numberOption(args, '--limit', 20),
      offset: numberOption(args, '--offset', 0),
    };

    if (area === 'jobs' && command === 'list') {
      output({
        databasePath,
        items: listJobs(db, {
          ...pagination,
          query: option(args, '--query'),
          source: option(args, '--source'),
        }),
      });
      return;
    }

    if (area === 'jobs' && command === 'search') {
      const query = positional(args).join(' ').trim();
      if (!query) throw new Error('A search query is required');
      output({
        databasePath,
        query,
        items: listJobs(db, { ...pagination, query, source: option(args, '--source') }),
      });
      return;
    }

    if (area === 'jobs' && command === 'show') {
      const id = Number(args[0]);
      if (!Number.isInteger(id) || id <= 0) throw new Error('A valid job ID is required');
      const job = getJob(db, id);
      if (!job) throw new Error(`Job not found: ${id}`);
      output({ databasePath, job });
      return;
    }

    if (area === 'actions' && command === 'list') {
      output({
        databasePath,
        items: listActions(db, {
          ...pagination,
          channel: option(args, '--channel'),
          status: option(args, '--status'),
          company: option(args, '--company'),
        }),
      });
      return;
    }

    if (area === 'actions' && command === 'show') {
      const id = Number(args[0]);
      if (!Number.isInteger(id) || id <= 0) throw new Error('A valid action ID is required');
      const action = getAction(db, id, args.includes('--include-content'));
      if (!action) throw new Error(`Action not found: ${id}`);
      output({ databasePath, action });
      return;
    }

    throw new Error(`Unknown database command: ${[area, command].filter(Boolean).join(' ')}`);
  } finally {
    db.close();
  }
}

try {
  main();
} catch (error) {
  console.error(`[db] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
