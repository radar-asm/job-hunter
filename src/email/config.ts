import fs from 'node:fs';
import path from 'node:path';

export const REPO_ROOT = path.resolve(__dirname, '../..');
export const ENV_PATH = path.join(REPO_ROOT, '.env');
export const DEFAULT_CV_PATH = path.join(REPO_ROOT, 'src', 'candidate', 'CV.pdf');
export const SIGNATURE_PATH = path.join(__dirname, 'templates', 'signature.html');

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  blockedEmails: Set<string>;
}

function parseBool(val: string | undefined, fallback: boolean): boolean {
  if (val === undefined) return fallback;
  return val.trim().toLowerCase() === 'true';
}

export function loadEnv(envPath: string = ENV_PATH): Record<string, string> {
  const env: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return env;

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

export function getSmtpConfig(env: Record<string, string> = loadEnv()): SmtpConfig {
  const host = env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(env.SMTP_PORT || 465);
  const secure = parseBool(env.SMTP_SECURE, port === 465);
  const user = env.SMTP_USER || '';
  const pass = (env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!user || !pass) {
    throw new Error('Missing SMTP_USER or SMTP_PASS in .env');
  }

  const selfAliases = (env.SELF_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return {
    host,
    port,
    secure,
    user,
    pass,
    blockedEmails: new Set([user.toLowerCase(), ...selfAliases]),
  };
}
