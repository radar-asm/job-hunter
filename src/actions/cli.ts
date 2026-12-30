#!/usr/bin/env node
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import {
  createJobTargetKey,
  ensureActionSchema,
  recordAction,
  reserveAction,
  type ActionChannel,
  type ActionInput,
  type ActionStatus,
  type ActionTargetType,
} from './repository.js';

function usage(): void {
  console.log(`Job Hunter actions

Usage:
  npm run actions -- can-contact --channel <easy_apply|email|external_form> --target-type <job_url|recipient_email> --target-key <value> [options]
  npm run actions -- record-action <id> --status <sent|submitted|failed|unknown> [--evidence <value>]

can-contact atomically checks policy and reserves the action as pending when allowed.
Options: --company-key <domain-or-name> --role <title> --recipient-email <email> --subject <subject> --body <body> --job-url <url>
`);
}

function readOption(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function requiredOption(args: string[], name: string): string {
  const value = readOption(args, name);
  if (!value) throw new Error(`Missing required option: ${name}`);
  return value;
}

function main(): void {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    usage();
    return;
  }

  const databasePath = resolve(
    process.env.JOB_HUNTER_DB || process.env.JOBSEEKER_DB || 'job-hunter.db',
  );
  const db = new DatabaseSync(databasePath);

  try {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    ensureActionSchema(db);

    if (command === 'can-contact') {
      const targetType = requiredOption(args, '--target-type') as ActionTargetType;
      const jobUrl = readOption(args, '--job-url');
      const targetKey = jobUrl
        ? createJobTargetKey(jobUrl)
        : requiredOption(args, '--target-key');
      const input: ActionInput = {
        channel: requiredOption(args, '--channel') as ActionChannel,
        targetType,
        targetKey,
        companyKey: readOption(args, '--company-key'),
        role: readOption(args, '--role'),
        recipientEmail: readOption(args, '--recipient-email'),
        subject: readOption(args, '--subject'),
        body: readOption(args, '--body'),
      };
      const result = reserveAction(db, input);
      console.log(JSON.stringify({ ...result, databasePath }, null, 2));
      if (!result.allowed) process.exitCode = 2;
      return;
    }

    if (command === 'record-action') {
      const actionId = Number(args[0]);
      if (!Number.isInteger(actionId) || actionId <= 0) {
        throw new Error('A valid action ID is required');
      }
      const status = requiredOption(args, '--status') as ActionStatus;
      recordAction(db, actionId, status, readOption(args, '--evidence'));
      console.log(JSON.stringify({ recorded: true, actionId, status }, null, 2));
      return;
    }

    throw new Error(`Unknown actions command: ${command}`);
  } finally {
    db.close();
  }
}

main();
