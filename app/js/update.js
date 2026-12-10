// Optional update check. Scribecue asks once whether it may check GitHub for a
// newer release. If the answer is no, nothing ever leaves the machine. If yes,
// it asks GitHub's API for the latest release at most once a day; the request
// carries no cookies, no referrer and nothing about the user's work.

export const VERSION = '0.146.1';
import { HOSTED, REPO, BRANCH } from './config.js';
import { openWhatsNew } from './whatsnew.js';
import { openSettings } from './settings.js';

const API = `https://api.github.com/repos/${REPO}/releases/latest`;
const RELEASES = `https://github.com/${REPO}/releases`;
const DAY = 24 * 60 * 60 * 1000;
const K_OPT = 'scribecue.updates';          // '1' check, '0' never, missing = not asked yet
const K_LAST = 'scribecue.updateCheck';     // { at, latest, url }
const K_DISMISS = 'scribecue.updateDismissed';

const $ = (id) => document.getElementById(id);
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ignore */ } };
const lastCheck = () => { try { return JSON.parse(get(K_LAST)) || null; } catch { return null; } };

// 1.10.0 > 1.9.2; a leading "v" and anything after "-" are ignored.
// The branch a test build came from, to show next to the version: '' for a release.
export function branchTag(branch = BRANCH) {
  const b = String(branch || '').trim();
  return b && b !== 'main' ? b : '';
}

// The footer's version text, with the branch after it in the warning colour.
function showVersion(btn, text) {
  const tag = branchTag();
  btn.replaceChildren(text);
  if (!tag) return;
  const span = document.createElement('span');
  span.className = 'verbranch';
  span.textContent = tag;
  btn.append(' · ', span);
}

// The tooltip, saying which branch a test build came from.
const branchTip = (tip) => branchTag() ? `Built from the ${branchTag()} branch, not a release. ${tip}` : tip;

export function newer(a, b) {
  const p = (v) => String(v).replace(/^v/, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

function ago(ms) {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} minute${m > 1 ? 's' : ''} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? 's' : ''} ago`;
}

let toast = () => {};
let checking = false;
let later = false; // Later pressed: hide the alert until Scribecue is next opened
let failed = false;
const dlg = () => $('updates');

async function check() {
  if (checking || get(K_OPT) !== '1') return;
  checking = true;
  failed = false;
  render();
  try {
    const r = await fetch(API, {
      headers: { Accept: 'application/vnd.github+json' },
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
    });
    let rel = null;
    if (r.ok) rel = await r.json();
    else if (r.status !== 404) throw new Error(r.status); // 404: no releases published yet
    set(K_LAST, JSON.stringify({ at: Date.now(), latest: rel?.tag_name || null, url: rel?.html_url || RELEASES }));
  } catch {
    failed = true;
  }
  checking = false;
  render();
}

function available() {
  const c = lastCheck();
  return get(K_OPT) === '1' && c?.latest && newer(c.latest, VERSION) ? c : null;
}

// Whether this copy is behind, for Diagnostics. Web version: whether a newer version is
// waiting, and whether the offline copy is this version's. Docker version: what the
// update check last found, if it's on. Asks nothing new of GitHub.
export async function updateState() {
  if (HOSTED) {
    const sw = navigator.serviceWorker;
    if (!sw) return { web: true, offline: 'unsupported' };
    const reg = await sw.getRegistration().catch(() => null);
    const kept = !!sw.controller && (await caches.has(`scribecue-${VERSION}`).catch(() => false));
    return { web: true, ready: !!reg?.waiting, offline: kept ? 'kept' : sw.controller ? 'other' : 'none' };
  }
  const opt = get(K_OPT), c = lastCheck();
  return { web: false, check: opt === '1' ? 'on' : opt === '0' ? 'off' : 'unasked', latest: c?.latest?.replace(/^v/, '') || null,
    at: c?.at || null, newer: !!(c?.latest && newer(c.latest, VERSION)), ahead: !!(c?.latest && newer(VERSION, c.latest)) };
}

// Footer notice and the dialog's contents both follow the stored state.
function render() {
  const up = available();
  const btn = $('verBtn');
  showVersion(btn, up ? `Update available: ${up.latest.replace(/^v/, '')}` : `v${VERSION}`);
  btn.classList.toggle('new', !!up);
  btn.dataset.tip = branchTip(up ? 'A newer version of Scribecue is out. Click for what\'s new and how to update'
    : 'Scribecue version and update settings');
  // The alert drops down at the top for people who check for updates, until they skip
  // that version or put it off for this session.
  const alert = $('updAlert');
  alert.hidden = !up || get(K_DISMISS) === up.latest || later;
  if (up) {
    $('updAlertTitle').textContent = `Scribecue ${up.latest.replace(/^v/, '')} is available`;
    $('updAlertHave').textContent = `You have ${VERSION}.`;
    $('updAlertNotes').href = up.url;
  }

  const opt = get(K_OPT);
  $('updAsk').hidden = opt !== null;
  $('updMain').hidden = opt === null;
  $('updCurrent').textContent = VERSION;
  $('updOpt').checked = opt === '1';
  $('updNow').disabled = opt !== '1' || checking;
  $('updNew').hidden = !up;
  if (up) {
    $('updNewText').textContent = `Scribecue ${up.latest.replace(/^v/, '')} is available. You have ${VERSION}.`;
    $('updNotes').href = up.url;
  }
  const c = lastCheck();
  $('updStatus').textContent =
    opt !== '1' ? 'Update checks are off. Scribecue doesn\'t contact anything outside your computer.'
    : checking ? 'Checking GitHub…'
    : failed ? 'Couldn\'t reach GitHub. It will try again next time you open Scribecue.'
    : !c ? 'Not checked yet.'
    : up ? `Checked ${ago(c.at)}.`
    : `You have the latest version. Checked ${ago(c.at)}.`;
}

// Until the question's been answered, it's asked in its own window; after that, the update
// settings are in Settings, under General.
export function openUpdates() {
  render();
  if (get(K_OPT) === null) { if (!dlg().open) dlg().showModal(); }
  else openSettings('general');
}
// Brings the update settings up to date, as General is shown.
export function renderUpdates() { if (!HOSTED) render(); }

// The update check choice: '1' checks, '0' never, null if not asked yet.
export const updateChoice = () => get(K_OPT);
export function setUpdateChoice(on) { choose(on); }

function choose(on) {
  set(K_OPT, on ? '1' : '0');
  if (!on) set(K_LAST, null);
  render();
  if (on) check();
}

// The web version updates itself: a service worker keeps the app's files for offline use,
// and when a newer copy has been fetched, an alert offers to reload into it.
// How soon after opening an update may be used without asking.
const STARTUP_MS = 20000;

function initWebApp(opts = {}) {
  const btn = $('verBtn');
  showVersion(btn, `v${VERSION}`);
  const idle = opts.idle || (() => false);
  const plain = () => {
    showVersion(btn, `v${VERSION}`);
    btn.classList.remove('on');
    btn.dataset.tip = 'The web version of Scribecue updates itself. Click to see what’s new in this version';
  };
  plain();
  let waiting = null, wantReload = false;
  const apply = () => { if (!waiting) return; wantReload = true; waiting.postMessage('update'); };
  btn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!waiting) return openWhatsNew(VERSION);
    if (idle() || confirm('Update Scribecue now? The page reloads. Your blocks, notes and settings are kept, but you’ll need to open the video again.')) apply();
  });
  if (!('serviceWorker' in navigator)) return;
  // A new version that's found as Scribecue opens, before anything's been started, is
  // used straight away: the reload is over before there's anything to lose. Otherwise it
  // waits without interrupting, and the version number says so, until it's clicked or
  // Scribecue is next opened.
  const opened = Date.now();
  const ready = (w) => {
    waiting = w;
    if (Date.now() - opened < STARTUP_MS && idle()) return apply();
    showVersion(btn, `v${VERSION} · update ready`);
    btn.classList.add('on');
    btn.dataset.tip = 'A new version is ready. Click to update now, or it’s used the next time you open Scribecue';
  };
  navigator.serviceWorker.register('sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) ready(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); });
    });
    // Look for a new version when Scribecue is opened, then every hour it stays open.
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(() => {});
  // Reload only when asked to. The first visit also changes controller, as the offline
  // copy takes over, and reloading then would lose the first-run setup.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (wantReload) { wantReload = false; location.reload(); } });
}

// The Install app button, in either version, shown only while the browser offers to
// install Scribecue: not once it's installed, or where browsers can't install it. The
// Docker version opens from this computer's Docker, so it says that instead of offline.
function initInstall() {
  let offer = null;
  const install = $('installBtn');
  if (!HOSTED) install.dataset.tip = 'Install Scribecue as an app: its own window and icon. It opens from Docker, so Docker needs to be running';
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; install.hidden = false; });
  window.addEventListener('appinstalled', () => { install.hidden = true; offer = null; toast('Scribecue is installed. Open it from your apps, like any other'); });
  install.addEventListener('click', async () => { install.blur(); if (!offer) return; offer.prompt(); await offer.userChoice; offer = null; install.hidden = true; });
}

// ask: false leaves the first-run question to the welcome wizard.
export function initUpdates(opts = {}) {
  toast = opts.toast || toast;
  initInstall();
  if (HOSTED) return initWebApp(opts);
  const d = dlg();
  $('verBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openUpdates(); });
  $('updAlertLater').addEventListener('click', () => { later = true; render(); });
  $('updAlertSkip').addEventListener('click', () => {
    set(K_DISMISS, available()?.latest || null);
    render();
    toast('You won’t be reminded about this version. The version number, bottom right, still shows it');
  });
  $('updYes').addEventListener('click', () => { choose(true); d.close(); toast('Scribecue will check for updates once a day'); });
  $('updNo').addEventListener('click', () => { choose(false); d.close(); toast('Update checks are off. Turn them on in Settings, under General'); });
  $('updOpt').addEventListener('change', (e) => choose(e.target.checked));
  $('updNow').addEventListener('click', check);
  $('updClose').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  // Keep the editor's shortcuts (Space, arrows…) from firing behind the dialog.
  document.addEventListener('keydown', (e) => { if (d.open) e.stopPropagation(); }, true);
  // Asking counts as an answer only once a button is pressed; Esc asks again next time.
  render();
  if (get(K_OPT) === null) { if (opts.ask !== false) setTimeout(openUpdates, 800); }
  else {
    const c = lastCheck();
    if (get(K_OPT) === '1' && (!c || Date.now() - c.at > DAY)) check();
  }
}
