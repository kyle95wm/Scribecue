// Misspelled words underlined in the list, in headless, muted Chrome at 6× CPU slowdown:
// a 1,500-block script, the right-click menu (a suggestion, Ignore, Add to project, undo),
// typing, searching, the Spelling setting, turning it off, QC and Record mode, and the menu
// fitting a 900 × 500 window.
// Usage: node scripts/underline-smoke.mjs <devtools port> <site url> [screenshot prefix]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, shots] = process.argv;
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
const wait = async (expression, what = expression) => {
  for (let i = 0; i < 120; i++) { if (await js(expression)) return; await sleep(100); }
  throw Error(`Timed out: ${what}`);
};
const shot = async (name) => { if (shots) writeFileSync(`${shots}-${name}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')); };
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const SEED = `localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}',proof:'{"warn":true,"language":"en-gb"}'}))localStorage.setItem('scribecue.'+k,v);`;
// Long tasks are watched from before the page's own code runs, so opening counts too.
await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});` });
// The page's own autosave can land just after the script is put in its place, as on a first
// visit, and empty it: then it's put there again.
const open = async (cues, extra = '') => {
  for (let tries = 0; tries < 4; tries++) {
    await js(`${SEED}${extra}localStorage.setItem('scribecue.v1',JSON.stringify({cues:${JSON.stringify(cues)},dirty:false}));location.reload();true`);
    await sleep(600);
    for (let i = 0; i < 40; i++) { if (await js(`document.querySelectorAll('#list .row').length`) === cues.length) return; await sleep(100); }
  }
  throw Error('The list never showed the script');
};
// Once the page has had no long task for a second, so its opening work is over.
const quiet = async () => { for (let n = -1, i = 0; i < 12; i++) { const now = await js(`__long.length`); if (now === n) return; n = now; await sleep(1000); } };
const words = () => js(`[...document.querySelectorAll('#list .misspelled')].slice(0,12).map(e=>e.textContent)`);
const marked = (w) => `[...document.querySelectorAll('#list .misspelled')].some(e=>e.textContent===${JSON.stringify(w)})`;
const text = (i) => js(`document.querySelectorAll('#list .row')[${i}].querySelector('.tx').textContent`);
const items = () => js(`[...document.querySelectorAll('#spellMenu [role=menuitem]')].map(b=>b.textContent)`);
const isOpen = `!document.getElementById('spellMenu').hidden`;
const ready = `${isOpen}&&!document.getElementById('spellMenu').textContent.includes('Looking')`;
// A real right-click, at the word.
const rightClick = async (word, until = ready) => {
  const at = await js(`(()=>{const e=[...document.querySelectorAll('#list .misspelled')].find(e=>e.textContent===${JSON.stringify(word)});e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at[0], y: at[1] });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: at[0], y: at[1], button: 'right', buttons: 2, clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at[0], y: at[1], button: 'right', clickCount: 1 });
  await wait(until, `the menu for ${word}`);
};
const choose = (label) => js(`[...document.querySelectorAll('#spellMenu [role=menuitem]')].find(b=>b.textContent===${JSON.stringify(label)}).click();true`);
const key = async (k, code = k, modifiers = 0) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, modifiers, windowsVirtualKeyCode: { ArrowDown: 40, Escape: 27, z: 90 }[k] }); };
const focused = () => js(`document.activeElement.textContent`);

const MESSY = ['She definately walks to the door.', 'Teh Zarnok opens an umbrella.', 'A wug and another wug.', '<i>Rain</i> falls on the colour chart.', 'A nurse enters, smiling.'];
const cues = Array.from({ length: 1500 }, (_, i) => ({ start: i * 3, end: i * 3 + 2.5, text: i < 5 ? MESSY[i] : i % 7 ? `Mara walks along the corridor number ${i}.` : `Mara recieves letter ${i}.` }));

try {
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await size(1440, 900);
  await send('Page.navigate', { url: site }); await sleep(800);

  // The same script without and then with the underlines: opening it shouldn't get rougher.
  await open(cues, `localStorage.setItem('scribecue.proof','{"warn":true,"underline":false,"language":"en-gb"}');`);
  await sleep(600); await quiet();
  assert.deepEqual(await words(), [], 'off: nothing underlined');
  const longOff = await js(`__long`);
  await open(cues);
  const t = Date.now();
  await wait(marked('recieves'), 'the underlines');
  const took = Date.now() - t;
  await quiet();
  const longOn = await js(`__long`);
  assert.deepEqual((await words()).slice(0, 5), ['definately', 'Teh', 'Zarnok', 'wug', 'wug']);
  assert.equal(await text(0), MESSY[0], 'the text reads the same');
  await shot('list');

  // Typing in a block, with the underlines keeping up. The text box is the browser's own.
  await js(`document.querySelectorAll('#list .row')[4].click();__long.length=0;true`); await sleep(400);
  await js(`document.getElementById('edText').setSelectionRange(0,0);true`);
  for (const ch of 'Suddenyl qwick ') { await send('Input.insertText', { text: ch }); await sleep(60); }
  await wait(`${marked('Suddenyl')}&&${marked('qwick')}`, 'typed words');
  const longTyping = await js(`__long`);
  assert.equal(await js(`document.getElementById('edText').value`), `Suddenyl qwick ${MESSY[4]}`);
  await js(`document.getElementById('edText').blur();true`); await key('Escape'); await sleep(300);

  // A suggestion changes that word only, and undo brings it back.
  await js(`__long.length=0;true`);
  await rightClick('definately');
  assert.deepEqual((await items()).slice(0, 1), ['definitely']);
  assert.deepEqual((await items()).slice(-2), ['Ignore', 'Add to project']);
  await shot('menu');
  assert.equal(await focused(), 'definitely');
  await key('ArrowDown'); assert.notEqual(await focused(), 'definitely');
  await key('Escape'); assert.equal(await js(isOpen), false, 'Esc closes it');
  await rightClick('definately');
  await choose('definitely');
  await wait(`document.querySelector('#list .row .tx').textContent==='She definitely walks to the door.'`, 'the fix');
  await wait(`!${marked('definately')}`, 'the underline going');
  await js(`document.activeElement.blur();document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true,metaKey:/Mac/.test(navigator.platform),bubbles:true}));true`);
  await wait(marked('definately'), 'undo');

  // The second of two the same: only that one changes.
  await js(`window.__second=[...document.querySelectorAll('#list .misspelled')].filter(e=>e.textContent==='wug')[1];__second.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:200,clientY:300}));true`);
  await wait(ready, 'the menu for the second wug');
  const fix = (await items())[0];
  await choose(fix);
  await sleep(50);
  assert.ok((await words()).includes('wug'), 'the other one doesn’t blink');
  await wait(`document.querySelectorAll('#list .row')[2].querySelector('.tx').textContent===${JSON.stringify(`A wug and another ${fix}.`)}`, 'the second one');

  // Ignore, and Add to project, which is saved with it.
  await rightClick('wug'); await choose('Ignore');
  await wait(`!${marked('wug')}`, 'ignored');
  await rightClick('Zarnok'); await choose('Add to project');
  await wait(`!${marked('Zarnok')}`, 'added');
  await wait(`JSON.parse(localStorage.getItem('scribecue.v1')).words?.includes('Zarnok')`, 'the word saved');

  // Ignored in the list is ignored in the window too.
  await js(`document.querySelector('[data-act=exportDialog]').click();document.querySelector('#exportDlg input[value=checkSpelling]').click();document.getElementById('exportGo').click();true`);
  await wait(`document.querySelectorAll('.checkrow').length>0`, 'the check');
  assert.equal(await js(`[...document.querySelectorAll('.checkrow mark')].some(m=>/wug|Zarnok/.test(m.textContent))`), false);
  // And the other way round.
  await js(`[...document.querySelectorAll('.checkrow')].find(r=>r.querySelector('mark').textContent==='Teh').querySelectorAll('button').forEach(b=>{if(b.textContent==='Ignore')b.click()});document.getElementById('checkClose').click();true`);
  await wait(`!${marked('Teh')}`, 'ignored in the window');

  // Searching still marks what was found, in and around an underlined word.
  await js(`(()=>{const s=document.getElementById('listSearch');s.value='definat';s.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  await wait(`document.querySelector('#list .row:not([hidden]) mark.misspelled')?.textContent==='definat'`, 'the search');
  await shot('search');
  await js(`(()=>{const s=document.getElementById('listSearch');s.value='';s.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  await wait(marked('recieves'), 'the whole list again');

  // American spelling marks "colour"; British doesn't.
  assert.equal(await js(marked('colour')), false);
  await js(`(()=>{const l=document.getElementById('setCheckLang');l.value='en-us';l.dispatchEvent(new Event('change'));return true})()`);
  await wait(marked('colour'), 'American');
  await js(`(()=>{const l=document.getElementById('setCheckLang');l.value='en-gb';l.dispatchEvent(new Event('change'));return true})()`);
  await wait(`!${marked('colour')}`, 'British again');

  // Off, and on again.
  await js(`document.getElementById('setUnderline').click();true`);
  await wait(`!document.querySelector('#list .misspelled')`, 'turned off');
  await js(`document.getElementById('setUnderline').click();true`);
  await wait(marked('recieves'), 'turned on');

  // At the bottom corner of a short window, the menu stays inside it.
  await size(900, 500); await sleep(300);
  for (const [x, y] of [[898, 498], [2, 2], [450, 250]]) {
    await js(`[...document.querySelectorAll('#list .misspelled')].find(e=>e.textContent==='recieves').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:${x},clientY:${y}}));true`);
    await wait(ready, 'the menu');
    const r = await js(`(()=>{const r=document.getElementById('spellMenu').getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,page:document.scrollingElement.scrollTop+document.scrollingElement.scrollLeft}})()`);
    assert.ok(r.l >= 0 && r.t >= 0 && r.r <= 900 && r.b <= 500 && !r.page, JSON.stringify(r));
    if (x === 450) await shot('short');
    await js(`document.activeElement.blur();document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);
    assert.equal(await js(isOpen), false);
  }
  await size(1440, 900);

  // QC: marked, but text can't be changed.
  await js(`document.querySelector('#modeSw [data-mode=qc]').click();true`); await sleep(800);
  await rightClick('recieves');
  assert.deepEqual(await items(), ['Ignore']);
  await js(`document.activeElement.blur();document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));true`);

  // Someone who turned the check off, as for another language, gets no underlines.
  await open(cues.slice(0, 5), `localStorage.setItem('scribecue.proof','{"warn":false,"language":"en-us"}');`);
  await sleep(2500);
  assert.deepEqual(await words(), []);
  assert.deepEqual(await js(`__errors`), []);

  const most = (l) => Math.max(0, ...l), sum = (l) => l.reduce((a, b) => a + b, 0);
  console.log(JSON.stringify({ blocks: cues.length, msToUnderline: took, openLongestTaskMs: { off: most(longOff), on: most(longOn) }, openLongTotalMs: { off: sum(longOff), on: sum(longOn) }, typingLongestTaskMs: most(longTyping) }));
  console.log('All checks passed');
} finally { ws.close(); }
