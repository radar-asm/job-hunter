import { printGuide } from '../guides.js';
import type { BrowserRuntime } from '../runtime.js';
import { resolveStatePath } from '../security.js';

export function runOpen(
  rt: BrowserRuntime,
  url: string | undefined,
  flags: string[],
): void {
  const args = ['open'];
  if (flags.includes('--headed')) args.push('--headed');
  if (flags.includes('--headless')) args.push('--headed', 'false');
  if (!rt.ab(args)) rt.fail('open failed');
  if (url) {
    if (!rt.ab(['navigate', url])) rt.fail('navigate failed');
    printGuide(url, rt.paths);
  }
}

export function runClose(rt: BrowserRuntime): void {
  rt.stopRecordingQuietly();
  rt.ab(['close']);
}

export function runCloseAll(rt: BrowserRuntime): void {
  rt.stopRecordingQuietly();
  rt.ab(['close', '--all']);
}

export function runStatus(rt: BrowserRuntime): void {
  rt.ab(['session', 'list']);
}

export function runDoctor(rt: BrowserRuntime, args: string[]): void {
  rt.ab(['doctor', ...args]);
}

export function runSaveState(rt: BrowserRuntime, rawPath: string | undefined): void {
  const statePath = resolveStatePath(rawPath, rt.paths, rt.fail);
  if (!rt.ab(['state', 'save', statePath])) process.exit(1);
}

export function runLoadState(rt: BrowserRuntime, rawPath: string | undefined): void {
  const statePath = resolveStatePath(rawPath, rt.paths, rt.fail);
  if (!rt.ab(['state', 'load', statePath])) process.exit(1);
}
