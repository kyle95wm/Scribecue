// Checking the words in takes, in headless, muted Chrome at 6× CPU slowdown: offered after an
// import and before an export, and under Takes, and for a narration WAV opened with its script. Speech to text is made up here, so what it hears
// is known: one take is missing a sentence, one is silent and one is another line.
// Usage: node scripts/take-words-smoke.mjs <devtools port> <site url> <video path on the site> [screenshot.png]
// Served without Docker, such as by python3 -m http.server. Chrome needs --autoplay-policy=no-user-gesture-required.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, videoPath, shot] = process.argv;
const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
// What's heard: the next of `says`, whichever take it is.
let says = [], delay = 60, asked = 0, up = true;
ws.addEventListener('message', async (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); return; }
  if (m.method !== 'Fetch.requestPaused') return;
  const status = m.params.request.url.endsWith('stt/status');
  if (!status) { await sleep(delay); asked++; }
  send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: up ? 200 : 502, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
    body: Buffer.from(JSON.stringify(status ? { model: 'small.en' } : { text: says.shift() ?? 'Nothing.' })).toString('base64') });
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (expression, tries = 480) => { for (let i = 0; i < tries; i++) { if (await js(expression)) return; await sleep(125); } throw Error(`Timed out: ${expression}. The message: ${await js(`document.getElementById('toast').textContent`)}`); };
const text = (el) => js(`document.getElementById(${JSON.stringify(el)}).textContent`);
const click = (el) => js(`document.getElementById(${JSON.stringify(el)}).click();1`);
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const shoot = async (name) => { if (!shot) return; const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64')); };
const shown = () => js(`[...document.querySelectorAll('#wordsList li')].map(l=>l.querySelector('strong').textContent+': '+l.querySelector('.small').textContent)`);
const buttons = () => js(`['wordsGo','wordsNext','wordsCancel'].map(i=>document.getElementById(i)).filter(b=>!b.hidden).map(b=>b.textContent)`);
const isOpen = () => js(`document.getElementById('wordsDlg').open`);
const results = () => wait(`document.getElementById('wordsDlg').open && document.getElementById('wordsBar').hidden && document.getElementById('wordsTitle').textContent==='Check the words'`);
const lines = ['Emma opens the letter. She turns away.', 'She walks to the door.', 'Rain falls outside.', 'A car pulls up to the house.', 'He waves.', 'They drive off together.'];
const heard = ['Emma opens the letter.', 'She walks to the door.', '', 'Meanwhile the dog sleeps by a fire.', 'He waves.', 'They drive off together.'];
const blocks = [[2, 4], [6, 8], [10, 12], [14, 16], [20, 23], [26, 28]].map(([start, end], i) => ({ start, end, text: lines[i] }));
async function drop(project) {
  await js(`(async()=>{const R=await import('./js/recording.js');const f=R.toRecordingFile({blocks:${JSON.stringify(blocks)},fps:25,project:'${project}',version:1,start:3600});
    const v=await fetch(${JSON.stringify(videoPath)}).then(r=>r.blob()),dt=new DataTransfer();dt.items.add(new File([JSON.stringify(f)],'door.scribecuerec'));dt.items.add(new File([v],'door.mkv',{type:'video/x-matroska'}));
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  await wait(`document.getElementById('subName').textContent.includes('door') && !document.getElementById('importTakesItem').hidden`);
  await sleep(1500);
}
const bring = async () => {
  await js(`(async()=>{const B=await import('./js/bwf.js');const t=Float32Array.from({length:48000*1.5},(_,i)=>0.3*Math.sin(i/30)||0.001);
    const f=new File([B.buildBwf({takes:${JSON.stringify(blocks)}.map(b=>({start:b.start,samples:t})),secs:40,startSecs:3600})],'Session.wav');
    document.getElementById('importTakesItem').click();document.querySelector('#takesFromDlg [data-from=daw]').click();const dt=new DataTransfer();dt.items.add(f);const i=document.getElementById('wavInFile');i.files=dt.files;i.dispatchEvent(new Event('change'));return 1})()`);
  await wait(`!document.getElementById('wavInFound').hidden`);
  await click('wavInGo');
};
try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true }); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/stt/*' }] });
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await size(1440, 900);
  const start = async () => {
    await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"record":true,"qc":true}',loops:'{"write":true,"record":true,"qc":true}'}))localStorage.setItem('scribecue.'+k,v);navigator.storage.getDirectory().then(r=>r.removeEntry('sessions',{recursive:true})).catch(()=>{}).then(()=>location.reload());true`);
    await sleep(2500);
    await js(`window.showDirectoryPicker=undefined;window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));
      window.__saved=[];HTMLAnchorElement.prototype.click=function(){if(this.download)__saved.push(this.download)};
      window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});true`);
  };
  await send('Page.navigate', { url: site }); await sleep(800);
  await start();
  await drop('takewords00000001');

  // After an import: offered, stopped partway, then the rest.
  await bring();
  await wait(`document.getElementById('wordsDlg').open`);
  assert.equal(await text('wordsWhat'), 'Whisper can listen to the 6 takes you imported, and list any with words missing.');
  assert.deepEqual(await buttons(), ['Check the words', 'Not now']);
  await shoot('ask');
  says = [...heard]; delay = 600;
  await js('__long.length=0;1');
  await click('wordsGo');
  await wait(`/take 3 of 6/.test(document.getElementById('wordsWhat').textContent)`);
  await shoot('hearing');
  await click('wordsCancel');
  await results();
  assert.match(await text('wordsWhat'), /^Whisper has heard 3 of 6 takes\. 2 takes to look at:$/);
  assert.deepEqual(await buttons(), ['Check the rest', 'Close']);
  delay = 60;
  await click('wordsGo');
  await wait(`document.querySelectorAll('#wordsList li').length===3`);
  await results();
  assert.deepEqual(await shown(), ['Block 1: Not heard: “She turns away.”', 'Block 3: Whisper heard no words',
    'Block 4: It sounds like another line. Whisper heard “Meanwhile the dog sleeps by a fire.”']);
  assert.equal(asked, 6, 'each take is listened to once');
  const long = await js(`Math.round(Math.max(0,...__long))`);
  for (const [w, hh] of [[900, 500], [720, 600], [1440, 900]]) {
    await size(w, hh); await sleep(300); await shoot(`found-${w}`);
    assert.ok(await js(`(()=>{const r=document.getElementById('wordsDlg').getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()`), `the window fits ${w} × ${hh}`);
  }
  await js(`document.querySelector('#wordsList button').click();1`);
  await wait(`document.querySelector('#wordsList button').textContent==='Stop'`);
  await wait(`document.querySelector('#wordsList button').textContent==='Play'`);
  // Go to closes the window, on that block. The third is fine as it is.
  await js(`document.querySelectorAll('#wordsList li')[1].querySelectorAll('button')[2].click();1`);
  await js(`document.querySelectorAll('#wordsList li')[2].querySelectorAll('button')[1].click();1`);
  assert.equal(await isOpen(), false);
  assert.ok(await js(`[...document.querySelectorAll('#list .row')].findIndex(r=>r.classList.contains('sel')||r.getAttribute('aria-selected')==='true')===3`), 'on block 4');

  // Under Takes: what's known, with no listening again, after a reload too.
  const menu = async () => { await js(`document.getElementById('recWords').click();1`); await results(); };
  await menu();
  assert.equal((await shown()).length, 2);
  assert.deepEqual(await buttons(), ['Close']);
  assert.equal(asked, 6);
  await click('wordsCancel');

  // Before an export: the ones still to look at, then it goes ahead.
  await js(`document.querySelector('[data-act=exportDialog]').click();document.querySelector('#exportDlg input[value=exportNarration]').click();document.getElementById('exportGo').click();1`);
  await results();
  assert.deepEqual(await buttons(), ['Export anyway', 'Cancel']);
  await shoot('export');
  await click('wordsNext');
  await wait(`__saved.length===1`);
  assert.deepEqual(await js('__saved'), ['door-narration.wav']);

  // Not checked yet: asked first, and can be left out.
  await start();
  await drop('takewords00000002');
  await bring();
  await wait(`document.getElementById('wordsDlg').open`);
  await click('wordsCancel');
  const exp = () => js(`document.querySelector('[data-act=exportDialog]').click();document.querySelector('#exportDlg input[value=exportNarration]').click();document.getElementById('exportGo').click();1`);
  await exp();
  await wait(`document.getElementById('wordsDlg').open`);
  assert.deepEqual(await buttons(), ['Check the words', 'Export without checking', 'Cancel']);
  await click('wordsNext');
  await wait(`__saved.length===1`);
  // Nothing missing: it says so, and the export is a click away. Then no window at all.
  says = [...lines];
  await exp(); await wait(`document.getElementById('wordsDlg').open`);
  await click('wordsGo'); await results();
  assert.equal(await text('wordsWhat'), 'No missing words found in 6 takes.');
  assert.deepEqual(await buttons(), ['Export', 'Cancel']);
  await click('wordsNext'); await wait(`__saved.length===2`);
  await exp(); await wait(`__saved.length===3`);
  assert.equal(await isOpen(), false);
  assert.deepEqual(await js('__errors'), []);

  // A narration opened with its script: each block's part is found, past an extended block's
  // pause too, and one with words missing can be asked for as a pickup, or commented on in QC.
  await start();
  const script = { scribecue: 1, projectId: 'f3b0c442-98fc-4c14-9afb-f4c8996fb924', app: '0.153.1', blocks: blocks.map((b, i) => ({ ...b, ...(i === 1 ? { extended: true } : {}) })) };
  await js(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(JSON.stringify(script))}],'door.scribecue'));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  await wait(`document.getElementById('subName').textContent.includes('door')`); await sleep(800);
  await js(`document.querySelector('#modeSw [data-mode=write]').click();1`); await sleep(500);
  const narration = () => js(`(async()=>{const B=await import('./js/bwf.js'),R=await import('./js/recording.js');const bl=${JSON.stringify(script.blocks)},t=Float32Array.from({length:48000*1.5},(_,i)=>0.3*Math.sin(i/30)||0.001);
    const note=R.narrationNote({blocks:bl,pauses:[{at:6,secs:5}]});
    const f=new File([B.buildBwf({takes:bl.filter((b,i)=>i!==4).map(b=>({start:b.start+(b.start>6?5:0),samples:t})),note,secs:45,startSecs:3600})],'door-narration.wav',{lastModified:1});
    const dt=new DataTransfer();dt.items.add(f);window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  await narration();
  await wait(`document.getElementById('narrDlg').open`);
  await shoot('narration');
  asked = 0;
  says = heard.filter((_, i) => i !== 4);
  await click('narrWords');
  await results();
  assert.equal(await text('wordsWhat'), 'No narration for block 5. 3 blocks to look at:');
  assert.deepEqual(await shown(), ['Block 1: Not heard: “She turns away.”', 'Block 3: Whisper heard no words',
    'Block 4: It sounds like another line. Whisper heard “Meanwhile the dog sleeps by a fire.”']);
  await js(`document.querySelector('#wordsList button:last-child').click();1`);
  assert.equal(await js(`document.querySelector('#wordsList button:last-child').textContent+document.querySelector('#wordsList button:last-child').getAttribute('aria-pressed')`), 'Pickuptrue');
  await shoot('narration-found');
  await js(`document.querySelector('#wordsList button').click();1`);
  await wait(`document.querySelector('#wordsList button').textContent==='Stop'`);
  await js(`document.querySelectorAll('#wordsList li')[0].querySelectorAll('button')[1].click();1`);
  await wait(`document.getElementById('edPickupNote').value==='Not heard: “She turns away.”'`);
  // In QC: the same list, with nothing listened to again, and a comment instead.
  await js(`document.querySelector('#modeSw [data-mode=qc]').click();1`); await sleep(800);
  await narration(); await wait(`document.getElementById('narrDlg').open`);
  await click('narrWords'); await results();
  assert.equal(asked, 5, 'each block is listened to once');
  await js(`document.querySelector('#wordsList button:last-child').click();1`);
  assert.equal(await js(`document.querySelector('#wordsList button:last-child').textContent+document.querySelector('#wordsList button:last-child').getAttribute('aria-pressed')`), 'Commenttrue');
  await click('wordsCancel');
  await js(`document.getElementById('commentsBtn').click();1`); await sleep(400);
  assert.match(await text('commentsDrawer'), /Narration: Not heard: “She turns away\.”/);
  await shoot('narration-comment');
  assert.deepEqual(await js('__errors'), []);
  console.log(`Take words smoke passed at 6× slowdown. Longest task while listening: ${long} ms`);
} finally { ws.close(); }
