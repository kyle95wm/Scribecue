// Splitting a block checks in headless, muted Chrome at 6× CPU slowdown: X splits the words
// where the playhead is, Ctrl/Cmd+Enter splits them at the text cursor and typing carries on
// in the second half, the message says where, and undo joins the block again.
// Usage: node scripts/split-smoke.mjs <devtools port> <site url> (the site needs door-test.mkv)
import assert from 'node:assert/strict';
const [,, port, site] = process.argv;
const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => { const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (m.result?.exceptionDetails) throw Error(JSON.stringify(m.result.exceptionDetails)); return m.result.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (e, n = 120) => { for (let i = 0; i < n; i++) { if (await js(e)) return; await sleep(250); } throw Error('Timed out: ' + e); };
const key = async (k, code, vk, mods = 0) => { const p = { key: k, code, windowsVirtualKeyCode: vk, modifiers: mods }; await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await sleep(400); };
const CTRL = 2;
const x = () => key('x', 'KeyX', 88);
const splitKey = () => key('Enter', 'Enter', 13, CTRL);
const undo = () => key('z', 'KeyZ', 90, CTRL);
const esc = () => key('Escape', 'Escape', 27);
const goTo = async (s) => { await js(`document.querySelector('video').currentTime=${s};true`); await sleep(500); };
const rows = () => js(`[...document.querySelectorAll('#list .row')].map(r=>r.querySelector('.tx').textContent)`);
const saved = () => js(`JSON.parse(localStorage.getItem('scribecue.v1')).cues.map(c=>[c.start,c.end].map(t=>Math.round(t*10)/10))`);
const said = () => js(`document.getElementById('toast').textContent`);
const click = async (i) => { await js(`document.querySelectorAll('#list .row')[${i}].click();true`); await sleep(400); };
const caret = (n) => js(`(()=>{const t=document.getElementById('edText');t.focus();t.setSelectionRange(${n},${n});return true})()`);
const typing = () => js(`[document.activeElement.id,document.activeElement.value,document.activeElement.selectionStart]`);

const LINE = 'Mara opens the door. She crosses the dark hallway and picks up a letter from the floor.';
const REST = 'She crosses the dark hallway and picks up a letter from the floor.';
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
await send('Emulation.setCPUThrottlingRate', { rate: 6 });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: site }); await sleep(800);
const start = async (cues, mode) => {
  await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'${mode}',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);localStorage.setItem('scribecue.v1',JSON.stringify({cues:${JSON.stringify(cues)},dirty:false}));true`);
  await send('Page.reload', { ignoreCache: true }); await sleep(5000);
  await js(`window.__errors=[];addEventListener('error',e=>__errors.push(e.message));window.confirm=()=>true;window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>e.duration))).observe({type:'longtask'});true`);
  await js(`(async()=>{const v=await fetch('/door-test.mkv').then(r=>r.blob());const dt=new DataTransfer();dt.items.add(new File([v],'door.mkv',{type:'video/x-matroska'}));window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));return 1})()`);
  await wait(`document.querySelector('video').readyState>=2`); await sleep(500);
};

await start([{ start: 4, end: 14, text: LINE }], 'transcribe');
await click(0); await esc();

// X: the words follow the playhead.
for (const [at, first, word] of [[6, 'Mara opens the door.', 'door.'], [9, 'Mara opens the door. She crosses the dark', 'dark'], [12, 'Mara opens the door. She crosses the dark hallway and picks up a letter', 'letter']]) {
  await goTo(at); await x();
  assert.deepEqual(await rows(), [first, LINE.slice(first.length + 1)], `split at ${at} s`);
  assert.equal(await said(), `Split after “${word}”`);
  await undo();
  assert.deepEqual(await rows(), [LINE], 'undo joins it again');
}

// The playhead outside the block: says what to do.
await goTo(2); await x();
assert.deepEqual(await rows(), [LINE]);
assert.match(await said(), /inside the selected block/);

// Ctrl/Cmd+Enter: the words at the text cursor, the time at the playhead.
await click(0); await goTo(9); await caret(20); await splitKey();
assert.deepEqual(await rows(), ['Mara opens the door.', REST]);
assert.deepEqual(await typing(), ['edText', REST, 0], 'typing carries on in the second half');
await sleep(1500);
assert.deepEqual(await saved(), [[4, 9], [9, 14]]);
await undo();
assert.deepEqual(await rows(), [LINE], 'undo straight after joins it again');
assert.deepEqual((await typing()).slice(0, 2), ['edText', LINE]);

// The playhead outside the block: the time comes from the words.
await goTo(2); await caret(20); await splitKey();
assert.deepEqual(await rows(), ['Mara opens the door.', REST]);
await sleep(1500);
const [[, end], [from]] = await saved();
assert.ok(end === from && end > 5.5 && end < 7, `about where "door." is said: ${end}`);
// Typing goes to the second half, and undo then takes back the typing first.
await send('Input.insertText', { text: 'Now ' }); await sleep(300);
assert.deepEqual(await rows(), ['Mara opens the door.', 'Now ' + REST]);
await esc(); await undo(); await undo();
assert.deepEqual(await rows(), [LINE]);

// At the end of the text there's nothing to split.
await click(0); await caret(LINE.length); await splitKey();
assert.deepEqual(await rows(), [LINE]);
assert.match(await said(), /between two words/);
// Enter on its own still closes the block.
await key('Enter', 'Enter', 13);
assert.equal(await js(`document.getElementById('editor').hidden`), true);

// Write mode, with text to speech on if it is: the words still follow the playhead.
await start([{ start: 4, end: 14, text: LINE }], 'write');
await click(0); await esc();
const [[a, b]] = await js(`JSON.parse(localStorage.getItem('scribecue.v1')).cues.map(c=>[c.start,c.end])`);
await goTo(a + (b - a) * 0.8); await x();
assert.equal((await rows())[0].endsWith('letter'), true, (await rows())[0]);

// A long script stays quick.
await start(Array.from({ length: 1500 }, (_, i) => (i ? { start: 20 + i * 4, end: 23 + i * 4, text: LINE } : { start: 4, end: 14, text: LINE })), 'transcribe');
await click(0); await esc(); await goTo(12); await js(`__long.length=0;true`);
await x(); await sleep(1000);
assert.equal((await rows())[0].endsWith('letter'), true);
console.log('Longest task splitting in 1,500 blocks, 6× slower:', Math.round(Math.max(0, ...await js(`__long`))), 'ms');
assert.deepEqual(await js(`__errors`), []);
console.log('Splitting works');
ws.close();
