// Blocks that end where their reading does keep doing so, in headless, muted Chrome at 6× CPU
// slowdown, with a stand-in Piper whose readings last a tenth of a second a letter: after
// typing, V, replaced words, a new voice or way of saying a word, a deleted or moved neighbour, and a
// change of mode, in new blocks and Frazier scripts, which are timed
// to their readings as they open when they use their own voice.
// Usage: node scripts/refit-smoke.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { findChrome, startChrome } from './chrome.mjs';

const APP = new URL('../app/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const RATE = 8000, secsOf = (text) => text.length / 10;
function wav(secs) {
  const n = Math.round(secs * RATE), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(i % 20 < 10 ? 3000 : -3000, 44 + i * 2);
  return b;
}
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/seed') { res.setHeader('content-type', 'text/html'); return res.end('<p>seed'); }
  if (path === '/tts/voices') { res.setHeader('content-type', 'application/json'); return res.end('{"en_US-test-medium":{}}'); }
  if (path === '/tts/synthesize') {
    let body = '';
    for await (const c of req) body += c;
    const { text, length_scale: scale } = JSON.parse(body);
    return setTimeout(() => res.end(wav(secsOf(text) * scale)), 150);
  }
  try {
    const body = await readFile(join(APP, normalize(path.endsWith('/') ? path + 'index.html' : path).replace(/^(\.\.[/\\])+/, '')));
    res.setHeader('content-type', TYPES[extname(path) || '.html'] || 'application/octet-stream');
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
const wait = async (expression, what) => {
  for (let i = 0; i < 100; i++) { if (await js(expression).catch(() => false)) return; await sleep(50); }
  throw Error(`Timed out: ${what}`);
};
const key = async (k, code, modifiers = 0) => {
  const p = { key: k, code, modifiers, windowsVirtualKeyCode: { Enter: 13, Escape: 27 }[code] };
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
  await sleep(50);
};
// Clicks a block open and types over its words.
const retype = async (n, text) => {
  await js(`document.querySelectorAll('#list .row')[${n}].click(); edText.focus(); edText.select(); true`);
  await send('Input.insertText', { text }); await key('Escape', 'Escape');
};
const row = (n) => js(`document.querySelectorAll('#list .row')[${n}].click(); document.activeElement.blur(); true`);
const blocks = () => js(`JSON.parse(localStorage.getItem('scribecue.v1')).cues.map(({ start, end, text, auto }) => ({ start, len: +(end - start).toFixed(2), text, auto: !!auto }))`);
// The blocks, once this is true of them or after a few seconds: readings and the autosave take a moment.
const until = async (ok) => {
  let b = [];
  for (let i = 0; i < 50; i++) { b = await blocks(); if (ok(b)) break; await sleep(100); }
  return b;
};
const settings = { welcome: '1', seenVersion: '999.0.0', updates: '0', setupModes: '{"write":true,"transcribe":true,"qc":true,"record":true}', loops: '{"write":true,"transcribe":true}', proof: '{"warn":false}', tts: JSON.stringify({ on: true, voice: 'piper:en_US-test-medium' }) };
// Opens Scribecue with these blocks: [start, end, text, follows its reading].
async function open(list, mode = 'write', extra = {}) {
  await send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await send('Page.navigate', { url: site + 'seed' }); await wait(`document.body?.textContent === 'seed'`, 'the seed page');
  const cues = list.map(([start, end, text, auto = true]) => ({ start, end, text, ...(auto ? { auto: true } : {}) }));
  await js(`localStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify({ ...settings, mode, v1: JSON.stringify({ cues }), ...extra })})) localStorage.setItem('scribecue.' + k, v); true`);
  await send('Page.navigate', { url: site }); await wait(`document.readyState === 'complete' && typeof edText === 'object' && document.querySelectorAll('#list .row').length === ${list.length}`, 'the blocks opening'); await sleep(400);
  await js(`for (const d of document.querySelectorAll('dialog[open]')) d.close(); true`);
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
}
const near = (a, text, why) => assert.ok(Math.abs(a - secsOf(text)) < 0.1, `${why}: ${a} s, and the reading takes about ${secsOf(text)} s`);
let failed = 0;
async function check(name, fn) {
  try { await fn(); console.log(`ok: ${name}`); } catch (e) { failed++; console.log(`FAILED: ${name}\n  ${e.message.split('\n')[0]}`); }
}
const LONG = 'He walks slowly to the old wooden door now.', SHORT = 'He waits.';

try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const fits = (n, text) => (b) => b[n] && Math.abs(b[n].len - secsOf(text)) < 0.1;
  const follows = async (n, text, why) => { const b = await until(fits(n, text)); near(b[n].len, text, why); return b; };
  const squeezed = [[1, 3, LONG], [3, 4, SHORT], [20, 21, SHORT]];
  const openSqueezed = async () => {
    await open(squeezed); await row(0); await sleep(900);
    assert.equal((await blocks())[0].len, 2, 'it stops at the next block');
  };
  await check('typing', async () => { await open([[1, 2, SHORT], [20, 21, SHORT]]); await retype(0, LONG); await follows(0, LONG, 'typed'); });
  await check('deleting the block after it, and undo', async () => {
    await openSqueezed();
    await js(`document.querySelectorAll('#list .row')[1].click(); edDel.click(); true`);
    assert.equal((await follows(0, LONG, 'after the delete')).length, 2);
    await js(`document.activeElement.blur(); true`); await key('z', 'KeyZ', 2);
    const b = await until((x) => x.length === 3);
    assert.deepEqual([b.length, b[0].len], [3, 2], 'undone in one step');
  });
  await check('moving the block after it', async () => {
    await openSqueezed();
    await js(`document.querySelectorAll('#list .row')[1].click(); edStart.focus(); edStart.value = '00:00:03:12'; edStart.blur(); true`);
    const b = await until((x) => x[1].start > 3 && x[0].len > 2);
    assert.ok(Math.abs(b[0].len - (b[1].start - 1)) < 0.01, `it takes the room there is: ${b[0].len} s`);
  });
  await check('nudging the block after it', async () => {
    await openSqueezed(); await row(1);
    for (let i = 0; i < 2; i++) await js(`edFwd.click(); true`);
    const b = await until((x) => x[1].start > 3 && x[0].len > 2);
    assert.ok(b[1].start > 3 && Math.abs(b[0].len - (b[1].start - 1)) < 0.01, `it takes the room there is: ${b[0].len} s`);
  });
  await check('words typed in Transcribe mode, then Write mode', async () => {
    await open([[1, 2, SHORT], [20, 21, SHORT]], 'transcribe'); await retype(0, LONG);
    await js(`document.querySelector('#modeSw [data-mode="write"]').click(); true`);
    await row(0); await follows(0, LONG, 'in Write');
  });
  // A Frazier script, its timings left as they are.
  const importAdc = async () => {
    await open([]);
    const adc = JSON.stringify({ base_speed: 100, cue_points: [{ start: 1000, end: 2500, text: '<p>He waits.</p>' }, { start: 20000, end: 21500, text: '<p>Later on.</p>' }] });
    await js(`(() => { const dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(adc)}], 'script.adc')); window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return true; })()`);
    await wait(`importDlg.open`, 'the question about its timings');
    await js(`importDlg.querySelector('[data-choice="leave"]').click(); true`);
    await row(0); await sleep(900);
    assert.equal((await blocks())[0].len, 1.5, 'it keeps the script’s timing');
  };
  await check('a Frazier script: typing', async () => { await importAdc(); await retype(0, LONG); await follows(0, LONG, 'typed'); });
  await check('a Frazier script: reading a block with V, and undo', async () => {
    await importAdc();
    await key('v', 'KeyV'); await follows(0, SHORT, 'read');
    assert.match(await js(`document.getElementById('toast').textContent`), /The block now ends where the reading finishes/);
    await key('z', 'KeyZ', 2);
    const b = await until((x) => x[0].len === 1.5);
    assert.deepEqual([b[0].len, b[0].auto], [1.5, false], 'undone in one step');
  });
  await check('V on a block with too little room', async () => {
    await open([[1, 1.5, LONG, false], [3, 4, SHORT, false]]); await row(0);
    await key('v', 'KeyV');
    const b = await until((x) => x[0].len === 2);
    assert.deepEqual([b[0].len, b[1].len], [2, 1]);
    assert.match(await js(`document.getElementById('toast').textContent`), /next block starts first/);
  });
  await check('a Frazier script: playing past a block', async () => {
    await importAdc();
    await js(`window.heard = 0; import('./js/tts.js').then(({ tts }) => setInterval(() => { if (tts.speaking) heard++; }, 20)); true`);
    await key(' ', 'Space'); await wait(`heard > 5`, 'the reading'); await sleep(2000);
    await key(' ', 'Space');
    const b = await blocks();
    assert.deepEqual([b[0].len, b[0].auto], [1.5, false]);
  });
  await check('a Frazier script: replacing words', async () => {
    await importAdc(); await row(1);
    await js(`frFind.value = 'He waits.'; frWith.value = ${JSON.stringify(LONG)}; frFind.dispatchEvent(new Event('input')); frAll.click(); true`);
    await row(0);
    const b = await follows(0, LONG, 'replaced');
    assert.equal(b[1].len, 1.5, 'a block without the words keeps its timing');
  });
  await check('a Frazier script: a block’s own voice', async () => {
    await importAdc();
    await js(`edVoice.focus(); edVoice.value = 'piper:en_US-test-medium'; edVoice.dispatchEvent(new Event('change', { bubbles: true })); true`);
    await follows(0, SHORT, 'with its own voice');
  });
  await check('a Frazier script: how a word sounds', async () => {
    await importAdc();
    await key('P', 'KeyP', 9); await wait(`sayDlg.open`, 'Sounds like');
    await js(`(() => { const [w, as] = sayDlg.querySelectorAll('#sayRows input'); w.value = 'waits'; as.value = 'waits and waits and waits'; for (const x of [w, as]) x.dispatchEvent(new Event('input', { bubbles: true })); sayDlg.close(); return true; })()`);
    await follows(0, 'He waits and waits and waits.', 'said longer');
  });
  // A Frazier script read with its own Google voice, by a stand-in for Google.
  const VOICE = 'en-US-Standard-C';
  const importGoogle = async (fail = '', extra = {}) => {
    const voices = [{ name: VOICE, languageCodes: ['en-US'], ssmlGender: 'FEMALE' }];
    const tts = JSON.stringify({ on: true, voice: 'google:' + VOICE, ...extra });
    await open([], 'write', { tts, googleTts: JSON.stringify({ key: 'test', voices }) });
    await js(`(() => { const real = window.fetch; window.fetch = async (url, init) => {
      if (!String(url).includes('googleapis.com')) return real(url, init);
      if (!String(url).includes('synthesize')) return new Response(${JSON.stringify(JSON.stringify({ voices }))});
      const { input: { text }, audioConfig: { speakingRate: speed } } = JSON.parse(init.body);
      if (text === ${JSON.stringify(fail)}) return new Response('{}', { status: 500 });
      const wav = new Uint8Array(await (await real('tts/synthesize', { method: 'POST', body: JSON.stringify({ text, length_scale: 1 / speed }) })).arrayBuffer());
      let s = ''; for (const b of wav) s += String.fromCharCode(b);
      return new Response(JSON.stringify({ audioContent: btoa(s) }));
    }; return true; })()`);
    const adc = JSON.stringify({ base_speed: 100, voice: VOICE, cue_points: [{ start: 1000, end: 2500, text: `<p>${fail || SHORT}</p>` }, { start: 20000, end: 21500, text: '<p>Later on.</p>' }] });
    await js(`(() => { const dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(adc)}], 'script.adc')); window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return true; })()`);
    await wait(`document.querySelectorAll('#list .row').length === 2`, 'the script');
  };
  const said = () => js(`document.getElementById('toast').textContent`);
  await check('a Frazier script with its own voice: timed as it opens, and undo', async () => {
    await importGoogle();
    await follows(0, SHORT, 'the first block'); await follows(1, 'Later on.', 'the second');
    assert.match(await said(), /Loaded 2 blocks from script.adc.*Timed to its readings: updated 2 of 2 blocks/);
    assert.equal(await js(`!!document.querySelector('dialog[open]')`), false, 'nothing is asked');
    await js(`document.activeElement.blur(); true`); await key('z', 'KeyZ', 2);
    const b = await until((x) => x.length === 2 && x[0].len === 1.5);
    assert.deepEqual(b.map((x) => x.len), [1.5, 1.5], 'undo brings its timings back');
  });
  await check('a Frazier script with its own voice: a block Google can’t read', async () => {
    await importGoogle('Nobody has read this.'); // not kept from the script before
    const b = await follows(1, 'Later on.', 'the one it read');
    assert.equal(b[0].len, 1.5, 'the other keeps its timing');
    assert.match(await said(), /1 block couldn’t be read, and kept the script’s timing/);
  });
  await check('a Frazier script with its own voice: set to leave timings alone', async () => {
    await importGoogle('', { onImport: 'leave' }); await sleep(1500);
    assert.deepEqual((await blocks()).map((x) => x.len), [1.5, 1.5]);
  });
} finally { stop(); server.close(); ws.close(); }
if (failed) { console.log(`${failed} failed`); process.exitCode = 1; } else console.log('Blocks keep ending where their readings do');
