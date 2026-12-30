import fs from 'node:fs';
import path from 'node:path';
import type { BrowserPaths } from './config.js';

interface LocalState {
  performance_tuning?: {
    high_efficiency_mode?: {
      state?: number;
    };
  };
}

export function seedMemorySaver(paths: BrowserPaths): void {
  const lsPath = path.join(paths.profileDir, 'Local State');
  let data: LocalState = {};
  try {
    data = JSON.parse(fs.readFileSync(lsPath, 'utf8')) as LocalState;
  } catch {
    data = {};
  }

  data.performance_tuning ??= {};
  data.performance_tuning.high_efficiency_mode ??= {};
  const hem = data.performance_tuning.high_efficiency_mode;
  if (hem.state === 2) return;
  hem.state = 2;

  try {
    fs.mkdirSync(paths.profileDir, { recursive: true });
    fs.writeFileSync(lsPath, JSON.stringify(data));
    if (paths.debug) {
      console.error('[browser:debug] seeded memory saver (high_efficiency_mode.state=2)');
    }
  } catch (err) {
    if (paths.debug) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[browser:debug] seedMemorySaver failed: ${msg}`);
    }
  }
}
