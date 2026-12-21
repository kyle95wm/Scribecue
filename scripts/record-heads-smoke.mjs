// Record's heads-up (Settings → Appearance → Heads-up), in headless, muted Chrome at 6× CPU
// slowdown, with Chrome's fake microphone: while a take's lead-in plays, the block shows
// faded over the video, unless the block before it is still showing, and the top right
// counts down to it; both go when the reading starts, when the take is stopped in its
// lead-in, and with the setting off. Also measures long tasks while it counts down.
// Usage: node scripts/record-heads-smoke.mjs <devtools port> <site url> <video path on the site> [screenshot.png]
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
const key=async(k,code)=>{const p={key:k,code,windowsVirtualKeyCode:{Enter:13,Escape:27}[k]||k.toUpperCase().charCodeAt(0)};await send('Input.dispatchKeyEvent',{type:'rawKeyDown',...p});await send('Input.dispatchKeyEvent',{type:'keyUp',...p});await sleep(200);};
const text=id=>js(`document.getElementById(${JSON.stringify(id)}).textContent`);
const shoot=async name=>{if(!shot)return;const s=await send('Page.captureScreenshot',{format:'png'});writeFileSync(shot.replace(/\.png$/,`-${name}.png`),Buffer.from(s.result.data,'base64'));};
const mode=m=>js(`document.querySelector('#modeSw [data-mode=${m}]').click();true`);
const draft=()=>js(`JSON.parse(localStorage.getItem('scribecue.v1'))`);
const watch=`window.__errors=[];addEventListener('error',e=>__errors.push(e.message));window.__long=window.__long||[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});window.confirm=()=>true;true`;
const uid=n=>`00000000-0000-4000-8000-00000000000${n}`;
const cues=[{uid:uid(1),start:2,end:4,text:'A door opens.'},{uid:uid(2),start:6,end:8,text:'Sam steps inside.'},{uid:uid(3),start:9,end:10,text:''},{uid:uid(4),start:12,end:14,text:'Rain on the glass.'}];
const long=[];
try {
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 await send('Network.enable');await send('Network.setBypassServiceWorker',{bypass:true});await send('Network.setCacheDisabled',{cacheDisabled:true});
 await send('Emulation.setCPUThrottlingRate',{rate:6});
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:site});await sleep(800);
 await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true,"record":true}',
  v1:JSON.stringify({projectId:'${uid(9)}',subName:'Pilot.scribecue',dirty:true,cues:${JSON.stringify(cues)}})}))localStorage.setItem('scribecue.'+k,v);
  indexedDB.deleteDatabase('scribecue-takes');navigator.storage.getDirectory().then(r=>r.removeEntry('sessions',{recursive:true})).catch(()=>{}).then(()=>location.reload());true`);
 await sleep(2500);
 await js(`window.showDirectoryPicker=undefined;${watch}`);
 await wait(`document.querySelectorAll('#list .row').length===4`);

 // The project's video.
 await js(`(async()=>{const v=await fetch(${JSON.stringify(videoPath)}).then(r=>r.blob());const dt=new DataTransfer();dt.items.add(new File([v],'pilot.mp4',{type:'video/mp4'}));
  window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
 await wait(`document.querySelector('video').readyState>=2`);

 // Record, on the mode switch: the project's blocks with words, locked, and the switch stays.
 assert.equal(await js(`document.querySelector('#modeSw [data-mode=record]').checkVisibility()`),true);
 await mode('record');
 await wait(`document.getElementById('ownRecDlg').open`);
 await js(`document.getElementById('ownRecStart').value='01:00:00:00';document.getElementById('ownRecGrace').value='1';document.getElementById('ownRecGo').click();true`);
 await wait(`document.body.classList.contains('mode-record')&&document.body.classList.contains('rec-own')`);
 await wait(`/recording your own script/.test(document.getElementById('toast')?.textContent||'')`);
 assert.equal(await js(`document.getElementById('modeSw').checkVisibility()`),true,'the mode switch shows');
 assert.equal(await js(`document.querySelector('.recbadge').checkVisibility()`),false,'no Leave badge');
 assert.equal(await js(`document.querySelectorAll('#list .row').length`),3,'the empty block is left out');

 // What's over the video, every animation frame, from the key press until the reading starts.
 const sample=`window.__seen=[];(function f(){const v=document.querySelector('video'),s=document.querySelector('#overlay .subtext');__seen.push({t:+v.currentTime.toFixed(2),corner:document.querySelector('#overlay .headsup')?.textContent||'',text:s?.textContent||'',early:!!s?.classList.contains('early')});if(__seen.length<4000&&!window.__stopSeen)requestAnimationFrame(f);})();true`;
 const take=async(row,until,shotAt=null,name='')=>{
  await js(`document.querySelectorAll('#list .row')[${row}].click();window.__stopSeen=false;__long.length=0;true`);await sleep(400);
  await js(sample);
  await key('r','KeyR');await wait(`document.getElementById('recGo').classList.contains('on')`);
  if(shotAt!=null){await wait(`document.querySelector('video').currentTime>${shotAt}`,400);
   // Toasts, such as the microphone's rate, show over the top of the video for a moment.
   await js(`document.getElementById('toast').style.visibility='hidden';true`);await shoot(name);await js(`document.getElementById('toast').style.visibility='';true`);}
  await wait(`document.querySelector('video').currentTime>${until}`,400);
  const seen=await js(`window.__stopSeen=true;__seen`);
  long.push(...await js(`__long.slice()`));
  return seen;
 };

 // Block 1, at 2 s: the lead-in starts at 0 (3 s before 2 − 0.2 s, not before 0).
 let seen=await take(0,2.3,0.6,'lead');
 const before=seen.filter(s=>s.t>0.05&&s.t<1.95);
 assert.ok(before.length>5,'frames seen in the lead-in');
 assert.ok(before.every(s=>s.early&&s.text==='A door opens.'),'faded before it starts: '+JSON.stringify(before.find(s=>!s.early)));
 assert.ok(before.some(s=>s.corner==='Block 1 · 2'),'counts down');
 assert.ok(before.some(s=>s.corner==='Block 1 · 1'));
 assert.ok(before.every(s=>/^Block 1 · [1-3]$/.test(s.corner)),JSON.stringify(before.map(s=>s.corner)));
 const after=seen.filter(s=>s.t>2.05);
 assert.ok(after.length&&after.every(s=>!s.early&&s.corner===''&&s.text==='A door opens.'),'at the block: as usual, no corner');
 await key('r','KeyR');await wait(`/Saved/.test(document.getElementById('recStatus').textContent)`);

 // Block 2, at 6 s: block 1 shows until 4 s, so the fade waits for it; the count doesn't.
 seen=await take(1,6.2,3.2,'over-block');
 const during1=seen.filter(s=>s.t>2.9&&s.t<3.95), gap=seen.filter(s=>s.t>4.05&&s.t<5.95);
 assert.ok(during1.length&&during1.every(s=>!s.early&&s.text==='A door opens.'&&/^Block 2 · /.test(s.corner)),'block 1 up, counting to block 2: '+JSON.stringify(during1[0]));
 assert.ok(gap.length&&gap.every(s=>s.early&&s.text==='Sam steps inside.'),'faded once block 1 has gone');
 // Stopped in the lead-in? Not here: stop now, after it starts, with Esc (discarded).
 await key('Escape','Escape');await sleep(800);

 // Stopped in its lead-in: the heads-up goes with it.
 await js(`document.querySelectorAll('#list .row')[2].click();true`);await sleep(400);
 await key('r','KeyR');await wait(`document.querySelector('#overlay .headsup')`);
 await key('r','KeyR');await sleep(1200);
 assert.equal(await js(`!!document.querySelector('#overlay .headsup')||!!document.querySelector('#overlay .subtext.early')`),false,'gone when stopped');

 // Off in Settings: nothing faded, no corner.
 await js(`document.getElementById('recHeads').click();true`);
 assert.equal(await js(`localStorage.getItem('scribecue.rec.heads')`),'0');
 seen=await take(0,2.3);
 assert.ok(seen.every(s=>!s.early&&s.corner===''),'off: as before');
 await key('Escape','Escape');await sleep(800);
 // Reset to defaults, in Appearance, turns it back on.
 await js(`document.getElementById('lookReset').click();true`);
 assert.equal(await js(`localStorage.getItem('scribecue.rec.heads')===null&&document.getElementById('recHeads').getAttribute('aria-pressed')==='true'`),true,'back on after a reset');

 assert.deepEqual(await js(`__errors`),[]);
 const max=Math.max(0,...long);
 console.log(`ok   Record heads-up: faded block and countdown in the lead-in; long tasks while counting: ${long.length}, longest ${Math.round(max)} ms`);
} finally { ws.close(); }
