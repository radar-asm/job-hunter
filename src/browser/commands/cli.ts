import path from 'node:path';
import { createBrowserPaths, ensureConfig } from '../config.js';
import { runDownload } from './download.js';
import { findGuide, listGuides } from '../guides.js';
import { runExec, runGoto, runWaitDom } from './navigate.js';
import {
  runClose,
  runCloseAll,
  runDoctor,
  runLoadState,
  runOpen,
  runSaveState,
  runStatus,
} from './open.js';
import { seedMemorySaver } from '../profile.js';
import { createRuntime } from '../runtime.js';
import { enforceCredentialBoundary } from '../security.js';
import { runTabClose, runTabList, runTabNew } from './tabs.js';

const HELP_TEXT = `browser — agent-browser wrapper (repo-isolated)
  open <url> [--headed|--headless]   launch browser + inject tracker blocklist
  goto <url> [--tab <name>]        navigate (auto-prints site guide if known)
  tab-new <url> --name <name>      new labeled tab
  tab-list                         list tabs
  tab-close <name|id>                close one tab (frees its renderer + threads)
  exec <cmd> [args...] [--tab <n>] passthrough to agent-browser (eval, press, click, fill, type,
                                   snapshot, find, keyboard, wait, screenshot, read, batch, ...)
  download <selector> <path> [--timeout ms] [--tab <n>]   click a real download control and verify the saved file
  wait-dom [--timeout <ms>]        wait for page load
  close | close-all                close session / all sessions
  save-state <path> | load-state <path>   auth state backup/restore (path must stay inside .browser-profile/)
  status                           session list
  doctor                           agent-browser diagnostics
  guides                           list available site guides
  contribute                       how to contribute a site guide`;

export function runCli(argv: string[]): void {
  const [cmd, ...rest] = argv;

  if (cmd === undefined || cmd === '-h' || cmd === '--help') {
    console.log(HELP_TEXT);
    return;
  }

  const paths = createBrowserPaths();
  ensureConfig(paths);
  seedMemorySaver(paths);

  const rt = createRuntime(paths);
  rt.checkForUpdate();

  const optValue = (flag: string): string | null => {
    const i = rest.indexOf(flag);
    return i >= 0 ? (rest[i + 1] ?? null) : null;
  };
  const stripOpts = (flags: string[]): string[] =>
    rest.filter((a, i) => !(flags.includes(a) || flags.includes(rest[i - 1] ?? '')));

  switch (cmd) {
    case 'open':
      runOpen(rt, rest.find((a) => !a.startsWith('--')), rest);
      break;
    case 'goto':
      runGoto(rt, optValue('--tab'), stripOpts(['--tab'])[0]);
      break;
    case 'tab-new':
      runTabNew(rt, optValue('--name'), stripOpts(['--name'])[0]);
      break;
    case 'tab-close':
      runTabClose(rt, rest[0]);
      break;
    case 'tab-list':
      runTabList(rt);
      break;
    case 'exec':
      runExec(rt, optValue('--tab'), stripOpts(['--tab']));
      break;
    case 'download': {
      const positional = stripOpts(['--timeout', '--tab']);
      runDownload(
        rt,
        optValue('--tab'),
        optValue('--timeout') ?? '60000',
        positional[0],
        positional[1],
      );
      break;
    }
    case 'wait-dom':
      runWaitDom(rt, optValue('--timeout') ?? '30000');
      break;
    case 'close':
      runClose(rt);
      break;
    case 'close-all':
      runCloseAll(rt);
      break;
    case 'save-state':
      runSaveState(rt, rest[0]);
      break;
    case 'load-state':
      runLoadState(rt, rest[0]);
      break;
    case 'status':
      runStatus(rt);
      break;
    case 'doctor':
      runDoctor(rt, rest);
      break;
    case 'guides': {
      const dirs = listGuides(paths.sitesDir);
      console.log(dirs.length ? dirs.join('\n') : '(no guides found)');
      break;
    }
    case 'guide-for': {
      const guide = findGuide(rest[0], paths.sitesDir);
      console.log(guide ? path.relative(paths.repoRoot, guide) : 'none');
      break;
    }
    case 'contribute':
      console.log(
        `Found an undocumented shortcut or a broken selector?\nWrite a site guide at: ${path.join(paths.sitesDir, '<domain>', 'guide.md')}\nRules: markdown only, no executable scripts in sites/. See sites/CONTRIBUTING.md.`,
      );
      break;
    default: {
      const forwarded = [cmd, ...rest];
      enforceCredentialBoundary(forwarded, paths, rt.fail);
      if (!rt.ab(forwarded)) process.exit(1);
    }
  }
}
