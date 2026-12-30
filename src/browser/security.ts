import fs from 'node:fs';
import path from 'node:path';
import type { BrowserPaths } from './config.js';

export type FailFn = (msg: string, code?: number) => never;

export function resolveDownloadPath(
  input: string | undefined,
  paths: BrowserPaths,
  fail: FailFn,
): string {
  if (!input) fail('download requires a destination path');
  const raw = path.isAbsolute(input)
    ? input
    : path.dirname(input) === '.'
      ? path.join(paths.repoRoot, 'downloads', input)
      : path.resolve(paths.repoRoot, input);
  const dest = path.resolve(raw);
  const root = path.resolve(paths.repoRoot) + path.sep;
  if (!dest.startsWith(root)) fail(`download destination must stay inside the repo: ${dest}`);
  if (fs.existsSync(dest)) fail(`download destination already exists: ${dest}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  return dest;
}

export function resolveProfileFilePath(
  input: string | undefined,
  label: string,
  paths: BrowserPaths,
  fail: FailFn,
): string {
  if (!input) fail(`${label} path is required`);
  const dest = path.resolve(paths.repoRoot, input);
  const profileRoot = path.resolve(paths.profileDir);
  if (!dest.startsWith(profileRoot + path.sep)) {
    fail(`${label} contain credentials and must stay inside .browser-profile/: ${dest}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  return dest;
}

export function resolveStatePath(
  input: string | undefined,
  paths: BrowserPaths,
  fail: FailFn,
): string {
  return resolveProfileFilePath(input, 'state files', paths, fail);
}

export function enforceCredentialBoundary(
  args: string[],
  paths: BrowserPaths,
  fail: FailFn,
): void {
  if (args[0] === 'cookies' && (!args[1] || args[1] === 'get')) {
    fail('cookie reads are blocked: cookies stay inside the browser credential boundary');
  }
  if (args[0] === 'storage') {
    const operation = args[2];
    if (operation !== 'set' && operation !== 'clear') {
      fail('storage reads are blocked: use in-page eval without returning credential values');
    }
  }
  if (args[0] === 'network' && args[1] === 'har' && args[2] === 'stop') {
    if (!args[3]) fail('network har stop requires a path inside .browser-profile/');
    args[3] = resolveProfileFilePath(args[3], 'HAR files', paths, fail);
  }
  if (args[0] === 'state' && (args[1] === 'save' || args[1] === 'load')) {
    if (!args[2]) fail(`state ${args[1]} requires a path inside .browser-profile/`);
    args[2] = resolveProfileFilePath(args[2], 'state files', paths, fail);
  }
}
