#!/usr/bin/env node
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { ensureActionSchema } from '../actions/repository.js';
import { sendTrackedEmail } from './tracked-service.js';

function option(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function required(args: string[], name: string): string {
  const value = option(args, name);
  if (!value) throw new Error(`Missing required option: ${name}`);
  return value;
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  if (command !== 'send') {
    console.log(`Job Hunter email

Usage:
  npm run email -- send --to <email> --company <name> --role <title> --subject <subject> --body <body> [--job-url <url>] [--company-key <domain>]
`);
    return;
  }

  const databasePath = resolve(
    process.env.JOB_HUNTER_DB || process.env.JOBSEEKER_DB || 'job-hunter.db',
  );
  const db = new DatabaseSync(databasePath);
  try {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    ensureActionSchema(db);
    const result = await sendTrackedEmail(db, {
      to: required(args, '--to'),
      company: required(args, '--company'),
      companyKey: option(args, '--company-key'),
      role: required(args, '--role'),
      subject: required(args, '--subject'),
      body: required(args, '--body'),
      jobUrl: option(args, '--job-url'),
      html: args.includes('--html'),
    });
    console.log(JSON.stringify({
      sent: true,
      messageId: result.messageId,
      to: result.to,
      company: required(args, '--company'),
      role: required(args, '--role'),
      databasePath,
    }, null, 2));
  } finally {
    db.close();
  }
}

main().catch((error: unknown) => {
  console.error(`[email] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
