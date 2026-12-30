import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface BrowserPaths {
  repoRoot: string;
  profileDir: string;
  configPath: string;
  sitesDir: string;
  configTemplate: string;
  updateCachePath: string;
  debug: boolean;
  updateCheckIntervalMs: number;
}

export function createBrowserPaths(options?: {
  repoRoot?: string;
  skillDir?: string;
  sitesDir?: string;
}): BrowserPaths {
  const repoRoot = options?.repoRoot ?? process.cwd();
  const skillDir =
    options?.skillDir ?? path.resolve(repoRoot, '.agents/skills/browser-automation');
  const scriptsDir = path.join(skillDir, 'scripts');

  return {
    repoRoot,
    profileDir: path.join(repoRoot, '.browser-profile'),
    configPath: path.join(repoRoot, 'agent-browser.json'),
    sitesDir: options?.sitesDir ?? path.join(skillDir, 'sites'),
    configTemplate: path.join(scriptsDir, 'agent-browser.template.json'),
    updateCachePath: path.join(os.homedir(), '.browser-automation', 'update-check.json'),
    debug: process.env.BROWSER_DEBUG === '1',
    updateCheckIntervalMs: 7 * 24 * 60 * 60 * 1000,
  };
}

export function ensureConfig(paths: BrowserPaths): void {
  if (fs.existsSync(paths.configPath)) return;
  try {
    const repoName = path.basename(paths.repoRoot);
    const tpl = fs
      .readFileSync(paths.configTemplate, 'utf8')
      .replace('__REPO_NAME__', repoName);
    fs.writeFileSync(paths.configPath, tpl);
    console.error(
      `[browser] created agent-browser.json with repo defaults (namespace: ${repoName})`,
    );
  } catch (err) {
    if (paths.debug) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[browser:debug] ensureConfig failed: ${msg}`);
    }
  }
}
