import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { BrowserPaths } from './config.js';

export interface AbExecOptions {
  input?: string;
  quiet?: boolean;
}

export interface BrowserRuntime {
  paths: BrowserPaths;
  debug: (msg: string) => void;
  fail: (msg: string, code?: number) => never;
  ab: (args: string[], opts?: AbExecOptions) => boolean;
  stopRecordingQuietly: () => void;
  checkForUpdate: () => void;
}

const OBSERVE_CMDS = new Set([
  'click',
  'dblclick',
  'fill',
  'select',
  'check',
  'uncheck',
  'open',
  'navigate',
]);

const CHROME_CANDIDATES = [
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

export function createRuntime(paths: BrowserPaths): BrowserRuntime {
  let cachedBin: string[] | null = null;

  const debug = (msg: string): void => {
    if (paths.debug) console.error(`[browser:debug] ${msg}`);
  };

  const fail = (msg: string, code = 1): never => {
    console.error(`[browser] ${msg}`);
    process.exit(code);
  };

  const resolveBin = (): string[] => {
    if (cachedBin) return cachedBin;
    if (process.env.AGENT_BROWSER_BIN) {
      cachedBin = [process.env.AGENT_BROWSER_BIN];
      return cachedBin;
    }
    const local = path.join(
      paths.repoRoot,
      'node_modules',
      '.bin',
      process.platform === 'win32' ? 'agent-browser.cmd' : 'agent-browser',
    );
    if (fs.existsSync(local)) {
      cachedBin = [local];
      return cachedBin;
    }
    const probe = spawnSync('agent-browser', ['--version'], {
      encoding: 'utf8',
      timeout: 3000,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (!probe.error) {
      cachedBin = ['agent-browser'];
      return cachedBin;
    }
    cachedBin =
      process.platform === 'win32'
        ? ['cmd.exe', '/d', '/s', '/c', 'npx', '-y', 'agent-browser']
        : ['npx', '-y', 'agent-browser'];
    return cachedBin;
  };

  const buildEnv = (): NodeJS.ProcessEnv => {
    const env: NodeJS.ProcessEnv = { ...process.env };
    env.AGENT_BROWSER_CONFIG ??= paths.configPath;
    env.AGENT_BROWSER_ARGS ??=
      '--no-sandbox,--disable-blink-features=AutomationControlled,--renderer-process-limit=8';
    env.AGENT_BROWSER_PROFILE ??= paths.profileDir;
    env.AGENT_BROWSER_NAMESPACE ??= path.basename(paths.repoRoot);
    if (!env.AGENT_BROWSER_EXECUTABLE_PATH) {
      for (const candidate of CHROME_CANDIDATES) {
        if (fs.existsSync(candidate)) {
          env.AGENT_BROWSER_EXECUTABLE_PATH = candidate;
          break;
        }
      }
    }
    return env;
  };

  const ab = (args: string[], opts: AbExecOptions = {}): boolean => {
    debug(`ab ${args.join(' ')}`);
    const [bin, ...binArgs] = resolveBin();
    if (!bin) fail('agent-browser binary resolution failed');
    const env = buildEnv();
    if (!process.env.AGENT_BROWSER_OBSERVE) {
      const first = args[0] ?? '';
      env.AGENT_BROWSER_OBSERVE = OBSERVE_CMDS.has(first) ? '1' : '0';
    }
    const res = spawnSync(bin, [...binArgs, ...args], {
      env,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      input: opts.input,
    });
    if (res.error) {
      fail(`agent-browser spawn failed: ${res.error.message}\nInstall: npm install -g agent-browser`);
    }
    if (!opts.quiet) {
      if (res.stderr) process.stderr.write(res.stderr);
      if (res.stdout) process.stdout.write(res.stdout);
    }
    return res.status === 0;
  };

  const stopRecordingQuietly = (): void => {
    ab(['record', 'stop'], { quiet: true });
  };

  const checkForUpdate = (): void => {
    try {
      let cache: { lastCheck?: number; installed?: string; latest?: string } = {};
      try {
        cache = JSON.parse(fs.readFileSync(paths.updateCachePath, 'utf8')) as typeof cache;
      } catch {
        cache = {};
      }
      const now = Date.now();
      if (cache.lastCheck && now - cache.lastCheck < paths.updateCheckIntervalMs) {
        if (cache.latest && cache.installed && cache.latest !== cache.installed) {
          console.error(
            `[browser] agent-browser ${cache.latest} available (installed: ${cache.installed}). Run: agent-browser upgrade`,
          );
        }
        return;
      }
      const installed = spawnSync('agent-browser', ['--version'], {
        encoding: 'utf8',
        timeout: 3000,
      });
      const latest = spawnSync('npm', ['view', 'agent-browser', 'version'], {
        encoding: 'utf8',
        timeout: 3000,
      });
      const installedV = (installed.stdout || '').trim().replace(/^agent-browser\s+/i, '');
      const latestV = (latest.stdout || '').trim();
      fs.mkdirSync(path.dirname(paths.updateCachePath), { recursive: true });
      fs.writeFileSync(
        paths.updateCachePath,
        JSON.stringify({ lastCheck: now, installed: installedV, latest: latestV }),
      );
      if (latestV && installedV && latestV !== installedV) {
        console.error(
          `[browser] agent-browser ${latestV} available (installed: ${installedV}). Run: agent-browser upgrade`,
        );
      }
    } catch {
      // warning-only check
    }
  };

  return { paths, debug, fail, ab, stopRecordingQuietly, checkForUpdate };
}
