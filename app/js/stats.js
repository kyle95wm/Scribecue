// Stats: how much work has gone on in this browser, for Settings → Stats. Kept in this
// browser only, never in project files, by day and project, so any period can be shown.
//
// Time is active time: the gap between two things you do (a key, a click, scrolling, or
// playback or recording going on) counts when it's under IDLE, and goes to the mode you're
// in. A longer gap is a break and counts nothing.
//
// Writing counts what the script gains: blocks with text, and words. Each project keeps a
// high-water mark, so deleting and undoing doesn't count twice, and a script opened,
// imported, added or changed by someone else in a shared project is a new mark, not writing.
//
// The pure functions come first, so they can be tested without a browser.

export const STATS_KEY = 'scribecue.stats';
export const IDLE = 5 * 60; // seconds without anything done that make a break
export const MODES = [['write', 'Write'], ['transcribe', 'Transcribe'], ['qc', 'QC'], ['record', 'Record']];
export const PERIODS = [['week', 'Last 7 days', 7], ['month', 'Last 30 days', 30], ['all', 'All time', 0]];
export const MIN_RATE = 10 * 60; // seconds of time before a rate per hour means anything

const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const pad = (n) => String(n).padStart(2, '0');

// The local day a time falls on, as YYYY-MM-DD, which sorts as dates do.
export const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

export const emptyStats = (now = Date.now()) => ({ v: 1, since: now, days: {} });

// One project on one day: n its name, t seconds in each mode, b blocks and w words written,
// k takes, r seconds recorded, rb blocks recorded for the first time.
const cleanEntry = (e) => ({
  n: typeof e?.n === 'string' ? e.n.slice(0, 200) : '',
  t: Object.fromEntries(MODES.map(([m]) => [m, num(e?.t?.[m])]).filter(([, s]) => s)),
  b: num(e?.b), w: num(e?.w), k: num(e?.k), r: num(e?.r), rb: num(e?.rb),
});

// What was stored, with anything damaged dropped. A missing or unreadable store starts again.
export function cleanStats(o, now = Date.now()) {
  if (!o || o.v !== 1 || typeof o.days !== 'object' || !o.days) return emptyStats(now);
  const days = {};
  for (const [day, projects] of Object.entries(o.days)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || !projects || typeof projects !== 'object') continue;
    for (const [id, e] of Object.entries(projects)) (days[day] ||= {})[id.slice(0, 80)] = cleanEntry(e);
  }
  return { v: 1, since: num(o.since) || now, days };
}

// Adds a change to one project on one day. delta: { n, t: { mode: s }, b, w, k, r, rb }.
export function addTo(stats, day, id, delta) {
  const e = ((stats.days[day] ||= {})[id] ||= cleanEntry({}));
  if (delta.n) e.n = delta.n;
  for (const [m, s] of Object.entries(delta.t || {})) if (num(s)) e.t[m] = (e.t[m] || 0) + s;
  for (const k of ['b', 'w', 'k', 'r', 'rb']) e[k] += num(delta[k]);
  return stats;
}

// Adds every day and project of `more` to `stats`, as one tab's unsaved counts join the stored.
export function merge(stats, more) {
  for (const [day, projects] of Object.entries(more.days)) {
    for (const [id, e] of Object.entries(projects)) addTo(stats, day, id, e);
  }
  return stats;
}

// Seconds of the gap from the last thing done until now that count: all of it, if it's
// shorter than a break.
export const gapCredit = (last, now, idle = IDLE) => (last && now > last && now - last < idle * 1000 ? (now - last) / 1000 : 0);

// Blocks with text, and words, in a script.
export function countScript(texts) {
  let b = 0, w = 0;
  for (const t of texts) {
    const words = String(t || '').trim().split(/\s+/).filter(Boolean).length;
    if (words) { b++; w += words; }
  }
  return { b, w };
}

// What the script gained past its high-water mark, and the new mark.
export function writingGain(high, now) {
  return {
    gain: { b: Math.max(0, now.b - high.b), w: Math.max(0, now.w - high.w) },
    high: { b: Math.max(high.b, now.b), w: Math.max(high.w, now.w) },
  };
}

// The first day a period covers, or '' for all time. The last 7 days are today and the 6 before.
export function periodStart(period, now = Date.now()) {
  const days = PERIODS.find(([p]) => p === period)?.[2] || 0;
  if (!days) return '';
  const d = new Date(now);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (days - 1)).getTime());
}

// Everything Settings → Stats shows for a period: totals, rates, and a row for each project,
// the one worked on most lately first.
export function summarize(stats, period = 'all', now = Date.now()) {
  const from = periodStart(period, now);
  const time = Object.fromEntries(MODES.map(([m]) => [m, 0]));
  const sum = { b: 0, w: 0, k: 0, r: 0, rb: 0 };
  const rows = new Map();
  for (const [day, projects] of Object.entries(stats.days)) {
    if (day < from) continue;
    for (const [id, e] of Object.entries(projects)) {
      const secs = Object.values(e.t).reduce((a, s) => a + s, 0);
      if (!secs && !e.b && !e.w && !e.k) continue;
      for (const [m, s] of Object.entries(e.t)) if (m in time) time[m] += s;
      for (const k of Object.keys(sum)) sum[k] += e[k];
      const row = rows.get(id) || { id, name: '', secs: 0, b: 0, w: 0, k: 0, last: '' };
      row.secs += secs; row.b += e.b; row.w += e.w; row.k += e.k;
      if (day >= row.last) { row.last = day; row.name = e.n || row.name; }
      rows.set(id, row);
    }
  }
  const total = Object.values(time).reduce((a, s) => a + s, 0);
  const writeSecs = time.write + time.transcribe;
  return {
    time, total, projects: rows.size, ...sum,
    writeRate: rate(sum.b, writeSecs),
    recRate: rate(sum.rb, time.record),
    takesPerBlock: sum.rb ? sum.k / sum.rb : null,
    rows: [...rows.values()].sort((a, b) => (b.last > a.last ? 1 : b.last < a.last ? -1 : b.secs - a.secs)),
  };
}

// So many per hour, or null when there's too little time for it to mean anything.
export const rate = (n, secs) => (secs >= MIN_RATE ? n / (secs / 3600) : null);

// A length of time as people read it: "0 min", "45 min", "3 h 05 min".
export function hoursText(secs) {
  const mins = Math.floor(num(secs) / 60), h = Math.floor(mins / 60);
  return h ? `${h} h ${pad(mins % 60)} min` : `${mins} min`;
}

// A count with thousands grouped, or a rate to one decimal place; '—' for none.
export const countText = (n) => (n == null ? '—' : Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 1, minimumFractionDigits: 1 }));

// ---- In the browser ----

let hooks = null;
let pending = { days: {} };   // counted here and not yet stored
let last = 0, lastPid = null; // the last thing done, and in which project
let high = null, seen = { gen: -1, cues: null, count: { b: 0, w: 0 } };
let lastCheck = 0;

// hooks: project() -> { id, name, empty }, empty while there's nothing to work on; mode();
// busy() -> whether playback or recording is going on; script() -> { gen, cues }.
export function initStats(h) {
  hooks = h;
  const act = () => active();
  for (const type of ['keydown', 'pointerdown', 'wheel']) addEventListener(type, act, { capture: true, passive: true });
  setInterval(() => { if (hooks.busy()) active(true); else check(); flush(); }, 15000);
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
}

const add = (p, delta) => addTo(pending, dayKey(Date.now()), p.id, { n: p.name, ...delta });

// The script's counts, worked out again only when it has changed.
function counts() {
  const { gen, cues } = hooks.script();
  if (gen !== seen.gen || cues !== seen.cues) seen = { gen, cues, count: countScript(cues.map((c) => c.text)) };
  return seen.count;
}

// Keeps to the open project: a different one starts a new high-water mark and a new gap.
// One first seen empty starts from nothing, so all that's written in it counts. null while
// there's nothing to work on.
function current() {
  const p = hooks?.project();
  if (!p) return null;
  if (p.id !== lastPid) { lastPid = p.id; last = 0; high = p.empty ? { b: 0, w: 0 } : counts(); }
  return p.empty ? null : p;
}

// Something was done. force: playback or recording, which may come with no input at all.
export function active(force = false) {
  const p = current();
  if (!p) return;
  const now = Date.now();
  if (!force && now - last < 1000) return; // the next one counts from the same last
  const s = gapCredit(last, now);
  last = now;
  if (s) add(p, { t: { [hooks.mode()]: s } });
  if (now - lastCheck > 2000) check();
}

// Counts what the script has gained since it was last looked at.
export function check() {
  const p = current();
  if (!p || !high) return;
  lastCheck = Date.now();
  const r = writingGain(high, counts());
  high = r.high;
  if (r.gain.b || r.gain.w) add(p, r.gain);
}

// The script changed for some other reason than writing, such as someone else's edits or
// an added script: a new mark from here. Call check() before the change, so what was
// written up to it counts, and this straight after, with nothing in between.
export function rebase() {
  const p = hooks?.project();
  if (p) { lastPid = p.id; high = counts(); }
}

// A take was kept. first: the block's first take in this recording.
export function noteTake({ seconds, first }) {
  const p = current();
  if (!p) return;
  add(p, { k: 1, r: seconds, rb: first ? 1 : 0 });
  active(true);
}

function stored() {
  try { return cleanStats(JSON.parse(localStorage.getItem(STATS_KEY) || 'null')); } catch { return emptyStats(); }
}

// Stores what's counted, added to what's there, which other tabs may have added to.
export function flush() {
  if (!Object.keys(pending.days).length) return;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(merge(stored(), pending)));
    pending = { days: {} };
  } catch { /* storage full or blocked: kept here, to try again */ }
}

// Everything counted so far, stored or not.
export function readStats() {
  check();
  flush();
  return Object.keys(pending.days).length ? merge(stored(), pending) : stored();
}

export function resetStats() {
  pending = { days: {} };
  try { localStorage.setItem(STATS_KEY, JSON.stringify(emptyStats())); } catch { /* blocked */ }
}

// ---- Settings → Stats ----

const $ = (id) => document.getElementById(id);
const PERIOD_KEY = 'scribecue.statsPeriod';
const period = () => { try { const p = localStorage.getItem(PERIOD_KEY); return PERIODS.some(([k]) => k === p) ? p : 'all'; } catch { return 'all'; } };

function rows(dl, items) {
  dl.replaceChildren(...items.flatMap(([label, value]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label; dd.textContent = value;
    return [dt, dd];
  }));
}

// Draws the section for the chosen period.
export function showStats() {
  const p = period(), stats = readStats(), s = summarize(stats, p);
  for (const b of $('statsPeriod').children) b.setAttribute('aria-pressed', String(b.dataset.value === p));
  $('statsSince').textContent = `Counting since ${new Date(stats.since).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}.`;
  rows($('statsTime'), [
    ['Total', hoursText(s.total)],
    ...MODES.map(([m, name]) => [`${name} mode`, hoursText(s.time[m])]),
    ['Projects worked on', countText(s.projects)],
  ]);
  rows($('statsWriting'), [
    ['Blocks written', countText(s.b)],
    ['Words written', countText(s.w)],
    ['Blocks per hour', countText(s.writeRate)],
  ]);
  rows($('statsRecording'), [
    ['Recording time', hoursText(s.r)],
    ['Takes', countText(s.k)],
    ['Blocks recorded', countText(s.rb)],
    ['Takes per block', countText(s.takesPerBlock)],
    ['Blocks per hour', countText(s.recRate)],
  ]);
  $('statsNone').hidden = s.rows.length > 0;
  $('statsProjects').hidden = !s.rows.length;
  $('statsProjects').tBodies[0].replaceChildren(...s.rows.map((r) => {
    const tr = document.createElement('tr');
    for (const v of [r.name || 'Untitled', hoursText(r.secs), countText(r.b), countText(r.k)]) {
      const td = document.createElement('td'); td.textContent = v; tr.append(td);
    }
    return tr;
  }));
  askReset(false);
}

function askReset(show) {
  $('statsResetAsk').hidden = show;
  $('statsResetConfirm').hidden = !show;
}

// Builds the period buttons and wires up the section's controls, once.
export function initStatsView() {
  $('statsPeriod').replaceChildren(...PERIODS.map(([value, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.value = value; b.textContent = label; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { try { localStorage.setItem(PERIOD_KEY, value); } catch { /* ignore */ } showStats(); });
    return b;
  }));
  $('statsReset').addEventListener('click', () => { askReset(true); $('statsResetCancel').focus(); });
  $('statsResetCancel').addEventListener('click', () => { askReset(false); $('statsReset').focus(); });
  $('statsResetGo').addEventListener('click', () => { resetStats(); showStats(); $('statsReset').focus(); });
}
