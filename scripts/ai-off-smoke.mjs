// AI help kept out of sight until someone wants it, in headless, muted Chrome at a CPU
// slowdown, with a stand-in for Ollama: nothing of it shows at first and its keys only say
// how to turn it on; connecting shows its icon, forgetting hides it and closes the drawer;
// and a key that wasn't remembered doesn't hide it.
// Usage: node scripts/ai-off-smoke.mjs <devtools port> <site url> [screenshot.png] [slowdown]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const [,, port, site, shot, slowdown = '6'] = process.argv;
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
const wait = async (expression, what) => {
  for (let i = 0; i < 80; i++) { if (await js(expression)) return; await sleep(100); }
  throw Error(`Timed out: ${what}`);
};
const shoot = async (name) => {
  if (!shot) return;
  const s = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(shot.replace(/\.png$/, `-${name}.png`), Buffer.from(s.result.data, 'base64'));
};
const click = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).click();true`);
const key = (code, k, mods = '') => js(`document.activeElement?.blur();document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'${code}',key:'${k}',${mods}bubbles:true,cancelable:true}));true`);
const shows = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).getClientRects().length>0`);
const toast = () => js(`document.getElementById('toast').textContent`);
const drawerHidden = `document.getElementById('aiDrawer').hidden`;
const check = async () => { await click('[data-act=exportDialog]'); await click('#exportDlg input[value=checkSpelling]'); await click('#exportGo'); await wait(`document.getElementById('checkDlg')?.open||!!document.getElementById('checkAiRow').closest('dialog').open`, 'the check'); await sleep(300); };
const PROBE = `window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));
  window.__long=[];new PerformanceObserver(l=>__long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask'});
  const f=window.fetch;window.fetch=(u,o)=>String(u).includes('/api/tags')?Promise.resolve(new Response('{"models":[{"name":"gemma3:12b"}]}')):f(u,o);true`;
const open = async (extra = '') => {
  await js(`localStorage.clear();sessionStorage.clear();for(const [k,v] of Object.entries({welcome:'1',seenVersion:'999.0.0',updates:'0',mode:'write',setupModes:'{"write":true,"transcribe":true,"qc":true,"record":true}',loops:'{"write":true,"transcribe":true}'}))localStorage.setItem('scribecue.'+k,v);
    localStorage.setItem('scribecue.v1',JSON.stringify({cues:[{start:1,end:3,text:'Mara waits.'}],dirty:false}));${extra}true`);
  await send('Page.reload'); await sleep(800);
  await wait(`document.querySelectorAll('#list .row').length>0`, 'the list');
  await js(PROBE);
};

try {
  await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: site }); await sleep(800);
  await send('Emulation.setCPUThrottlingRate', { rate: +slowdown });

  // A new visitor: no icon, no shortcuts, no offer in the spelling check.
  await open();
  assert.equal(await shows('#aiBtn'), false); assert.equal(await shows('#commentsBtn'), true);
  await shoot('off');
  await key('Slash', '?', 'shiftKey:true,'); await sleep(200);
  assert.equal(await shows('[data-keys="findDialogue"]'), true, 'the shortcuts are open');
  for (const k of ['aiHelp', 'aiScript', 'aiReview', 'aiCharacter', 'aiBack aiNext', 'aiAccept']) assert.equal(await shows(`[data-keys="${k}"]`), false, k);
  await shoot('shortcuts-off');
  await key('Escape', 'Escape');
  await check(); assert.equal(await shows('#checkAi'), false); assert.equal(await shows('#checkAiNote'), false);
  await shoot('check-off'); await click('#checkClose');
  // Its keys say how to turn it on, and open nothing.
  for (const [code, k, mods] of [['KeyA', 'A', 'altKey:true,shiftKey:true,'], ['KeyI', 'I', 'altKey:true,shiftKey:true,'], ['KeyQ', 'Q', 'altKey:true,shiftKey:true,'], ['KeyP', 'P', 'shiftKey:true,']]) {
    await js(`document.getElementById('toast').textContent='';true`);
    await key(code, k, mods);
    assert.match(await toast(), /AI help is off/, code);
    assert.equal(await js(`${drawerHidden}&&!document.querySelector('dialog[open]')`), true, code);
  }
  await shoot('toast');
  await click('#toast');
  await wait(`document.getElementById('aiProvider').getClientRects().length>0`, 'Settings, AI help');
  // No key: it stays off.
  await js(`{const p=document.getElementById('aiProvider');p.value='anthropic';p.dispatchEvent(new Event('change'))}true`);
  await click('#aiConnect'); assert.equal(await js(`document.getElementById('aiSetupStatus').textContent`), 'Paste a key first.');
  assert.equal(await shows('#aiBtn'), false);
  // Connected: the icon shows, and opens the drawer.
  await js(`{const p=document.getElementById('aiProvider');p.value='ollama';p.dispatchEvent(new Event('change'))}true`);
  await click('#aiConnect');
  await wait(`/^Connected to Ollama.*right edge/.test(document.getElementById('aiSetupStatus').textContent)`, 'connecting');
  assert.equal(await shows('#aiBtn'), true);
  await shoot('connected');
  await js(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());true`);
  await click('#aiBtn'); assert.equal(await js(drawerHidden), false);
  await shoot('drawer');
  // Forgotten with the drawer open: both go.
  await click('#aiSettings'); await click('#aiForget');
  assert.equal(await js(drawerHidden), true); assert.equal(await shows('#aiBtn'), false);
  assert.equal(await js(`document.getElementById('aiBtn').getAttribute('aria-pressed')`), 'false');
  const long = await js('__long'), errors = await js('__errors');

  // A provider whose key wasn't remembered: still there, to connect again.
  await open(`localStorage.setItem('scribecue.ai',JSON.stringify({provider:'anthropic',models:{anthropic:'claude-opus-5-6'},remember:false}));`);
  assert.equal(await shows('#aiBtn'), true);
  await click('#aiBtn'); assert.equal(await js(drawerHidden), false);
  assert.match(await js(`document.getElementById('aiLog').textContent`), /To start, connect an AI provider/);
  await click('#aiClose');
  await check(); assert.equal(await js(`document.getElementById('checkAi').textContent`), 'Connect AI help'); assert.equal(await shows('#checkAi'), true);
  await click('#checkClose');
  assert.deepEqual([...errors, ...await js('__errors')], []);
  console.log(`AI help stays hidden until it's wanted. ${slowdown}× slowdown: ${long.length} long tasks, longest ${Math.max(0, ...long)} ms`);
} finally { ws.close(); }
