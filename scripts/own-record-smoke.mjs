// Recording your own script, in headless, muted Chrome at 6× CPU slowdown, with Chrome's fake
// microphone: Record on the mode switch asks for the start timecode and grace the first time,
// then opens the project in Record mode without a recording file; a take is kept; Write brings the project back as it was; a reworded block comes back as
// a pickup with the take of block 1 still there; a reload stays in Record mode and leaving it
// still brings the project back; and the project file keeps the recording apart from the
// recording files sent to narrators; the start timecode and grace change while recording; and
// a session package moves the takes to another computer (here, the same browser wiped clean),
// waiting for the project if it isn't open, and going straight into Record mode if it is; and
// with the takes in a folder, the package first says copying the folder does the same; and
// takes recorded earlier from the project's own recording file are brought in.
// Usage: node scripts/own-record-smoke.mjs <devtools port> <site url> <video path on the site> [screenshot.png]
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
 // The first time: the start timecode and grace. Cancel stays in Write.
 await wait(`document.getElementById('ownRecDlg').open`);
 assert.equal(await text('ownRecTitle'),'Record your own script');
 assert.equal(await js(`document.getElementById('ownRecStart').value`),'00:00:00:00','no timecode typed before');
 assert.equal(await js(`document.getElementById('ownRecGrace').value`),'0.5');
 assert.match(await text('ownRecIntro'),/Someone else narrating\? Send them a recording file.*Don't send them this project/s);
 // Someone else narrating: the button opens the recording file export, and leaves you in Write.
 await js(`document.getElementById('ownRecFile').click();true`);
 await wait(`document.getElementById('recFileDlg').open`);
 assert.equal(await js(`document.getElementById('ownRecDlg').open || document.body.classList.contains('mode-record')`),false);
 await js(`document.getElementById('recFileCancel').click();true`);
 await mode('record');
 await wait(`document.getElementById('ownRecDlg').open`);
 await js(`document.getElementById('ownRecCancel').click();true`);await sleep(400);
 assert.equal(await js(`document.body.classList.contains('mode-write')`),true,'cancelled: still in Write');
 await mode('record');
 await wait(`document.getElementById('ownRecDlg').open`);
 await js(`document.getElementById('ownRecStart').value='01:00:00:00';document.getElementById('ownRecGrace').value='1';document.getElementById('ownRecGo').click();true`);
 await wait(`document.body.classList.contains('mode-record')&&document.body.classList.contains('rec-own')`);
 await wait(`/recording your own script/.test(document.getElementById('toast')?.textContent||'')`);
 assert.equal(await js(`document.getElementById('modeSw').checkVisibility()`),true,'the mode switch shows');
 assert.equal(await js(`document.querySelector('.recbadge').checkVisibility()`),false,'no Leave badge');
 assert.equal(await js(`document.querySelectorAll('#list .row').length`),3,'the empty block is left out');
 assert.equal(await text('subName'),'Pilot.scribecue •','the project’s name stays');
 assert.equal(await js(`localStorage.getItem('scribecue.recOpen')!==null`),true);
 const own1=(await draft()).ownRecording;
 assert.equal(own1.version,1);
 assert.equal(own1.start,3600);
 assert.equal(own1.grace,1);
 assert.equal((await draft()).cues.length,4,'the project’s autosave is left as it was');

 // A take of block 1.
 await js(`document.querySelectorAll('#list .row')[0].click();true`);await sleep(400);
 await key('r','KeyR');await wait(`document.getElementById('recGo').classList.contains('on')`);
 await wait(`document.querySelector('video').currentTime>3.2`,400);
 await key('r','KeyR');await wait(`/Saved/.test(document.getElementById('recStatus').textContent)`);
 await wait(`/1 of 3 blocks have a take/.test(document.getElementById('recCount')?.textContent||document.querySelector('.reccount')?.textContent||'')`);
 await shoot('record');

 // Write brings the project back, as it was.
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')&&!document.body.classList.contains('rec-own')`);
 assert.equal(await js(`document.querySelectorAll('#list .row').length`),4);
 assert.equal(await js(`localStorage.getItem('scribecue.recOpen')`),null);
 assert.equal(await text('subName'),'Pilot.scribecue •');

 // Block 2 reworded: back in Record mode, it's a pickup, and block 1 keeps its take.
 await js(`document.querySelectorAll('#list .row')[1].click();true`);await sleep(400);
 await js(`const e=document.getElementById('edText');e.focus();e.select();true`);
 await send('Input.insertText',{text:'Sam steps into the hall.'});await sleep(300);
 await key('Escape','Escape');await sleep(600);
 assert.equal((await draft()).cues[1].text,'Sam steps into the hall.');
 await mode('record');
 await wait(`document.body.classList.contains('rec-own')`);
 await wait(`/with 1 pickup/.test(document.getElementById('toast')?.textContent||'')`);
 const own2=(await draft()).ownRecording;
 assert.equal(own2.id,own1.id,'the same recording');
 assert.equal(own2.version,2);
 assert.equal(await js(`document.getElementById('ownRecDlg').open`),false,'asked only the first time');
 assert.equal(own2.start,3600,'the start timecode stays');
 await wait(`/1 of 3 blocks have a take · 0 of 1 pickups recorded/.test(document.querySelector('.reccount, #recCount')?.textContent||'')`);

 // Changed while recording: kept in the project, and in the recording open now.
 await js(`document.getElementById('ownTiming').click();true`);
 await wait(`document.getElementById('ownRecDlg').open`);
 assert.equal(await text('ownRecTitle'),'Start timecode and grace');
 assert.equal(await js(`document.getElementById('ownRecStart').value`),'01:00:00:00');
 assert.equal(await js(`document.getElementById('ownRecGrace').value`),'1');
 await js(`document.getElementById('ownRecStart').value='10:00:00:00';document.getElementById('ownRecGrace').value='0.5';document.getElementById('ownRecGo').click();true`);
 await wait(`/starts at 10:00:00:00, with 0.5 s grace/.test(document.getElementById('toast')?.textContent||'')`);
 assert.equal((await draft()).ownRecording.start,36000);
 assert.equal((await draft()).ownRecording.grace,0.5);
 assert.equal((await draft()).ownRecording.version,2,'the version stays');
 await shoot('timing');

 // A reload stays in Record mode, and leaving still brings the project back.
 long.push(...await js(`__long`));
 await js(`location.reload();true`);await sleep(2500);
 await js(`window.showDirectoryPicker=undefined;${watch}`);
 await wait(`document.body.classList.contains('rec-own')`);
 await wait(`/Back in Record mode, recording your own script/.test(document.getElementById('toast')?.textContent||'')`);
 await mode('transcribe');
 await wait(`document.body.classList.contains('mode-transcribe')`);
 assert.deepEqual(await js(`[...document.querySelectorAll('#list .row')].map(r=>r.querySelector('.txt, .text')?.textContent ?? r.textContent).length`),4);
 const back=await draft();
 assert.deepEqual(back.cues.map(c=>c.text),['A door opens.','Sam steps into the hall.','','Rain on the glass.']);
 assert.equal(back.recording??null,null,'no recording file was made');
 assert.equal(back.ownRecording.start,36000,'the new start timecode came back with the project');

 // Again with nothing changed: the same version, so the pickup is still asked for.
 await mode('record');
 await wait(`document.body.classList.contains('rec-own')`);
 assert.equal((await draft()).ownRecording.version,2);
 await wait(`/0 of 1 pickups recorded/.test(document.querySelector('.reccount, #recCount')?.textContent||'')`);
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')`);

 // ---- Another computer, by session package.
 await mode('record');
 await wait(`document.body.classList.contains('rec-own')`);
 await wait(`/1 of 3 blocks have a take/.test(document.querySelector('.reccount, #recCount')?.textContent||'')`);
 await js(`window.showSaveFilePicker=undefined;window.__pkg=null;const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/\.scribesession$/.test(this.download)){window.__pkg=this.href;return;}return c.apply(this,arguments)};true`);
 await js(`document.querySelector('[data-act=exportDialog]').click();true`);await sleep(400);
 await js(`document.querySelector('input[name=expPick][value=exportSession]').click();document.getElementById('exportGo').click();true`);
 await sleep(600);
 await js(`document.getElementById('recPackDlg')?.open&&document.querySelector('#recPackDlg [data-choice=all]').click();true`);
 await wait(`!!window.__pkg`);
 await wait(`/Copy the project file with it/.test(document.getElementById('toast')?.textContent||'')`);
 const pkg=await js(`fetch(window.__pkg).then(r=>r.arrayBuffer()).then(b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)})`);
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')`);
 const project=await js(`localStorage.getItem('scribecue.v1')`);
 assert.ok(JSON.parse(project).ownRecording.id,'the project carries its recording');
 // Wiped clean: no project, no takes, no remembered folder.
 const settings=`for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true,"record":true}'}))localStorage.setItem('scribecue.'+k,v);`;
 const wipeTakes=`for(const n of ['scribecue-takes','scribecue'])await new Promise(r=>{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=q.onblocked=()=>r()});await navigator.storage.getDirectory().then(r=>r.removeEntry('sessions',{recursive:true})).catch(()=>{});`;
 long.push(...await js(`__long`));
 await js(`(async()=>{localStorage.clear();${settings}${wipeTakes}location.reload();return 1})()`);
 await sleep(2500);
 await js(`window.showDirectoryPicker=undefined;${watch}`);
 const drop=(name,b64)=>js(`(()=>{const b=Uint8Array.from(atob(${JSON.stringify(b64)}),c=>c.charCodeAt(0));const dt=new DataTransfer();dt.items.add(new File([b],${JSON.stringify(name)}));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
 // The package with no project open: the takes wait, and nothing opens in Record mode.
 await drop('Pilot.scribesession',pkg);
 await wait(`/of your own script are kept in this browser\. Open its project, then pick Record/.test(document.getElementById('toast')?.textContent||'')`);
 assert.equal(await js(`document.body.classList.contains('mode-record')`),false,'no narrator Record mode');
 // The project opened: Record finds the takes.
 await js(`localStorage.setItem('scribecue.v1',${JSON.stringify(project)});location.reload();1`);await sleep(2500);
 await js(`window.showDirectoryPicker=undefined;${watch}`);
 await wait(`document.querySelectorAll('#list .row').length===4`);
 await mode('record');
 await wait(`document.body.classList.contains('rec-own')`);
 assert.equal(await js(`document.getElementById('ownRecDlg').open`),false,'the timecode came with the project');
 await wait(`/1 of 3 blocks have a take/.test(document.querySelector('.reccount, #recCount')?.textContent||'')`);
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')`);
 // Wiped of takes again, with the project open: the package goes straight into Record mode.
 await js(`(async()=>{${wipeTakes}return 1})()`);
 await drop('Pilot.scribesession',pkg);
 await wait(`document.body.classList.contains('rec-own')`);
 await wait(`/your own script, with the 1 take from Pilot\.scribesession/.test(document.getElementById('toast')?.textContent||'')`);
 await wait(`/1 of 3 blocks have a take/.test(document.querySelector('.reccount, #recCount')?.textContent||'')`);
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')`);

 // ---- Takes in a folder: the package first says copying the folder does the same.
 // The browser's own storage stands in for a folder picked from the computer.
 await js(`(async()=>{${wipeTakes}return 1})()`);
 await js(`window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('Picked',{create:true});true`);
 await mode('record');
 await wait(`document.getElementById('recSessionDlg').open`);
 assert.match(await js(`document.getElementById('recSessionMove').textContent`),/session package if your takes are kept in this browser/);
 await js(`document.getElementById('recSessionPick').click();true`);
 await wait(`!document.getElementById('recSessionDlg').open && document.body.classList.contains('rec-own')`);
 await sleep(800);
 await js(`window.showSaveFilePicker=undefined;window.__pkg=null;const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/\.scribesession$/.test(this.download)){window.__pkg=this.href;return;}return c.apply(this,arguments)};document.querySelector('[data-act=exportDialog]').click();true`);await sleep(400);
 await js(`document.querySelector('input[name=expPick][value=exportSession]').click();document.getElementById('exportGo').click();true`);
 await wait(`document.getElementById('recPackFolderDlg').open`);
 const folder=await js(`document.getElementById('recPackFolderName').textContent`);
 assert.ok(folder&&folder!=='takes','names the folder: '+folder);
 await js(`document.getElementById('recPackFolderOk').click();true`);await sleep(400);
 assert.equal(await js(`!!window.__pkg || document.getElementById('recPackDlg').open`),false,'OK makes no package');
 await js(`document.querySelector('[data-act=exportDialog]').click();true`);await sleep(400);
 await js(`document.querySelector('input[name=expPick][value=exportSession]').click();document.getElementById('exportGo').click();true`);
 await wait(`document.getElementById('recPackFolderDlg').open`);
 await js(`document.getElementById('recPackAnyway').click();true`);await sleep(400);
 await js(`document.getElementById('recPackDlg')?.open&&document.querySelector('#recPackDlg [data-choice=all]').click();true`);
 await wait(`!!window.__pkg`);
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')`);

 // ---- Takes recorded earlier from the project's recording file, brought in.
 // The project sent recording file rrrr…; its takes are kept in the browser: two of lines
 // that are the same now, and one of block 2's old wording.
 await js(`(async()=>{${wipeTakes}return 1})()`);
 const RF='rrrrrrrrrrrrrrrr';
 await js(`(()=>{const o=JSON.parse(localStorage.getItem('scribecue.v1'));o.recording={id:'${RF}',version:1,sent:[{start:2,end:4,text:'A door opens.'},{start:6,end:8,text:'Sam steps inside.'},{start:12,end:14,text:'Rain on the glass.'}]};localStorage.setItem('scribecue.v1',JSON.stringify(o));location.reload();return 1})()`);
 await sleep(2500);
 await js(`window.showDirectoryPicker=undefined;${watch}`);
 await wait(`document.querySelectorAll('#list .row').length===4`);
 await js(`(async()=>{const T=await import('./js/takestore.js'),B=await import('./js/bwf.js');const key='${RF}-0';
  const dir=await (await (await navigator.storage.getDirectory()).getDirectoryHandle('sessions',{create:true})).getDirectoryHandle(key,{create:true});
  const s=await T.openSession(dir,{key,recording:{scribecueRecording:1,project:'${RF}',version:1,blocks:[]}});
  const lines=[[0,2,4,'A door opens.'],[1,6,8,'Sam steps inside.'],[2,12,14,'Rain on the glass.']];let n=0;
  for(const [block,start,end,text] of lines)await s.save({id:'00000000-0000-4000-8000-00000000010'+(++n),rec:key,block,start:start+0.1,duration:1,peak:-12,made:Date.now()+n,line:{start,end,text},ver:1,wav:B.wav24(new Uint8Array(48000*3))},true);
  return 1})()`);
 await mode('record');
 await wait(`document.body.classList.contains('rec-own')`);
 await wait(`/0 of 3 blocks have a take/.test(document.querySelector('.reccount, #recCount')?.textContent||'')`);
 await wait(`!document.getElementById('importTakesItem').hidden`);
 await js(`document.getElementById('importTakesItem').click();document.querySelector('#takesFromDlg [data-from=file]').click();true`);
 await wait(`/Brought in 3 takes from your recording file\. Blocks you’ve reworded since need recording again/.test(document.getElementById('toast')?.textContent||'')`);
 await wait(`/2 of 3 blocks have a take/.test(document.querySelector('.reccount, #recCount')?.textContent||'')`);
 await js(`document.getElementById('importTakesItem').click();document.querySelector('#takesFromDlg [data-from=file]').click();true`);
 await wait(`/The takes of your recording file are here already/.test(document.getElementById('toast')?.textContent||'')`);
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')`);
 // A project that never sent a recording file has no such button.
 await js(`(()=>{const o=JSON.parse(localStorage.getItem('scribecue.v1'));delete o.recording;localStorage.setItem('scribecue.v1',JSON.stringify(o));location.reload();return 1})()`);
 await sleep(2500);
 await js(`window.showDirectoryPicker=undefined;${watch}`);
 await mode('record');
 await wait(`document.body.classList.contains('rec-own')`);
 await sleep(500);
 await js(`HTMLInputElement.prototype.click=function(){window.__picked=this.id};document.getElementById('importTakesItem').click();true`);
 assert.deepEqual(await js(`[window.__picked,document.getElementById('takesFromDlg').open]`),['wavInFile',false],'no recording file sent: straight to choosing a WAV');
 await mode('write');
 await wait(`document.body.classList.contains('mode-write')`);

 long.push(...await js(`__long`));
 assert.deepEqual(await js(`__errors`),[]);
 console.log(`Own recording smoke passed at 6× slowdown: ${long.length} long tasks${long.length?` (longest ${Math.round(Math.max(...long))} ms)`:''}`);
} finally { ws.close(); }
