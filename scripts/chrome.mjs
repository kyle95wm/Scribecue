// Finds and starts headless Chrome for the checks that need it: picker-check.mjs and
// fit-check.mjs. The first start on a fresh GitHub runner is slow, usually up to 15 seconds
// and sometimes nearly 30, so it waits well past that, then tries once more.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const which = (c) => { try { return execFileSync('which', [c], { encoding: 'utf8' }).trim(); } catch { return ''; } };
// The path to Chrome or Chromium, or undefined. CHROME chooses one.
export const findChrome = () => process.env.CHROME ||
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium'].find(existsSync) ||
  ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean);

// Starts it with a profile of its own. Resolves to { wsUrl, stop }: the DevTools address, and
// what closes it and deletes the profile. Only the start is tried again, never a check.
export async function startChrome(chrome, { wait = 45e3, tries = 2, log = console.log } = {}) {
  for (let n = 1; ; n++) {
    const profile = await mkdtemp(join(tmpdir(), 'scribecue-check-'));
    // GitHub's Ubuntu runners can't always start Chrome's sandbox. The page is only our own files.
    const sandbox = process.env.CI ? ['--no-sandbox'] : [];
    const browser = spawn(chrome, ['--headless=new', '--mute-audio', '--no-first-run', ...sandbox, '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    const gone = new Promise((r) => { browser.once('exit', r); browser.once('error', r); });
    const stop = async () => {
      browser.kill('SIGKILL');
      await gone;
      await rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
    };
    let err = '', timer;
    try {
      const wsUrl = await new Promise((ok, no) => {
        browser.stderr.on('data', (d) => { err = (err + d).slice(-4000); const m = /DevTools listening on (ws:\S+)/.exec(err); if (m) ok(m[1]); });
        browser.once('error', (e) => no(Object.assign(Error(`Chrome couldn’t be run: ${e.message}`), { final: true })));
        browser.once('exit', (code, signal) => no(Error(`Chrome exited (${signal || code})`)));
        timer = setTimeout(() => no(Error(`Chrome didn’t start in ${wait / 1000} s`)), wait);
      });
      return { wsUrl, stop };
    } catch (e) {
      await stop();
      const said = err.trim().slice(-400);
      const text = `${e.message}${said ? `. It said:\n${said}` : ''}`;
      if (e.final || n >= tries) throw Error(text);
      log(`${text}\nTrying again`);
    } finally { clearTimeout(timer); }
  }
}
