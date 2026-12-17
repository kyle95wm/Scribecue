// A recording file sent through Google Drive: the writer sends it, the narrator opens it in
// another browser, downloads the video and gets a new version by itself. Each runs in its own
// headless, muted Chrome at a CPU slowdown. Serves Scribecue itself, with Google (the sign-in
// helper and Drive) stood in for by this script, on the same address.
//
// A, the writer, opens a video and sends version 1 through Drive. B, the narrator, opens the
// recording file, is offered the video and downloads it. A sends version 2 while B has it
// open: B is asked, and updates. A sends version 3 while B is away: reopening Scribecue, or an
// old copy of the file, applies it without asking, and the video opens from the copy kept
// here, with no download. A starts over: B is told
// the recording ended. A stops sending: both files go from Drive.
//
// Usage: node scripts/recording-drive-smoke.mjs [video] [slowdown]
//   video: default a 1080p test video, made with ffmpeg, large enough to be offered a smaller
//          copy. ffmpeg in Docker is stood in for by one too old to make it.
//   CHROME=/path/to/chrome to choose the browser; SHOTS=folder to save screenshots
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const [,, videoArg, slowdown = '6'] = process.argv;
const KEY = 'test-api-key';
const APP = fileURLToPath(new URL('../app/', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const work = mkdtempSync(join(tmpdir(), 'scribecue-recdrive-'));
const chrome = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync);
if (!chrome) { console.error('No Chrome or Chromium found. Set CHROME to its path.'); process.exit(1); }

let videoPath = videoArg;
if (!videoPath) {
  videoPath = join(work, 'Film.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1920x1080:r=25:d=20', '-f', 'lavfi', '-i', 'sine=f=440:d=20',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '14', '-c:a', 'aac', '-shortest', videoPath]);
}
const size = statSync(videoPath).size;

// ---- Scribecue, and Google as far as it's used, on one address

const files = new Map(), uploads = new Map();
let n = 0, fetches = 0;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), origin = `http://127.0.0.1:${server.address().port}`;
  const cors = {
    'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE',
    'access-control-allow-headers': req.headers['access-control-request-headers'] || '*',
    'access-control-expose-headers': 'Location, Range, Content-Range',
  };
  const json = (body, status = 200, more = {}) => { res.writeHead(status, { ...cors, 'content-type': 'application/json', ...more }); res.end(JSON.stringify(body)); };
  const body = () => new Promise((ok) => { const parts = []; req.on('data', (c) => parts.push(c)); req.on('end', () => ok(Buffer.concat(parts))); });
  const p = url.pathname;
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (p === '/__video') { res.writeHead(200, { 'content-type': 'video/mp4', 'cache-control': 'no-store' }); return res.end(readFileSync(videoPath)); }
  // ffmpeg in Docker, built before it could make a narrator's copy.
  if (p === '/ffmpeg/status') return json({ ffmpeg: '6.1.1', burn: true });
  if (p.startsWith('/google/')) return json({ access: 'acc', expires: 3599 });
  if (p === '/drive/v3/about') return json({ storageQuota: { usage: '0' } });
  if (p === '/drive/v3/files' && req.method === 'GET') {
    const q = url.searchParams.get('q') || '';
    const list = q.includes('vnd.google-apps.folder') ? [...files.values()].filter((f) => f.folder) : [];
    return json({ files: list.map((f) => ({ id: f.id, name: f.name })) });
  }
  // A folder, or an empty file to write into later, as a recording's file is made.
  if (p === '/drive/v3/files' && req.method === 'POST') {
    const meta = JSON.parse(await body());
    const folder = meta.mimeType === 'application/vnd.google-apps.folder';
    const id = `${folder ? 'folder' : 'file'}${++n}AbCdEfGhIjK`;
    files.set(id, { id, name: meta.name, folder, parent: meta.parents?.[0], props: meta.appProperties, body: Buffer.alloc(0), anyone: false });
    return json({ id });
  }
  if (p === '/upload/drive/v3/files' && req.method === 'POST' && url.searchParams.get('uploadType') === 'resumable') {
    const meta = JSON.parse(await body()), u = `up${++n}`;
    uploads.set(u, { meta, size: Number(req.headers['x-upload-content-length']), parts: [], got: 0 });
    return json({}, 200, { location: `${origin}/upload/drive/v3/files?uploadType=resumable&upload_id=${u}` });
  }
  if (p === '/upload/drive/v3/files' && req.method === 'PUT') {
    const u = uploads.get(url.searchParams.get('upload_id'));
    if (!u) return json({ error: 'gone' }, 404);
    const bytes = await body();
    if (/^bytes \d+-\d+\/\d+$/.test(req.headers['content-range'] || '')) { u.parts.push(bytes); u.got += bytes.length; }
    if (u.got < u.size) { res.writeHead(308, { ...cors, range: `bytes=0-${u.got - 1}` }); return res.end(); }
    const id = `video${++n}AbCdEfGhIjK`;
    files.set(id, { id, name: u.meta.name, parent: u.meta.parents[0], props: u.meta.appProperties, body: Buffer.concat(u.parts), anyone: false });
    return json({ id });
  }
  // A version written over a recording's file.
  const write = p.match(/^\/upload\/drive\/v3\/files\/([^/]+)$/);
  if (write && req.method === 'PATCH') {
    const f = files.get(write[1]);
    if (!f) return json({ error: 'notFound' }, 404);
    assert.equal(url.searchParams.get('uploadType'), 'media');
    f.body = await body();
    return json({ id: f.id });
  }
  const perm = p.match(/^\/drive\/v3\/files\/([^/]+)\/permissions$/);
  if (perm && req.method === 'POST') {
    assert.deepEqual(JSON.parse(await body()), { role: 'reader', type: 'anyone' });
    files.get(perm[1]).anyone = true;
    return json({ id: 'anyoneWithLink' });
  }
  const one = p.match(/^\/drive\/v3\/files\/([^/]+)$/);
  if (one && req.method === 'DELETE') { files.delete(one[1]); res.writeHead(204, cors); return res.end(); }
  if (one && url.searchParams.get('alt') === 'media') {
    const f = files.get(one[1]);
    if (!f) return json({ error: 'notFound' }, 404);
    if (url.searchParams.get('key') !== KEY || !f.anyone || req.headers.authorization) return json({ error: 'forbidden' }, 403);
    fetches++;
    const from = Number((req.headers.range || '').match(/^bytes=(\d+)-$/)?.[1] || 0);
    res.writeHead(from ? 206 : 200, { ...cors, 'content-type': 'application/octet-stream', 'content-length': f.body.length - from, ...(from ? { 'content-range': `bytes ${from}-${f.body.length - 1}/${f.body.length}` } : {}) });
    return res.end(f.body.subarray(from));
  }
  // The app, with Google pointed here.
  let path = normalize(join(APP, decodeURIComponent(p === '/' ? '/index.html' : p)));
  if (!path.startsWith(APP)) { res.writeHead(403); return res.end(); }
  try { if (statSync(path).isDirectory()) path = join(path, 'index.html'); } catch { res.writeHead(404); return res.end(); }
  let text = readFileSync(path);
  if (p.endsWith('/js/config.js')) {
    text = String(text).replace(/GOOGLE_CLIENT_ID = '[^']*'/, "GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com'")
      .replace(/GOOGLE_API_KEY = '[^']*'/, `GOOGLE_API_KEY = '${KEY}'`).replace(/export const SIGNIN = .*/, `export const SIGNIN = '${origin}';`);
  }
  if (p.endsWith('/js/googledrive.js')) text = String(text).replaceAll('https://www.googleapis.com', origin);
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(text);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}/`;

// ---- the two browsers

const procs = [];
async function browser(name) {
  const port = 9300 + Math.floor(Math.random() * 500);
  procs.push(spawn(chrome, ['--headless=new', '--mute-audio', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${port}`,
    `--user-data-dir=${join(work, name)}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' }));
  let t;
  for (let i = 0; i < 80 && !t; i++) { await sleep(250); t = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null); }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails).slice(0, 500)); return m.result.result.value; };
  const wait = async (expression, what = expression, tries = 480) => { for (let i = 0; i < tries; i++) { if (await js(expression).catch(() => false)) return; await sleep(250); } throw Error(`${name}: timed out: ${what} — toast: ${await js(`document.getElementById('toast').textContent`).catch(() => '?')}`); };
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const watch = () => js(`window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});
    window.confirm=()=>true;window.__saved=[];const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download&&this.href.startsWith('blob:')){__saved.push({name:this.download,href:this.href});return}return click.call(this)};true`);
  const report = async () => { const long = await js(`__long`); assert.deepEqual(await js(`__errors`), []); return `${long.length} long tasks${long.length ? ` (longest ${Math.round(Math.max(...long))} ms)` : ''}`; };
  const shot = async (file) => { if (!process.env.SHOTS) return; const m = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(process.env.SHOTS, `${file}.png`), Buffer.from(m.result.data, 'base64')); };
  const click = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).click();true`);
  const toast = () => js(`document.getElementById('toast').textContent`);
  const start = async (drive) => {
    await send('Page.navigate', { url: site }); await sleep(800);
    await js(`(async()=>{localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'${drive ? `,google:'{"sealed":"s","email":"owner@example.com","projects":true}',googleSync:'{"seen":{},"synced":1}'` : ''}}))localStorage.setItem('scribecue.'+k,v);
      localStorage.setItem('scribecue.v1',JSON.stringify({dirty:false,projectId:crypto.randomUUID(),cues:[{uid:crypto.randomUUID(),start:2,end:5,text:'A door opens.'},{uid:crypto.randomUUID(),start:9,end:12,text:'Rain on the glass.'}]}));
      for(const n of ['scribecue','scribecue-takes'])await new Promise(ok=>{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=q.onblocked=ok;});
      const root=await navigator.storage.getDirectory();for await (const k of root.keys())await root.removeEntry(k,{recursive:true});location.reload();return 1})()`);
    await sleep(2500);
    await wait(`document.readyState==='complete' && !!document.getElementById('list')`, 'ready');
    await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });
    await watch();
  };
  // Opens files by dropping them on the window, as a person would.
  const drop = (list) => js(`(async()=>{const dt=new DataTransfer();for(const f of ${JSON.stringify(list)}){const b=f.url?await fetch(f.url).then(r=>r.blob()):new Blob([f.text]);dt.items.add(new File([b],f.name,{type:f.type||''}))}
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  return { send, js, wait, watch, report, shot, click, toast, start, drop };
}
const recordings = () => [...files.values()].filter((f) => f.props?.scribecue === 'recording');
const videos = () => [...files.values()].filter((f) => f.props?.scribecue === 'video');
// The writer exports a recording file, through Drive or not, and gets what was saved.
let oldFfmpegShown = false;
async function exportRecording(a, { drive = true, fresh = false } = {}) {
  await a.js(`__saved.length=0;document.getElementById('toast').textContent='';true`);
  await a.click('[data-act="exportDialog"]');
  await a.wait(`document.getElementById('exportDlg').open`, 'Export window');
  await a.js(`document.querySelector('input[name="expPick"][value="exportRecording"]').checked=true;document.getElementById('exportGo').click();true`);
  await a.wait(`document.getElementById('recFileDlg').open || document.getElementById('proofDlg')?.open`, 'Recording file window');
  if (await a.js(`!!document.getElementById('proofDlg')?.open`)) await a.js(`document.querySelector('#proofDlg .hl')?.click();true`);
  await a.wait(`document.getElementById('recFileDlg').open`, 'Recording file window');
  assert.equal(await a.js(`document.getElementById('recFileDriveRow').hidden`), false, 'Send through Google Drive is offered');
  if (await a.js(`document.getElementById('recFileDrive').getAttribute('aria-pressed')==='true'`) !== drive) await a.click('#recFileDrive');
  if (fresh) await a.click('#recFileFresh');
  // The video is sent as it is: the stand-in ffmpeg is too old to make a smaller copy, so the
  // window offers the command instead, and says why.
  if (drive && !(await a.js(`document.getElementById('recFileSmallRow').hidden`))) {
    await a.click('#recFileSmall');
    await a.wait(`!document.getElementById('recFileSmallCmds').hidden`, 'the command for an old ffmpeg');
    assert.match(await a.js(`document.getElementById('recFileNoFf').textContent`), /^The ffmpeg in Docker is too old to make it/);
    assert.match(await a.js(`document.getElementById('recFileCmd').textContent`), /-crf 26/);
    await a.shot('writer-old-ffmpeg');
    await a.click('#recFileAsIs');
    oldFfmpegShown = true;
  }
  await a.click('#recFileGo');
  if (fresh) {
    await a.wait(`document.getElementById('recFreshDlg').open`, 'start over asked');
    await a.js(`const i=document.getElementById('recFreshType');i.value='START OVER';i.dispatchEvent(new Event('input'));document.getElementById('recFreshGo').click();true`);
  }
  await a.wait(`__saved.length>0`, 'the recording file saved');
  const saved = await a.js(`(async()=>{const s=__saved[0];return {name:s.name,text:await (await fetch(s.href)).text()}})()`);
  return { ...saved, json: JSON.parse(saved.text) };
}

const a = await browser('writer'), b = await browser('narrator');
try {
  await a.start(true); await b.start(false);

  // The writer opens the video and sends version 1.
  await a.drop([{ url: '/__video', name: 'Film.mp4', type: 'video/mp4' }]);
  await a.wait(`document.body.classList.contains('has-video') && document.getElementById('video').readyState>=1`, 'the writer’s video open');
  const v1 = await exportRecording(a);
  assert.match(await a.toast(), /^Sent version 1 through Google Drive, and saved .+\. Send it to the narrator/);
  assert.equal(videos().length, 1, 'the video went to Drive');
  assert.equal(recordings().length, 1, 'the recording file went to Drive');
  assert.ok(videos()[0].anyone && recordings()[0].anyone, 'anyone with the link can read them');
  assert.equal(v1.json.version, 1);
  if (!videoArg) assert.ok(oldFfmpegShown, 'the smaller copy was offered, with the command for an old ffmpeg');
  assert.equal(v1.json.drive.id, recordings()[0].id);
  assert.equal(v1.json.video.id, videos()[0].id);
  assert.equal(v1.json.video.size, size);
  assert.ok(!recordings()[0].body.includes(Buffer.from('A door opens')), 'Drive doesn’t get the script as it is');
  console.log(`Writer sent version 1: ${await a.report()}`);

  // The narrator opens it, is offered the video, and downloads it.
  await b.drop([{ text: v1.text, name: v1.name }]);
  await b.wait(`document.body.classList.contains('mode-record')`, 'Record mode');
  await b.wait(`document.getElementById('recSessionDlg').open`, 'asked where to keep takes');
  await b.click('#recSessionBrowser');
  await b.wait(`!document.getElementById('reopenVideo').hidden && !!document.getElementById('reopenVideo').dataset.rec`, 'offered the video');
  assert.match(await b.js(`document.getElementById('reopenVideo').textContent`), /^Download the video, Film\.mp4 \(\d+ MB\)$/);
  await b.shot('narrator-offered');
  let t0 = performance.now();
  await b.click('#reopenVideo');
  await b.wait(`document.body.classList.contains('has-video') && document.getElementById('video').readyState>=1`, 'the narrator’s video open');
  console.log(`Narrator downloaded ${(size / 1e6).toFixed(1)} MB in ${Math.round(performance.now() - t0)} ms`);
  assert.doesNotMatch(await b.toast(), /may be a different copy/, 'the copy sent counts as the right video');
  // The first check found nothing newer.
  assert.equal(await b.js(`!!document.querySelector('#ind [data-key="recNewer"]')`), false);

  // On another computer, the narrator opens a session package of this recording: the video
  // sent through Drive is offered there too, as when opening the recording file.
  const c = await browser('other-computer');
  await c.start(false);
  await c.js(`(async()=>{window.showDirectoryPicker=undefined;
    const [S,R,Z]=await Promise.all([import('./js/session.js'),import('./js/recording.js'),import('./js/zip.js')]);
    const raw=${JSON.stringify(v1.json)};
    const json=S.toSession({key:R.takesKey(R.fromRecordingFile(raw)),recording:raw,app:'test'});
    const zip=await Z.storeZip([{name:S.SESSION_FILE,blob:new Blob([JSON.stringify(json)])}]);
    const dt=new DataTransfer();dt.items.add(new File([zip],'Film'+S.SESSION_EXT));
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  await c.wait(`document.body.classList.contains('mode-record')`, 'Record mode from the package');
  await c.wait(`!document.getElementById('reopenVideo').hidden && !!document.getElementById('reopenVideo').dataset.rec`, 'offered the video from the package');
  assert.match(await c.js(`document.getElementById('reopenVideo').textContent`), /^Download the video, Film\.mp4 \(\d+ MB\)$/);
  await c.shot('package-offered');
  console.log(`Session package offered the Drive video: ${await c.report()}`);

  // The writer sends version 2.
  const v2 = await exportRecording(a);
  assert.equal(v2.json.version, 2);
  assert.match(await a.toast(), /^Sent version 2 through Google Drive(, \d+ pickups?)?\. Narrators get it next time Scribecue checks/);
  assert.equal(videos().length, 1, 'the video isn’t sent again');
  assert.equal(recordings().length, 1, 'the same recording file, updated');
  assert.equal(v2.json.drive.id, v1.json.drive.id);

  // The narrator's Scribecue checks when the window comes back, and offers version 2.
  const before = fetches;
  await b.js(`(()=>{const now=Date.now;Date.now=()=>now()+600e3;window.dispatchEvent(new Event('focus'));return 1})()`);
  await b.wait(`!!document.querySelector('#ind [data-key="recNewer"]')`, 'NEW VERSION shows');
  assert.ok(fetches > before, 'it fetched the recording file');
  await b.shot('narrator-new-version');
  assert.match(await b.toast(), /^Version 2 of the recording file is ready(, with \d+ pickups?)?\. Click to update\. Takes carry over/);
  await b.click('#ind [data-key="recNewer"]');
  await b.wait(`/^Updated to version 2/.test(document.getElementById('toast').textContent)`, 'updated');
  assert.equal(await b.js(`!!document.querySelector('#ind [data-key="recNewer"]')`), false, 'NEW VERSION goes');
  assert.equal(await b.js(`document.body.classList.contains('has-video')`), true, 'the video stays open');
  console.log(`Narrator updated to version 2: ${await b.report()}`);

  // The writer sends version 3 while the narrator is away. Reopening Scribecue applies it
  // without asking, and the video opens from the copy kept here.
  const v3 = await exportRecording(a);
  assert.equal(v3.json.version, 3);
  const media = fetches;
  await b.send('Page.reload'); await sleep(2500);
  await b.watch();
  await b.wait(`document.body.classList.contains('mode-record') && document.body.classList.contains('has-video')`, 'back in Record mode with the video');
  await b.wait(`JSON.parse(localStorage.getItem('scribecue.recOpen')).version===3`, 'updated to version 3 on opening');
  await sleep(1000);
  assert.equal(await b.js(`!!document.querySelector('#ind [data-key="recNewer"]')`), false, 'not asked');
  assert.ok(fetches - media <= 2, 'no download: only the checks for a new version');

  // Opening an old copy of the file gets the latest version too.
  await b.drop([{ text: v1.text, name: v1.name }]);
  await b.wait(`/^Updated to version 3, the latest in the writer’s Google Drive/.test(document.getElementById('toast').textContent)`, 'an old file updated on opening');
  assert.equal(await b.js(`JSON.parse(localStorage.getItem('scribecue.recOpen')).version`), 3);
  console.log(`Narrator got version 3 on opening, without asking: ${await b.report()}`);

  // The writer starts over: the narrator is told this recording has ended.
  const v4 = await exportRecording(a, { fresh: true });
  assert.equal(v4.json.version, 1);
  assert.notEqual(v4.json.drive.id, v1.json.drive.id, 'a new recording file');
  assert.equal(recordings().length, 2, 'the old one stays, with the ended note');
  assert.equal(videos().length, 1, 'the same video');
  await b.js(`(()=>{const now=Date.now;Date.now=()=>now()+1200e3;window.dispatchEvent(new Event('focus'));return 1})()`);
  await b.wait(`/The writer started a new recording file/.test(document.getElementById('toast').textContent)`, 'told it ended');

  // The writer stops sending: both files go from Drive.
  await a.js(`document.getElementById('toast').textContent='';true`);
  await a.click('[data-act="exportDialog"]');
  await a.wait(`document.getElementById('exportDlg').open`, 'Export window');
  await a.js(`document.querySelector('input[name="expPick"][value="exportRecording"]').checked=true;document.getElementById('exportGo').click();true`);
  await a.wait(`document.getElementById('recFileDlg').open && !document.getElementById('recFileDriveStop').hidden`, 'Stop sending shows');
  await a.click('#recFileDriveStop');
  await a.wait(`/^Stopped sending/.test(document.getElementById('toast').textContent)`, 'stopped');
  assert.equal(videos().length, 0, 'the video went from Drive');
  assert.equal(recordings().length, 1, 'the current recording file went; the ended one stays');

  // The narrator's copy goes once the writer has stopped sending it, Drive has said so twice a
  // day apart, and the recording hasn't been opened for 14 days. Never while it's open.
  const DAYS = 86400e3, kept = () => b.js(`(async()=>{try{await (await (await navigator.storage.getDirectory()).getDirectoryHandle('${'shared-videos'}')).getDirectoryHandle(${JSON.stringify(v1.json.video.id)});return true}catch{return false}})()`);
  const tidy = (days) => b.js(`(async()=>{const now=Date.now;Date.now=()=>now()+${days * DAYS};localStorage.removeItem('scribecue.recVideosChecked');await window.scribecueTidyVideos();Date.now=now;return JSON.parse(localStorage.getItem('scribecue.recVideos'))[${JSON.stringify(v1.json.video.id)}]})()`);
  assert.equal(await kept(), true);
  let entry = await tidy(15);
  assert.ok(entry.gone, 'the first answer is only noted');
  assert.equal(await kept(), true);
  entry = await tidy(17);
  assert.equal(await kept(), true, 'kept while its recording is open');
  // Settings → Storage lists it, open now, so it can't be deleted.
  await b.click('[data-act="settings"]');
  await b.wait(`!!document.getElementById('settab-storage')`, 'Settings');
  await b.click('#settab-storage');
  await b.wait(`[...document.querySelectorAll('#offlineList li')].some(l=>/Downloaded videos/.test(l.textContent))`, 'the Downloaded videos row');
  await b.shot('storage-row');
  await b.js(`[...document.querySelectorAll('#offlineList li')].find(l=>/Downloaded videos/.test(l.textContent)).querySelector('button').click();true`);
  await b.wait(`document.getElementById('videosDlg').open`, 'the delete window');
  assert.match(await b.js(`document.getElementById('videosList').textContent`), /Film\.mp4.+For a recording file, last opened .+Open now, so it can’t be deleted/);
  assert.equal(await b.js(`document.querySelector('#videosList button').disabled`), true);
  await b.shot('storage-videos');
  await b.click('#videosCancel');
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await b.js(`for(const d of document.querySelectorAll('dialog[open]'))d.close();true`);

  // The narrator leaves Record mode.
  await b.js(`document.querySelector('.modeswitch button:last-child, [data-tip^="Leave Record mode"]').click();true`);
  await b.js(`document.getElementById('leaveGo')?.click();true`);
  await b.wait(`!document.body.classList.contains('mode-record')`, 'left Record mode');
  await b.js(`document.getElementById('toast').textContent='';true`);
  entry = await tidy(18);
  assert.equal(await kept(), false, 'removed');
  assert.ok(entry.removed, 'noted as removed');
  assert.match(await b.toast(), /^Removed the video Film\.mp4, \d+ MB, from this browser\. The writer stopped sending it/);
  // Opening the recording again says so, and asks for the narrator's own copy.
  await b.drop([{ text: v1.text, name: v1.name }]);
  await b.wait(`/^The writer started a new recording file.+ Its video was removed from this browser, so open your own copy/.test(document.getElementById('toast').textContent)`, 'told the video was removed');
  assert.equal(await b.js(`document.getElementById('reopenVideo').dataset.rec`), undefined, 'no download offered');
  console.log(`Narrator's copy removed after the writer stopped: ${await b.report()}`);

  console.log(`Writer: ${await a.report()}; narrator: ${await b.report()}`);
  console.log('Recording files through Drive: all passed');
} finally {
  server.close();
  for (const p of procs) p.kill();
  setTimeout(() => { rmSync(work, { recursive: true, force: true }); process.exit(); }, 300);
}
