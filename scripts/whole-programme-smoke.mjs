// Transcribing the whole programme, in headless, muted Chrome at a CPU slowdown, with a
// stand-in for OpenRouter: tracks the wrong way round, the blocks it makes, one undo, Stop,
// blocks that are there already, a sound with no words, and from the playhead.
// Usage: node scripts/whole-programme-smoke.mjs <devtools port> <site url> <film> <lines> [screenshot.png] [slowdown]
//   film:  its first audio track the original, its second the described mix
//   lines: how many lines the narrator has in it
// WHISPER=1 uses the site's own Whisper to type, and prints what it heard.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, videoFile, lines, shot, slowdown = '6'] = process.argv;
const real = !!process.env.WHISPER; // the site's own Whisper types, not the stand-in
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
  for (let i = 0; i < 900; i++) { if (await js(expression)) return; await sleep(100); }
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
const STAND_IN = `window.__asked=0;window.__mode='ok';window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));
  window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});
  const f=window.fetch;window.fetch=async(u,o)=>{if(!String(u).includes('/audio/transcriptions'))return f(u,o);
    const n=++__asked;await new Promise((ok,no)=>{const t=setTimeout(ok,__mode==='slow'?1500:30);o.signal?.addEventListener('abort',()=>{clearTimeout(t);no(new DOMException('Stopped','AbortError'))})});
    return new Response(JSON.stringify({text:__mode==='gap'&&n===2?'':'Line '+n+'.'}))};true`;
const toast = () => text('toast');
const undo = async () => { await js('document.activeElement?.blur();true'); await key('keydown', 'KeyZ', { key: 'z', metaKey: true, ctrlKey: false }); await sleep(400); };
const open = async () => {
  await js(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.activeElement?.blur();true`);
  await key('keydown', 'KeyH', { altKey: true, shiftKey: true });
  await wait(`document.getElementById('sttWhole')?.offsetParent`, 'the settings');
  await wait(`!document.getElementById('sttWhole').disabled`, 'the button');
  await click('#sttWhole');
  await wait(`document.getElementById('wholeDlg').open`, 'the window');
};
const rows = () => js(`[...document.querySelectorAll('#list .row')].map(r=>r.textContent)`);


try {
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('DOM.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: site }); await sleep(800);
  const saved = { welcome: '1', seenVersion: '999.0.0', updates: '0', mode: 'transcribe', setupModes: '{"write":true,"transcribe":true,"qc":true,"record":true}', loops: '{"write":true,"transcribe":true}',
    ...(real ? {} : { stt: '{"on":true,"source":"online"}', 'ai.keys': '{"openrouter":"sk-or-test"}' }) };
  await js(`localStorage.clear();sessionStorage.clear();for(const [k,v] of Object.entries(${JSON.stringify(saved)}))localStorage.setItem('scribecue.'+k,v);true`);
  await send('Page.reload'); await sleep(1200);
  await js(STAND_IN);
  const { result: { root } } = await send('DOM.getDocument');
  const { result: { nodeId } } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#fileVideo' });
  await send('DOM.setFileInputFiles', { nodeId, files: [videoFile] });
  await wait(`document.querySelector('video').duration>10&&!document.getElementById('trackPick').hidden`, 'the film'); await sleep(1500);
  await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });

  await open();
  assert.deepEqual(await js(`[document.getElementById('wholeMix').value,document.getElementById('wholeOrig').value]`), ['1', '0'], 'the second track is the described one');
  await shoot('window');
  if (real) {
    const t0 = Date.now(); await click('#wholeGo');
    await wait(`/Added \\d+ blocks/.test(document.getElementById('toast').textContent)`, 'the blocks');
    console.log(`${await toast()} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${(await rows()).join('\n')}`);
  } else {
    // The wrong way round: said in the window, and nothing added.
    await click('#wholeSwap'); await click('#wholeGo');
    await wait(`document.getElementById('wholeDlg').open&&!document.getElementById('wholeWarn').hidden`, 'the warning');
    assert.match(await text('wholeWarn'), /wrong way round/);
    await shoot('warning');
    assert.equal((await rows()).length, 0);
    // The right way: every line, once, and the described track chosen. One undo takes them out.
    await click('#wholeSwap'); assert.ok(await js(`document.getElementById('wholeWarn').hidden`));
    await js(`__asked=0;__mode='gap';__long.length=0;true`);
    const t0 = Date.now(); await click('#wholeGo');
    await wait(`/Finding the narrator/.test(document.getElementById('jobText').textContent)`, 'the progress'); await shoot('finding');
    await wait(`/Added \\d+ block/.test(document.getElementById('toast').textContent)`, 'the blocks');
    const took = (Date.now() - t0) / 1000;
    assert.match(await toast(), new RegExp(`Added ${lines - 1} blocks`), 'the one with no words is taken out');
    assert.equal(await js(`document.getElementById('trackSel').value`), '1');
    await shoot('done');
    const long = await js('__long.slice()');
    await undo();
    assert.equal((await rows()).length, 0, 'one undo');
    // Stop while typing keeps the blocks. Running it again leaves them alone.
    await js(`__asked=0;__mode='slow';true`); await open(); await click('#wholeGo');
    await wait(`__asked===2`, 'typing'); await click('#jobStop');
    await wait(`/Stopped. 1 of ${lines} blocks are typed/.test(document.getElementById('toast').textContent)`, 'stopping');
    await js(`__mode='ok';true`); await open(); await click('#wholeGo');
    await wait(`/No narration was found outside the blocks/.test(document.getElementById('toast').textContent)`, 'nothing more');
    // Stop before there are any adds nothing.
    await undo(); assert.equal((await rows()).length, 0);
    await open(); await click('#wholeGo'); await sleep(300); await click('#jobStop');
    await wait(`/Stopped. Nothing was added/.test(document.getElementById('toast').textContent)`, 'stopping early');
    assert.equal((await rows()).length, 0);
    // From the playhead: only what's after it.
    const half = await js(`document.querySelector('video').duration/2`);
    await js(`document.querySelector('video').currentTime=${half};true`); await sleep(800);
    await open();
    assert.match(await text('wholeFrom'), /^From the playhead, \d\d:/);
    await click('#wholeFrom'); await shoot('from');
    assert.equal(await js(`document.getElementById('wholeFrom').getAttribute('aria-pressed')`), 'true');
    await click('#wholeGo');
    await wait(`/Added \\d+ block/.test(document.getElementById('toast').textContent)`, 'the blocks after the playhead');
    const secs2 = (r) => r.match(/(\d\d):(\d\d):(\d\d):(\d\d) – (\d\d):(\d\d):(\d\d):(\d\d)/).slice(5).reduce((n, v, i) => n + v * [3600, 60, 1, 0.04][i], 0);
    const after = await rows();
    assert.ok(after.length && after.length < lines && after.every((r) => secs2(r) > half), `${after.length} blocks after ${half} s`);
    await undo(); assert.equal((await rows()).length, 0);
    // Playing while it compares.

    await open();
    await js(`{const v=document.querySelector('video');v.currentTime=60;v.play();}true`); await sleep(1500);
    const at = `(()=>{const v=document.querySelector('video'),q=v.getVideoPlaybackQuality();return[performance.now()/1000,v.currentTime,q.totalVideoFrames,q.droppedVideoFrames]})()`;
    const a = await js(at); await click('#wholeGo');
    await wait(`/Typing/.test(document.getElementById('jobText').textContent)`, 'typing while playing');
    const b = await js(at), [secs, played, frames, dropped] = b.map((x, i) => x - a[i]);
    await click('#jobStop');
    console.log(`Transcribed the whole programme. ${slowdown}× slowdown: ${took.toFixed(1)} s, ${long.length} long tasks, longest ${Math.max(0, ...long)} ms. Playing while it compared, ${secs.toFixed(1)} s: ${Math.round(100 * played / secs)}% of real time, ${dropped} of ${frames} frames dropped`);
  }
  assert.deepEqual(await js('__errors'), []);
} finally { ws.close(); }
