// A project's own video in Google Drive, in two headless, muted Chromes at a CPU slowdown: two
// computers with the same Google account. Serves Scribecue itself, with Google (the sign-in
// helper and Drive) stood in for by this script, on the same address.
//
// A saves a project to Drive with a video open, is offered to add it, and does. It stays
// private to the account. B opens the project from Drive, downloads the video, stops partway,
// and carries on with a pass Google refuses once; after a reload it opens from the copy kept
// in the browser. B, with another account, isn't offered it. A swaps the video for a smaller
// copy made by hand, which B gets, and the project still names the full one. A deletes only
// the video: the project stays in Drive.
//
// Usage: node scripts/project-video-smoke.mjs <A's DevTools port> <B's DevTools port> <video> <smaller copy> [slowdown] [screenshot folder]
//   The video needs to be over 720p, and the smaller copy just as long.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const [,, portA, portB, videoPath, smallPath, slowdown = '6', shots] = process.argv;
const KEY = 'test-api-key';
const APP = fileURLToPath(new URL('../app/', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Scribecue, and Google as far as it's used, on one address

const files = new Map(), uploads = new Map(), ranges = [];
let refuseNext = false, shared = 0; // refuse the next download's pass; how many files were opened to anyone
let otherAccount = false; // the files belong to someone else, so Drive says they aren't there
let n = 0;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const meta = (f) => ({ id: f.id, name: f.name, headRevisionId: `${f.id}-${f.rev || 1}`, modifiedTime: new Date().toISOString(), trashed: false });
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
  if (p.startsWith('/google/')) return json({ access: 'acc', expires: 3599 });
  if (p === '/drive/v3/about') return json({ storageQuota: { usage: '0' } });
  if (p === '/drive/v3/files' && req.method === 'GET') {
    const q = url.searchParams.get('q') || '';
    let list = [...files.values()];
    if (q.includes('vnd.google-apps.folder')) list = list.filter((f) => f.folder);
    else if (q.includes("value='project-video'")) list = list.filter((f) => f.props?.scribecue === 'project-video');
    else if (q.includes('appProperties')) list = list.filter((f) => f.project);
    else if (q.includes('in parents')) list = list.filter((f) => f.parent === q.match(/'([^']+)' in parents/)[1]);
    else list = [];
    return json({ files: list.map(meta) });
  }
  if (p === '/drive/v3/files' && req.method === 'POST') {
    const meta = JSON.parse(await body()), id = `folder${++n}xxxxxx`;
    files.set(id, { id, name: meta.name, folder: true });
    return json({ id });
  }
  if (p === '/upload/drive/v3/files' && req.method === 'POST' && url.searchParams.get('uploadType') === 'multipart') {
    const text = String(await body()), boundary = req.headers['content-type'].match(/boundary=(.+)/)[1];
    const [, head, content] = text.split(`--${boundary}`), m = JSON.parse(head.split('\r\n\r\n')[1]), id = `project${++n}xxxxxx`;
    files.set(id, { id, name: m.name, parent: m.parents?.[0], project: m.appProperties?.scribecue === 'project', rev: 1, body: Buffer.from(content.split('\r\n\r\n').slice(1).join('\r\n\r\n').replace(/\r\n$/, '')) });
    return json(meta(files.get(id)));
  }
  const up = p.match(/^\/upload\/drive\/v3\/files\/([^/]+)$/);
  if (up && req.method === 'PATCH') {
    const f = files.get(up[1]);
    f.body = await body(); f.rev = (f.rev || 0) + 1;
    return json(meta(f));
  }
  if (p === '/upload/drive/v3/files' && req.method === 'POST' && url.searchParams.get('uploadType') === 'resumable') {
    const meta = JSON.parse(await body()), u = `up${++n}`;
    uploads.set(u, { meta, size: Number(req.headers['x-upload-content-length']), parts: [], got: 0 });
    return json({}, 200, { location: `${origin}/upload/drive/v3/files?uploadType=resumable&upload_id=${u}` });
  }
  if (p === '/upload/drive/v3/files' && req.method === 'PUT') {
    const u = uploads.get(url.searchParams.get('upload_id'));
    if (!u) return json({ error: 'gone' }, 404);
    const range = req.headers['content-range'] || '', bytes = await body();
    const m = range.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
    if (m) {
      assert.equal(+m[1], u.got, 'each piece follows the last');
      assert.equal(bytes.length, +m[2] - +m[1] + 1);
      assert.equal(+m[3], u.size);
      if (+m[2] + 1 < u.size) assert.equal(bytes.length % (256 * 1024), 0, 'pieces are whole multiples of 256 KiB');
      u.parts.push(bytes); u.got += bytes.length;
    }
    if (u.got < u.size) { res.writeHead(308, { ...cors, range: `bytes=0-${u.got - 1}` }); return res.end(); }
    const id = `video${++n}AbCdEfGh`;
    files.set(id, { id, name: u.meta.name, parent: u.meta.parents[0], props: u.meta.appProperties, body: Buffer.concat(u.parts), anyone: false });
    return json({ id });
  }
  const perm = p.match(/^\/drive\/v3\/files\/([^/]+)\/permissions$/);
  if (perm && req.method === 'POST') {
    shared++;
    return json({ id: 'anyoneWithLink' });
  }
  const one = p.match(/^\/drive\/v3\/files\/([^/]+)$/);
  if (one && req.method === 'DELETE') { files.delete(one[1]); res.writeHead(204, cors); return res.end(); }
  if (one && url.searchParams.get('alt') === 'media') {
    const f = files.get(one[1]);
    if (!f) return json({ error: 'notFound' }, 404);
    if (req.headers.authorization !== 'Bearer acc') return json({ error: 'forbidden' }, 403);
    if (!f.props) { res.writeHead(200, { ...cors, 'content-type': 'application/json' }); return res.end(f.body); }
    if (otherAccount) return json({ error: 'notFound' }, 404);
    if (refuseNext) { refuseNext = false; return json({ error: 'expired' }, 401); }
    const from = Number((req.headers.range || '').match(/^bytes=(\d+)-$/)?.[1] || 0);
    ranges.push(from);
    res.writeHead(from ? 206 : 200, { ...cors, 'content-type': 'application/octet-stream', 'content-length': f.body.length - from, ...(from ? { 'content-range': `bytes ${from}-${f.body.length - 1}/${f.body.length}` } : {}) });
    // About 10 MB a second, so stopping partway can be tried.
    for (let at = from; at < f.body.length && !res.destroyed; at += 256 * 1024) {
      if (!res.write(f.body.subarray(at, Math.min(at + 256 * 1024, f.body.length)))) await new Promise((r) => res.once('drain', r));
      await sleep(25);
    }
    return res.end();
  }
  if (one && req.method === 'GET') {
    const f = files.get(one[1]);
    return f && !(otherAccount && f.props) ? json(meta(f)) : json({ error: 'notFound' }, 404);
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

async function browser(port) {
  const t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails).slice(0, 500)); return m.result.result.value; };
  const wait = async (expression, what = expression, tries = 480) => { for (let i = 0; i < tries; i++) { if (await js(expression).catch(() => false)) return; await sleep(250); } throw Error('Timed out: ' + what + ' — toast: ' + await js(`document.getElementById('toast').textContent`).catch(() => '?')); };
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('DOM.enable');
  await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const watch = () => js(`window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});true`);
  const report = async () => { const long = await js(`__long`); assert.deepEqual(await js(`__errors`), []); return `${long.length} long tasks${long.length ? ` (longest ${Math.round(Math.max(...long))} ms)` : ''}`; };
  const shot = async (name) => { if (!shots) return; const m = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${shots}/${name}.png`, Buffer.from(m.result.data, 'base64')); };
  const click = (sel) => js(`document.querySelector(${JSON.stringify(sel)}).click();true`);
  const openVideo = async (path) => {
    const doc = await send('DOM.getDocument');
    const node = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#fileVideo' });
    await send('DOM.setFileInputFiles', { nodeId: node.result.nodeId, files: [path] });
  };
  return { send, js, wait, watch, report, shot, click, openVideo };
}
const settings = `window.__stale=1;localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}',
  google:'{"sealed":"s","email":"writer@example.com","projects":true}',googleSync:'{"seen":{},"synced":1}'}))localStorage.setItem('scribecue.'+k,v);`;
const start = (blocks) => settings + (blocks ? `localStorage.setItem('scribecue.v1',JSON.stringify({dirty:true,subName:'Pilot.srt',projectId:crypto.randomUUID(),cues:[{uid:crypto.randomUUID(),start:1,end:3,text:'A door opens.'}]}));` : '')
  + `indexedDB.deleteDatabase('scribecue');navigator.storage.getDirectory().then(async r=>{for await (const k of r.keys()) await r.removeEntry(k,{recursive:true})}).finally(()=>{Storage.prototype.setItem=()=>{};location.reload()});true`;
const videos = () => [...files.values()].filter((f) => f.props?.scribecue === 'project-video');
const projects = () => [...files.values()].filter((f) => f.project);
const saved = () => JSON.parse(String(projects()[0].body));
const until = async (test, what) => { for (let i = 0; i < 160; i++) { if (test()) return; await sleep(250); } throw Error('Timed out: ' + what); };
const size = statSync(videoPath).size, smallSize = statSync(smallPath).size;
const says = (re) => `${re}.test(document.getElementById('toast').textContent)`;
const offered = `!document.getElementById('reopenVideo').hidden && !!document.getElementById('reopenVideo').dataset.own`;
const hasVideo = `document.body.classList.contains('has-video')`;
const openFromDrive = async (w) => {
  await w.click('[data-act="openDrive"]');
  await w.wait(`document.querySelectorAll('#driveList .sharedrow').length===1`, 'the project is listed');
  await w.click('#driveList .sharedrow');
};

const a = await browser(portA), b = await browser(portB);
try {
  await a.send('Page.navigate', { url: site }); await b.send('Page.navigate', { url: site }); await sleep(1000);
  await a.js(start(true)); await b.js(start(false));
  for (const w of [a, b]) await w.wait(`!window.__stale && document.readyState==='complete' && !document.getElementById('driveVideoItem').hidden`, 'ready');
  await sleep(1500);
  await a.watch(); await b.watch();

  // Not in Drive yet: the project goes first.
  await a.click('[data-act="driveVideo"]');
  await a.wait(says('/^Save the project to Google Drive first/'), 'asked to save the project first');

  // A saves the project with its video open, and is offered to add the video.
  await a.openVideo(videoPath);
  await a.wait(`document.getElementById('video').videoHeight>720 && ${hasVideo}`, 'A’s video, over 720p');
  await sleep(3000);
  await a.click('[data-act="saveDrive"]');
  await a.wait(`document.getElementById('firstSaveDlg').open`, 'named first');
  await a.click('#firstSaveDrive');
  await a.wait(says('/Click to add its video too$/'), 'offered to add the video');
  assert.equal(videos().length, 0, 'nothing sent unasked');
  await a.click('#toast');
  await a.wait(`document.getElementById('driveVideoDlg').open`, 'the window');
  assert.match(await a.js(`document.getElementById('driveVidNow').textContent`), /isn’t in your Google Drive yet\.$/);
  assert.equal(await a.js(`document.getElementById('driveVidDelete').hidden`), true);
  assert.equal(await a.js(`document.getElementById('driveVidSmallRow').hidden`), false, 'a smaller copy is offered');
  assert.equal(await a.js(`document.getElementById('driveVidAsIs').getAttribute('aria-pressed')`), 'true', 'as it is, unless chosen');
  await a.shot('add');
  await a.js(`__long.length=0;true`);
  let t0 = performance.now();
  await a.click('#driveVidGo');
  await a.wait(`/^Sending the video/.test(document.getElementById('jobText').textContent)`, 'progress shows');
  await a.wait(says('/^Added /'), 'A added the video');
  console.log(`A added ${(size / 1e6).toFixed(1)} MB in ${Math.round(performance.now() - t0)} ms at ${slowdown}× slowdown; A: ${await a.report()}`);
  assert.equal(videos().length, 1);
  assert.equal(shared, 0, 'the video stays private to the account');
  assert.equal(videos()[0].body.subarray(0, 4096).equals(readFileSync(videoPath).subarray(0, 4096)), false, 'encrypted');
  await until(() => saved().driveVideo?.id === videos()[0].id, 'the project says where its video is');
  assert.equal(saved().media.size, size);
  await a.click('[data-act="driveVideo"]');
  await a.wait(`document.getElementById('driveVideoDlg').open`, 'the window again');
  assert.equal(await a.js(`document.getElementById('driveVidGo').hidden && !document.getElementById('driveVidDelete').hidden`), true, 'added: only deleting is offered');
  await a.shot('added');
  await a.click('#driveVidClose');

  // B, signed in to another account, isn't offered a video it can't reach.
  otherAccount = true;
  await openFromDrive(b);
  await b.wait(says('/isn’t in the Google Drive connected here/'), 'told it isn’t there');
  assert.equal(await b.js(offered), false);
  otherAccount = false;

  assert.equal(await b.js(`document.querySelectorAll('#driveTabs button')[1].textContent`), 'Video in Drive 1', 'listed with its video');

  // B opens the project and downloads the video, stopping partway, with a pass that runs out.
  await openFromDrive(b);
  await b.wait(offered, 'B is offered the video');
  assert.match(await b.js(`document.getElementById('toast').textContent`), /^Opened .+\. Download its video, .+, from the video area$/);
  await b.shot('offered');
  await b.js(`__long.length=0;true`);
  ranges.length = 0;
  await b.click('#reopenVideo');
  await b.wait(`document.getElementById('jobBar').value > 0.3`, 'partway');
  await b.click('#jobStop');
  await b.wait(says('/Download stopped/'), 'stopped');
  refuseNext = true;
  t0 = performance.now();
  await b.click('#reopenVideo');
  await b.wait(hasVideo, 'B downloaded the video');
  console.log(`B downloaded the rest in ${Math.round(performance.now() - t0)} ms; B: ${await b.report()}`);
  assert.equal(refuseNext, false, 'carried on past a pass that ran out');
  assert.ok(ranges.at(-1) > 0 && ranges.at(-1) % (4 * 1024 * 1024) === 0, 'from a whole piece');
  const hash = `(async()=>{const x=new Uint8Array(await (await fetch(document.getElementById('video').src)).arrayBuffer());let h=0;for(let i=0;i<x.length;i+=997)h=(h*31+x[i])>>>0;return h+':'+x.length})()`;
  const want = (path) => { const x = readFileSync(path); let h = 0; for (let i = 0; i < x.length; i += 997) h = (h * 31 + x[i]) >>> 0; return `${h}:${x.length}`; };
  assert.equal(await b.js(hash), want(videoPath), 'the same video');
  await b.wait(`document.getElementById('video').readyState >= 2`, 'ready to play');
  await b.js(`document.getElementById('video').play().then(()=>true)`);
  await sleep(1500);
  assert.ok(await b.js(`document.getElementById('video').currentTime`) > 0.3, 'it plays');
  await b.js(`document.getElementById('video').pause(),true`);
  ranges.length = 0;
  await b.send('Page.reload'); await sleep(1500);
  await b.watch();
  await b.wait(hasVideo, 'B’s video reopened after a reload');
  assert.deepEqual(ranges, [], 'with no download');

  // A swaps it for a smaller copy made by hand: deleted first, then added smaller.
  const firstId = videos()[0].id;
  await a.js(`window.confirm=(t)=>{window.__asked=t;return true};true`);
  await a.click('[data-act="driveVideo"]');
  await a.click('#driveVidDelete');
  await a.wait(says('/^Deleted .+ The project is still there$/'), 'only the video deleted');
  assert.match(await a.js(`__asked`), /The project and its script stay/);
  assert.equal(videos().length, 0);
  assert.equal(projects().length, 1, 'the project stays in Drive');
  await until(() => !saved().driveVideo, 'the project no longer names it');
  assert.equal(saved().blocks[0].text, 'A door opens.', 'with its script');
  assert.equal(await a.js(hasVideo), true, 'the video stays open here');
  await a.click('[data-act="driveVideo"]');
  await a.click('#driveVidSmall');
  await a.wait(`!document.getElementById('driveVidSmallCmds').hidden`, 'the command, with no ffmpeg here');
  assert.match(await a.js(`document.getElementById('driveVidCmd').textContent`), / - 720p\.mp4['"]$/);
  await a.shot('smaller');
  await a.js(`(()=>{const c=document.createElement.bind(document);document.createElement=(t)=>{const e=c(t);if(t==='input'){e.click=()=>{e.id='pickSmall';document.body.append(e)}}return e}})();true`);
  await a.click('#driveVidChoose');
  const doc = await a.send('DOM.getDocument'), node = await a.send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#pickSmall' });
  await a.send('DOM.setFileInputFiles', { nodeId: node.result.nodeId, files: [smallPath] });
  await a.wait(`/^Sends /.test(document.getElementById('driveVidSmallNote').textContent)`, 'the copy is chosen');
  await a.click('#driveVidGo');
  await a.wait(says('/^Added /'), 'A added the smaller copy');
  await until(() => saved().driveVideo?.source?.size === size, 'the project knows what it’s a copy of');
  assert.notEqual(videos()[0].id, firstId);

  // B, a new computer again, gets the smaller copy. The project still names the full video.
  await b.js(start(false));
  await b.wait(`!window.__stale && document.readyState==='complete' && !document.getElementById('driveVideoItem').hidden`, 'B ready again');
  await sleep(1500);
  await b.watch();
  await openFromDrive(b);
  await b.wait(offered, 'B is offered the smaller copy');
  await b.click('#reopenVideo');
  await b.wait(`${hasVideo} && document.getElementById('video').readyState >= 1`, 'B has the smaller copy');
  assert.equal(await b.js(hash), want(smallPath));
  await sleep(500);
  assert.doesNotMatch(await b.js(`document.getElementById('toast').textContent`), /Check it's the right video/);
  await b.js(`window.dispatchEvent(new Event('beforeunload'));true`);
  await b.click('[data-act="saveProject"]');
  await b.wait(says('/^Saved .+ to Google Drive$/'), 'B saved');
  assert.equal(saved().media.size, size, 'still the full video');
  assert.equal(saved().driveVideo.size, smallSize);
  console.log(`A: ${await a.report()}; B: ${await b.report()}`);
  console.log('Project video in Drive: all passed');
} finally {
  server.close();
  setTimeout(() => process.exit(), 100);
}
