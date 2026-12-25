// Find dialogue with OpenRouter, in headless, muted Chrome at a CPU slowdown, with a stand-in
// for OpenRouter: the key pasted in its window (AI help stays off), what's asked for, the
// lane it makes, a key it turns down, an answer with no times, Stop, and carrying on.
// Usage: node scripts/heard-smoke.mjs <devtools port> <site url> <video, 5 min or more, no subtitles> [screenshot.png] [slowdown]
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
  for (let i = 0; i < 300; i++) { if (await js(expression)) return; await sleep(100); }
  throw Error(`Timed out: ${what}`);
};
const shoot = async (name) => {
  if (!shot) return;
  const s = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64'));
};
const click = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).click();true`);
const text = (id) => js(`document.getElementById('${id}').textContent`);
const openDlg = async () => { await js(`document.activeElement?.blur();document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyL',key:'L',altKey:true,shiftKey:true,bubbles:true,cancelable:true}));true`); await wait(`document.getElementById('heardDlg').open`, 'the window'); };
const setKey = (v) => js(`{const k=document.getElementById('heardKey');k.value='${v}';k.dispatchEvent(new Event('input'))}true`);
const setFile = async (selector, file) => {
  const { result: { root } } = await send('DOM.getDocument');
  const { result: { nodeId } } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
  await send('DOM.setFileInputFiles', { nodeId, files: [file] });
};
// Each part hears one line, 20 seconds into its audio. __mode changes what it answers.
const STAND_IN = `window.__asked=[];window.__mode='ok';window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));
  window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});
  const f=window.fetch;window.fetch=async(u,o)=>{if(!String(u).includes('/audio/transcriptions'))return f(u,o);
    __asked.push({url:String(u),auth:o.headers.Authorization,model:o.body.get('model'),times:o.body.getAll('timestamp_granularities[]'),bytes:o.body.get('file').size});
    await new Promise((ok,no)=>{const t=setTimeout(ok,__mode==='slow'?4000:300);o.signal?.addEventListener('abort',()=>{clearTimeout(t);no(new DOMException('Stopped','AbortError'))})});
    if(__mode==='bad')return new Response('{"error":{"message":"No auth","code":401}}',{status:401});
    if(__mode==='untimed')return new Response('{"text":"Where are you going?"}');
    const n=__asked.length;return new Response(JSON.stringify({text:'Line',segments:[{start:20,end:22,text:'Line number '+n+'.'}],words:[{word:'Line',start:20,end:20.5},{word:'number',start:20.5,end:21},{word:String(n),start:21,end:21.5}]}))};true`;

try {
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('DOM.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: site }); await sleep(800);
  // Someone who used OpenAI for this before, in the choice that was saved then.
  await js(`localStorage.clear();sessionStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',heard:'{"engine":"openai"}',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);true`);
  await send('Page.reload'); await sleep(1200);
  await js(STAND_IN);
  await setFile('#fileVideo', videoFile);
  await wait(`document.querySelector('video').duration>299&&!document.getElementById('dialPick').hidden`, 'the video');
  await sleep(1000);
  await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });

  await openDlg();
  assert.equal(await js(`document.getElementById('heardOnline').getAttribute('aria-pressed')`), 'true', 'the saved choice carries over');
  assert.equal(await js(`document.activeElement.id`), 'heardKey');
  assert.equal(await js(`document.getElementById('heardGo').disabled`), true);
  assert.match(await text('heardNote'), /OpenRouter, and the company it picks.*(less than a cent|up to about 1 cent)\..*needs your own/);
  await shoot('window');
  await setKey('sk-or-wrong');
  assert.equal(await js(`document.getElementById('heardGo').disabled`), false);
  assert.equal(await js(`document.body.classList.contains('ai-on')`), false, 'AI help stays off');

  // A key it turns down, then an answer with no times: both say so, and make no lines.
  await js(`__mode='bad';true`); await click('#heardGo');
  await wait(`/didn’t accept the key. Check it in Find dialogue/.test(document.getElementById('toast').textContent)`, 'the bad key');
  await js(`__mode='untimed';true`); await openDlg(); await setKey('sk-or-test'); await click('#heardGo');
  await wait(`/didn’t say when/.test(document.getElementById('toast').textContent)`, 'the answer with no times');

  // Stop after the first part, then carry on to the end.
  await js(`__asked.length=0;__mode='ok';true`); await openDlg(); await click('#heardGo');
  await wait(`__asked.length===1`, 'the first part'); await js(`__mode='slow';true`);
  await wait(`__asked.length===2`, 'the second part'); await click('#jobStop');
  await wait(`/Stopped after the first/.test(document.getElementById('toast').textContent)`, 'stopping');
  await js(`__mode='ok';true`); await openDlg();
  assert.match(await text('heardResume'), /carries on from there/);
  await click('#heardGo');
  await wait(`/Dialogue lane: \\d+ lines/.test(document.getElementById('toast').textContent)`, 'the lane');
  assert.match(await text('toast'), /Dialogue lane: 3 lines/);
  const asked = await js('__asked');
  for (const a of asked) assert.deepEqual([a.url, a.auth, a.model, a.times], ['https://openrouter.ai/api/v1/audio/transcriptions', 'Bearer sk-or-test', 'openai/whisper-large-v3', ['word', 'segment']]);
  assert.equal(await js(`!document.getElementById('dialTrack').hidden`), true);
  await shoot('lane');
  const long = await js('__long');
  assert.deepEqual(await js('__errors'), []);
  console.log(`Found the dialogue with OpenRouter's stand-in. ${slowdown}× slowdown: ${asked.length} requests, largest ${(Math.max(...asked.map((a) => a.bytes)) / 1e6).toFixed(1)} MB; ${long.length} long tasks, longest ${Math.max(0, ...long)} ms`);
} finally { ws.close(); }
