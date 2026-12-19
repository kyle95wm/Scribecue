// Importing takes from a WAV made in another DAW, in headless, muted Chrome at 6× CPU
// slowdown: File → Import takes… reads it, says which blocks it has and what to look at,
// plays a line, and imports. Each take is where the DAW had it, undo takes them out again, and
// importing twice keeps one. A file trimmed to its first take is lined up with the blocks.
// Cancelling keeps none. Last, a two-hour WAV with 600 takes, to check the page stays responsive.
// Usage: node scripts/import-daw-smoke.mjs <devtools port> <site url> <video path on the site> [screenshot.png] [WAV path on the site]
// The last is a real DAW export to try as well: the blocks are made from its clips.
// Chrome needs --autoplay-policy=no-user-gesture-required.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, videoPath, shot, realWav] = process.argv;
const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (expression, tries = 480) => { for (let i = 0; i < tries; i++) { if (await js(expression)) return; await sleep(125); } throw Error(`Timed out: ${expression}. The message: ${await js(`document.getElementById('toast').textContent`)}`); };
const text = (el) => js(`document.getElementById(${JSON.stringify(el)}).textContent`);
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const shoot = async (name) => { if (!shot) return; const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64')); };
const longest = () => js(`(()=>{const l=__long.splice(0);return {count:l.length,max:Math.round(Math.max(0,...l))}})()`);
const takes = () => js(`(async()=>{const T=await import('./js/takestore.js');return (await T.listTakes(T.currentSession().key)).map(t=>({block:t.block,start:Math.round(t.start*1000)/1000,secs:Math.round(t.duration*100)/100,chosen:t.chosen})).sort((a,z)=>a.start-z.start)})()`);
// Opens a recording file with these blocks (an expression in the page), and the video.
let files = 0;
async function open(blocks, video = true) {
  await js(`(async()=>{const R=await import('./js/recording.js');const f=R.toRecordingFile({blocks:${blocks},fps:25,project:'dawimport000000${++files}',version:1,start:3600});
    const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(f)],'door.scribecuerec'));
    if(${video}){const v=await fetch(${JSON.stringify(videoPath)}).then(r=>r.blob());dt.items.add(new File([v],'door.mkv',{type:'video/x-matroska'}));}
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  await wait(`document.getElementById('subName').textContent.includes('door') && !document.getElementById('importTakesItem').hidden`);
  await sleep(1500);
}
// Chooses window.__wav in File → Import takes…, as a WAV from another DAW.
const choose = () => js(`(()=>{document.getElementById('importTakesItem').click();document.querySelector('#takesFromDlg [data-from=daw]').click();const dt=new DataTransfer();dt.items.add(window.__wav);const i=document.getElementById('wavInFile');i.files=dt.files;i.dispatchEvent(new Event('change'));return 1})()`);
const found = () => wait(`!document.getElementById('wavInFound').hidden`);
// A WAV with takes of these lengths at these times, as window.__wav.
const wav = (list, { secs = 40, stamp = 3600 } = {}) => js(`(async()=>{const B=await import('./js/bwf.js');const t=(s,v)=>Float32Array.from({length:Math.round(s*48000)},(_,i)=>v*Math.sin(i/30)||0.001);
  window.__wav=new File([B.buildBwf({takes:${JSON.stringify(list)}.map(([start,s,v=0.3])=>({start,samples:t(s,v)})),secs:${secs},startSecs:${stamp}})],'Session bounce.wav');return __wav.size})()`);
const blocks = [[2, 4], [6, 8], [10, 12], [14, 16], [20, 23], [26, 28]].map(([start, end], i) => ({ start, end, text: `Line ${i + 1}.` }));
try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await size(1440, 900);
  await send('Page.navigate', { url: site }); await sleep(800);
  await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"record":true}',loops:'{"write":true,"record":true}'}))localStorage.setItem('scribecue.'+k,v);navigator.storage.getDirectory().then(r=>r.removeEntry('sessions',{recursive:true})).catch(()=>{}).then(()=>location.reload());true`);
  await sleep(2500);
  await js(`window.showDirectoryPicker=undefined;window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});true`);
  await open(JSON.stringify(blocks));

  // One line early, one over its slot, one too loud, one near no block.
  await wav([[1.8, 1.5], [6.2, 1.5], [10, 3], [20.5, 2, 0.8], [33, 1]]);
  await js(`document.getElementById('importTakesItem').click();1`);
  assert.equal(await js(`document.getElementById('takesFromDlg').open`), true);
  await shoot('from');
  await js(`document.getElementById('takesFromCancel').click();1`);
  await choose(); await found();
  assert.equal(await text('wavInWhat'), 'Session bounce.wav has takes for 4 of 6 blocks.');
  assert.equal(await text('wavInLook'), '3 things to look at:');
  assert.deepEqual(await js(`[...document.querySelectorAll('#wavInList li')].map(l=>l.querySelector('strong').textContent+': '+l.querySelector('.small').textContent)`), [
    'Block 3: Ends 0.50 s past its slot', 'Block 5: Peaks at −1.9 dBFS, which is too loud: the export stops until it’s fixed', 'Sound at 00:00:33:00: It’s near no block, so it isn’t imported']);
  assert.equal(await js(`document.querySelector('#wavInFrom [aria-pressed=true]').textContent`), 'At its timestamp');
  assert.equal(await js(`document.getElementById('wavInWarn').hidden`), true);
  assert.equal(await text('wavInGo'), 'Import 4 takes');
  await shoot('found');
  for (const [w, hh] of [[900, 500], [720, 600]]) {
    await size(w, hh); await sleep(300); await shoot(`found-${w}`);
    assert.ok(await js(`(()=>{const r=document.getElementById('wavInDlg').getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()`), `the window fits ${w} × ${hh}`);
  }
  await size(1440, 900);
  await js(`document.querySelector('#wavInList button').click();1`);
  await wait(`document.querySelector('#wavInList button').textContent==='Stop'`);
  await wait(`document.querySelector('#wavInList button').textContent==='Play'`);
  await js(`document.getElementById('wavInGo').click();1`);
  await wait(`/Imported 4 takes from Session bounce\\.wav/.test(document.getElementById('toast').textContent)`);
  const want = [[0, 1.8, 1.5], [1, 6.2, 1.5], [2, 10, 3], [4, 20.5, 2]].map(([block, start, secs]) => ({ block, start, secs, chosen: true }));
  assert.deepEqual(await takes(), want, 'each where the DAW had it');
  await shoot('imported');
  // The same file again has nothing new; undo takes them out.
  await choose(); await found();
  assert.equal(await js(`document.getElementById('wavInGo').disabled`), true);
  assert.match(await text('wavInWhat'), /^The takes in Session bounce\.wav are here already\./);
  await js(`document.getElementById('wavInCancel').click();1`);
  // A second pass: block 1's own take stays in the export.
  await wav([[2, 1.6], [14, 1.5]]);
  await choose(); await found();
  assert.match(await text('wavInWhat'), /takes for 2 of 6 blocks\. 1 block already has a take in the export, which stays there\./);
  await js(`document.getElementById('wavInGo').click();1`);
  await wait(`/Imported 2 takes/.test(document.getElementById('toast').textContent)`);
  assert.deepEqual((await takes()).filter((t) => t.block === 0).map((t) => [t.start, t.chosen]), [[1.8, true], [2, false]]);
  await js(`document.getElementById('toast').click();1`);
  await wait(`/Took out the 2 takes you imported/.test(document.getElementById('toast').textContent)`);
  assert.deepEqual(await takes(), want);

  // Trimmed to its first take, with no useful timestamp: lined up with the blocks.
  await wav([[0, 1], [4.1, 1], [8, 1], [12, 1], [18, 1], [24, 1]], { secs: 30, stamp: 0 });
  await choose(); await found();
  assert.equal(await js(`document.querySelector('#wavInFrom [aria-pressed=true]').textContent`), 'Where it fits the blocks');
  assert.match(await text('wavInWarn'), /^Nearly every line is 2\.0 s early in this file, so all of them are moved together\./);
  await shoot('lined-up');
  await js(`[...document.querySelectorAll('#wavInFrom button')].find(b=>b.textContent==='With the video').click();1`);
  assert.equal(await js(`document.querySelector('#wavInFrom [aria-pressed=true]').textContent`), 'With the video');
  await js(`document.getElementById('wavInCancel').click();1`);
  assert.deepEqual(await takes(), want, 'cancelled: none kept');

  // Not a WAV.
  await js(`window.__wav=new File(['nope'],'notes.wav');1`);
  await choose();
  await wait(`/Couldn’t import notes\\.wav: it isn’t a WAV file/.test(document.getElementById('toast').textContent)`);
  const small = await longest();

  if (realWav) {
    const n = await js(`(async()=>{const B=await import('./js/bwf.js'),T=await import('./js/takeimport.js');const b=await fetch(${JSON.stringify(realWav)}).then(r=>r.blob());window.__wav=new File([b],'Real.wav');
      const f=await B.wavInfo(b),l=T.createLevels(f);l.push(new Uint8Array(await b.slice(f.at,f.at+f.len).arrayBuffer()));const runs=T.speech(l.end().levels),clips=[...new Set(runs.map(r=>r.clip))];
      window.__clips=clips.map((c)=>({a:c.a,z:c.z}));window.__blocks=__clips.map((c,i)=>({start:Math.round((c.a+0.1)*25)/25,end:Math.round((c.z-0.1)*25)/25,text:'Line '+(i+1)+'.'}));return clips.length})()`);
    await open('window.__blocks');
    await longest();
    await choose(); await found();
    console.log('Real WAV:', await text('wavInWhat'), await js(`[...document.querySelectorAll('#wavInList li')].slice(0,8).map(l=>l.textContent)`));
    await shoot('real');
    const t0 = Date.now();
    await js(`document.getElementById('wavInGo').click();1`);
    await wait(`/Imported \\d+ takes/.test(document.getElementById('toast').textContent)`);
    const ms = Date.now() - t0, got = await takes(), clips = await js(`__clips`);
    assert.equal(got.length, n);
    // None of a clip's words lost: each take starts within the clip's first moments, where it was.
    got.forEach((t, i) => assert.ok(t.block === i && t.start >= clips[i].a - 0.001 && t.start - clips[i].a < 0.5, `clip ${i + 1} at ${clips[i].a} came in at ${t.start}`));
    await sleep(1500); await shoot('real-imported');
    console.log(`Real WAV: ${n} takes in ${ms} ms`, await longest());
  }

  // Two hours, 600 takes.
  await open(`Array.from({length:600},(_,i)=>({start:10+i*12,end:14+i*12,text:'Line '+(i+1)+'.'}))`, false);
  await js(`(async()=>{const B=await import('./js/bwf.js');const pcm=B.to24(Float32Array.from({length:48000*3},(_,i)=>0.3*Math.sin(i/30)||0.001));window.__wav=new File([B.buildBwf({takes:Array.from({length:600},(_,i)=>({start:10.2+i*12,pcm:new Blob([pcm])})),secs:7300,startSecs:3600})],'Feature.wav');return 1})()`);
  await longest();
  const a = Date.now(); await choose(); await found(); const read = Date.now() - a, readLong = await longest();
  assert.match(await text('wavInWhat'), /^Feature\.wav has takes for 600 of 600 blocks\.$/);
  const b = Date.now(); await js(`document.getElementById('wavInGo').click();1`);
  await wait(`document.getElementById('wavInBar').value>0.1`);
  const fps = await js(`new Promise(ok=>{let n=0,t=performance.now();const f=()=>{n++;const d=performance.now()-t;d>2000?ok(Math.round(n/d*1000)):requestAnimationFrame(f)};requestAnimationFrame(f)})`);
  await wait(`/Imported 600 takes/.test(document.getElementById('toast').textContent)`, 2400);
  const bring = Date.now() - b, bringLong = await longest();
  // Cancelled partway: none are kept.
  await js(`document.getElementById('toast').click();1`);
  await wait(`/Took out the 600 takes/.test(document.getElementById('toast').textContent)`, 2400);
  await choose(); await found(); await js(`document.getElementById('wavInGo').click();1`);
  await wait(`document.getElementById('wavInBar').value>0.02`);
  await js(`document.getElementById('wavInCancel').click();1`);
  await wait(`/Stopped\\. No takes were imported/.test(document.getElementById('toast').textContent)`);
  assert.equal((await takes()).length, 0);
  assert.deepEqual(await js('__errors'), []);
  console.log(`Two-hour WAV: read in ${read} ms, 600 takes imported in ${bring} ms at ${fps} frames a second. Memory: ${await js(`Math.round(performance.memory.usedJSHeapSize/1048576)`)} MB on the page.`);
  console.log('Long tasks:', JSON.stringify({ small, readLong, bringLong }));
  console.log('Import smoke passed at 6× slowdown');
} finally { ws.close(); }
