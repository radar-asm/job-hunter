import fs from 'node:fs';
import type { BrowserRuntime } from '../runtime.js';
import { resolveDownloadPath } from '../security.js';

export function runDownload(
  rt: BrowserRuntime,
  tab: string | null,
  timeoutMs: string,
  selector: string | undefined,
  requestedDest: string | undefined,
): void {
  if (!/^\d+$/.test(timeoutMs)) rt.fail('download --timeout must be milliseconds');
  if (!selector || !requestedDest) {
    rt.fail('download requires: <selector> <path> [--timeout <ms>] [--tab <name>]');
  }
  if (tab) rt.ab(['tab', tab]);
  const dest = resolveDownloadPath(requestedDest, rt.paths, rt.fail);
  const commands = JSON.stringify([
    ['click', selector],
    ['wait', '--download', dest, '--timeout', timeoutMs],
  ]);
  if (!rt.ab(['batch', '--bail'], { input: commands })) process.exit(1);
  const stat = fs.existsSync(dest) ? fs.statSync(dest) : null;
  if (!stat || stat.size === 0) {
    rt.fail(`download did not produce a non-empty file: ${dest}`);
  }
  console.log(`[browser] downloaded ${dest} (${stat.size} bytes)`);
}
