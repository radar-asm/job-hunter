import { printGuide } from '../guides.js';
import type { BrowserRuntime } from '../runtime.js';

export function runTabNew(
  rt: BrowserRuntime,
  name: string | null,
  url: string | undefined,
): void {
  const args = ['tab', 'new'];
  if (name) args.push('--label', name);
  if (url) args.push(url);
  if (!rt.ab(args)) rt.fail('tab-new failed');
  if (url) printGuide(url, rt.paths);
}

export function runTabList(rt: BrowserRuntime): void {
  rt.ab(['tab']);
}

export function runTabClose(rt: BrowserRuntime, ref: string | undefined): void {
  if (!ref) rt.fail('tab-close requires a tab name or id');
  if (!rt.ab(['tab', 'close', ref])) process.exit(1);
}
