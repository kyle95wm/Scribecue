// No-go zones in Record mode, in headless, muted Chrome at 6× CPU slowdown, with Chrome's fake
// microphone: the recording file's zone shows hatched; a take recorded into it is marked and
// stops the export; Fit in slot fixes it; and dragging it later stops at the zone's edge.
// Usage: node scripts/record-zones-smoke.mjs <devtools port> <site url> <video path on the site> [screenshot.png]
// Chrome needs --use-fake-device-for-media-stream --use-fake-ui-for-media-stream.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, videoPath, shot] = process.argv;
const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.addEventListener('open',r,{once:true}));
let id=0; const pending=new Map();
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}});
const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
const js=async expression=>{const m=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(m.result?.exceptionDetails)throw Error(JSON.stringify(m.result.exceptionDetails));return m.result.result.value;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async(expression,tries=200)=>{for(let i=0;i<tries;i++){if(await js(expression))return;await sleep(250);}throw Error('Timed out: '+expression);};
const key=async(k,code)=>{const p={key:k,code,windowsVirtualKeyCode:{Enter:13}[k]||k.toUpperCase().charCodeAt(0)};await send('Input.dispatchKeyEvent',{type:'rawKeyDown',...p});await send('Input.dispatchKeyEvent',{type:'keyUp',...p});await sleep(200);};
const text=id=>js(`document.getElementById(${JSON.stringify(id)}).textContent`);
const mouse=(type,x,y)=>send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
const shoot=async name=>{if(!shot)return;const s=await send('Page.captureScreenshot',{format:'png'});writeFileSync(shot.replace(/\.png$/,`-${name}.png`),Buffer.from(s.result.data,'base64'));};
// The chosen take of block 1, as placed: where its sound starts and ends.
const take=()=>js(`(async()=>{const T=await import('./js/takestore.js');const R=await import('./js/recording.js');const t=(await T.listTakes(R.takesKey(window.__rec))).find(t=>t.block===0&&t.chosen);const p=R.placed(t);return {start:p.start,end:p.start+p.duration}})()`);
const blocks=[{start:2,end:4,text:'A door opens.'},{start:9,end:11,text:'Rain on the glass.'}];
const ZONE={id:'11111111-1111-4111-8111-111111111111',start:4.3,end:7,label:'Ad break'};
try {
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 await send('Network.enable');await send('Network.setBypassServiceWorker',{bypass:true});
 await send('Emulation.setCPUThrottlingRate',{rate:6});
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:site});await sleep(800);
 await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);indexedDB.deleteDatabase('scribecue-takes');navigator.storage.getDirectory().then(r=>r.removeEntry('sessions',{recursive:true})).catch(()=>{}).then(()=>location.reload());true`);
 await sleep(2000);
 await js(`window.showDirectoryPicker=undefined;window.__errors=[];addEventListener('error',e=>__errors.push(e.message));window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});
  window.__saved=[];HTMLAnchorElement.prototype.click=function(){if(this.download)__saved.push(this.download);};window.confirm=()=>true;true`);

 // The narrator opens a recording file with a zone between the blocks, and the video.
 await js(`(async()=>{const R=await import('./js/recording.js');const file=JSON.parse(JSON.stringify(R.toRecordingFile({blocks:${JSON.stringify(blocks)},fps:25,zones:[${JSON.stringify(ZONE)}]})));window.__rec=R.fromRecordingFile(file);
  const v=await fetch(${JSON.stringify(videoPath)}).then(r=>r.blob());const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(file)],'door.scribecuerec'));dt.items.add(new File([v],'door.mp4',{type:'video/mp4'}));
  window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
 await wait(`document.body.classList.contains('mode-record')`);
 await wait(`document.querySelector('video').readyState>=2`);
 // The zone shows, and can't be changed.
 await wait(`document.querySelectorAll('#zones .zone').length===1`);
 assert.equal(await js(`document.getElementById('zones').classList.contains('readonly')`),true);
 assert.equal(await js(`document.querySelector('#zones .zone .zn').textContent`),'Ad break');

 // Block 1's take runs on into the zone.
 await js(`document.querySelectorAll('#list .row')[0].click();true`);await sleep(400);
 await key('r','KeyR');await wait(`document.getElementById('recGo').classList.contains('on')`);
 await wait(`document.querySelector('video').currentTime>5.3`,400);
 await key('r','KeyR');await wait(`/Saved/.test(document.getElementById('recStatus').textContent)`);
 const t1=await take();
 assert.ok(t1.end>ZONE.start+0.2,`the take runs into the zone: ${JSON.stringify(t1)}`);
 assert.match(await text('recTakes'),/runs into a no-go zone/);
 await js(`document.querySelector('video').currentTime=1.5;true`);await sleep(600);
 await js(`document.getElementById('toast')?.classList.add('fade');true`);await sleep(400);
 await shoot('marked');

 // The export stops, and says why.
 await js(`document.querySelector('[data-act=exportDialog]').click();true`);await sleep(400);
 await js(`document.querySelector('#exportNarration input').click();document.getElementById('exportGo').click();true`);
 await wait(`document.getElementById('recExportDlg').open`);
 assert.equal(await text('recExportTitle'),'Fix or retake these blocks first');
 assert.match(await text('recReport'),/STOPPED: Block 1 runs into a no-go zone: retake it faster, or trim it if the end is only silence/);
 assert.equal(await js(`document.getElementById('recExportGo').hidden`),true);
 await shoot('stopped');
 await js(`document.getElementById('recExportCancel').click();true`);
 assert.deepEqual(await js(`__saved`),[]);

 // Fit in slot trims it to stop where the zone starts.
 await js(`[...document.querySelectorAll('#recTakes button')].find(b=>b.textContent==='Fine-tune').click();true`);await sleep(400);
 await js(`[...document.querySelectorAll('#recTakes button')].find(b=>b.textContent==='Fit in slot').click();true`);
 await wait(`!/runs into a no-go zone/.test(document.getElementById('recTakes').textContent)`);
 const t2=await take();
 assert.ok(Math.abs(t2.end-ZONE.start)<0.002,`ends at the zone: ${JSON.stringify(t2)}`);

 // Dragged, it stops at the zone's edge. The clip is found by the cursor it shows.
 const r=await js(`(()=>{const b=document.getElementById('takeTrack').getBoundingClientRect();return {x:b.left,y:b.top+b.height/2,w:b.width}})()`);
 const drag=async dx=>{
  let grab=null;
  for(let x=r.x+2;x<r.x+r.w&&grab==null;x+=3){await mouse('mouseMoved',x,r.y);if(await js(`document.getElementById('takeTrack').style.cursor==='grab'`))grab=x+6;}
  assert.ok(grab!=null,'the clip is on the track');
  await mouse('mousePressed',grab,r.y);
  for(let k=1;k<=10;k++){await mouse('mouseMoved',grab+k*dx/10,r.y);await sleep(30);}
  await mouse('mouseReleased',grab+dx,r.y);await sleep(800);
  return take();
 };
 const t3=await drag(-40);
 assert.ok(t3.end<t2.end-0.1,`moved earlier: ${JSON.stringify({t2,t3})}`);
 const t4=await drag(400);
 assert.ok(Math.abs(t4.end-ZONE.start)<0.002,`moved later, up to the zone and no further: ${JSON.stringify({t3,t4})}`);
 assert.doesNotMatch(await text('recTakes'),/no-go zone/);

 // The zone no longer stops the export. (Chrome's fake microphone is too loud, which does.)
 await js(`document.querySelector('[data-act=exportDialog]').click();true`);await sleep(400);
 await js(`document.querySelector('#exportNarration input').click();document.getElementById('exportGo').click();true`);
 await wait(`document.getElementById('recExportDlg').open`);
 assert.doesNotMatch(await text('recReport'),/no-go zone/);
 await js(`document.getElementById('recExportCancel').click();true`);

 const long=await js(`__long`);
 assert.deepEqual(await js(`__errors`),[]);
 console.log(`Record zones smoke passed at 6× slowdown: ${long.length} long tasks${long.length?` (longest ${Math.round(Math.max(...long))} ms)`:''}`);
} finally { ws.close(); }
