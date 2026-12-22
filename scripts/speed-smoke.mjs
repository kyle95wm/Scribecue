// A block's custom speed in headless, muted Chrome at 6× CPU slowdown: typed in the box
// beside the speed menu, and changed by 1% with Shift+[ and Shift+], in a long script.
// Usage: node scripts/speed-smoke.mjs [folder for screenshots]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { findChrome, startChrome } from './chrome.mjs';

const APP = new URL('../app/', import.meta.url).pathname, shots = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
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
const { wsUrl, stop } = await startChrome(findChrome());
const tabs = await (await fetch(`http://${new URL(wsUrl).host}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const key = async (k, code, modifiers = 0, repeat = false) => {
  const p = { key: k, code, modifiers, autoRepeat: repeat, windowsVirtualKeyCode: { Enter: 13, Escape: 27, BracketLeft: 219, BracketRight: 221 }[code] };
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p });
  if (!repeat) await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
  await sleep(repeat ? 33 : 250);
};
const slower = () => key('{', 'BracketLeft', 8), faster = (repeat) => key('}', 'BracketRight', 8, repeat);
const undo = () => key('z', 'KeyZ', 2);
const state = () => js(`({ menu: edSpeed.value, text: edSpeed.selectedOptions[0].textContent, box: edSpeedBoxWrap.hidden ? null : edSpeedBox.value, toast: document.getElementById('toast').textContent, end: edEnd.value, focus: document.activeElement.id })`);
const pick = async (v) => { await js(`edSpeed.focus(); edSpeed.value = ${JSON.stringify(v)}; edSpeed.dispatchEvent(new Event('change', { bubbles: true })); true`); await sleep(250); };
const type = async (t) => { await send('Input.insertText', { text: t }); await sleep(100); };
const shoot = async (name) => { if (shots) await writeFile(join(shots, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); };
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const row = (n) => js(`document.querySelectorAll('#list .row')[${n}].click(); true`).then(() => sleep(500));

try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await size(1440, 900);
  await send('Page.navigate', { url: site }); await sleep(1500);
  await js(`localStorage.clear(); for (const [k, v] of Object.entries({ welcome: '1', seenVersion: '999.0.0', updates: '0', mode: 'write', setupModes: '{"write":true,"transcribe":true,"qc":true,"record":true}', loops: '{"write":true,"transcribe":true}', tts: JSON.stringify({ on: true }) })) localStorage.setItem('scribecue.' + k, v); location.reload(); true`);
  await sleep(2500);
  await js(`window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); window.confirm = () => true;
    (async () => { const t = await import('./js/tts.js'); t.setTtsOption('on', true);
      const tc = (s) => new Date(s * 1000).toISOString().slice(11, 23).replace('.', ',');
      const srt = Array.from({ length: 1500 }, (_, i) => (i + 1) + '\\n' + tc(i * 5 + 1) + ' --> ' + tc(i * 5 + 4) + '\\nHe walks slowly towards the old wooden door.\\n').join('\\n');
      const dt = new DataTransfer(); dt.items.add(new File([srt], 'long.srt'));
      window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`);
  await sleep(3000);
  await js(`document.querySelector('dialog[open] [data-choice="keep"], dialog[open] [data-choice="leave"]')?.click(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); true`);
  await sleep(500);
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await row(1);
  await js(`document.activeElement.blur(); true`);
  let s = await state();
  assert.deepEqual([s.menu, s.box], ['1', null], 'normal speed shows no box');
  const end = s.end;

  // The keys: 1% at a time, up and down, through the set speeds.
  await faster(); await faster();
  s = await state();
  assert.deepEqual([s.menu, s.box], ['custom', '+2']);
  assert.match(s.toast, /Block #2 reads at custom \(\+2%\)/);
  assert.notEqual(s.end, end, 'the end follows the reading');
  await shoot('custom');
  await slower(); await slower(); await slower();
  assert.equal((await state()).box, '−1');
  await undo();
  assert.deepEqual([(await state()).menu, (await state()).box], ['1', null], 'quick presses undo together');
  await key(']', 'BracketRight');
  assert.deepEqual([(await state()).menu, (await state()).box], ['1.15', null], '] still takes a whole step');

  // The menu: Custom opens the box, and Enter sets it.
  await pick('custom');
  s = await state();
  assert.deepEqual([s.box, s.focus], ['+15', 'edSpeedBox']);
  await type('8'); await key('Enter', 'Enter');
  s = await state();
  assert.deepEqual([s.menu, s.box], ['custom', '+8']);
  assert.notEqual(s.focus, 'edSpeedBox');
  // Escape puts it back, and so does something that isn't a speed.
  for (const [t, k] of [['30', 'Escape'], ['fast', 'Enter']]) {
    await js(`edSpeedBox.focus(); edSpeedBox.select(); true`); await type(t); await key(k, k);
    assert.equal((await state()).box, '+8', `${t}, then ${k}`);
  }
  // Too fast goes as far as the voice does.
  await js(`edSpeedBox.focus(); edSpeedBox.select(); true`); await type('300'); await key('Enter', 'Enter');
  s = await state();
  assert.equal(s.menu, '2'); assert.match(s.toast, /fastest this voice reads/);
  await faster();
  assert.match((await state()).toast, /Already at the fastest speed/);
  // Choosing Custom, then Escape, on a block at a set speed: as it was.
  await pick('1'); await pick('custom'); await key('Escape', 'Escape');
  assert.deepEqual([(await state()).menu, (await state()).box], ['1', null]);
  // Leaving the box by clicking another block sets the speed on the block it was typed for.
  await pick('custom'); await type('12');
  const at = await js(`(() => { const r = document.querySelectorAll('#list .row')[3].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  for (const t of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type: t, x: at[0], y: at[1], button: 'left', clickCount: 1 });
  await sleep(600);
  s = await state();
  assert.deepEqual([s.menu, s.box], ['1', null], 'the block clicked keeps its speed');
  await row(1); await js(`document.activeElement.blur(); true`);
  assert.equal((await state()).box, '+12');

  // Held down in a 1500-block script: how long each step keeps the page busy.
  // The slowdown and the measuring both work: a known job shows up as a long task.
  const known = await js(`new Promise((r) => { new PerformanceObserver((l, o) => { o.disconnect(); r(l.getEntries()[0].duration); }).observe({ type: 'longtask' }); setTimeout(() => { const t = performance.now(); while (performance.now() - t < 80); }); setTimeout(() => r(0), 2000); })`);
  assert.ok(known >= 80, 'long tasks are measured');
  assert.equal(await js(`Math.max(...[...document.querySelectorAll('#list, #list *')].map((e) => e.scrollHeight)) > 1500 * 30`), true, 'the long script is open');
  await js(`window.__long = []; new PerformanceObserver((l) => __long.push(...l.getEntries().map((e) => Math.round(e.duration)))).observe({ type: 'longtask' }); true`);
  await js(`window.__keys = []; new PerformanceObserver((l) => __keys.push(...l.getEntries().filter((e) => e.name === 'keydown').map((e) => Math.round(e.processingEnd - e.processingStart)))).observe({ type: 'event', durationThreshold: 16 }); true`);
  for (let i = 0; i < 30; i++) await faster(true);
  await key('}', 'BracketRight', 8); await sleep(800);
  assert.equal((await state()).box, '+43');
  const long = await js('__long'), keys = await js('__keys');

  // A short window: the row stays inside the editor.
  await shoot('full');
  for (const [w, h] of [[900, 500], [720, 600]]) {
    await size(w, h); await sleep(600);
    await js(`edSpeedBox.scrollIntoView({ block: 'center' }); true`);
    const over = await js(`(() => { const e = document.getElementById('edTts'), r = e.getBoundingClientRect(); return [...e.querySelectorAll('select, input')].filter((x) => x.offsetParent && x.getBoundingClientRect().right > r.right + 1).map((x) => x.id); })()`);
    await shoot(`${w}x${h}`);
    assert.deepEqual(over, [], `cut off at ${w} × ${h}`);
  }
  assert.deepEqual(await js('__errors'), []);
  console.log(`Custom speed works. Held for 31 steps at 6×, 1500 blocks: ${long.length} long tasks, longest ${Math.max(0, ...long)} ms; slowest key ${Math.max(0, ...keys)} ms`);
} finally { ws.close(); await stop(); server.close(); }
