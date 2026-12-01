// Checks that Scribecue fits a short window, about 900 × 500 px, in headless Chrome. Every
// dialog and the File menu must stay inside the window, scroll downwards rather than
// sideways, and leave the page where it was. At 1100 × 500 the video must keep some room.
// See "Short windows" in AGENTS.md.
// Usage: node scripts/fit-check.mjs   (CHROME=/path/to/chrome to choose the browser)
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, normalize, extname } from 'node:path';

const APP = new URL('../app/', import.meta.url).pathname;
const which = (c) => { try { return execFileSync('which', [c], { encoding: 'utf8' }).trim(); } catch { return ''; } };
const chrome = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium'].find(existsSync) ||
  ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean);
if (!chrome) { console.error('No Chrome or Chromium found. Set CHROME to its path.'); process.exit(1); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join(APP, normalize(path).replace(/^(\.\.[/\\])+/, '')));
    res.setHeader('content-type', TYPES[extname(path)] || 'application/octet-stream');
    res.end(body);
  } catch { res.statusCode = 404; res.end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.on('listening', r));
const site = `http://127.0.0.1:${server.address().port}/`;

// What doesn't fit, as a list of messages. Runs in the page.
const AUDIT = `(() => {
  const W = innerWidth, H = innerHeight, out = [];
  const sideways = (root) => [...root.querySelectorAll('*')].find((e) => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX));
  const outside = (r) => r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1;
  const page = () => document.scrollingElement.scrollTop || document.scrollingElement.scrollLeft;
  const name = (e) => '#' + (e.id || e.className);
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  for (const d of document.querySelectorAll('dialog')) {
    try { d.showModal(); } catch { continue; }
    if (outside(d.getBoundingClientRect())) out.push(name(d) + ' runs off the window');
    const s = sideways(d);
    if (s) out.push(name(d) + ' scrolls sideways in ' + name(s));
    d.close();
  }
  // The File menu, opened as a person would, then down to its last item with the keys.
  const btn = document.getElementById('fileBtn'), menu = document.getElementById('fileMenu');
  for (const el of menu.querySelectorAll('[hidden]')) el.hidden = false; // the optional items too
  btn.click();
  if (menu.hidden) out.push('the File menu did not open');
  else {
    if (outside(menu.getBoundingClientRect())) out.push('the File menu runs off the window');
    if (sideways(menu)) out.push('the File menu scrolls sideways');
    const items = [...menu.querySelectorAll('[role="menuitem"]')].filter((b) => b.offsetParent);
    items.at(-1).focus();
    if (page()) out.push('reaching the last File item moved the page');
    if (outside(items.at(-1).getBoundingClientRect())) out.push('the last File item is out of reach');
  }
  if (document.scrollingElement.scrollWidth > W + 1) out.push('the page is wider than the window');
  return out;
})()`;

const profile = await mkdtemp(join(tmpdir(), 'scribecue-fit-'));
const sandbox = process.env.CI ? ['--no-sandbox'] : [];
const browser = spawn(chrome, ['--headless=new', '--mute-audio', '--no-first-run', ...sandbox, '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let failed = false;
const report = (ok, what) => { if (!ok) failed = true; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
try {
  const wsUrl = await new Promise((ok, no) => {
    let err = '';
    browser.stderr.on('data', (d) => { err += d; const m = /DevTools listening on (ws:\S+)/.exec(err); if (m) ok(m[1]); });
    browser.on('exit', () => no(Error(`Chrome exited: ${err.slice(-400)}`)));
    setTimeout(() => no(Error('Chrome didn’t start')), 20e3);
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const js = async (expression) => {
    const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (m.result?.exceptionDetails) throw Error(m.result.exceptionDetails.exception?.description || 'script error');
    return m.result.result.value;
  };
  const open = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send('Page.navigate', { url: site }, sessionId);
    const ready = `location.href.startsWith(${JSON.stringify(site)}) && document.readyState === "complete" && !!document.getElementById('fileBtn')`;
    for (let i = 0; i < 150 && !(await js(ready).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 500)); // the first-run messages
  };

  await send('Page.enable', {}, sessionId);
  await open(900, 500);
  const problems = await js(AUDIT);
  report(!problems.length, `dialogs and the File menu fit 900 × 500${problems.length ? ':\n       ' + problems.join('\n       ') : ''}`);

  await open(1100, 500);
  const stage = await js(`Math.round(document.querySelector('.stage').getBoundingClientRect().height)`);
  report(stage >= 160, `the video keeps room at 1100 × 500 (${stage} px)`);
} catch (e) {
  failed = true;
  console.error(e.message);
} finally {
  browser.kill();
  server.close();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
process.exit(failed ? 1 : 0);
