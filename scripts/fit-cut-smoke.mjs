// File → Fit to a new cut…, in headless, muted Chrome at 6× CPU slowdown: the sound of an old
// and a new version is compared, the blocks move, and what to check gets a bookmark. The two
// versions are made here as WAVs: 15 s cut, and 10 s added.
// Usage: node scripts/fit-cut-smoke.mjs <devtools port> <site url> [screenshot.png] [old] [new] [project] (paths on the site)
// With old, new and project, it only fits that project to those files, and says what it found.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, shot, oldPath, newPath, projectPath] = process.argv;
const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (expression, tries = 2400) => { for (let i = 0; i < tries; i++) { if (await js(expression)) return; await sleep(125); } throw Error(`Timed out: ${expression}. The message: ${await js(`document.getElementById('toast').textContent`)}`); };
const text = (el) => js(`document.getElementById(${JSON.stringify(el)}).textContent`);
const click = (el) => js(`document.getElementById(${JSON.stringify(el)}).click();1`);
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const shoot = async (name) => { if (!shot) return; const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64')); };
const drop = (file) => js(`(async()=>{const dt=new DataTransfer();dt.items.add(await ${file});window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
const choose = async (button, file) => { await click(button); await js(`(async()=>{const dt=new DataTransfer();dt.items.add(await ${file});const i=document.getElementById('fileCut');i.files=dt.files;i.dispatchEvent(new Event('change'));return 1})()`); };
const listed = () => js(`[...document.querySelectorAll('#cutList li')].map(l=>l.querySelector('strong').textContent+': '+l.querySelector('.small').textContent)`);
const cues = () => js(`(async()=>{const r=document.querySelectorAll('.row[data-id]');return [...r].map(x=>x.textContent.replace(/\\s+/g,' ').trim())})()`);
const compared = () => wait(`document.getElementById('cutBar').hidden && !document.getElementById('cutWhat').hidden`);
const mod = process.platform === 'darwin' ? { metaKey: true } : { ctrlKey: true };
try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await size(1440, 900);
  await send('Page.navigate', { url: site }); await sleep(800);
  await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"record":true,"qc":true,"transcribe":true}',loops:'{"write":true,"record":true,"qc":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);location.reload();true`);
  await sleep(2500);
  await js(`window.showOpenFilePicker=undefined;window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));
    window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});
    window.__fetch=async(p,name)=>new File([await (await fetch(p)).blob()],name||decodeURIComponent(p.split('/').pop()),{lastModified:1});
    const sc=document.getElementById('fileCut');sc.click=()=>{};true`);

  if (projectPath) {
    const f = (p) => `__fetch(${JSON.stringify(p)})`;
    await drop(f(oldPath)); await wait(`document.getElementById('videoName').textContent.length>3`); await drop(f(projectPath)); await sleep(4000);
    await js(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('#modeSw [data-mode=write]').click();1`); await sleep(1500);
    await js(`document.querySelector('#fileMenu [data-act=fitCut]').click();1`);
    await choose('cutNew', f(newPath));
    const before = await cues();
    await js(`__long.length=0;window.__n=0;window.__t=performance.now();(function t(){__n++;__raf=requestAnimationFrame(t)})();1`);
    await click('cutGo'); await sleep(1500); await shoot('real-busy'); await compared();
    console.log(await js(`({secs:(performance.now()-__t)/1000,fps:__n/((performance.now()-__t)/1000),long:__long.length,longest:Math.max(0,...__long),heapMB:performance.memory.usedJSHeapSize/1e6})`));
    console.log(await text('cutWhat')); console.log((await listed()).join('\n')); await shoot('real');
    await click('cutGo'); await sleep(4000); await shoot('real-after');
    const after = await cues(); console.log(before.slice(0, 60).join('\n')); console.log('----'); console.log(after.slice(0, 60).join('\n'));
    console.log(await text('toast'), await js('__errors'));
    process.exit(0);
  }

  // Sound that's never the same twice, and a new version without 30–45 s, and with 10 s added at 80.
  await js(`(async()=>{const B=await import('./js/bwf.js'),R=48000;let s=1;const rnd=()=>((s=(s*1664525+1013904223)>>>0)/2**32);
    const sound=(secs)=>{const o=new Float32Array(secs*R);for(let i=0;i<o.length;i+=4800){const t=Array.from({length:5},()=>[200+rnd()*2800,rnd()*0.1,rnd()*6]);for(let k=i;k<i+4800;k++)for(const [f,v,p] of t)o[k]+=v*Math.sin(2*Math.PI*f*k/R+p)}return o};
    const old=sound(120),extra=sound(10),p=(x,a,z)=>x.subarray(a*R,z*R),join=(...a)=>{const o=new Float32Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length}return o};
    const wav=(x,name)=>new File([B.buildBwf({takes:[{start:0,samples:x}],secs:x.length/R})],name,{lastModified:1});
    window.__old=wav(old,'Cut 1.wav');window.__new=wav(join(p(old,0,30),p(old,45,80),extra,p(old,80,120)),'Cut 2.wav');window.__other=wav(sound(60),'Other.wav');return 1})()`);
  const blocks = [[5, 7, 'Emma opens the letter.'], [28, 32, 'She turns away.'], [35, 38, 'Rain falls outside.'], [50, 53, 'A car pulls up.'], [100, 103, 'They drive off.']].map(([start, end, t]) => ({ start, end, text: t }));
  const project = { scribecue: 1, projectId: 'f3b0c442-98fc-4c14-9afb-f4c8996fb924', app: '0.153.1', blocks, zones: [{ id: '0b7e1d7e-3a52-4d9e-9d0f-0d8c5f1f3a11', start: 60, end: 70, label: 'Ad break' }] };
  await drop('__old'); await sleep(1500);
  await drop(`new File([${JSON.stringify(JSON.stringify(project))}],'door.scribecue')`);
  await wait(`document.getElementById('subName').textContent.includes('door')`); await sleep(1000);
  await js(`document.querySelector('#modeSw [data-mode=write]').click();1`); await sleep(500);
  const before = await cues();
  assert.equal(before.length, 5);

  // Alt+Shift+Z opens it, with the open video as the old version.
  await js(`document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ',key:'Z',altKey:true,shiftKey:true,bubbles:true,cancelable:true}));1`);
  await wait(`document.getElementById('cutDlg').open`);
  assert.equal(await text('cutOldName'), 'Cut 1.wav');
  assert.equal(await js(`document.getElementById('cutGo').disabled`), true);
  await shoot('ask');
  // Another programme moves nothing.
  await choose('cutNew', '__other'); await wait(`document.getElementById('cutNewName').textContent==='Other.wav'`);
  await click('cutGo'); await compared();
  assert.match(await text('cutWhat'), /^These two don’t sound like the same programme/);
  assert.equal(await js(`document.getElementById('cutGo').hidden`), true);
  // Stop, then the right one.
  await choose('cutNew', '__new'); await wait(`document.getElementById('cutNewName').textContent==='Cut 2.wav'`);
  assert.equal(await text('cutGo'), 'Compare');
  await click('cutGo'); await click('cutCancel'); await wait(`!document.getElementById('cutDlg').open`);
  await js(`document.querySelector('#fileMenu [data-act=fitCut]').click();1`);
  await choose('cutNew', '__new'); await wait(`document.getElementById('cutNewName').textContent==='Cut 2.wav'`);
  await js('__long.length=0;1');
  await click('cutGo'); await sleep(300); await compared();
  const longest = Math.round(Math.max(0, ...await js('__long')));
  assert.equal(await text('cutWhat'), '2 of 5 blocks will move, and 2 stay where they are. To look at after:');
  const found = await listed();
  assert.deepEqual(found.slice(0, 2), ['Block 2: The cut goes through it', 'Block 3: Its scene was cut, so it’s taken out']);
  assert.match(found[2], /^New scene at 00:01:0(4:2\d|5:0\d): 10\.0 s that isn’t in the old version$/); // a cut is found to about 0.1 s
  assert.equal(found.length, 3);
  await shoot('found');
  await size(900, 500); await shoot('short'); await size(1440, 900);
  await click('cutGo'); await wait(`document.getElementById('toast').textContent.startsWith('Fitted')`);
  const said = await text('toast');
  await sleep(1500);
  const after = await cues();
  assert.equal(after.length, 4);
  assert.match(after[2], /00:00:35:00.*A car pulls up/);
  assert.match(after[3], /00:01:35:00.*They drive off/);
  assert.equal(await text('videoName'), 'Cut 2.wav');
  assert.match(said, /^Fitted to Cut 2\.wav: 2 blocks moved, 1 taken out\. 3 bookmarks mark what to check/);
  assert.match(await text('bookmarksDrawer'), /Check block 2[^]*Cut: was block 3[^]*Rain falls outside\.[^]*New in this cut/);
  await shoot('after');
  // Undo puts every block back.
  await js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown',${JSON.stringify({ code: 'KeyZ', key: 'z', bubbles: true, cancelable: true, ...mod })}));1`); await sleep(800);
  assert.deepEqual((await cues()).map((x) => x.slice(0, 40)), before.map((x) => x.slice(0, 40)));
  assert.deepEqual(await js('__errors'), []);
  console.log(`Fit to a new cut smoke passed at 6× slowdown. Longest task while comparing: ${longest} ms`);
  process.exit(0);
} catch (e) { console.error(e); await shoot('failed'); process.exit(1); }
