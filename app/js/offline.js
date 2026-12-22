// Working offline: what this copy of Scribecue has for it, whether the browser will keep
// it, and a marker while there's no connection. And removing everything it keeps.
//
// The web version keeps itself offline (sw.js), and Piper and Kokoro voices and Whisper once they're
// downloaded. The Docker version runs from this computer anyway. Either way, a few things
// need the internet, and the checklist says which.
import { HOSTED } from './config.js';
import { VERSION } from './update.js';
import { chromium } from './browser.js';

const $ = (id) => document.getElementById(id);
const mb = (bytes) => `${bytes < 1e6 ? 'less than 1' : Math.round(bytes / 1e6)} MB`;
export const online = () => globalThis.navigator?.onLine !== false;

// What the bottom bar says: offline is the news when it happens; otherwise, in the web
// version, whether it's ready to be used offline.
export function offlineLabel({ hosted, offline, ready }) {
  // Otherwise it only shows when something's wrong: the rest is in Settings.
  if (offline) return { text: 'offline', on: true };
  if (!hosted || ready) return null; // the Docker version runs on this computer anyway
  return { text: 'not ready offline', on: false };
}

// The checklist's rows: [ok, title, detail, button?] from what's been found.
// refused: the browser has just said no when asked. It decides by itself, mostly by how
// much the site is used, and nothing can make it agree, so the row says what keeps work
// safe anyway.
// readings: Piper, Kokoro, Google and Polly readings kept in this browser, { count, bytes }.
// takes: a narrator's recorded takes, likewise.
export function checklist({ hosted, appKept, guides, voices, kokoro = false, whisper, persisted, usage, refused = false, readings = null, takes = null, videos = null }) {
  const rows = [];
  if (hosted) rows.push(...offlineRows({ appKept, guides, voices, kokoro, whisper }));
  if (persisted !== null) {
    rows.push(persisted
      ? [true, 'Kept safe', 'The browser won’t clear Scribecue’s storage to free up space.']
      : refused
        ? [false, 'Kept safe', 'The browser said no. It decides by itself, mostly by how much you use Scribecue, and may agree later. Either way, saving your work as a project keeps it safe: the file is on your computer, and in Chrome or Edge it autosaves.', 'persist']
        : [false, 'Kept safe', 'The browser may clear Scribecue’s storage if space runs low, including unsaved work. You can ask it to keep it; saving your work as a project keeps it safe either way.', 'persist']);
  }
  if (readings?.count) {
    rows.push([null, 'Saved readings', `${readings.count} line${readings.count === 1 ? '' : 's'}, ${mb(readings.bytes)}. `
      + 'They play straight away and offline, and Google and Amazon ones aren’t sent again.', 'readings']);
  }
  if (takes?.count) {
    rows.push([null, 'Recorded takes', `${takes.count} take${takes.count === 1 ? '' : 's'}, ${mb(takes.bytes)}. `
      + 'They’re only in this browser: clearing its data for Scribecue loses them. Export a session package in Record mode to keep them.', 'takes']);
  }
  if (videos?.length) {
    const bytes = videos.reduce((t, v) => t + v.size, 0);
    rows.push([null, 'Downloaded videos', `${videos.length} video${videos.length === 1 ? '' : 's'}, ${mb(bytes)}. `
      + 'Sent with shared projects and recording files. They download again if you need them, while they’re still sent.', 'videos']);
  }
  if (usage) rows.push([null, 'Space used', `${usage < 1e6 ? 'Less than 1' : Math.round(usage / 1e6)} MB in this browser.`]);
  return rows;
}

// The web version's rows: what it has for working without a connection. The Docker
// version runs from this computer, so it has nothing to get ready.
// Kokoro is listed only once it's downloaded: many computers can't run it in a browser.
function offlineRows({ appKept, guides, voices, kokoro, whisper }) {
  return [
    [appKept, 'Scribecue itself', appKept ? 'Kept in this browser, so it opens without a connection.' : 'Not kept yet. It’s kept the first time Scribecue opens with a connection: reload once while online.'],
    [guides, 'The guides', guides ? 'They open inside Scribecue.' : 'Not kept yet: they open on GitHub, which needs a connection.'],
    voices.length ? [true, 'Piper voices', `${voices.join(', ')}.`]
      : [false, 'Piper voices', 'None downloaded. Offline, text to speech uses your computer’s own voices.', 'voices'],
    ...(kokoro ? [[true, 'Kokoro voices', 'Downloaded.']] : []),
    whisper ? [true, 'Whisper, for speech to text', 'Downloaded.'] : [false, 'Whisper, for speech to text', 'Not downloaded.', 'whisper'],
  ];
}

// Asks the browser to keep Scribecue's storage. Chrome, Edge and the others on their
// engine decide by themselves, without asking; Firefox asks the person, so that waits for
// them to press the button.
export async function keepStorage({ ask = false } = {}) {
  const s = globalThis.navigator?.storage;
  if (!s?.persist) return null;
  if (await s.persisted()) return true;
  return ask || chromium(navigator.userAgent, navigator.userAgentData?.brands || []) ? s.persist() : false;
}

let hooks = { toast: () => {}, voices: () => [], kokoro: () => false, whisper: () => false, readings: async () => null, takes: async () => null, clearReadings: async () => {}, takeGroups: async () => [], deleteTakes: async () => {}, openTts: () => {}, openStt: () => {}, guides: async () => false,
  unsaved: () => 0, save: async () => {}, shares: () => ({ owned: 0, unrecovered: 0, joined: 0 }) };

// The warning before removing everything, from what would be lost.
// shares: the shared projects kept here (see sharesHere in sharing.js).
export function wipeWarning({ unsaved, offline, hosted, takes = 0, shares = null }) {
  const projects = (n) => (n === 1 ? '1 shared project' : `${n} shared projects`);
  return [
    'This can’t be undone.',
    unsaved ? `${unsaved} block${unsaved === 1 ? ' isn’t' : 's aren’t'} saved in a project file and will be lost.` : '',
    shares?.unrecovered ? `You own ${projects(shares.unrecovered)} here without a recovery link. Afterwards, nobody can change ${shares.unrecovered === 1 ? 'its' : 'their'} links or stop sharing ${shares.unrecovered === 1 ? 'it' : 'them'}. Make a recovery link in Share first.` : '',
    shares?.joined ? `To open ${projects(shares.joined)} you joined again, you’ll need ${shares.joined === 1 ? 'its link and password' : 'their links and passwords'}.` : '',
    takes ? `${takes} recorded take${takes === 1 ? '' : 's'} will be lost. Export a session package in Record mode first to keep them.` : '',
    offline && hosted ? 'You’re offline, so Scribecue won’t open again until you’re back online.' : '',
    'Afterwards Scribecue opens as if for the first time.',
  ].filter(Boolean).join(' ');
}

// Removes everything Scribecue keeps in this browser. It's all under Scribecue's own
// address, so nothing of any other site's is touched.
export async function removeAllData() {
  try { localStorage.clear(); } catch { /* blocked */ }
  try { sessionStorage.clear(); } catch { /* blocked */ }
  try { for (const k of await caches.keys()) await caches.delete(k); } catch { /* none */ }
  const gone = (name) => new Promise((ok) => { const q = indexedDB.deleteDatabase(name); q.onsuccess = q.onerror = q.onblocked = () => ok(); });
  try {
    const dbs = indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : [];
    for (const name of new Set([...dbs, 'scribecue', 'scribecue-readings', 'scribecue-waves', 'scribecue-dialogue', 'scribecue-takes', 'scribecue-qc'])) if (name) await gone(name);
  } catch { /* none */ }
  try {
    const root = await navigator.storage.getDirectory();
    for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
  } catch { /* none */ }
  try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch { /* none */ }
}
let ready = false, refused = false;

async function survey() {
  const appKept = HOSTED && !!navigator.serviceWorker?.controller && (await caches.has(`scribecue-${VERSION}`).catch(() => false));
  const persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : null;
  const usage = (await navigator.storage?.estimate?.().catch(() => null))?.usage || 0;
  return { hosted: HOSTED, appKept, guides: await hooks.guides(), voices: hooks.voices(), kokoro: hooks.kokoro(), whisper: hooks.whisper(), persisted, usage, refused,
    readings: await hooks.readings(), takes: await hooks.takes(), videos: await hooks.videos() };
}

async function render() {
  const s = await survey();
  ready = !HOSTED || s.appKept;
  const label = offlineLabel({ hosted: HOSTED, offline: !online(), ready });
  const b = $('offlineBtn');
  b.hidden = !label;
  if (label) {
    b.textContent = label.text;
    b.classList.toggle('on', label.on);
    b.dataset.tip = !online() ? 'You’re offline. Click to see what works without a connection'
      : 'Scribecue isn’t ready to work offline yet. Click to see why';
  }
  if (!$('offlineDlg').open) return;
  $('offlineNow').textContent = HOSTED
    ? (!online() ? 'You’re offline. Everything below with a ✓ works now.'
      : 'What this browser has for working without a connection. Get what you need before you go offline.')
    : `${!online() ? 'You’re offline, but that’s fine: ' : ''}Scribecue runs from this computer, in Docker, so it works without a connection. Until you save a project, your blocks and settings are kept in this browser.`;
  const btn = { voices: 'Choose a voice', whisper: 'Set up', persist: refused ? 'Ask again' : 'Keep it safe', readings: 'Clear', takes: 'Delete…', videos: 'Delete…' };
  $('offlineList').replaceChildren(...checklist(s).map(([ok, title, detail, act]) => {
    const li = document.createElement('li');
    li.className = ok === null ? 'info' : ok ? 'ok' : 'no';
    li.innerHTML = '<span class="mark"></span><span class="what"><strong></strong><span class="dim small"></span></span>';
    li.querySelector('.mark').textContent = ok === null ? '·' : ok ? '✓' : '✗';
    li.querySelector('strong').textContent = title;
    li.querySelector('.small').textContent = detail;
    if (act) {
      const a = document.createElement('button');
      a.textContent = btn[act];
      a.addEventListener('click', () => act === 'persist' ? persist() : act === 'readings' ? clearReadings() : act === 'takes' ? chooseTakes() : act === 'videos' ? chooseVideos()
        : ($('offlineDlg').close(), act === 'voices' ? hooks.openTts() : hooks.openStt()));
      li.append(a);
    }
    return li;
  }));
}

// The answer shows in the window's own row: a message under the window would be hidden.
async function persist() {
  refused = !(await keepStorage({ ask: true }));
  await render();
}

// Google and Amazon charge for readings past their free allowances, so this asks first.
async function clearReadings() {
  if (!confirm('Remove the readings kept in this browser? Lines are read again the next time they’re needed, and Google and Amazon readings are counted again.')) return;
  await hooks.clearReadings();
  await render();
}

// What each recording in the window for deleting takes says: { title, detail }, from a
// group as takeGroups gives it. date: how to show when it was saved.
export function takeGroupText(g, date = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })) {
  const takes = `${g.count} take${g.count === 1 ? '' : 's'}, ${mb(g.bytes)}`;
  if (g.older) return { title: 'Older takes', detail: `${takes}. Recorded before Scribecue kept takes by recording, so they can’t be told apart.${g.open ? ' Some are in the recording open now.' : ''}` };
  const when = g.saved && !Number.isNaN(Date.parse(g.saved)) ? `last saved ${date(g.saved)}` : '';
  return {
    title: g.video || 'Recording without a video',
    detail: [g.version ? `Version ${g.version}` : '', takes, when].filter(Boolean).join(', ') + '.' + (g.open ? ' Open in Record mode now.' : ''),
  };
}

// The delete button, for the recordings chosen.
export function deleteTakesLabel(groups) {
  const n = groups.reduce((t, g) => t + g.count, 0);
  return n ? `Delete ${n} take${n === 1 ? '' : 's'}` : 'Delete';
}

// Takes can't be brought back, and a narrator may still need them, so the narrator
// chooses the recordings, and the window warns.
let groups = [];
const TAKES_WARN = 'This can’t be undone. Takes in folders on your computer stay. Export any narration you still need first.';
async function chooseTakes() {
  groups = await hooks.takeGroups();
  if (!groups.length) return render();
  const list = $('takesList');
  list.replaceChildren(...groups.map((g) => {
    const { title, detail } = takeGroupText(g);
    const li = document.createElement('li');
    li.innerHTML = '<span class="what"><strong></strong><span class="dim small"></span></span><button aria-pressed="false">Choose</button>';
    li.querySelector('strong').textContent = title;
    li.querySelector('.small').textContent = detail;
    const b = li.querySelector('button');
    b.setAttribute('aria-label', `Choose ${title}`);
    b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); pickedTakes(); });
    return li;
  }));
  $('takesWarn').textContent = TAKES_WARN;
  pickedTakes();
  $('takesDlg').showModal();
  list.querySelector('button')?.focus();
}

// The recordings chosen in the window, and the buttons to match.
function pickedTakes() {
  const btns = [...$('takesList').querySelectorAll('button')];
  const chosen = groups.filter((_, i) => btns[i]?.getAttribute('aria-pressed') === 'true');
  $('takesAll').setAttribute('aria-pressed', String(chosen.length === groups.length));
  $('takesGo').textContent = deleteTakesLabel(chosen);
  $('takesGo').disabled = !chosen.length;
  return chosen;
}

async function deleteChosen() {
  const chosen = pickedTakes();
  if (!chosen.length) return;
  $('takesGo').disabled = true;
  $('takesGo').textContent = 'Deleting…';
  // Settings stays open behind, so the Recorded takes row shows what's left. A toast
  // would be hidden behind it, so a failure shows in the window.
  try {
    await hooks.deleteTakes(chosen.flatMap((g) => g.keys));
    $('takesDlg').close();
  } catch (e) {
    $('takesWarn').textContent = `Couldn’t delete the takes: ${e.message}`;
    pickedTakes();
  }
  await render();
}

// What each video in the window for deleting downloaded videos says: { title, detail }.
export function videoText(v, date = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })) {
  const use = v.use === 'recording' ? `For a recording file${v.opened ? `, last opened ${date(v.opened)}` : ''}`
    : v.use === 'project' ? `For a project in Google Drive${v.opened ? `, last opened ${date(v.opened)}` : ''}`
      : v.use === 'shared' ? 'For a shared project' : 'Not used by any project';
  return { title: v.name, detail: `${mb(v.size)}. ${use}.${v.open ? ' Open now, so it can’t be deleted.' : ''}` };
}

// Videos can be downloaded again while they're still sent, so this is gentler than takes.
let vids = [];
async function chooseVideos() {
  vids = await hooks.videos();
  if (!vids.length) return render();
  $('videosList').replaceChildren(...vids.map((v) => {
    const { title, detail } = videoText(v);
    const li = document.createElement('li');
    li.innerHTML = '<span class="what"><strong></strong><span class="dim small"></span></span><button aria-pressed="false">Choose</button>';
    li.querySelector('strong').textContent = title;
    li.querySelector('.small').textContent = detail;
    const b = li.querySelector('button');
    b.setAttribute('aria-label', `Choose ${title}`);
    b.disabled = b.hidden = v.open;
    b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); pickedVideos(); });
    return li;
  }));
  pickedVideos();
  $('videosDlg').showModal();
  $('videosList').querySelector('button:not(:disabled)')?.focus();
}
function pickedVideos() {
  const btns = [...$('videosList').querySelectorAll('button')];
  const chosen = vids.filter((_, i) => btns[i]?.getAttribute('aria-pressed') === 'true');
  const free = vids.filter((v) => !v.open);
  $('videosAll').setAttribute('aria-pressed', String(!!free.length && chosen.length === free.length));
  $('videosAll').disabled = !free.length;
  const n = chosen.length;
  $('videosGo').textContent = n ? `Delete ${n} video${n === 1 ? '' : 's'}, ${mb(chosen.reduce((t, v) => t + v.size, 0))}` : 'Delete';
  $('videosGo').disabled = !n;
  return chosen;
}
async function deleteChosenVideos() {
  const chosen = pickedVideos();
  if (!chosen.length) return;
  $('videosGo').disabled = true;
  $('videosGo').textContent = 'Deleting…';
  await hooks.deleteVideos(chosen.map((v) => v.id));
  $('videosDlg').close();
  await render();
}

export function openOffline() {
  // Always, even when it's open: search results may be showing instead.
  $('offlineDlg').showModal();
  render();
}

async function askWipe(show) {
  $('wipeAsk').hidden = show;
  $('wipeConfirm').hidden = !show;
  if (!show) return;
  const unsaved = hooks.unsaved();
  const t = await hooks.takes();
  const takes = t?.count || 0;
  $('wipeWarn').textContent = wipeWarning({ unsaved, offline: !online(), hosted: HOSTED, takes, shares: hooks.shares() });
  $('wipeSave').hidden = !unsaved;
  $('wipeCancel').focus();
}

export function initOffline(h) {
  hooks = { ...hooks, ...h };
  const d = $('offlineDlg');
  // The Docker version runs from this computer, so its window is only about storage.
  $('offlineTitle').textContent = HOSTED ? 'Offline and storage' : 'Storage';
  for (const el of d.querySelectorAll('.hosted-only')) el.hidden = !HOSTED;
  for (const el of d.querySelectorAll('.docker-only')) el.hidden = HOSTED;
  $('takesAll').addEventListener('click', () => {
    const on = $('takesAll').getAttribute('aria-pressed') !== 'true';
    for (const b of $('takesList').querySelectorAll('button')) b.setAttribute('aria-pressed', String(on));
    pickedTakes();
  });
  $('takesGo').addEventListener('click', deleteChosen);
  $('videosAll').addEventListener('click', () => {
    const on = $('videosAll').getAttribute('aria-pressed') !== 'true';
    for (const b of $('videosList').querySelectorAll('button:not(:disabled)')) b.setAttribute('aria-pressed', String(on));
    pickedVideos();
  });
  $('videosGo').addEventListener('click', deleteChosenVideos);
  $('videosCancel').addEventListener('click', () => $('videosDlg').close());
  $('videosDlg').addEventListener('click', (e) => { if (e.target === $('videosDlg')) $('videosDlg').close(); });
  $('takesCancel').addEventListener('click', () => $('takesDlg').close());
  $('takesDlg').addEventListener('click', (e) => { if (e.target === $('takesDlg')) $('takesDlg').close(); });
  $('wipeBtn').addEventListener('click', () => askWipe(true));
  $('wipeCancel').addEventListener('click', () => askWipe(false));
  $('wipeSave').addEventListener('click', async () => { await hooks.save(); askWipe(true); });
  $('wipeGo').addEventListener('click', async () => {
    $('wipeGo').disabled = true;
    $('wipeWarn').textContent = 'Removing…';
    await removeAllData();
    location.replace(location.pathname); // starts again, with nothing kept
  });
  d.addEventListener('close', () => askWipe(false));
  $('offlineBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openOffline(); });
  $('offlineClose').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.addEventListener('keydown', (e) => { if (d.open) e.stopPropagation(); }, true);
  addEventListener('online', () => { render(); hooks.toast('Back online'); });
  addEventListener('offline', () => { render(); hooks.toast('You’re offline. Scribecue keeps working; online AI providers and online voices wait for a connection'); });
  keepStorage().finally(render);
  // The offline copy is made in the background after the first load, and voices and
  // Whisper download later, so look again now and then.
  setInterval(render, 60e3);
  navigator.serviceWorker?.addEventListener?.('controllerchange', render);
}
