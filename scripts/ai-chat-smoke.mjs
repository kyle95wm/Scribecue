// The AI help chat reaching past the selected block, in headless, muted Chrome at a CPU
// slowdown, with a stand-in for Ollama: the AI asks for the whole script and gets it, then
// suggests edits, applied with Apply all and taken back with one undo; it asks for stills
// from a stretch and gets them; times in its reply go there when clicked. Says how many long
// tasks there were.
// Usage: node scripts/ai-chat-smoke.mjs <devtools port> <site url> <video file> [screenshot.png] [blocks] [slowdown]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, videoFile, shot, blocks = '1500', slowdown = '6'] = process.argv;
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
const wait = async (expression, what = expression, tries = 400) => {
  for (let i = 0; i < tries; i++) { if (await js(expression)) return; await sleep(250); }
  throw Error(`Timed out: ${what}`);
};
const shoot = async (name) => {
  if (!shot) return;
  const s = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64'));
};
const setFile = async (selector, file) => {
  const { result: { root } } = await send('DOM.getDocument');
  const { result: { nodeId } } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
  await send('DOM.setFileInputFiles', { nodeId, files: [file] });
};
const click = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).click();true`);
const saved = `JSON.parse(localStorage.getItem('scribecue.v1')).cues`;
const key = async (k, code, vk, modifiers = 0) => {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, modifiers });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, modifiers });
};

const n = +blocks;
const cues = Array.from({ length: n }, (_, i) => ({ start: 1 + i * 2, end: 2.6 + i * 2, text: i === 1 || i === 4 ? `The woman walks along corridor ${i}.` : `Mara walks along corridor ${i}.` }));
// The stand-in asks for the whole script, then suggests two edits; asked about a stretch,
// it asks for stills, then answers.
const STAND_IN = `window.__asked=[];const f=window.fetch;window.fetch=async(u,o)=>{if(!String(u).includes('/api/chat'))return f(u,o);
  const body=JSON.parse(o.body),last=body.messages.at(-1);__asked.push({images:last.images?.length||0,text:last.content,system:body.messages[0].content,ctx:body.options.num_ctx});
  await new Promise(r=>setTimeout(r,150));
  let reply;
  if(/The whole script:/.test(last.content))reply='Blocks #2 and #5 call her "the woman"; she is named at 00:00:01.\\n\\n[[edit #2]] Mara walks along corridor 1.\\n[[edit #5]] Mara walks along corridor 4.';
  else if(/Stills from/.test(last.content))reply='She stops at a door at 00:00:07 and looks back.';
  else if(/named the same/.test(last.content))reply='[[script all]]';
  else reply='[[look 00:00:05–00:00:10]]';
  const lines=[...reply].reduce((a,c,i)=>{if(i%12===0)a.push('');a[a.length-1]+=c;return a},[]).map(t=>JSON.stringify({message:{content:t},done:false})).join('\\n');
  return new Response(lines+'\\n'+JSON.stringify({message:{content:''},done:true})+'\\n')};true`;

try {
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('DOM.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: site }); await sleep(800);
  await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);
    localStorage.setItem('scribecue.ai',JSON.stringify({provider:'ollama',models:{ollama:'test'},base:'http://localhost:11434',frames:3}));
    localStorage.setItem('scribecue.v1',JSON.stringify({cues:${JSON.stringify(cues)},dirty:false}));true`);
  await send('Page.reload'); await sleep(1500);
  await wait(`document.querySelectorAll('#list .row').length>0`, 'the list');
  await setFile('#fileVideo', videoFile);
  await wait(`document.querySelector('video').videoWidth>0`, 'the video');
  await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });
  await js(`window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));${STAND_IN}`);
  await js(`window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});true`);

  await click('#aiBtn');
  await wait(`!document.getElementById('aiDrawer').hidden`, 'the drawer');
  const ask = async (text) => {
    await js(`{const i=document.getElementById('aiInput');i.value=${JSON.stringify(text)};document.getElementById('aiFrame').checked=false;document.getElementById('aiSend').click();}true`);
    await sleep(500);
    await wait(`document.getElementById('aiStatus').textContent===''&&document.getElementById('aiStop').hidden`, 'the reply');
  };

  // The whole script, asked for and sent, then two edits.
  const t0 = Date.now();
  await ask('Is Mara named the same everywhere?');
  const secs = (Date.now() - t0) / 1000;
  assert.equal(await js(`__asked.length`), 2, 'asked, then answered');
  assert.match(await js(`__asked[0].system`), /\[\[script all\]\]/, 'the chat knows how to ask');
  assert.match(await js(`__asked[0].text`), new RegExp(`^The script has ${n} blocks, and the video is \\d\\d:\\d\\d:\\d\\d\\.\\d{3} long\\.`));
  const sent = await js(`__asked[1].text`);
  assert.match(sent, new RegExp(`^The whole script: ${n} blocks\\.`));
  assert.match(sent, /^#2 00:00:03\.000–00:00:04\.600 \(1\.6 s\): The woman walks along corridor 1\.$/m);
  if (n > 400) assert.match(sent, /Cut short here, at/, 'a long script is cut short for Ollama');
  if (n > 400) assert.ok(await js(`__asked[1].ctx`) > 8192, 'Ollama gets room for the script');
  const log = await js(`document.getElementById('aiLog').innerText`);
  assert.match(log, new RegExp(`Sent the script, all of it \\(${n} blocks${n > 400 ? ', cut short at ' : '\\)'}`));
  assert.doesNotMatch(log, /\[\[/, 'asks and edits are not shown as text');
  assert.equal(await js(`document.querySelectorAll('#aiLog .aiedit').length`), 2);
  assert.match(await js(`document.querySelector('#aiLog .aiedit .aiwas').textContent`), /The woman walks along corridor 1\./);
  assert.equal(await js(`[...document.querySelectorAll('#aiLog .aiedits > .acts button')].find(b=>!b.closest('[hidden]'))?.textContent`), 'Apply all 2');
  await shoot('edits');

  // Apply all, then one undo takes both back.
  await js(`[...document.querySelectorAll('#aiLog .aiedits > .acts button')].at(-1).click();true`);
  await wait(`${saved}[1].text==='Mara walks along corridor 1.'&&${saved}[4].text==='Mara walks along corridor 4.'`, 'both applied');
  assert.equal(await js(`document.querySelectorAll('#aiLog .aiedit.done').length`), 2);
  await js(`document.activeElement?.blur();true`);
  await key('z', 'KeyZ', 90, process.platform === 'darwin' ? 4 : 2);
  await wait(`${saved}[1].text.startsWith('The woman')&&${saved}[4].text.startsWith('The woman')`, 'one undo');

  // A time in the reply goes there.
  await js(`[...document.querySelectorAll('#aiLog .ailink')].find(b=>b.textContent==='00:00:01').click();true`);
  await wait(`Math.abs(document.querySelector('video').currentTime-1)<0.1`, 'the time link');

  // Stills from a stretch.
  await ask('What happens between 5 and 10 seconds?');
  assert.equal(await js(`__asked.length`), 4);
  assert.equal(await js(`__asked[3].images`), 6, 'six stills');
  assert.match(await js(`__asked[3].text`), /^Stills from 00:00:05\.000 to 00:00:10\.000, at /);
  assert.match(await js(`document.getElementById('aiLog').innerText`), /Sent 6 stills, 00:00:05\.000–00:00:10\.000[\s\S]*She stops at a door/);
  await shoot('look');
  assert.deepEqual(await js(`__errors`), []);
  const long = await js(`__long`);
  console.log(JSON.stringify({ blocks: n, slowdown: +slowdown, scriptQuestionSecs: Math.round(secs * 10) / 10, longTasks: long.length, longest: Math.max(0, ...long) }));
  console.log('All checks passed');
} finally { ws.close(); }
