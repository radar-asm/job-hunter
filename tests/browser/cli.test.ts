import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('browser CLI entrypoint', () => {
  it('routes npm browser commands through the TypeScript entrypoint', () => {
    const packageJson = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(packageJson.scripts.browser).toBe('tsx src/index.ts');
    expect(packageJson.scripts['browser:doctor']).toBe('tsx src/index.ts doctor');
  });

  it('prints help without creating or modifying a browser profile', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'job-hunter-cli-'));
    try {
      const tsx = path.resolve('node_modules/.bin/tsx');
      const entrypoint = path.resolve('src/index.ts');
      const output = execFileSync(tsx, [entrypoint, '--help'], { cwd: root, encoding: 'utf8' });
      expect(output).toContain('agent-browser wrapper');
      expect(fs.existsSync(path.join(root, '.browser-profile'))).toBe(false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
