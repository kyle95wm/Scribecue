// Transcribing marked blocks with OpenRouter, in headless, muted Chrome at a CPU slowdown,
// with a stand-in for OpenRouter: nothing is sent until it's chosen and has a key, then
// marking with H, transcribing again, a bad key, every empty block, Stop, and going back.
// Usage: node scripts/stt-online-smoke.mjs <devtools port> <site url> <video with sound, 60 s or more> [screenshot.png] [slowdown]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, videoFile, shot, slowdown = '6'] = process.argv;
const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => {
  const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails));
  return m.result.result.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (expression, what) => {
  for (let i = 0; i < 200; i++) { if (await js(expression)) return; await sleep(100); }
  throw Error(`Timed out: ${what}. Message: ${await text('toast')}`);
};
const shoot = async (name) => {
  if (!shot) return;
  const s = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64'));
};
const click = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).click();true`);
const text = (id) => js(`document.getElementById('${id}').textContent`);
const key = (type, code, o = {}) => js(`document.body.dispatchEvent(new KeyboardEvent('${type}',{code:'${code}',bubbles:true,cancelable:true,...${JSON.stringify(o)}}));true`);
const openPanel = async () => { await js('document.activeElement?.blur();true'); await key('keydown', 'KeyH', { altKey: true, shiftKey: true }); await wait(`document.getElementById('sttOnline')?.offsetParent`, 'the settings'); };
const closePanel = async () => { await js(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());true`); await sleep(100); };
const setKey = (v) => js(`{const k=document.getElementById('sttKey');k.value='${v}';k.dispatchEvent(new Event('input'))}true`);
const mark = async (at) => {
  await js(`document.activeElement?.blur();document.querySelector('video').currentTime=${at};true`); await sleep(500);
  await js(`document.querySelector('video').play();true`); await sleep(300);
  await key('keydown', 'KeyH', { key: 'h' }); await sleep(1500); await key('keyup', 'KeyH', { key: 'h' });
};
const STAND_IN = `window.__asked=[];window.__mode='ok';window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));
  window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});
  const f=window.fetch;window.fetch=async(u,o)=>{if(!String(u).includes('/audio/transcriptions'))return f(u,o);
    __asked.push({auth:o.headers.Authorization,model:o.body.get('model'),names:o.body.getAll('keyterms[]'),bytes:o.body.get('file').size});
    await new Promise((ok,no)=>{const t=setTimeout(ok,__mode==='slow'?8000:200);o.signal?.addEventListener('abort',()=>{clearTimeout(t);no(new DOMException('Stopped','AbortError'))})});
    if(__mode==='bad')return new Response('{"error":{"message":"No auth"}}',{status:401});
    return new Response(JSON.stringify({text:'siobhán sees the color '+__asked.length+'.'}))};true`;

try {
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('DOM.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: site }); await sleep(800);
  await js(`localStorage.clear();sessionStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'transcribe',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);true`);
  await send('Page.reload'); await sleep(1200);
  await js(STAND_IN);
  // A project with a character and an accepted word, and three empty blocks.
  const blocks = [30, 36, 42].map((start) => ({ start, end: start + 2, text: '' }));
  const project = { scribecue: 1, blocks, words: ['Achterberg'], characters: [{ id: 'ch1', name: 'Siobhán', about: '', pics: [] }], settings: { mode: 'transcribe' }, view: {} };
  await js(`{const t=new DataTransfer();t.items.add(new File([${JSON.stringify(JSON.stringify(project))}],'smoke.scribecue'));document.body.dispatchEvent(new DragEvent('drop',{dataTransfer:t,bubbles:true,cancelable:true}))}true`);
  await sleep(1000);
  const { result: { root } } = await send('DOM.getDocument');
  const { result: { nodeId } } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#fileVideo' });
  await send('DOM.setFileInputFiles', { nodeId, files: [videoFile] });
  await wait(`document.querySelector('video').duration>50`, 'the video'); await sleep(1500);
  await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });

  // This computer to begin with. Choosing OpenRouter asks for a key first.
  await openPanel();
  assert.equal(await js(`document.getElementById('sttLocal').getAttribute('aria-pressed')`), 'true');
  assert.match(await text('sttSourceNote'), /never leaves it/);
  assert.ok(!await js(`document.getElementById('sttKeyRow').offsetParent`), 'no key asked for');
  await shoot('local');
  await click('#sttOnline');
  assert.equal(await js('document.activeElement.id'), 'sttKey');
  assert.match(await text('sttSourceNote'), /goes to OpenRouter, and on to OpenAI.*needs your own/);
  assert.deepEqual(await js(`[document.getElementById('sttOn').disabled,document.getElementById('sttAll').disabled]`), [true, true]);
  await setKey('sk-or-wrong');
  await click('#sttOn');
  assert.match(await text('sttAllStatus'), /^3 empty, less than a cent$/);
  await shoot('online');
  await js(`document.getElementById('sttHere').scrollIntoView({block:'end'});true`); await sleep(200); await shoot('online-end');
  await closePanel();
  assert.match(await text('ind'), /STT ONLINE/);
  assert.equal(await js(`document.body.classList.contains('ai-on')`), false, 'AI help stays off');
  assert.equal(await js('__asked.length'), 0, 'nothing sent yet');

  await js(`__mode='bad';true`); await mark(2);
  await wait(`/Couldn’t transcribe.*didn’t accept the key. Check it in Settings/.test(document.getElementById('toast').textContent)`, 'the bad key');
  await js(`__mode='ok';document.activeElement?.blur();true`);
  await openPanel(); await setKey('sk-or-test'); await closePanel();
  await mark(10);
  await wait(`/transcribed — check it/.test(document.getElementById('toast').textContent)`, 'the block');
  assert.match(await js('document.activeElement.value'), /^Siobhán sees the color \d\.$/);
  await shoot('marked');
  const asked = await js('__asked');
  assert.deepEqual([asked.at(-1).auth, asked.at(-1).model, asked.at(-1).names], ['Bearer sk-or-test', 'openai/gpt-transcribe', ['Siobhán', 'Achterberg']]);
  assert.ok(asked.at(-1).bytes < 200000, 'only the block');

  // Every empty block, stopped in the middle of a request, then finished.
  await openPanel();
  const before = await js(`parseInt(document.getElementById('sttAllStatus').textContent)`);
  await js(`__mode='slow';true`); await click('#sttAll'); await sleep(1200);
  await click('#sttAllStop');
  await wait(`/Stopped after 0 of ${before}/.test(document.getElementById('toast').textContent)`, 'stopping');
  await js(`__mode='ok';true`); await click('#sttAll');
  await wait(`/Filled in ${before} blocks/.test(document.getElementById('toast').textContent)`, 'the empty blocks');

  // Back to this computer: nothing more goes online.
  const sent = await js('__asked.length');
  await click('#sttLocal'); await closePanel(); await mark(20); await sleep(1500);
  assert.equal(await js('__asked.length'), sent);
  const long = await js('__long');
  assert.deepEqual(await js('__errors'), []);
  console.log(`Transcribed with OpenRouter's stand-in. ${slowdown}× slowdown: ${sent} requests, largest ${Math.round(Math.max(...asked.map((a) => a.bytes)) / 1000)} KB; ${long.length} long tasks, longest ${Math.max(0, ...long)} ms`);
} finally { ws.close(); }
