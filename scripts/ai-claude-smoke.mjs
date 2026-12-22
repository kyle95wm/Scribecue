// A long AI help conversation with Claude, in headless, muted Chrome at a CPU slowdown, with a
// strict stand-in for Claude: it signs each reply's thinking with everything sent before it,
// and turns a request down if any of that has changed, as Claude does. Chats with stills,
// drafts, and new notes partway all have to be answered.
// Usage: node scripts/ai-claude-smoke.mjs <devtools port> <site url> <video file> [screenshot.png] [slowdown]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, videoFile, shot, slowdown = '6'] = process.argv;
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

const cues = Array.from({ length: 1500 }, (_, i) => ({ start: 1 + i * 2, end: 2.6 + i * 2, text: `Mara walks along corridor ${i}.` }));
const STAND_IN = `window.__asked=[];const f=window.fetch;window.fetch=async(u,o)=>{if(!String(u).includes('api.anthropic.com'))return f(u,o);
  const body=JSON.parse(o.body),before=(i)=>{let h=0;const s=JSON.stringify([body.system,body.messages.slice(0,i)]);for(let k=0;k<s.length;k++)h=(h*31+s.charCodeAt(k))|0;return String(h)};
  let thinking=0,bad=-1;
  body.messages.forEach((m,i)=>{if(m.role==='assistant')for(const b of m.content)if(b.type==='thinking'){thinking++;if(b.signature!==before(i)&&bad<0)bad=i;}});
  __asked.push({stills:body.messages.flatMap(m=>m.content).filter(b=>b.type==='image').length,thinking,bad,beta:o.headers['anthropic-beta']});
  if(bad>=0)return new Response(JSON.stringify({error:{message:'messages.'+bad+'.content.0: The block is bound to a different conversation'}}),{status:400});
  const ev=[{type:'message_start',message:{}},{type:'content_block_start',index:0,content_block:{type:'thinking',thinking:''}},{type:'content_block_delta',index:0,delta:{type:'signature_delta',signature:before(body.messages.length)}},
    {type:'content_block_start',index:1,content_block:{type:'text',text:''}},{type:'content_block_delta',index:1,delta:{type:'text_delta',text:'She waves.'}},{type:'message_delta',delta:{stop_reason:'end_turn'}}];
  return new Response(ev.map(e=>'data: '+JSON.stringify(e)).join('\\n\\n')+'\\n\\n')};true`;

try {
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('DOM.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: site }); await sleep(800);
  await js(`localStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);
    localStorage.setItem('scribecue.ai',JSON.stringify({provider:'anthropic',models:{anthropic:'claude-opus-5-5'},frames:3}));
    localStorage.setItem('scribecue.ai.keys',JSON.stringify({anthropic:'test'}));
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

  let asked = 0;
  const answered = async (what) => {
    asked++;
    await wait(`__asked.length>=${asked}&&document.getElementById('aiStop').hidden`, what);
    assert.equal(await js(`__asked.length`), asked, `${what}: one request`);
    const last = await js(`__asked.at(-1)`);
    assert.equal(last.bad, -1, `${what}: Claude turned it down at message ${last.bad}`);
    return last;
  };
  const ask = async (text) => {
    await js(`{const i=document.getElementById('aiInput');i.value=${JSON.stringify(text)};document.getElementById('aiFrame').checked=true;document.getElementById('aiSend').click();}true`);
    return answered(text);
  };
  for (let i = 1; i <= 5; i++) assert.equal((await ask(`Question ${i}`)).stills, i, 'every still goes back');
  assert.equal((await js(`__asked.at(-1)`)).thinking, 4);
  assert.match(await js(`__asked.at(-1).beta`), /thinking-binding-controls/);

  // Drafts in the same conversation, past the most stills.
  await js(`document.querySelector('#list .row').click();true`);
  let most = 0;
  for (let i = 1; i <= 8; i++) { await click('#aiDraft'); most = Math.max(most, (await answered(`Draft ${i}`)).stills); }
  assert.ok(most <= 16, `at most 16 stills, not ${most}`);

  // Back to the chat, then new notes partway.
  await ask('Is that right?');
  await js(`{const n=document.getElementById('aiNotes');n.value='Mara: red coat.';n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}));}true`);
  assert.equal((await ask('And now?')).thinking, 0, 'new notes, so no earlier thinking');
  assert.equal((await ask('Still there?')).thinking, 1);
  assert.equal(await js(`document.querySelectorAll('#aiLog .error').length`), 0);
  await shoot('chat');
  assert.deepEqual(await js(`__errors`), []);
  const long = await js(`__long`);
  console.log(JSON.stringify({ requests: asked, mostStills: most, slowdown: +slowdown, longTasks: long.length, longest: Math.max(0, ...long) }));
  console.log('All checks passed');
} finally { ws.close(); }
