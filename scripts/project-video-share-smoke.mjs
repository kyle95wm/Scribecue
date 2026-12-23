// A project's own video in Google Drive, reused when the project is shared, in two headless,
// muted Chromes at a CPU slowdown. Google is stood in for by this script, as in
// project-video-smoke.mjs.
//
// A, the owner, adds the video to the project in Drive, shares the project and sends the video:
// nothing is uploaded, and it's opened to people with the link. B joins and downloads it. A takes
// it out: it's private again, and still in Drive. B, now A's other computer, is offered it
// though others aren't. A sends it again and swaps it for another, which others get. Stopping
// leaves it in Drive, private. Shared again, A deletes it: others aren't offered it either.
//
// Uses the relay at RELAY, by default one running locally (`npm run dev` in relay/). With RELAY
// set, the page's Content-Security-Policy is bypassed, as it only allows the default one.
// Usage: node scripts/project-video-share-smoke.mjs <A's DevTools port> <B's DevTools port> <video> <other video> [slowdown] [screenshot folder]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RELAY = process.env.RELAY || 'ws://127.0.0.1:8787';
const [,, portA, portB, videoPath, otherPath, slowdown = '6', shots] = process.argv;
const KEY = 'test-api-key';
const APP = fileURLToPath(new URL('../app/', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Scribecue, and Google as far as it's used, on one address

const files = new Map(), uploads = new Map(), ranges = [];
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
    files.get(perm[1]).anyone = true;
    return json({ id: 'anyoneWithLink' });
  }
  if (perm) {
    const f = files.get(perm[1]);
    if (!f) return json({ error: 'notFound' }, 404);
    return json({ permissions: [{ id: 'me', type: 'user' }, ...(f.anyone ? [{ id: 'anyoneWithLink', type: 'anyone' }] : [])] });
  }
  const unperm = p.match(/^\/drive\/v3\/files\/([^/]+)\/permissions\/([^/]+)$/);
  if (unperm && req.method === 'DELETE') {
    assert.equal(unperm[2], 'anyoneWithLink', 'only the open link goes, never the owner');
    files.get(unperm[1]).anyone = false;
    res.writeHead(204, cors); return res.end();
  }
  const one = p.match(/^\/drive\/v3\/files\/([^/]+)$/);
  if (one && req.method === 'DELETE') { files.delete(one[1]); res.writeHead(204, cors); return res.end(); }
  if (one && url.searchParams.get('alt') === 'media') {
    const f = files.get(one[1]);
    if (!f) return json({ error: 'notFound' }, 404);
    const signed = req.headers.authorization === 'Bearer acc';
    if (!signed && !(f.anyone && url.searchParams.get('key') === KEY)) return json({ error: 'notFound' }, 404);
    if (!f.props) { res.writeHead(200, { ...cors, 'content-type': 'application/json' }); return res.end(f.body); }
    const from = Number((req.headers.range || '').match(/^bytes=(\d+)-$/)?.[1] || 0);
    ranges.push({ from, signed });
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
    return f ? json(meta(f)) : json({ error: 'notFound' }, 404);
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
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } else if (m.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }); }); // leaving with changes asks
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails).slice(0, 500)); return m.result.result.value; };
  const wait = async (expression, what = expression, tries = 480) => { for (let i = 0; i < tries; i++) { if (await js(expression).catch(() => false)) return; await sleep(250); } throw Error('Timed out: ' + what + ' — toast: ' + await js(`document.getElementById('toast').textContent`).catch(() => '?')); };
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('DOM.enable');
  if (process.env.RELAY) { await send('Page.enable'); await send('Page.setBypassCSP', { enabled: true }); }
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
const settings = (name, drive) => `window.__stale=1;localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',reviewer:${JSON.stringify(name)},sharedCopy:'1',relay:${JSON.stringify(RELAY)},setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'${drive ? `,google:'{"sealed":"s","email":"writer@example.com","projects":true}',googleSync:'{"seen":{},"synced":1}'` : ''}}))localStorage.setItem('scribecue.'+k,v);`;
// `project`: the id of the project open, and `share`, the keys Google Drive brought.
const start = (name, drive, { project = '', share = '' } = {}) => settings(name, drive)
  + `localStorage.setItem('scribecue.v1',JSON.stringify({dirty:${!project},subName:'Pilot.srt',projectId:${project ? JSON.stringify(project) : 'crypto.randomUUID()'},cues:[{uid:crypto.randomUUID(),start:1,end:3,text:'A door opens.'}]}));`
  + (share ? `localStorage.setItem('scribecue.share.${project}',${JSON.stringify(share)});` : '')
  + `indexedDB.deleteDatabase('scribecue');navigator.storage.getDirectory().then(async r=>{for await (const k of r.keys()) await r.removeEntry(k,{recursive:true})}).finally(()=>{Storage.prototype.setItem=()=>{};location.href=${JSON.stringify(site)};setTimeout(()=>location.reload(),200)});true`;
const own = () => [...files.values()].filter((f) => f.props?.scribecue === 'project-video');
const all = () => [...files.values()].filter((f) => f.props);
const until = async (test, what) => { for (let i = 0; i < 160; i++) { if (await test()) return; await sleep(250); } throw Error('Timed out: ' + what); };
const says = (re) => `${re}.test(document.getElementById('toast').textContent)`;
const hush = (w) => w.js(`document.getElementById('toast').textContent='';true`);
const online = `window.scribecueRelay?.status==='online' && !window.scribecueRelay.unsent()`;
const hasVideo = `document.body.classList.contains('has-video')`;
const offered = (which) => `!document.getElementById('reopenVideo').hidden && !!document.getElementById('reopenVideo').dataset.${which}`;
const info = (id) => `document.getElementById('${id}').textContent`;
const ready = `!window.__stale && document.readyState==='complete' && !!window.scribecueSharing`;
const sentId = (w) => w.js(`JSON.parse(window.scribecueShared?.video()||'{}').id||''`);

const a = await browser(portA), b = await browser(portB);
const joinAs = async (link) => {
  await b.js(start('Sam', false));
  await sleep(1500);
  await b.wait(ready, 'B ready');
  await b.js(`location.href=${JSON.stringify(link.replace(/^https?:\/\/[^/]+\//, site))};true`);
  await sleep(1500);
  await b.wait(ready, 'B at the link');
  await b.watch();
  await b.js(`(document.getElementById('joinDlg')?.open && document.getElementById('joinDlg').close(), window.scribecueSharing.join(location.href,'blue door')).then(()=>true)`);
  await b.wait(online, 'B joined');
};
const share = async () => {
  await a.js(`document.getElementById('shareDlg').open||document.getElementById('shareBtn').click();true`);
  await a.js(`window.scribecueSharing.make('edit','blue door').then(()=>true)`);
  await a.wait(`document.querySelector('.sharelink') && ${online}`, 'A shared');
  return a.js(`document.querySelector('.sharelink').value`);
};
const sendIt = async () => {
  await hush(a);
  await a.click('#shareVideoOn');
  await a.wait(says('/^Sent /'), 'A sent the video');
};
try {
  await a.send('Page.navigate', { url: site }); await b.send('Page.navigate', { url: site }); await sleep(1000);
  await a.js(start('Kyle', true));
  await sleep(1500);
  await a.wait(`${ready} && !document.getElementById('driveVideoItem').hidden`, 'A ready');
  await sleep(1500);
  await a.watch();
  await a.js(`window.confirm=(t)=>{window.__asked=t;return true};true`);

  // A adds the video to the project in Drive.
  await a.openVideo(videoPath);
  await a.wait(hasVideo, 'A’s video open');
  await sleep(3000);
  await a.click('[data-act="saveDrive"]');
  await a.wait(`document.getElementById('firstSaveDlg').open`, 'named first');
  await a.click('#firstSaveDrive');
  await a.wait(says('/Click to add its video too$/'), 'offered to add the video');
  await a.click('#toast');
  await a.wait(`document.getElementById('driveVideoDlg').open`, 'the window');
  await a.click('#driveVidGo');
  await a.wait(says('/^Added /'), 'A added the video');
  const first = own()[0].id, uploaded = uploads.size;
  assert.equal(own()[0].anyone, false);

  // Shared, then sent: the same file, opened to people with the link.
  let link = await share();
  assert.equal(own()[0].anyone, false, 'sharing the project doesn’t share the video by itself');
  assert.match(await a.js(info('shareVideoInfo')), /in your Google Drive already, so nothing is uploaded/);
  await a.shot('share-ready');
  await a.js(`__long.length=0;true`);
  const t0 = performance.now();
  await sendIt();
  console.log(`A sent it in ${Math.round(performance.now() - t0)} ms at ${slowdown}× slowdown; A: ${await a.report()}`);
  assert.equal(uploads.size, uploaded, 'nothing uploaded');
  assert.equal(all().length, 1, 'one copy in Drive');
  assert.equal(own()[0].anyone, true);
  assert.equal(await sentId(a), first);
  assert.match(await a.js(`document.getElementById('shareVideoOn').dataset.tip`), /It stays in your Google Drive, for you only$/);
  await a.shot('share-sent');
  await a.wait(online, 'A’s change sent');

  // B, without Google, downloads it.
  await joinAs(link);
  await b.wait(offered('shared'), 'B is offered the video');
  ranges.length = 0;
  await b.click('#reopenVideo');
  await b.wait(hasVideo, 'B downloaded the video');
  assert.ok(ranges.length && ranges.every((r) => !r.signed), 'without signing in');
  const size = await b.js(`(async()=>(await (await fetch(document.getElementById('video').src)).arrayBuffer()).byteLength)()`);
  assert.equal(size, statSync(videoPath).size);
  console.log(`B: ${await b.report()}`);

  // A takes it out: private again, and still there.
  await hush(a);
  await a.click('#shareVideoOn');
  await a.wait(says('/^Video taken out\\. It’s still in your Google Drive/'), 'taken out');
  assert.match(await a.js(`__asked`), /It stays in your Google Drive, for you only/);
  assert.equal(all().length, 1, 'not deleted');
  assert.equal(own()[0].anyone, false, 'private again');
  assert.equal(await sentId(a), '');
  const at = `${site}drive/v3/files/${first}?alt=media&key=${KEY}`;
  assert.equal((await fetch(at)).status, 404, 'others can’t download it');
  await a.wait(online, 'A’s change sent');

  // B is now A's other computer, with the keys Google Drive keeps: it's offered A's own video.
  const keys = JSON.parse(await a.js(`(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('scribecue.share.'));return JSON.stringify([k.slice(16),localStorage.getItem(k)])})()`));
  assert.equal(JSON.parse(JSON.parse(keys[1]).driveVideo).id, first, 'where the video is goes with the keys');
  await b.js(start('Kyle', true, { project: keys[0], share: keys[1] }));
  await sleep(1500);
  await b.wait(`${ready} && ${online}`, 'the other computer online');
  await b.watch();
  await b.wait(offered('own'), 'the other computer is offered the video');
  await b.shot('other-computer');
  ranges.length = 0;
  await b.click('#reopenVideo');
  await b.wait(hasVideo, 'the other computer has the video');
  assert.ok(ranges.length && ranges.every((r) => r.signed), 'signed in, as it’s private');
  assert.equal(own()[0].anyone, false);
  console.log(`Other computer: ${await b.report()}`);

  // Sent again, then swapped for another video: others get the new one.
  await sendIt();
  assert.equal(own()[0].anyone, true);
  await a.click('#shareClose');
  await a.openVideo(otherPath);
  await a.wait(says('/Others still get /'), 'told others still get the first');
  await hush(a);
  await a.click('[data-act="driveVideo"]');
  await a.wait(`document.getElementById('driveVideoDlg').open && !document.getElementById('driveVidGo').hidden`, 'the window');
  await a.click('#driveVidGo');
  await a.wait(says('/^Added /'), 'swapped');
  await until(() => own().length === 1 && own()[0].id !== first, 'the first one went');
  assert.equal(await sentId(a), own()[0].id, 'others get the new one');
  assert.equal(own()[0].anyone, true);

  // Stopping keeps it in Drive, private.
  await a.wait(online, 'A online');
  await a.js(`document.getElementById('shareDlg').open||document.getElementById('shareBtn').click();true`);
  await a.click('#shareStop');
  await a.wait(says('/Stopped sharing/'), 'A stopped sharing');
  assert.match(await a.js(`__asked`), /The video stays in your Google Drive, for you only/);
  await until(() => own()[0]?.anyone === false, 'private again');
  await sleep(1000);
  assert.equal(all().length, 1, 'still in Drive');

  // Shared and sent again, then deleted from Drive: others aren't offered it.
  link = await share();
  await sendIt();
  await a.click('#shareClose');
  await a.click('[data-act="driveVideo"]');
  await a.wait(`document.getElementById('driveVideoDlg').open`, 'the window');
  await a.click('#driveVidDelete');
  await a.wait(says('/^Deleted /'), 'deleted');
  assert.match(await a.js(`__asked`), /the people you share the project with/);
  assert.equal(all().length, 0);
  assert.equal(await sentId(a), '');
  await a.wait(online, 'A’s change sent');
  await joinAs(link);
  await sleep(1500);
  assert.equal(await b.js(offered('shared')), false, 'B isn’t offered a video that’s gone');
  console.log(`A: ${await a.report()}; B: ${await b.report()}`);
  console.log('Project video, shared: all passed');
} finally {
  server.close();
  setTimeout(() => process.exit(), 100);
}
