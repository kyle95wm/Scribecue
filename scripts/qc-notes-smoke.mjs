// The files for a reviewer without Scribecue: the spreadsheet and the video to go with it, in
// headless, muted Chrome at 6× CPU slowdown. Needs a video, a Piper voice and ffmpeg:
//   VIDEO=film.mp4 FFMPEG=http://localhost:5055 PIPER=http://localhost:8484/tts \
//     node scripts/qc-notes-smoke.mjs <folder for the files and screenshots>
// FFMPEG is an ffmpeg/ container's address. The video should be a minute or so long.
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { findChrome, startChrome } from './chrome.mjs';
import { readZip } from '../app/js/zip.js';

const APP = new URL('../app/', import.meta.url).pathname, out = process.argv[2];
const { VIDEO, FFMPEG = 'http://localhost:5055', PIPER = 'http://localhost:8484/tts', VOICE = 'piper:en_US-lessac-medium' } = process.env;
if (!out || !VIDEO) { console.error('Usage: VIDEO=film.mp4 node scripts/qc-notes-smoke.mjs <folder>'); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
let ffmpeg = 'here'; // 'here', 'old' or 'none'
const saved = [];
const pass = (req, res, to) => {
  const r = request(to, { method: req.method, headers: { ...req.headers, host: new URL(to).host } }, (m) => { res.writeHead(m.statusCode, m.headers); m.pipe(res); });
  r.on('error', () => { res.statusCode = 502; res.end(); });
  res.on('close', () => r.destroy());
  req.pipe(r);
};
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let path = decodeURIComponent(url.pathname);
  if (path === '/__save') {
    const parts = [];
    for await (const p of req) parts.push(p);
    const name = url.searchParams.get('name');
    await writeFile(join(out, name), Buffer.concat(parts));
    saved.push(name);
    return res.end();
  }
  if (path === '/__film') return createReadStream(VIDEO).pipe(res);
  if (path === '/ffmpeg/status' && ffmpeg === 'old') return res.end('{"ffmpeg":"6.1.1","burn":true}');
  if (path.startsWith('/ffmpeg/') && ffmpeg !== 'none') return pass(req, res, FFMPEG + req.url.slice(7));
  if (path.startsWith('/tts/')) return pass(req, res, PIPER + req.url.slice(4));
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
const until = async (what, secs, why) => { for (let n = 0; n < secs * 5; n++) { if (typeof what === 'string' ? await js(what) : what()) return; await sleep(200); } throw Error(`Waited ${secs} s for ${why}. Status: ${await js(`document.getElementById('qcExportStatus').textContent`)}`); };
const shoot = async (name) => writeFile(join(out, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const click = (el) => js(`document.getElementById('${el}').click(); true`).then(() => sleep(300));
const status = () => js(`document.getElementById('qcExportStatus').textContent`);
const pressed = (el) => js(`document.getElementById('${el}').getAttribute('aria-pressed') === 'true'`);
const openQc = async () => { await js(`document.querySelector('[data-act=exportDialog]').click();document.querySelector('#exportDlg input[value=exportQc]').click();document.getElementById('exportGo').click();true`); await until(`document.getElementById('qcExportDlg').open`, 10, 'the QC package window'); await sleep(600); };
const sheet = async (name) => {
  const files = await readZip(new Blob([await readFile(join(out, name))]));
  const xml = await files.find((f) => f.name === 'xl/worksheets/sheet1.xml').blob.text();
  return [...xml.matchAll(/<row r="\d+">(.*?)<\/row>/gs)].map(([, r]) => [...r.matchAll(/<c [^>]*?(?:\/>|>(.*?)<\/c>)/gs)].map((c) => (c[1] || '').replace(/<[^>]+>/g, '')));
};
const uid = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const blocks = [
  { uid: uid(1), start: 5, end: 8, text: 'A door opens.' },
  { uid: uid(2), start: 20, end: 20.5, text: 'She crosses the empty hall and looks up at the clock.', extended: true },
  { uid: uid(3), start: 40, end: 43, text: 'Night falls.' },
];

try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Page.enable');
  // What would be downloaded goes to the folder instead.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); addEventListener('unhandledrejection', (e) => __errors.push(String(e.reason))); window.confirm = () => true;
    HTMLAnchorElement.prototype.click = async function () { const r = await fetch(this.href), cd = r.headers.get('content-disposition') || '';
      const name = this.download || decodeURIComponent((/filename\\*=UTF-8''([^;]+)/.exec(cd) || /filename="?([^";]+)/.exec(cd) || [])[1] || 'unnamed');
      await fetch('/__save?name=' + encodeURIComponent(name), { method: 'POST', body: await r.blob() }); };
    window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) __long.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] });` });
  await size(1440, 900);
  await send('Page.navigate', { url: site }); await sleep(1500);
  await js(`localStorage.clear(); for (const [k, v] of Object.entries({ welcome: '1', seenVersion: '999.0.0', updates: '0', mode: 'write', setupModes: '{"write":true,"transcribe":true,"qc":true,"record":true}', loops: '{"write":true,"transcribe":true}', proof: '{"before":false}', tts: JSON.stringify({ on: true, voice: ${JSON.stringify(VOICE)}, onImport: 'leave', onChange: 'leave' }) })) localStorage.setItem('scribecue.' + k, v); location.reload(); true`);
  await sleep(3000);
  await js(`(async () => { const P = await import('./js/project.js');
    const p = P.toProject({ blocks: ${JSON.stringify(blocks)}, settings: { mode: 'write', ttsVoice: ${JSON.stringify(VOICE)} } }), dt = new DataTransfer();
    dt.items.add(new File([JSON.stringify(p)], 'Film.scribecue'));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`);
  await sleep(2000);
  await js(`(async () => { const b = await (await fetch('/__film')).blob(), dt = new DataTransfer(); dt.items.add(new File([b], 'Film.mp4', { type: 'video/mp4' }));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`);
  await until(`document.querySelector('video').videoHeight > 0`, 30, 'the video');
  await sleep(3000);
  await js(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); true`);

  // It opens as before, for someone with Scribecue.
  await openQc();
  assert.equal(await pressed('qcForScribecue'), true);
  assert.equal(await js(`document.getElementById('qcExportStart').textContent`), 'Make QC package');
  await shoot('1-package');
  await click('qcForNotes');
  assert.deepEqual([await pressed('qcVideoOn'), await pressed('qcVideoReadings'), await pressed('qcVideoTc'), await pressed('qcVideoSubs')], [true, true, true, false]);
  await shoot('2-notes');
  for (const [w, hh] of [[900, 500], [720, 600]]) { await size(w, hh); await sleep(200); await shoot(`2-notes-${w}`); }
  await size(1440, 900);

  // The spreadsheet and the video, with the page kept responsive.
  await click('qcVideoSubs');
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await js('__long.length = 0; true');
  let t = Date.now();
  await click('qcExportStart');
  await until(`document.getElementById('qcExportProgress').value > 0.45`, 240, 'the video to be under way');
  await shoot('3-making');
  // Closing the window leaves it working, and opening it again shows it.
  await click('qcExportClose'); await openQc();
  assert.equal(await js(`document.getElementById('qcExportStop').hidden`), false);
  await until(() => saved.includes('Film QC video.mp4'), 240, 'the video');
  await sleep(500);
  console.log(`6×: ${((Date.now() - t) / 1000).toFixed(1)} s; long tasks: ${JSON.stringify((await js('__long')).sort((a, b) => b - a).slice(0, 5))} ms`);
  console.log(await status());
  await send('Emulation.setCPUThrottlingRate', { rate: 1 });
  assert.deepEqual(saved, ['Film QC notes.xlsx', 'Film QC video.mp4']);
  const rows = await sheet('Film QC notes.xlsx');
  console.log(rows.slice(1, 4).map((r) => r.join(' | ')).join('\n'));
  assert.deepEqual(rows.slice(1, 4).map((r) => r.at(-1).split('|')[0]), blocks.map((b) => b.uid));
  assert.ok(rows[3][1] > '00:00:41', 'the last block comes later, by the stop');
  assert.deepEqual(rows.slice(1, 4).map((r) => r.at(-1).split('|')[2]), blocks.map((b) => String(b.start * 1000)), 'each row keeps the block’s own start');
  assert.deepEqual(rows.slice(1, 4).map((r) => r.at(-1).split('|')[6]), ['0', '1', '0'], 'and whether the video stops for it');
  await shoot('4-done');

  // Stopped part way: the spreadsheet is there, and ffmpeg is free again.
  saved.length = 0;
  await click('qcExportStart');
  await until(`document.getElementById('qcExportProgress').value > 0.42`, 120, 'ffmpeg');
  await click('qcExportStop'); await sleep(800);
  assert.match(await status(), /^Stopped\. Film QC notes\.xlsx is saved/);
  assert.deepEqual(saved, ['Film QC notes.xlsx']);
  await click('qcExportClose');

  // On its own.
  saved.length = 0;
  await openQc(); await click('qcVideoOn'); await click('qcExportStart'); await until(() => saved.length, 20, 'the spreadsheet'); await sleep(600);
  assert.equal(await js(`document.getElementById('qcVideoOpts').hidden`), true);
  assert.match(await status(), /Send it with the video/);
  await click('qcVideoOn'); await click('qcExportClose');

  // With no ffmpeg, and with an older one: what's needed, and a command.
  for (const kind of ['old', 'none']) {
    ffmpeg = kind; saved.length = 0;
    await openQc();
    assert.match(await js(`document.getElementById('qcVideoNote').textContent`), kind === 'old' ? /needs updating/ : /needs ffmpeg in Docker/);
    await click('qcExportStart');
    await until(`!document.getElementById('qcNotesCmds').hidden`, 120, 'the command');
    await sleep(500);
    assert.deepEqual(saved, ['Film QC notes.xlsx', 'Film QC mix.wav', 'Film QC script.srt', 'Film QC filter.txt']);
    await writeFile(join(out, 'command.txt'), await js(`document.getElementById('qcNotesCmd').textContent`));
    for (const [w, hh] of [[1440, 900], [900, 500], [720, 600]]) {
      await size(w, hh); await js(`document.getElementById('qcExportClose').scrollIntoView({ block: 'end' }); true`); await sleep(200); await shoot(`5-command-${w}`);
    }
    await size(1440, 900);
    await click('qcExportClose');
  }
  // In QC mode too, on the writer's own project.
  ffmpeg = 'here'; saved.length = 0;
  await js(`document.querySelector('#modeSw [data-mode=qc]').click(); true`); await sleep(800);
  await js(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); true`);
  await openQc(); await click('qcExportStart'); await until(() => saved.includes('Film QC video.mp4'), 120, 'the video, from QC mode');
  assert.ok((await stat(join(out, 'Film QC video.mp4'))).size > 100000);
  await sleep(600); await click('qcExportClose');
  // And the package for someone with Scribecue, as before.
  saved.length = 0;
  await openQc(); await click('qcForScribecue'); await click('qcExportStart');
  await until(() => saved.includes('Film.scribecueqc'), 60, 'the QC package'); await sleep(300);
  assert.match(await status(), /^QC package saved/);
  assert.deepEqual(saved, ['Film.scribecueqc']);
  assert.deepEqual(await js('__errors'), []);
  console.log('QC notes: passed');
} finally { await stop(); server.close(); }
