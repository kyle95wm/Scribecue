// A project's takes in Google Drive, on two computers with the same account: two headless,
// muted Chromes at a CPU slowdown, each with Chrome's fake microphone. Serves Scribecue
// itself, with Google (the sign-in helper and Drive) stood in for by this script.
//
// A, with a project in Drive, picks Record: the project is saved there on the way in, and A is
// offered to keep the takes there too. A records one, turns it on, and records another, with
// no click. B opens the project from Drive, picks Record, and downloads the takes. B chooses
// the other take and records one of its own; A, coming back to the window, has both. A deletes
// a take, which goes from Drive when A leaves Record. A folder of many takes is downloaded at
// the slowdown, for long tasks. A deletes them from Drive, and both keep theirs.
//
// Usage: node scripts/takes-drive-smoke.mjs [slowdown]
//   CHROME=/path/to/chrome to choose the browser; SHOTS=folder to save screenshots; MANY=how
//   many takes the long download has (default 60)
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome } from './chrome.mjs';
import { crc32 } from '../app/js/zip.js';

const [,, slowdown = '6'] = process.argv;
const MANY = Number(process.env.MANY || 60), shots = process.env.SHOTS;
const APP = fileURLToPath(new URL('../app/', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const work = mkdtempSync(join(tmpdir(), 'scribecue-takesdrive-'));
const chrome = findChrome();
if (!chrome) { console.error('No Chrome or Chromium found. Set CHROME to its path.'); process.exit(1); }

// ---- Scribecue, and Google as far as it's used

const files = new Map(), uploads = new Map(), log = [];
let n = 0;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const inBin = (f) => !!f && (f.trashed || f.parents?.some((p) => inBin(files.get(p))));
const meta = (f) => ({ id: f.id, name: f.name, mimeType: f.mimeType, headRevisionId: `${f.id}-${f.rev || 1}`, modifiedTime: new Date(1.8e12 + (f.rev || 1)).toISOString(), trashed: inBin(f) });
const add = (m, body = null) => { const id = `drive${++n}`; files.set(id, { id, rev: 1, body, ...m }); return files.get(id); };
// The parts of Drive's search that Scribecue uses.
function matches(f, q) {
  if (/trashed=false/.test(q) && inBin(f)) return false;
  const parent = q.match(/'([^']+)' in parents/)?.[1]; if (parent && !f.parents?.includes(parent)) return false;
  const name = q.match(/(?:^|and )name='([^']+)'/)?.[1]; if (name && f.name !== name) return false;
  const type = q.match(/mimeType='([^']+)'/)?.[1]; if (type && f.mimeType !== type) return false;
  for (const [, k, v] of q.matchAll(/appProperties has \{ key='([^']+)' and value='([^']+)' \}/g)) if (f.appProperties?.[k] !== v) return false;
  return true;
}
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), origin = `http://127.0.0.1:${server.address().port}`, p = url.pathname;
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE', 'access-control-allow-headers': req.headers['access-control-request-headers'] || '*', 'access-control-expose-headers': 'Location' };
  const json = (body, status = 200, more = {}) => { res.writeHead(status, { ...cors, 'content-type': 'application/json', ...more }); res.end(JSON.stringify(body)); };
  const body = () => new Promise((ok) => { const parts = []; req.on('data', (c) => parts.push(c)); req.on('end', () => ok(Buffer.concat(parts))); });
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (p.startsWith('/google/')) return json({ access: 'acc', expires: 3599 });
  if (p.includes('/drive/v3/')) {
    assert.equal(req.headers.authorization, 'Bearer acc');
    if (p === '/drive/v3/about') return json({ storageQuota: { usage: '0' } });
    if (p === '/drive/v3/files' && req.method === 'GET') {
      if (url.searchParams.get('spaces') === 'appDataFolder') return json({ files: [] });
      // In pages of 25, so going on to the next one is tried.
      const all = [...files.values()].filter((f) => matches(f, url.searchParams.get('q') || '')), at = Number(url.searchParams.get('pageToken') || 0);
      return json({ files: all.slice(at, at + 25).map(meta), ...(all.length > at + 25 && /nextPageToken/.test(url.searchParams.get('fields')) ? { nextPageToken: String(at + 25) } : {}) });
    }
    if (p === '/drive/v3/files' && req.method === 'POST') return json(meta(add(JSON.parse(await body()))));
    if (p === '/upload/drive/v3/files' && url.searchParams.get('uploadType') === 'multipart') {
      const text = String(await body()), boundary = req.headers['content-type'].match(/boundary=(.+)/)[1], [, head, content] = text.split(`--${boundary}`);
      return json(meta(add(JSON.parse(head.split('\r\n\r\n')[1]), Buffer.from(content.split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, '')))));
    }
    if (p === '/upload/drive/v3/files' && req.method === 'POST') {
      const u = `up${++n}`; uploads.set(u, { meta: JSON.parse(await body()), size: Number(req.headers['x-upload-content-length']) });
      return json({}, 200, { location: `${origin}/upload/drive/v3/files?uploadType=resumable&upload_id=${u}` });
    }
    if (p === '/upload/drive/v3/files' && req.method === 'PUT') {
      const u = uploads.get(url.searchParams.get('upload_id')), bytes = await body();
      assert.equal(bytes.length, u.size);
      log.push(`sent ${u.meta.name}`);
      return json(meta(add(u.meta, bytes)));
    }
    const id = p.match(/\/files\/([^/]+)$/)?.[1], f = files.get(id);
    if (!f) return json({ error: 'notFound' }, 404);
    if (p.startsWith('/upload/')) { f.body = await body(); f.rev++; return json(meta(f)); }
    if (req.method === 'PATCH') { Object.assign(f, JSON.parse(await body())); return json(meta(f)); }
    if (req.method === 'DELETE') { files.delete(id); res.writeHead(204, cors); return res.end(); }
    if (url.searchParams.get('alt') === 'media') { log.push(`read ${f.name}`); res.writeHead(200, { ...cors, 'content-type': 'application/octet-stream' }); return res.end(f.body); }
    return json(meta(f));
  }
  let path = normalize(join(APP, decodeURIComponent(p === '/' ? '/index.html' : p)));
  if (!path.startsWith(APP)) { res.writeHead(403); return res.end(); }
  let text;
  try { if (statSync(path).isDirectory()) path = join(path, 'index.html'); text = readFileSync(path); } catch { res.writeHead(404); return res.end(); }
  if (p.endsWith('/js/config.js')) text = String(text).replace(/GOOGLE_CLIENT_ID = '[^']*'/, "GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com'").replace(/export const SIGNIN = .*/, `export const SIGNIN = '${origin}';`);
  if (p.endsWith('/js/googledrive.js')) text = String(text).replaceAll('https://www.googleapis.com', origin);
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(text);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}/`;

// ---- the two computers

const running = [];
async function browser(name) {
  const child = spawn(chrome, ['--headless=new', '--mute-audio', '--no-first-run', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required',
    '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--remote-debugging-port=0', `--user-data-dir=${join(work, name)}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  running.push(child);
  const port = await new Promise((ok, no) => { let err = ''; child.stderr.on('data', (d) => { err += d; const m = /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(err); if (m) ok(m[1]); }); child.once('exit', () => no(Error('Chrome stopped: ' + err.slice(-300)))); });
  const t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails).slice(0, 600)); return m.result.result.value; };
  const text = (sel) => js(`document.querySelector(${JSON.stringify(sel)})?.textContent||''`);
  const wait = async (expression, what = expression, tries = 240) => { for (let i = 0; i < tries; i++) { if (await js(expression).catch(() => false)) return; await sleep(250); } throw Error(`${name} timed out: ${what} — toast: ${await text('#toast')}; button: ${await text('#recDrive')}; ${await text('#recCount')}; errors: ${await js('JSON.stringify(window.__errors)')}`); };
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const ready = () => js(`window.showDirectoryPicker=undefined;window.confirm=(t)=>{window.__asked=t;return true};window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason?.stack||e.reason)));window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});true`);
  const load = async (setup) => {
    await send('Page.navigate', { url: site }); await sleep(1500);
    if (setup) { await js(`window.__stale=1;${setup};Storage.prototype.setItem=()=>{};location.reload();true`); await wait(`!window.__stale && document.readyState==='complete'`, 'loaded'); }
    await sleep(2000); await ready();
  };
  const click = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).click();true`);
  const key = async (k, code, vk) => { const q = { key: k, code, windowsVirtualKeyCode: vk }; await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...q }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...q }); await sleep(200); };
  const longest = async () => { const l = await js('__long'); await js('__long.length=0;true'); return `${l.length} long tasks${l.length ? `, longest ${Math.max(...l)} ms` : ''}`; };
  const shot = async (f) => { if (!shots) return; const m = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${shots}/${f}.png`, Buffer.from(m.result.data, 'base64')); };
  const toast = (re) => wait(`${re}.test(document.getElementById('toast').textContent)`, String(re));
  const count = (re) => wait(`${re}.test(document.getElementById('recCount').textContent)`, String(re));
  const saved = () => wait(`document.getElementById('recDrive').textContent==='Takes in Drive'`, 'in Drive');
  const mode = (m) => click(`#modeSw [data-mode=${m}]`);
  // A take of a block, about a second and a half long.
  const record = async (block) => {
    const had = await js(`document.querySelectorAll('#recTakes .take').length`);
    await js(`document.querySelectorAll('#list .row')[${block}].click();true`); await sleep(300);
    await key('r', 'KeyR', 82);
    await wait(`document.getElementById('recGo').classList.contains('on')`, 'recording');
    await wait(`document.querySelector('video').currentTime>${[3.4, 7.4][block]}`, 'the block read');
    await key('r', 'KeyR', 82);
    await wait(`/Saved/.test(document.getElementById('recStatus').textContent)`, 'saved');
    return had;
  };
  return { name, send, js, text, wait, load, click, longest, shot, toast, count, saved, mode, record };
}
const settings = `localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true,"record":true}',
  google:'{"sealed":"s","email":"writer@example.com","projects":true}',googleSync:'{"seen":{},"synced":1}'}))localStorage.setItem('scribecue.'+k,v);`;
const uid = (k) => `00000000-0000-4000-8000-00000000000${k}`;
const cues = [{ uid: uid(1), start: 2, end: 4, text: 'A door opens.' }, { uid: uid(2), start: 6, end: 8, text: 'Sam steps inside.' }];
const project = `localStorage.setItem('scribecue.v1',JSON.stringify({dirty:true,projectId:'${uid(9)}',subName:'Pilot.srt',cues:${JSON.stringify(cues)}}));`;
// A silent 12-second WAV is enough to record against.
const openSound = (w) => w.js(`(()=>{const n=12*8000,b=new ArrayBuffer(44+n*2),v=new DataView(b),t=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));t(0,'RIFF');v.setUint32(4,36+n*2,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);t(36,'data');v.setUint32(40,n*2,true);
  const dt=new DataTransfer();dt.items.add(new File([b],'pilot.wav',{type:'audio/wav'}));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`).then(() => w.wait(`document.querySelector('video').readyState>=2`, 'the sound is open'));

const live = (f) => [...files.values()].filter((x) => !inBin(x) && f(x));
const wavs = () => live((f) => /\.wav$/.test(f.name));
const index = () => JSON.parse(String(live((f) => f.name === 'session.json')[0].body));
const saved = () => JSON.parse(String(live((f) => f.appProperties?.scribecue === 'project')[0].body));
const until = async (f, what) => { for (let i = 0; i < 160; i++) { let ok = false; try { ok = f(); } catch { /* not yet */ } if (ok) return; await sleep(250); } throw Error('Timed out: ' + what); };

try {
  const a = await browser('A'), b = await browser('B');
  await a.load(settings + project); await b.load(settings);
  await openSound(a);
  await a.click('[data-act="saveDrive"]');
  await a.wait(`document.getElementById('firstSaveDlg').open`, 'named first');
  await a.click('#firstSaveDrive');
  await a.toast(/^Saved .* to Google Drive/);
  assert.equal(saved().ownRecording ?? null, null);

  // A picks Record: the project goes to Drive with its recording, and the takes are offered.
  await a.mode('record');
  await a.wait(`document.getElementById('ownRecDlg').open`, 'asked the timecode');
  await a.click('#ownRecGo');
  await a.wait(`document.body.classList.contains('rec-own')`, 'A in Record mode');
  await until(() => saved().ownRecording?.id, 'the project in Drive names its recording, without leaving Record');
  await a.toast(/^This project is in Google Drive\. Click to keep its takes there too$/);
  assert.equal(wavs().length, 0);
  // There straight away, before a take is recorded or another block is picked.
  await a.click('#takesBtn');
  assert.equal(await a.js(`document.getElementById('recDriveItem').checkVisibility()`), true, 'Takes in Google Drive… is in the menu as Record opens');
  await a.click('#takesBtn');
  await a.record(0);
  await a.count(/^1 of 2 blocks have a take/);
  await sleep(2500);
  assert.equal(wavs().length, 0, 'nothing is sent unasked');
  assert.equal(await a.js(`document.getElementById('recDrive').hidden`), true);
  await a.click('#takesBtn');
  await a.shot('menu');
  await a.click('#recDriveItem');
  await a.wait(`document.getElementById('takesDriveDlg').open`, 'the window');
  assert.match(await a.text('#takesDriveNow'), /^On this computer only: 1 take, 1 MB\.$/);
  await a.shot('window');
  await a.click('#takesDriveGo');
  await a.wait(`/in your Google Drive\\.$/.test(document.getElementById('takesDriveNow').textContent)`, 'sent');
  assert.equal(wavs().length, 1);
  await a.shot('window-on');
  await a.click('#takesDriveClose');
  await a.longest();
  await a.record(0);
  await until(() => wavs().length === 2 && index().takes.length === 2, 'the next take goes by itself');
  await a.saved();
  console.log(`A, recording and sending a take at ${slowdown}×: ${await a.longest()}`);
  await a.shot('record');
  const [first, second] = index().takes;
  assert.deepEqual([first.chosen, second.chosen], [false, true]);

  // B opens the project from Drive and picks Record: the takes are offered, then downloaded.
  await b.click('[data-act="openDrive"]');
  await b.wait(`document.querySelectorAll('#driveList .sharedrow').length===1`, 'only the project is listed');
  await b.click('#driveList .sharedrow');
  await b.wait(`document.querySelectorAll('#list .row').length===2`, 'B has the project');
  await openSound(b);
  await b.mode('record');
  await b.wait(`document.body.classList.contains('rec-own')`, 'B in Record mode');
  await b.toast(/^2 takes from another computer are in your Google Drive\. Click to download them$/);
  await b.wait(`/^Download 2 takes \\(1 MB\\)$/.test(document.getElementById('recDrive').textContent)`, 'the button');
  await b.shot('offer');
  await b.click('#recDriveItem');
  await b.wait(`document.getElementById('takesDriveDlg').open`, 'the window');
  assert.equal(await b.js(`document.getElementById('takesDriveDelete').checkVisibility()`), false, 'no deleting what this computer doesn’t have');
  await b.shot('offer-window');
  await b.click('#takesDriveClose');
  await b.click('#recDrive');
  await b.count(/^1 of 2 blocks have a take/);
  await b.saved();
  await b.js(`document.querySelectorAll('#list .row')[0].click();true`);
  await b.wait(`document.querySelectorAll('#recTakes .take').length===2`, 'both takes');
  assert.deepEqual(await b.js(`[...document.querySelectorAll('#recTakes .use')].map(x=>x.getAttribute('aria-pressed'))`), ['false', 'true'], 'the same one chosen');
  // The same sound, byte for byte.
  const hash = `(async()=>{const r=await (await navigator.storage.getDirectory()).getDirectoryHandle('sessions');const out=[];for await(const [,d] of r.entries()){const t=await d.getDirectoryHandle('takes');for await(const [k,h] of t.entries())out.push(k+':'+[...new Uint8Array(await crypto.subtle.digest('SHA-256',await (await h.getFile()).arrayBuffer()))].join())}return out.sort().join('|')})()`;
  assert.equal(await b.js(hash), await a.js(hash));

  // B chooses the first take, and records block 2. A has both after coming back to the window.
  await b.click('#recTakes .use');
  await until(() => index().takes.find((t) => t.id === first.id).chosen, 'B’s choice is in Drive');
  await b.record(1);
  await until(() => wavs().length === 3, 'B’s take is in Drive');
  await a.js(`window.dispatchEvent(new Event('online'));true`);
  await a.count(/^2 of 2 blocks have a take/);
  await a.js(`document.querySelectorAll('#list .row')[0].click();true`); await sleep(300);
  assert.deepEqual(await a.js(`[...document.querySelectorAll('#recTakes .use')].map(x=>x.getAttribute('aria-pressed'))`), ['true', 'false'], 'B’s choice is on A');

  // A package isn't needed: the window says how to carry on.
  await a.js(`document.querySelector('[data-act=exportDialog]').click();document.querySelector('input[name=expPick][value=exportSession]').click();document.getElementById('exportGo').click();true`);
  await a.wait(`document.getElementById('recPackFolderDlg').open`, 'how to carry on');
  assert.match(await a.text('#recPackFolderSteps'), /click Download takes/);
  await a.shot('package');
  await a.click('#recPackFolderOk');

  // A reload stays in Record mode, and still keeps them there.
  await a.load(); await a.wait(`document.body.classList.contains('rec-own')`, 'A back in Record mode');
  await a.saved();

  // A deletes the second take, and leaves: it goes from Drive to the bin.
  await a.js(`(async()=>{const {deleteTake}=await import('./js/takestore.js');const r=await (await navigator.storage.getDirectory()).getDirectoryHandle('sessions');for await(const [k] of r.entries())await deleteTake(k,'${second.id}');return 1})()`);
  await a.mode('write');
  await a.wait(`document.body.classList.contains('mode-write')`, 'A in Write mode');
  await until(() => wavs().length === 2 && index().gone?.includes(second.id), 'deleted from Drive');
  assert.equal(files.size > 0 && [...files.values()].find((f) => f.name === `${second.id}.wav`).trashed, true, 'in the bin');
  await sleep(1500);
  assert.equal(live((f) => f.appProperties?.scribecue === 'project').length, 1, 'no second copy of the project');
  assert.equal(await a.js(`document.getElementById('newerDlg').open`), false);

  // Many takes, as on a new computer: the page stays responsive while they come in.
  const idx = live((f) => f.name === 'session.json')[0], folder = wavs()[0].parents, j = index();
  const wav = wavs()[0].body;
  const big = Buffer.concat([wav.subarray(0, 44), Buffer.alloc(3 * 48000 * 10)]); // 10 seconds each
  big.writeUInt32LE(big.length - 8, 4); big.writeUInt32LE(big.length - 44, 40);
  for (let k = 0; k < MANY; k++) {
    const id = `00000000-0000-4000-9000-${String(k).padStart(12, '0')}`;
    add({ name: `${id}.wav`, parents: folder, mimeType: 'audio/wav' }, big);
    j.takes.push({ ...first, id, chosen: false, made: first.made + 10 + k, size: big.length, crc: crc32(big) });
  }
  idx.body = Buffer.from(JSON.stringify(j)); idx.rev++;
  await b.longest();
  const t0 = performance.now();
  await b.js(`window.dispatchEvent(new Event('online'));true`);
  await b.wait(`/^Downloading \\d+ takes?…$/.test(document.getElementById('recDrive').textContent)`, 'progress shows');
  await b.shot('downloading');
  await b.wait(`document.querySelectorAll('#recTakes .take').length>=${MANY}||document.getElementById('recDrive').textContent==='Takes in Drive'`, 'all in', 1200);
  await b.saved();
  console.log(`B, downloading ${MANY} takes (${Math.round(MANY * big.length / 1e6)} MB) at ${slowdown}×: ${Math.round(performance.now() - t0)} ms, ${await b.longest()}`);

  assert.equal((await b.js(hash)).split('|').length, MANY + 3, 'every one is on B, and the deleted one until it closes');
  await b.js(`setTimeout(()=>{const t=performance.now();while(performance.now()-t<120);},10);true`); await sleep(600);
  assert.notEqual(await b.longest(), '0 long tasks', 'long tasks are counted');

  // B deletes them all from Drive: the takes here stay, on both.
  await b.click('#recDriveItem');
  await b.wait(`document.getElementById('takesDriveDlg').open`, 'the window');
  await b.click('#takesDriveDelete');
  await b.toast(/^Deleted the takes from your Google Drive/);
  assert.match(await b.js('__asked'), /The takes on this computer stay/);
  assert.equal(wavs().length, 0);
  assert.equal(live((f) => f.appProperties?.scribecue === 'project').length, 1, 'the project stays');
  await b.count(/^2 of 2 blocks have a take/);
  await a.mode('record');
  await a.toast(/isn’t in the Google Drive connected here any more/);
  await a.count(/^2 of 2 blocks have a take/);

  // Brought back from Drive's bin: found again the next time Record is picked.
  [...files.values()].find((f) => f.appProperties?.scribecue === 'takes').trashed = false;
  await a.mode('write'); await a.wait(`document.body.classList.contains('mode-write')`, 'A in Write mode');
  await sleep(1500);
  await a.mode('record');
  await a.wait(`/^Download \\d+ takes/.test(document.getElementById('recDrive').textContent)`, 'A is offered the ones it doesn’t have');

  for (const w of [a, b]) assert.deepEqual(await w.js('__errors'), [], w.name);
  console.log('Takes in Google Drive: all passed');
} finally {
  server.close();
  for (const c of running) c.kill('SIGKILL');
  await sleep(300);
  rmSync(work, { recursive: true, force: true, maxRetries: 5 });
  setTimeout(() => process.exit(), 100);
}
