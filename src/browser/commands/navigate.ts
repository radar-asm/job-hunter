import { printGuide } from '../guides.js';
import type { BrowserRuntime } from '../runtime.js';
import { enforceCredentialBoundary } from '../security.js';

export function runGoto(
  rt: BrowserRuntime,
  tab: string | null,
  url: string | undefined,
): void {
  if (!url) rt.fail('goto requires a url');
  if (tab) rt.ab(['tab', tab]);
  if (!rt.ab(['navigate', url])) rt.fail('goto failed');
  printGuide(url, rt.paths);
}

export function runWaitDom(rt: BrowserRuntime, timeoutMs: string): void {
  if (!rt.ab(['wait', '--load', 'load', '--timeout', timeoutMs])) process.exit(1);
}

export function runExec(
  rt: BrowserRuntime,
  tab: string | null,
  sub: string[],
): void {
  const cmd = sub[0];
  if (!cmd) rt.fail('exec requires a command: browser exec <cmd> [args...]');
  if (tab) rt.ab(['tab', tab]);
  if (cmd === 'run-code') {
    rt.fail('run-code is not supported on agent-browser — use eval/batch');
  }
  enforceCredentialBoundary(sub, rt.paths, rt.fail);
  const real = cmd === 'goto' ? 'navigate' : cmd;
  if (!rt.ab([real, ...sub.slice(1)])) process.exit(1);
}
