// A reviewer's filled-in spreadsheet coming back, in headless, muted Chrome: what the window
// says, the comments, Pending review, undo, and a long script at 6× CPU slowdown.
//   node scripts/qc-sheet-smoke.mjs <folder for screenshots>
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { findChrome, startChrome } from './chrome.mjs';
import { readZip, storeZip } from '../app/js/zip.js';
import { toQcXlsx } from '../app/js/xlsx.js';

const APP = new URL('../app/', import.meta.url).pathname, out = process.argv[2];
if (!out) { console.error('Usage: node scripts/qc-sheet-smoke.mjs <folder>'); process.exit(1); }
await mkdir(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
let sheetFile = null;
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/__sheet') return res.end(sheetFile);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(APP, normalize(path).replace(/^(\.\.[/\\])+/, ''))); res.setHeader('content-type', TYPES[extname(path)] || 'application/octet-stream'); res.end(body); } catch { res.statusCode = 404; res.end(); }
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
const until = async (what, why, secs = 20) => { for (let n = 0; n < secs * 10; n++) { if (await js(what)) return; await sleep(100); } throw Error(`Waited ${secs} s for ${why}. Message: ${await js(`document.getElementById('toast')?.textContent`)}`); };
const shoot = async (name) => writeFile(join(out, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const click = (el) => js(`document.getElementById('${el}').click(); true`).then(() => sleep(300));
const text = (el) => js(`document.getElementById('${el}').textContent`);
const drop = (name, make) => js(`(async () => { const dt = new DataTransfer(); dt.items.add(new File([${make}], ${JSON.stringify(name)})); window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`);
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const open = async (blocks, settings = {}) => {
  await drop('Film.scribecue', `JSON.stringify((await import('./js/project.js')).toProject({ blocks: ${JSON.stringify(blocks)}, settings: { mode: 'write', ...${JSON.stringify(settings)} } }))`);
  await sleep(1500);
};
// The script and its comments as they'd be saved.
const now = () => js(`(() => { const p = JSON.parse(localStorage.getItem('scribecue.v1') || localStorage.getItem(Object.keys(localStorage).find((k) => { try { return JSON.parse(localStorage[k]).cues || JSON.parse(localStorage[k]).blocks; } catch { return false; } }))); return { cues: (p.cues || p.blocks).map((c) => ({ start: c.start, end: c.end, text: c.text, uid: c.uid, comments: (c.comments || []).map((x) => x.author + ': ' + x.text) })), comments: (p.comments || []).map((x) => x.time + ' ' + x.text) }; })()`);
// The spreadsheet sent for blocks, with cells filled in: { F2: 'Writer' }.
async function filled(blocks, cells) {
  const files = await readZip(await toQcXlsx(blocks, { fps: 25 }));
  for (const f of files) if (f.name.endsWith('sheet1.xml')) {
    let xml = await f.blob.text();
    for (const [ref, v] of Object.entries(cells)) xml = xml.replace(new RegExp(`<c r="${ref}"[^>]*?(?:/>|>.*?</c>)`, 's'), () => `<c r="${ref}" t="inlineStr"><is><t>${v}</t></is></c>`);
    f.blob = new Blob([xml]);
  }
  sheetFile = Buffer.from(await (await storeZip([...files, { name: 'docProps/core.xml', blob: new Blob(['<a><cp:lastModifiedBy>Ana</cp:lastModifiedBy></a>']) }])).arrayBuffer());
}
const give = () => drop('Film QC notes.xlsx', `await (await fetch('/__sheet')).blob()`);
const pick = (choice) => js(`document.querySelector('.prow.sel .pick.${choice}').click(); true`).then(() => sleep(200));
const blocks = [
  { uid: uid(1), start: 5, end: 8, text: 'A door opens.' }, { uid: uid(2), start: 20, end: 22, text: 'She waits.' },
  { uid: uid(3), start: 40, end: 43, text: 'Night falls.' }, { uid: uid(4), start: 50, end: 53, text: 'Rain falls on the empty street.', notes: 'Softly' },
];
const cells = { F2: 'Writer', G2: 'Reword', H2: 'A gate opens.', F3: 'Writer', G3: 'Remove', H3: 'We hear this.', F4: 'Narrator', H4: 'Too fast.', E5: 'Quickly', H5: 'Lovely.',
  B6: '00:00:41:00', G6: 'Add', H6: 'A cat crosses the road.', G7: 'Add', H7: 'Somewhere near the end, a car.' };
try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); addEventListener('unhandledrejection', (e) => __errors.push(String(e.reason))); window.confirm = () => true;
    window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) __long.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] });` });
  await size(1440, 900);
  await send('Page.navigate', { url: site }); await sleep(1500);
  await js(`localStorage.clear(); for (const [k, v] of Object.entries({ welcome: '1', seenVersion: '999.0.0', updates: '0', mode: 'write', setupModes: '{"write":true,"transcribe":true,"qc":true,"record":true}', loops: '{"write":true,"transcribe":true}', proof: '{"before":false}' })) localStorage.setItem('scribecue.' + k, v); location.reload(); true`);
  await sleep(2500);
  await open(blocks);
  await js(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); true`);

  // The window says what's in it. Cancel changes nothing.
  await filled(blocks, cells); await give();
  await until(`document.getElementById('sheetDlg').open`, 'the window');
  console.log(await text('sheetWhat'), '|', await text('sheetList'), '|', await text('sheetNote'));
  assert.match(await text('sheetWhat'), /3 block changes to choose from in Pending review, and 5 comments to add/);
  assert.match(await text('sheetList'), /Row 7.*no time/);
  await shoot('1-window');
  for (const [w, hh] of [[900, 500], [720, 600]]) { await size(w, hh); await sleep(200); await shoot(`1-window-${w}`); }
  await size(1440, 900);
  await click('sheetCancel'); await sleep(600);
  assert.equal((await now()).comments.length, 0);

  // Brought in: comments at once, changes once chosen. Works in Write mode.
  await give(); await until(`document.getElementById('sheetDlg').open`, 'the window'); await click('sheetGo'); await sleep(700);
  let s = await now();
  assert.deepEqual(s.cues.map((c) => c.comments), [[], ['Ana: For the writer: We hear this.'], ['Ana: For the narrator: Too fast.'], ['Ana: Script notes: Quickly', 'Ana: Lovely.']]);
  assert.equal(s.comments.length, 1);
  assert.deepEqual(s.cues.map((c) => c.text), blocks.map((b) => b.text), 'no block has changed yet');
  assert.equal(await js(`getComputedStyle(document.getElementById('pendingPane')).display`), 'flex', 'Pending review shows in Write');
  await shoot('2-pending');
  await pick('remote'); // reword
  await shoot('3-remove');
  await pick('remote'); // remove
  assert.match(await text('pendingList'), /Overlaps block 3/);
  await shoot('4-add');
  await size(900, 500); await sleep(200); await shoot('4-add-900'); await size(1440, 900);
  await pick('remote'); // add
  await click('pendingAccept'); await sleep(900);
  s = await now();
  assert.deepEqual(s.cues.map((c) => c.text), ['A gate opens.', 'Night falls.', 'A cat crosses the road.', 'Rain falls on the empty street.']);
  assert.equal(s.cues[2].start, 41);
  assert.equal(await js(`document.getElementById('listTabs').hidden`), true);
  await shoot('5-done');
  // One undo takes the choices back.
  await js(`document.activeElement.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', metaKey: true, ctrlKey: false, bubbles: true })); true`); await sleep(700);
  s = await now();
  assert.deepEqual(s.cues.map((c) => c.text), blocks.map((b) => b.text), 'undone together');

  // Opened again: nothing it brought before is added twice.
  await give(); await until(`document.getElementById('sheetDlg').open`, 'the window');
  assert.match(await text('sheetWhat'), /has 3 block changes to choose from in Pending review\./);
  assert.match(await text('sheetNote'), /5 already in your project/);
  await click('sheetCancel');

  // From Compare returned review, in QC.
  await js(`document.querySelector('#modeSw [data-mode=qc]').click(); true`); await sleep(800);
  await js(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); document.querySelector('#ind [data-key=qc]').click(); document.getElementById('qcCompareReturned').click(); true`);
  await until(`document.getElementById('reviewCompareDlg').open`, 'Compare returned review');
  await js(`(async () => { const d = new DataTransfer(); d.items.add(new File([await (await fetch('/__sheet')).blob()], 'Film QC notes.xlsx')); const i = document.getElementById('reviewCompareFile'); i.files = d.files; i.dispatchEvent(new Event('change')); return 1; })()`);
  await until(`document.getElementById('sheetDlg').open`, 'the window, from QC');
  await click('sheetGo');
  assert.match(await text('toast'), /block changes to choose from/);
  await click('pendingRestNo'); await click('pendingAccept'); await sleep(600);
  assert.deepEqual((await now()).cues.map((c) => c.text), blocks.map((b) => b.text), 'rejected');

  // Another spreadsheet, and another project's.
  await filled([{ ...blocks[0], uid: uid(99) }], {}); await give(); await sleep(600);
  assert.match(await text('toast'), /None of its blocks are in this project/);

  // A long script, on a slow computer.
  const long = Array.from({ length: 2500 }, (_, i) => ({ uid: uid(i + 1), start: i * 3, end: i * 3 + 2, text: `Block ${i + 1}: she crosses the hall and looks up at the clock, then turns away again.` }));
  await js(`document.querySelector('#modeSw [data-mode=write]').click(); true`); await sleep(600);
  await open(long); await sleep(2500);
  await js(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); true`);
  await filled(long, Object.fromEntries(Array.from({ length: 300 }, (_, i) => (i % 3 ? [[`H${i * 8 + 2}`, 'A note.']] : [[`G${i * 8 + 2}`, 'Reword'], [`H${i * 8 + 2}`, `New words ${i}.`]])).flat()));
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await js('__long.length = 0; true');
  const timed = async (label, go, done) => { await js('__long.length = 0; true'); const t = Date.now(); await go(); await until(done, label, 60); await sleep(1500); console.log(`6×, 2,500 blocks: ${label}: ready in ${Date.now() - t - 1500} ms; long tasks ${JSON.stringify((await js('__long')).sort((a, b) => b - a).slice(0, 4))} ms`); };
  await timed('reading it', give, `document.getElementById('sheetDlg').open`);
  await timed('bringing it in', () => js(`document.getElementById('sheetGo').click(); true`), `document.querySelectorAll('.prow').length === 100`);
  await js(`document.getElementById('pendingRestOk').click(); true`);
  await timed('100 changes accepted', () => js(`document.getElementById('pendingAccept').click(); true`), `document.getElementById('listTabs').hidden`);
  await send('Emulation.setCPUThrottlingRate', { rate: 1 }); await sleep(800);
  assert.equal((await now()).cues.filter((c) => c.text.startsWith('New words')).length, 100);
  assert.deepEqual(await js('__errors'), []);
  console.log('QC spreadsheet back in: passed');
} finally { await stop(); server.close(); }
