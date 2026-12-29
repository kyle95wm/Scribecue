// Description track, Full mix and Extended video open in windows of their own and wait for
// their button. Stop, closing the window and opening another script while one runs work too.
// In headless, muted Chrome at 6× CPU slowdown. Needs a Scribecue running with Piper.
// Usage: node scripts/export-wait-smoke.mjs [folder for screenshots]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { findChrome, startChrome } from './chrome.mjs';

const APP = new URL('../app/', import.meta.url).pathname, shots = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
// Piper's voices come from a Scribecue that's running.
const PIPER = process.env.PIPER || 'http://localhost:8484/tts';
let delay = 0; // how long each answer from Piper takes, so there's time to press Stop
const server = createServer(async (req, res) => {
  if (req.url.startsWith('/tts/')) {
    if (!req.url.includes('voices')) await new Promise((r) => setTimeout(r, delay));
    const body = []; for await (const c of req) body.push(c);
    try {
      const r = await fetch(PIPER + req.url.slice(4), { method: req.method, headers: { 'content-type': req.headers['content-type'] || 'application/json' }, body: body.length ? Buffer.concat(body) : undefined });
      res.statusCode = r.status; res.setHeader('content-type', r.headers.get('content-type') || ''); res.end(Buffer.from(await r.arrayBuffer()));
    } catch { res.statusCode = 502; res.end(); }
    return;
  }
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
const shoot = async (name) => { if (shots) await writeFile(join(shots, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); };
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const until = async (test, what, ms = 60000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) if (await js(test)) return; throw Error(`Timed out: ${what}. ${await js(`JSON.stringify({ focus: document.activeElement.id, job: [document.getElementById("jobBox").hidden, document.getElementById("jobText").textContent], status: [...document.querySelectorAll("dialog[open] [role=status]")].map((e) => e.textContent), toast: document.getElementById("toast").textContent, saved: __saved, errors: __errors })`)}`); };
const enter = (type, autoRepeat = false) => send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, autoRepeat, ...(type === 'keyDown' ? { text: '\r' } : {}) });
const saved = () => js(`__saved.length`);
// The Export window, with this export picked, then Enter held a moment, as a slow press does.
const pick = async (value) => {
  await js(`(() => { document.querySelector('[data-act=exportDialog]').click(); const i = document.querySelector('input[name=expPick][value=${value}]'); i.click(); i.focus(); return 1; })()`);
  await enter('keyDown'); await enter('keyDown', true); await enter('keyDown', true); await enter('keyUp');
  await sleep(600);
};
const seen = (id) => js(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && (e.id === '${id}' || document.getElementById('${id}').contains(e)); })()`);
const closeAll = () => js(`document.querySelectorAll('dialog[open]').forEach((d) => d.close()); true`);

try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__saved = []; window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); window.confirm = () => true; delete window.showSaveFilePicker;
    const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) __saved.push(this.download); else click.call(this); };` });
  await size(1440, 900);
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await send('Page.navigate', { url: site }); await sleep(2500);
  await js(`localStorage.clear(); for (const [k, v] of Object.entries({ welcome: '1', seenVersion: '999.0.0', updates: '0', mode: 'write', setupModes: '{"write":true,"transcribe":true,"qc":true,"record":true}', loops: '{"write":true,"transcribe":true}', tts: JSON.stringify({ on: true, voice: 'piper:en_US-lessac-medium', onImport: 'leave' }) })) localStorage.setItem('scribecue.' + k, v); location.reload(); true`);
  await sleep(4000);
  // A script and a minute of quiet programme.
  await js(`(() => { const n = 48000 * 60, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 48000, true); b.setUint32(28, 96000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 2, true);
    const dt = new DataTransfer(); dt.items.add(new File([b], 'programme.wav', { type: 'audio/wav' }));
    dt.items.add(new File(['1\\n00:00:01,000 --> 00:00:04,000\\nA door opens.\\n\\n2\\n00:00:10,000 --> 00:00:14,000\\nShe walks in.\\n'], 'one.srt'));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`);
  await sleep(4000); await closeAll();
  await js(`document.getElementById('ttsExtendedAll').click(); true`); await sleep(500);

  const text = (id) => js(`document.getElementById('${id}').textContent`), hidden = (id) => js(`document.getElementById('${id}').hidden`);
  const press = (id) => js(`document.getElementById('${id}').click(); true`);
  const LIST = [['exportTrack', 'trackDlg', 'ttsExport', 'ttsExportStop', 'ttsExportStatus', 'the description track', 'trackClose'],
    ['exportMix', 'mixDlg', 'ttsMixExport', 'ttsMixStop', 'ttsMixStatus', 'the full mix', 'mixClose'],
    ['exportExtended', 'extDlg', 'ttsExtVideoExport', 'ttsExtStop', 'ttsExtStatus', 'the extended video', 'extClose']];
  // Stop, in the window and then under the header, while the readings are being made.
  // A new base speed each time, so the readings have to be made again.
  let base = 1;
  const fresh = () => js(`(async () => { const t = await import('./js/tts.js'); t.setTtsOption('base', ${(base += 0.02).toFixed(2)}); return 1; })()`);
  delay = 1200;
  for (const [value, dlg, button, stopId, status, what, close] of LIST) {
    for (const [where, closed] of [[stopId, false], ['jobStop', true]]) {
      await fresh(); await pick(value); await press(button);
      await until(`!document.getElementById('jobBox').hidden`, `${value}: progress under the header`, 5000);
      assert.equal(await js(`document.querySelector('#${dlg} .expopts').inert`), true, `${value}: its choices are fixed while it runs`);
      if (closed) await press(close); else await shoot(`${value}-running`);
      await press(where);
      await until(`document.getElementById('jobBox').hidden`, `${value}: ${where}`, 8000);
      assert.equal(await text(status), closed ? '' : `Stopped ${what}.`);
      assert.equal(await text('toast'), `Stopped ${what}.`);
      assert.equal(await saved(), 0); assert.equal(await hidden(button), false);
      assert.equal(await js(`document.querySelector('#${dlg} .expopts').inert`), false);
      await closeAll();
    }
  }
  // A second export waits its turn, and the window can be opened again while the first runs.
  await fresh(); await pick('exportMix'); await press('ttsMixExport'); await sleep(200); await press('mixClose');
  await pick('exportTrack'); await press('ttsExport');
  assert.equal(await text('ttsExportStatus'), 'Wait for the other export to finish first.');
  await closeAll(); await pick('exportMix');
  assert.equal(await js(`document.activeElement.id`), 'ttsMixStop'); assert.equal(await hidden('jobBox'), false, 'a held Enter doesn’t press Stop');
  await press('ttsMixStop'); await until(`document.getElementById('jobBox').hidden`, 'the first to stop', 8000); await closeAll();
  // The way to the voices.
  await pick('exportMix'); await js(`document.querySelector('#mixDlg .expsettings').click(); true`); await sleep(300);
  assert.equal(await js(`!document.getElementById('mixDlg').open && document.getElementById('settingsDlg').open`), true);
  await closeAll();
  console.log('Stop, one at a time, and reopening: passed');
  delay = 0;

  for (const [value, button, status, setting] of [
    ['exportTrack', 'ttsExport', 'ttsExportStatus', 'ttsTrackAs'],
    ['exportMix', 'ttsMixExport', 'ttsMixStatus', 'ttsMixAs'],
    ['exportExtended', 'ttsExtVideoExport', 'ttsExtStatus', 'ttsExtNarration'],
  ]) {
    for (const [w, h] of [[900, 500], [1440, 900]]) {
      await size(w, h); await pick(value);
      assert.equal(await js(`document.getElementById('${button}').disabled`), false, `${button} is ready`);
      assert.equal(await js(`document.activeElement.id`), button, `${value}: the button has the focus`);
      assert.equal(await js(`document.getElementById('${status}').textContent`), '', `${value}: nothing has started`);
      assert.equal(await saved(), 0, `${value}: nothing is saved`);
      assert.ok(await seen(button), `${value}: the button shows at ${w} × ${h}`);
      console.log(value, `${w}x${h}`, 'waits; setting in view:', await seen(setting));
      await shoot(`${value}-${w}`);
      if (w === 900) await closeAll();
    }
    const blocks = await js(`document.querySelectorAll('#list .row').length`);
    await enter('keyDown'); await enter('keyUp');
    assert.equal(await js(`document.querySelectorAll('#list .row').length`), blocks, `${value}: Enter doesn't make a block behind the window`);
    // Closed while it runs, it carries on, and what it said is there when opened again.
    if (value === 'exportMix') await press('mixClose');
    await until(`/^(Saved|Couldn)/.test(document.getElementById('${status}').textContent)`, `${value} to save`, 30000);
    console.log(value, 'then Enter:', await js(`document.getElementById('${status}').textContent`), await js(`__saved.join(', ')`));
    assert.ok(await saved(), `${value}: Enter starts it`);
    await js(`__saved.length = 0; true`); await pick(value); await shoot(`${value}-done`);
    assert.match(await text(status), /^Saved/); await closeAll(); await sleep(100);
    assert.equal(await text(status), '', `${value}: cleared once it's been seen`);
  }
  // The pause list has no settings, so it still saves straight away.
  await pick('exportPauses'); await until(`__saved.length > 0`, 'the pause list');
  await closeAll(); await js(`__saved.length = 0; true`);
  // Opening another script stops an export, rather than waiting for ever.
  delay = 1200; await fresh(); await pick('exportMix'); await press('ttsMixExport'); await sleep(300); await press('mixClose');
  await js(`(() => { const dt = new DataTransfer(); dt.items.add(new File(['1\\n00:00:01,000 --> 00:00:04,000\\nAnother script.\\n'], 'two.srt'));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`);
  await until(`document.getElementById('list').textContent.includes('Another script')`, 'the other script', 15000);
  assert.equal(await hidden('jobBox'), true); assert.equal(await saved(), 0);
  assert.deepEqual(await js(`__errors`), []);
  console.log('Export windows: passed');
} finally { ws.close(); await stop(); server.close(); }
