// AI help's Characters in headless, muted Chrome at 6× CPU slowdown: Shift+P pauses the
// video and opens the picker; a box dragged over the picture becomes a character's picture;
// the name typed goes to that character; every AI request sends the picture, labelled, before
// the frames; the character is kept after a reload. Reports the long tasks and how long
// each step took.
// Usage: node scripts/characters-smoke.mjs <devtools port> <site url> <video path on the site>
// Chrome needs --mute-audio.
import assert from 'node:assert/strict';
const [,, port, site, videoPath] = process.argv;
const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (expression, tries = 120) => { for (let i = 0; i < tries; i++) { if (await js(expression)) return; await sleep(250); } throw Error('Timed out: ' + expression); };
const key = async (k, code, modifiers = 0) => { const p = { key: k, code, modifiers, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : { Enter: 13 }[k] }; await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p }); if (k.length === 1) await send('Input.dispatchKeyEvent', { type: 'char', text: k, ...p }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); };
const type = async (text) => { await send('Input.insertText', { text }); await sleep(100); };
const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
const longest = () => js(`Math.round(Math.max(0,...__long))`);

await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: site }); await sleep(800);
await js(`(async()=>{localStorage.clear();sessionStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);
  localStorage.setItem('scribecue.ai',JSON.stringify({provider:'anthropic',models:{anthropic:'claude-opus-5-6'}}));sessionStorage.setItem('scribecue.ai.keys',JSON.stringify({anthropic:'stub'}));
  for(const n of ['scribecue','scribecue-takes'])await new Promise(ok=>{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=q.onblocked=ok;});location.reload();return 1})()`);
await sleep(2500);
await send('Emulation.setCPUThrottlingRate', { rate: 6 });
const setup = `window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));
  window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});
  window.__sent=[];const real=fetch;window.fetch=async(u,o)=>{if(String(u).includes('anthropic.com')){__sent.push(JSON.parse(o.body));return new Response(JSON.stringify({error:{message:'stubbed'}}),{status:400});}return real(u,o)};true`;
await js(setup);
await js(`(async()=>{const v=await fetch(${JSON.stringify(videoPath)}).then(r=>r.blob());const dt=new DataTransfer();dt.items.add(new File([v],'people.mp4',{type:'video/mp4'}));
  document.getElementById('stage').dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
await wait(`document.querySelector('video').readyState>=2`);
await js(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.activeElement?.blur();true`);

// Playing, then Shift+P: the video stops and the picker opens over it.
await js(`document.querySelector('video').muted=true;document.querySelector('[data-act=play]')?.click()||document.querySelector('video').play();true`);
await sleep(3000);
const q0 = await js(`(()=>{const q=document.querySelector('video').getVideoPlaybackQuality();return [q.totalVideoFrames,q.droppedVideoFrames]})()`);
await js(`__long=[];true`);
let t = Date.now();
await key('P', 'KeyP', 8);
await wait(`!!document.querySelector('.charpick')`);
const openMs = Date.now() - t;
assert.equal(await js(`document.querySelector('video').paused`), true, 'picking pauses the video');
const longOpen = await longest();

// Drag a box over the middle of the picture.
const r = await js(`(()=>{const b=document.querySelector('.charpick-pic').getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}})()`);
await js(`__long=[];true`);
await mouse('mousePressed', r.x + r.w * 0.4, r.y + r.h * 0.2);
for (let k = 1; k <= 6; k++) await mouse('mouseMoved', r.x + r.w * (0.4 + k * 0.03), r.y + r.h * (0.2 + k * 0.1));
t = Date.now();
await mouse('mouseReleased', r.x + r.w * 0.58, r.y + r.h * 0.8);
await wait(`document.querySelectorAll('#aiChars li').length===1`);
const cropMs = Date.now() - t;
const longCrop = await longest();
assert.equal(await js(`!!document.querySelector('.charpick')`), false);
assert.equal(await js(`document.activeElement.getAttribute('aria-label')`), 'Character’s name', 'the name field is ready to type in');
await type('Mara');
await key('Enter', 'Enter');
await type('the sister');
await sleep(800);
const pic = await js(`JSON.parse(localStorage.getItem('scribecue.v1')).characters[0]`);
assert.equal(pic.name, 'Mara');
assert.equal(pic.about, 'the sister');
assert.ok(pic.pics[0].data.length > 500 && pic.pics[0].data.length < 60000, `a small picture: ${pic.pics[0].data.length} characters`);

// A chat message sends the picture, labelled, before the frame.
await js(`__long=[];document.getElementById('aiInput').value='Who is this?';document.getElementById('aiSend').click();true`);
await wait(`__sent.length===1`);
const content = await js(`__sent[0].messages[0].content.map(c=>c.type==='text'?c.text.slice(0,40):'image')`);
assert.match(content[0], /^Pictures of people in this video/);
assert.equal(content[1], 'Mara (the sister):');
assert.equal(content[2], 'image');
assert.equal(content.filter((c) => c === 'image').length, 2, 'the picture and the frame');
const longSend = await longest();

// Still there after a reload.
await send('Emulation.setCPUThrottlingRate', { rate: 1 });
await js(`location.reload();1`); await sleep(2500);
assert.equal(await js(`document.querySelectorAll('#aiChars li').length`), 1);
assert.equal(await js(`document.querySelector('#aiChars input').value`), 'Mara');
const errors = await js(`__errors`).catch(() => []);
assert.deepEqual(errors || [], []);
console.log(`ok   characters at 6×: playing ${q0[0]} frames, ${q0[1]} dropped; picker opened in ${openMs} ms (longest task ${longOpen} ms); picture cut and card shown in ${cropMs} ms (longest task ${longCrop} ms); request built and sent, longest task ${longSend} ms`);
process.exit(0);
