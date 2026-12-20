// A project's takes, kept in the writer's own Google Drive beside the project: the parts that
// need no browser or network. Syncing them is in takesync.js, and the Drive calls are in
// googledrive.js. Tested in tests/drivetakes.test.mjs.
//
// In Drive they're laid out as a session folder (session.js): session.json, and takes/ with a
// WAV for each take. So the folder is of use without Scribecue, and, downloaded by hand, opens
// as a session.
import { cleanTake, sameSide } from './session.js';
import { sizeText } from './sharedvideo.js';

export const STATE_FILE = 'drive.json'; // in the session's folder here: what was last agreed

// A take as it's compared: the same text for the same take, whatever order its fields came in.
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const takeText = (t) => JSON.stringify(cleanTake(t));
const gather = (takes) => new Map((takes || []).map((t) => [t.id, cleanTake(t)]).filter(([, t]) => t));

// Whether two copies of a session, { takes, gone, drafts }, hold the same.
export function sameCopy(a, b) {
  const x = gather(a?.takes), y = gather(b?.takes);
  if (x.size !== y.size || [...x].some(([id, t]) => !y.has(id) || takeText(t) !== takeText(y.get(id)))) return false;
  const g = new Set(a?.gone), h = new Set(b?.gone);
  if (g.size !== h.size || [...g].some((id) => !h.has(id))) return false;
  const d = a?.drafts || {}, e = b?.drafts || {}, keys = Object.keys(d);
  return keys.length === Object.keys(e).length && keys.every((k) => d[k] === e[k]);
}

// Where a take is belongs together: its start is measured from its line.
const PLACE = ['block', 'start', 'line', 'alt'];
// One take changed on both sides: each part that only one side changed is kept, and this
// computer's where both did. Without a copy they agreed on, Drive's is used.
function mergeTake(base, mine, theirs) {
  if (!base || takeText(mine) === takeText(base)) return theirs;
  if (takeText(theirs) === takeText(base)) return mine;
  const out = {};
  const moved = PLACE.some((k) => !same(mine[k], base[k]));
  for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const from = (PLACE.includes(k) ? moved : !same(mine[k], base[k])) ? mine : theirs;
    if (from[k] !== undefined) out[k] = from[k];
  }
  return cleanTake(out) || mine;
}

// Brings the takes here and in Drive together. Each is { takes, gone, drafts }; base is what
// they last agreed on. A take missing from one side without being in `gone` was lost there,
// not deleted, so it's kept. Deleted for good on either side, it's gone from both.
export function mergeTakes(base, mine, theirs) {
  const b = gather(base?.takes), m = gather(mine.takes), t = gather(theirs.takes);
  const gone = new Set([...(mine.gone || []), ...(theirs.gone || [])]);
  const takes = [];
  for (const id of new Set([...t.keys(), ...m.keys()])) {
    if (gone.has(id)) continue;
    takes.push({ ...(m.has(id) && t.has(id) ? mergeTake(b.get(id), m.get(id), t.get(id)) : m.get(id) || t.get(id)) });
  }
  // One take in the export for each block, and one for its alt. Chosen on both sides since:
  // the one just picked rather than the one both had, then the latest recorded.
  const fresh = (x) => (b.get(x.id)?.chosen ? 0 : 1);
  const kept = [];
  for (const x of takes.filter((x) => x.chosen && !x.deleted).sort((x, z) => fresh(z) - fresh(x) || z.made - x.made)) {
    if (kept.some((k) => sameSide(k, x))) x.chosen = false; else kept.push(x);
  }
  const drafts = {}, bd = base?.drafts || {}, md = mine.drafts || {}, td = theirs.drafts || {};
  for (const k of new Set([...Object.keys(td), ...Object.keys(md)])) {
    const v = md[k] !== undefined && (md[k] !== bd[k] || td[k] === undefined) ? md[k] : td[k];
    if (v !== undefined) drafts[k] = v;
  }
  return { takes: takes.sort((x, z) => x.made - z.made || (x.id < z.id ? -1 : 1)), gone: [...gone], drafts };
}

// What has to move for both sides to have every take. here: the ids with a WAV on this
// computer; there: those with one in Drive. A take deleted but not yet for good isn't sent.
export function transfers(merged, here, there) {
  const live = merged.takes.filter((t) => !t.deleted);
  return {
    down: live.filter((t) => !here.has(t.id) && there.has(t.id)),
    up: live.filter((t) => here.has(t.id) && !there.has(t.id)),
    bin: merged.gone.filter((id) => there.has(id)),
  };
}

export const takesText = (n) => `${n} take${n === 1 ? '' : 's'}`;
const bytes = (takes) => takes.reduce((n, t) => n + (t.size || 0), 0);
export const totalSize = bytes;
export const folderName = (name) => `${name || 'Project'} takes`;

// The button beside the recording's count: its words, or '' for none. st: see takesync.js.
export function buttonText(st) {
  if (st.kind === 'offer') return `Download ${takesText(st.count)} (${sizeText(st.bytes)})`;
  if (st.kind === 'saved') return 'Takes in Drive';
  if (st.kind === 'error') return 'Takes not in Drive';
  if (st.kind !== 'busy') return '';
  if (st.up) return `Sending ${takesText(st.up)} to Drive…`;
  if (st.down) return `Downloading ${takesText(st.down)}…`;
  return 'Checking Drive…';
}
// What the Takes in Google Drive window says: { now, go, remove }. go: its main button, or ''.
// remove: whether they can be deleted from Drive: only once this computer has them all, so it
// never deletes the only copy.
// here: { count, bytes } of the takes on this computer. inDrive: the project is in Drive.
export function windowText(st, { here = { count: 0, bytes: 0 }, inDrive = true } = {}) {
  const size = here.count ? `${takesText(here.count)}, ${sizeText(here.bytes)}` : '';
  switch (st.kind) {
    case 'offer': return { now: `${takesText(st.count)}, ${sizeText(st.bytes)}, ${st.count === 1 ? 'is' : 'are'} in your Google Drive, and not on this computer.`, go: `Download ${takesText(st.count)}`, remove: false };
    case 'saved': return { now: size ? `${size}, in your Google Drive.` : 'New takes go to your Google Drive.', go: '', remove: true };
    case 'busy': return { now: st.up ? `Sending ${takesText(st.up)}. Keep Scribecue open until it’s done.` : st.down ? `Downloading ${takesText(st.down)}. Keep Scribecue open until it’s done.` : 'Checking your Google Drive…', go: '', remove: false };
    case 'error': return { now: `Not every take is in your Google Drive: ${st.text}. They’re safe on this computer.`, go: 'Try again', remove: false };
    default: return inDrive
      ? { now: size ? `On this computer only: ${size}.` : 'No takes yet. They’ll go to your Google Drive as you record them.', go: 'Keep takes in Google Drive', remove: false }
      : { now: 'Save the project to Google Drive first: pick Write, then File, Save to Google Drive.', go: '', remove: false };
  }
}
