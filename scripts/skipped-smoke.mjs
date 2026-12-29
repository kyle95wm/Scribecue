// Scripts with blocks that can't be read, in headless, muted Chrome at 6× CPU slowdown:
// opening one, with text to speech off and on, and File → Add a script…. A mistyped arrow is read; other mistakes are named by number.
// Last, a 5000-block script, for how long opening takes.
// Usage: node scripts/skipped-smoke.mjs <site url> [screenshot.png]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { findChrome, startChrome } from './chrome.mjs';
const [,, site, shot] = process.argv;
const browser = await startChrome(findChrome());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const ws = new WebSocket(browser.wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
  const raw = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { result: { targetId } } = await raw('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await raw('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => raw(method, params, sessionId);
  const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; };
  const wait = async (expression) => { for (let i = 0; i < 240; i++) { if (await js(expression).catch(() => false)) return; await sleep(125); } throw Error(`Timed out: ${expression}. The message: ${await js(`document.getElementById('toast').textContent`)}`); };
  const text = (el) => js(`document.getElementById(${JSON.stringify(el)}).textContent`);
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const shoot = async (name) => { if (!shot) return; await sleep(500); const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64')); };
  const start = async (tts) => {
    await send('Page.navigate', { url: site }); await sleep(1500);
    await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',tts:'{"on":${tts}}',loops:'{"write":true}',setupModes:'{"write":true}'}))localStorage.setItem('scribecue.'+k,v);true`);
    await send('Page.reload', { ignoreCache: true }); await sleep(4000);
    await js(`window.confirm=()=>true;window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});true`);
  };
  const drop = (name, body) => js(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(body)}],${JSON.stringify(name)}));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  const block = (n, arrow = '-->', at = n) => `${n}\n00:${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')},000 ${arrow} 00:${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')},900\nMara walks to door ${n}.`;
  const typo = [block(1), block(2, '->'), block(3)].join('\n\n');
  const bad = [block(1), block(2, '->'), block(3).replace(',000', ';;000'), block(4), 'and out again', block(5)].join('\n\n');
  const note = '2 blocks couldn’t be read and were left out: number 3 and the one after number 4';

  await send('Page.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await size(1440, 900);
  await start(false);
  await drop('typo.srt', typo);
  await wait(`document.getElementById('toast').textContent.startsWith('Loaded')`);
  assert.equal(await text('toast'), 'Loaded 3 blocks from typo.srt');
  await drop('bad.srt', bad);
  await wait(`document.getElementById('toast').textContent.includes('bad.srt')`);
  assert.equal(await text('toast'), `Loaded 4 blocks from bad.srt — undo restores previous. ${note}`);
  await size(900, 500); await shoot('toast');
  console.log('Opening: a mistyped arrow is read, and what isn’t is named');

  await js(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(bad)}],'bad.srt'));const i=document.getElementById('fileAdd');i.files=dt.files;i.dispatchEvent(new Event('change'));return 1})()`);
  await wait(`document.getElementById('addDlg').open`);
  assert.ok((await text('addList')).includes(note));
  await shoot('add');
  console.log('Add a script: named in the window');

  await start(true);
  await drop('bad.srt', bad);
  await wait(`document.getElementById('importDlg').open`);
  assert.ok((await text('impWhat')).endsWith(`of their own. ${note}.`));
  await shoot('timings');
  console.log('With text to speech on: named in the timings window');

  await start(false);
  const long = Array.from({ length: 5000 }, (_, i) => block(i + 1, i % 1000 === 500 ? '=>' : '-->', i % 3600)).join('\n\n');
  const ms = await js(`import('./js/formats.js').then(F=>{const t=performance.now();const r=F.readSubs(${JSON.stringify(long)});return {ms:Math.round(performance.now()-t),skipped:r.skipped.length}})`);
  assert.equal(ms.skipped, 5);
  const was = await js(`__long.length`);
  await drop('long.srt', long);
  await wait(`document.getElementById('toast').textContent.includes('long.srt')`);
  await sleep(1500);
  console.log(`5000 blocks at 6×: read in ${ms.ms} ms; longest task while opening ${await js(`Math.round(Math.max(0,...__long.slice(${was})))`)} ms`);
} finally { await browser.stop(); }
