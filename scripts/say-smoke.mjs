// Sounds like for every project, in headless, muted Chrome at 6× CPU slowdown: added from a
// block, used in another project, changed in Settings, and a long script with a long list.
// Usage: node scripts/say-smoke.mjs [folder for screenshots]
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
const shoot = async (name) => { if (shots) await writeFile(join(shots, `${name}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); };
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const row = (n) => js(`document.querySelectorAll('#list .row')[${n}].click(); true`).then(() => sleep(500));
// Opens a new script of blocks, each with its text, as a project of its own.
const open = (texts, name) => js(`(async () => { const texts = ${JSON.stringify(texts)}, tc = (s) => new Date(s * 1000).toISOString().slice(11, 23).replace('.', ',');
  const srt = texts.map((t, i) => (i + 1) + '\\n' + tc(i * 5 + 1) + ' --> ' + tc(i * 5 + 4) + '\\n' + t + '\\n').join('\\n');
  const dt = new DataTransfer(); dt.items.add(new File([srt], ${JSON.stringify(name)}));
  window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`).then(() => sleep(1500));
// Sounds like for a word in the block that's open, and what's in it.
const openSay = async (word) => { await js(`(() => { const t = document.getElementById('edText'), i = t.value.indexOf(${JSON.stringify(word)}); t.focus(); t.setSelectionRange(i, i + ${word.length});
  t.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', key: 'P', altKey: true, shiftKey: true, bubbles: true, cancelable: true })); return 1; })()`); await sleep(400); };
const rows = () => js(`(() => { const f = [...document.querySelectorAll('#sayRows input')].map((i) => i.value), e = [...document.querySelectorAll('#sayRows .every')].map((b) => b.getAttribute('aria-pressed') === 'true'); return e.map((on, i) => [f[i * 2], f[i * 2 + 1], on]); })()`);
const click = (id) => js(`document.getElementById('${id}').click(); true`).then(() => sleep(400));
const fill = (sel, v) => js(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
const stored = () => js(`(JSON.parse(localStorage.getItem('scribecue.say')) || {}).words || []`);
const blockSays = () => js(`JSON.parse(localStorage.getItem('scribecue.v1')).cues.map((c) => c.say || null)`);
const toast = () => js(`document.getElementById('toast').textContent`);
// What the browser is asked to read, instead of reading it.
const heard = async () => { await js(`__said.length = 0; true`); await click('sayTry'); return js(`__said.filter((t) => t !== '.').join('|')`); };

try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__said = []; window.__errors = []; addEventListener('error', (e) => __errors.push(e.message)); window.confirm = () => true;
    const voice = { name: 'Test', lang: 'en-US', voiceURI: 'Test', localService: true, default: true };
    speechSynthesis.getVoices = () => [voice]; speechSynthesis.speak = (u) => __said.push(u.text); speechSynthesis.cancel = () => {};
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };` });
  await size(1440, 900);
  await send('Page.navigate', { url: site }); await sleep(1500);
  await js(`localStorage.clear(); for (const [k, v] of Object.entries({ welcome: '1', seenVersion: '999.0.0', updates: '0', mode: 'write', setupModes: '{"write":true,"transcribe":true,"qc":true,"record":true}', loops: '{"write":true,"transcribe":true}', tts: JSON.stringify({ on: true, voice: 'Test', onImport: 'leave' }) })) localStorage.setItem('scribecue.' + k, v); location.reload(); true`);
  await sleep(2500);

  // From a block: Every project.
  await open(['Siobhan Ng walks in.', 'A door opens.', 'Siobhan Ng sits.'], 'one.srt');
  await row(0); await openSay('Siobhan Ng');
  assert.deepEqual(await rows(), [['Siobhan Ng', '', false]]);
  await fill('#sayRows input:nth-of-type(2)', 'shiv-awn ing');
  await js(`document.querySelector('#sayRows .every').click(); true`);
  assert.equal(await heard(), 'shiv-awn ing walks in.');
  await shoot('dialog');
  await size(720, 600); await sleep(200); await shoot('dialog-720'); await size(1440, 900);
  await click('sayDone');
  assert.match(await toast(), /“Siobhan Ng” sounds different in every project/);
  assert.deepEqual(await stored(), [['Siobhan Ng', 'shiv-awn ing']]);
  await sleep(600);
  assert.deepEqual(await blockSays(), [null, null, null], 'the blocks hold nothing of their own');

  // Another project, after a reload: said the same without adding it, and Close changes nothing.
  await js(`location.reload(); true`); await sleep(2500);
  await open(['A car stops.', 'Out steps siobhan ng.'], 'two.srt');
  await row(1); await openSay('siobhan ng');
  assert.deepEqual(await rows(), [['Siobhan Ng', 'shiv-awn ing', true]]);
  assert.equal(await heard(), 'Out steps shiv-awn ing.');
  await click('sayDone');
  assert.equal((await stored()).length, 1);

  // A QC package opened by a reviewer with a list of their own: it's read with the writer's
  // words, and changing one is for that block alone.
  await js(`(async () => { const [q, p] = await Promise.all([import('./js/qc.js'), import('./js/project.js')]);
    const project = p.toProject({ projectId: p.newIdentity(), blocks: ['A door opens.', 'Mara and Siobhan Ng sit.'].map((text, i) => ({ uid: p.newIdentity(), start: i * 5 + 1, end: i * 5 + 3, text })), settings: { mode: 'qc', ttsVoice: 'kokoro:bf_emma', ttsBase: 1, ttsSay: [['Mara', 'mah-ra']] } });
    const { writeWav } = await import('./js/audio.js'), blob = new Blob([writeWav(new Float32Array(16000).fill(.1), 16000)]);
    const file = await q.buildReview(project, async () => ({ blob, secs: 1, voice: 'kokoro:bf_emma' }), { allowEdits: true, handoff: true });
    const dt = new DataTransfer(); dt.items.add(new File([file], 'review.scribecueqc'));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return 1; })()`); await sleep(2000);
  await row(1);
  assert.equal(await js(`/missing|not read/i.test(document.getElementById('editor')?.textContent || '')`), false, 'the packaged reading still matches');
  await openSay('Mara');
  assert.equal(await js(`document.getElementById('sayDlg').open`), true);
  assert.deepEqual((await rows()).map((r) => r.slice(0, 2)), [['Mara', 'mah-ra']], 'the writer’s words, not the reviewer’s');
  assert.equal(await js(`document.querySelector('#sayRows .every').hidden && document.getElementById('sayEveryNote').hidden`), true);
  await shoot('qc');
  await click('sayDone'); await sleep(500);
  assert.deepEqual(await blockSays(), [null, null], 'looking changes nothing');
  await openSay('Mara'); await fill('#sayRows input:nth-of-type(2)', 'mar-uh'); await click('sayDone'); await sleep(600);
  assert.deepEqual(await blockSays(), [null, [['Mara', 'mar-uh']]]);
  assert.deepEqual(await stored(), [['Siobhan Ng', 'shiv-awn ing']], 'the reviewer’s list is left alone');
  await js(`location.reload(); true`); await sleep(2500);
  await row(1); await openSay('Mara');
  assert.deepEqual((await rows()).map((r) => r.slice(0, 2)), [['Mara', 'mar-uh']]);
  await click('sayDone');
  await open(['A car stops.', 'Out steps Siobhan Ng.'], 'three.srt');
  await js(`document.querySelector('[data-mode=write]')?.click(); true`); await sleep(600);

  // Settings: listed, changed and taken out.
  await js(`import('./js/tts.js').then((t) => { t.openTts(); return 1; })`); await sleep(500);
  assert.deepEqual(await js(`[...document.querySelectorAll('#everySayRows input')].map((i) => i.value)`), ['Siobhan Ng', 'shiv-awn ing']);
  await fill('#everySayRows input:nth-of-type(2)', 'shiv-AWN ing');
  assert.deepEqual(await stored(), [['Siobhan Ng', 'shiv-AWN ing']]);
  await click('everySayAdd');
  await js(`document.getElementById('everySayRows').scrollIntoView({ block: 'center' }); true`); await sleep(200); await shoot('settings');
  await size(900, 500); await sleep(200); await js(`document.getElementById('everySayRows').scrollIntoView({ block: 'center' }); true`); await shoot('settings-900'); await size(1440, 900);
  await js(`document.querySelectorAll('#everySayRows button')[1].click(); true`); await sleep(300);
  assert.deepEqual(await stored(), []);
  await js(`document.getElementById('settingsDlg').close(); true`);

  // A long script with a long list, slowed down 6×: changing a word, then moving and typing.
  await js(`localStorage.setItem('scribecue.say', JSON.stringify({ words: Array.from({ length: 300 }, (_, i) => ['Name' + i, 'nayme ' + i]) })); location.reload(); true`); await sleep(2500);
  await open(Array.from({ length: 1500 }, (_, i) => `Name${i % 400} walks slowly towards the old wooden door.`), 'long.srt');
  await row(1);
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await js(`window.__long = []; new PerformanceObserver((l) => __long.push(...l.getEntries().map((e) => Math.round(e.duration)))).observe({ type: 'longtask' }); true`);
  const during = async (fn) => { await js(`__long.length = 0; true`); await fn(); await sleep(1500); return js(`[...__long]`); };
  const typing = await during(async () => { await js(`document.getElementById('edText').focus(); true`); for (let i = 0; i < 20; i++) { await send('Input.insertText', { text: 'a' }); await sleep(60); } });
  const adding = await during(async () => { await openSay('walks'); await fill('#sayRows > input:nth-last-of-type(1)', 'wawks'); await js(`[...document.querySelectorAll('#sayRows .every')].pop().click(); true`); await click('sayDone'); });
  const own = await during(async () => { await openSay('old'); await fill('#sayRows > input:nth-last-of-type(1)', 'olde'); await click('sayDone'); });
  const all = await during(async () => { await openSay('towards'); await fill('#sayRows > input:nth-last-of-type(1)', 'toords'); await js(`document.getElementById('sayAll').click(); true`); await click('sayDone'); });
  const scan = await js(`(async () => { const s = await import('./js/saywords.js'), blocks = Array.from({ length: 1500 }, (_, i) => ({ text: 'Name' + (i % 400) + ' walks slowly towards the old wooden door.' })); const t = performance.now(); s.usedSay(s.everyWords(), blocks); return Math.round(performance.now() - t); })()`);
  console.log(`6×, 1500 blocks, 300 words: long tasks typing ${JSON.stringify(typing)}, adding one for every project ${JSON.stringify(adding)}, for one block ${JSON.stringify(own)}, in every block, as before, ${JSON.stringify(all)} ms; finding the words used ${scan} ms`);
  assert.deepEqual(await js('__errors'), []);
  console.log('ok   sounds like for every project');
} finally { ws.close(); await stop(); server.close(); }
