// Recording narration: the recording file the narrator opens, the slot each line is read
// in, and how takes are judged. Plain functions, so they can be tested without a browser.
// The guide is Guides/RECORDING.md.

import { extendedTimeline } from './extended.js';
import { isDriveId, isKey, cleanName } from './sharedvideo.js';
import { cleanZones, zoneLimits, zoneAt, inZone } from './nogo.js';

// Letters only: Chrome's file picker refuses an extension with a hyphen in it.
export const RECORDING_EXT = '.scribecuerec';
// Earlier builds saved .scribecue-rec, which still opens.
export const isRecordingFile = (name) => /\.scribecue-?rec$/i.test(name);
export const RECORDING_FORMAT = 1;
export const GRACE = 0.5; // seconds a take may run past its block, never into the next one
// The grace a writer can pick for a recording file. Files without one get GRACE.
export const GRACES = [0, 0.25, 0.5, 1, 2];
export const readGrace = (v) => (GRACES.includes(v) ? v : GRACE);
export const RATE = 48000;

const num = (v) => typeof v === 'number' && Number.isFinite(v);

const hash = (text) => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

// The script's fingerprint: its lines' text and timings. It catches a recording file
// edited by hand, though not someone set on hiding it, since the sum is no secret.
export const scriptPrint = (blocks) => hash(JSON.stringify(blocks.map((b) => [b.start, b.end, b.text, ...(b.extended ? [1] : [])]))) + '-' + blocks.length;

// A project's recordings: every version of its recording file shares the project's id, so
// takes carry over from one to the next. 16 letters and digits.
const PROJECT_ID = /^[a-z0-9]{16}$/;
export const newProjectId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => (b % 36).toString(36)).join('');
// The next recording file's project id, version and the lines sent before it. last: the
// project's recording ({ id, version, sent }) or null. fresh: start a new recording file at
// version 1, whose takes don't mix with the old one's. Only renumbering would let old takes
// count as pickups already recorded, and give two different files the same version.
// What the writer types to start a new recording file: exactly this, in capitals, so it can't
// be clicked or keyed through by habit.
export const START_OVER = 'START OVER';
export const typedStartOver = (text) => String(text ?? '').trim() === START_OVER;
export function nextRecording(last, fresh = false) {
  if (!last?.id || fresh) return { id: newProjectId(), version: 1, sent: null };
  return { id: last.id, version: (last.version || 0) + 1, sent: last.sent || null };
}
// Recording your own script: a writer who narrates their own project records it in Record
// mode straight from the project, with no recording file. The project keeps
// own: { id, version, sent, before, start?, grace? }, apart from its recording files for other
// narrators, so their versions and pickups never move. sent: the lines last recorded against;
// before: the lines of the version before that, which pickups are asked against. start and
// grace: the programme's start timecode in seconds, and the grace, asked for the first time.
// The version moves on only when the script changed, so going in and out of Record mode keeps
// the pickups.
const lineOf = ({ start, end, text, uid }) => ({ start, end, text, ...(uid ? { uid } : {}) });
const sameLines = (a, z) => a.length === z.length
  && a.every((x, i) => x.start === z[i].start && x.end === z[i].end && x.text === z[i].text && (x.uid || '') === (z[i].uid || ''));
export function nextOwn(own, blocks) {
  const lines = blocks.filter((b) => b.text.trim()).map(lineOf);
  if (!own?.id) return { id: newProjectId(), version: 1, sent: lines, before: null };
  if (sameLines(lines, own.sent || [])) return own;
  return { ...own, version: (own.version || 0) + 1, sent: lines, before: own.sent?.length ? own.sent : null };
}
// Where a recording's takes are kept: under its project, or for a recording file from before
// projects, under its script (recordingId). Shaped like the latter, so a store takes both.
// How to carry on on another computer with the takes in a folder, step by step. name: the
// folder's; own: a writer recording their own script; inDrive: their project is in Google
// Drive, which it opens from, and saves to once they leave Record; unsaved: it has changes
// not saved yet; driveVideo: a narrator's video came through Drive, kept in the browser, so
// it's downloaded again rather than copied, or a writer's is in their own Drive; takesInDrive:
// a writer's takes are there too, so there's no folder to copy.
export function movingSteps({ name, own = false, inDrive = false, unsaved = false, driveVideo = false, takesInDrive = false }) {
  const ask = 'When asked where to keep the takes, choose the copied folder.';
  if (own && inDrive && takesInDrive) return [...(unsaved ? ['Pick Write, so the project saves to Google Drive.'] : []),
    ...(driveVideo ? ['Open the project from Google Drive there, click Download the video, and pick Record.']
      : ['Copy the video.', 'Open the project from Google Drive there, and pick Record.']),
    'Choose where to keep the takes, then click Download takes, under the video.'];
  if (own && inDrive) return [...(unsaved ? ['Pick Write, so the project saves to Google Drive.'] : []),
    ...(driveVideo ? [`Copy the ${name} folder.`, 'Open the project from Google Drive there, click Download the video, and pick Record.']
      : [`Copy the video and the ${name} folder.`, 'Open the project from Google Drive there, and pick Record.']), ask];
  if (own) return [...(unsaved ? ['Pick Write and save the project.'] : []),
    `Copy the project file, the video and the ${name} folder.`, 'Open the project there, and pick Record.', ask];
  if (driveVideo) return [`Copy the recording file and the ${name} folder.`, 'Open the recording file there.', ask, 'Click Download the video.'];
  return [`Copy the recording file, the video and the ${name} folder.`, 'Open the recording file there.', ask];
}

export const takesKey = (file) => (file.project ? `${file.project}-0` : recordingId(file));

const words = (text) => text.replace(/\s+/g, ' ').trim();

// Which lines need picking up: those marked in Write mode (block.pickup: { note }, the note
// maybe empty), and, when an earlier version was sent, those that are new or reworded since.
// sent: [{ start, end, text, uid? }] as last sent, or null. Returns, for each block, null or
// { note?, was?, added? }: was is the wording it replaces; added, a line with none.
export function pickupsFor(blocks, sent) {
  const was = new Set((sent || []).map((x) => words(x.text)));
  return blocks.map((b) => {
    const p = {};
    if (b.pickup) p.note = String(b.pickup.note || '').trim().slice(0, 500);
    if (was.size && !was.has(words(b.text))) {
      const old = replaced(b, sent);
      if (!old) p.added = true; else if (!fixed(b)) p.was = old.text;
    }
    return Object.keys(p).length ? p : null;
  });
}
// The sent line a changed block replaces, or null for a block added since. Sent with ids, it's
// the block's own line; sent without (before 0.150), the line it overlaps most.
function replaced(b, sent) {
  if (sent.some((x) => x.uid)) return (b.uid && sent.find((x) => x.uid === b.uid)) || null;
  let best = null, most = 0;
  for (const x of sent) { const o = Math.min(x.end, b.end) - Math.max(x.start, b.start); if (o > most) { most = o; best = x; } }
  return best;
}

// A script fix: a reworded block whose takes still fit as recorded, such as a name spelt
// wrong but said right. block.fix: { from, to }, from the wordings it replaces (the latest
// first) and to the wording it was marked on. It holds while the text is still that wording,
// so a block reworded again is asked for again. The recording file carries from as the
// block's `fixed`, so the narrator's takes of those wordings stay with it (see relink).
const FIX_KEEP = 5;
export const fixed = (b) => !!b?.fix && words(b.fix.to) === words(b.text || '');
// The fix to mark on a reworded block, or null for one that isn't (or is new since).
export function scriptFix(block, sent) {
  if (!['reworded', 'fixed'].includes(askedAnyway(block, sent))) return null;
  const old = replaced(block, sent);
  if (!old) return null;
  const from = [...new Set([old.text, ...(block.fix?.from || [])].filter((t) => words(t) !== words(block.text)))].slice(0, FIX_KEEP);
  return { from, to: block.text };
}
const cleanWordings = (a) => (Array.isArray(a) ? [...new Set(a.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.slice(0, 2000)))].slice(0, FIX_KEEP) : []);
export function cleanFix(f) {
  if (!f || typeof f !== 'object' || typeof f.to !== 'string') return null;
  const from = cleanWordings(f.from);
  return from.length ? { from, to: f.to.slice(0, 5000) } : null;
}

// Whether the next recording file asks for a block anyway, without its Pickup mark: 'reworded'
// or 'added' since the version sent last (as pickupsFor finds), 'fixed' for a reworded block
// marked as a script fix, which isn't asked for, or null. For Write mode to say so.
const sentWords = new WeakMap(); // sent → the set of its wording, made once
export function askedAnyway(block, sent) {
  if (!block.text.trim() || !sent?.length) return null;
  if (!sentWords.has(sent)) sentWords.set(sent, new Set(sent.map((x) => words(x.text))));
  if (sentWords.get(sent).has(words(block.text))) return null; // the same wording: the usual case
  return !replaced(block, sent) ? 'added' : fixed(block) ? 'fixed' : 'reworded';
}

// Sent through the writer's Google Drive (docs/development/recording-drive.md), a recording
// file says where its latest version is, `drive`, and the video sent with it, `video`: maybe
// a smaller copy of the writer's, which `media` describes. Each is null unless whole.
export function readDrive(d) {
  return d && typeof d === 'object' && isDriveId(d.id) && isKey(d.key) ? { id: d.id, key: d.key } : null;
}
export function readSentVideo(v) {
  if (!readDrive(v) || typeof v.name !== 'string' || !v.name.trim()) return null;
  if (!Number.isSafeInteger(v.size) || v.size <= 0) return null;
  return { id: v.id, key: v.key, name: cleanName(v.name), size: v.size, duration: num(v.duration) && v.duration > 0 ? v.duration : null };
}

// The recording file: a locked script, the video it belongs to, and where the programme
// starts. start is in seconds. project and version: see newProjectId; sent: the lines of
// the version before, for pickupsFor. zones: the no-go zones, where takes can't go.
// own: the writer recording their own script (see nextOwn), never saved as a file, but kept in
// its session, so a session package of it opens as the writer's rather than a narrator's.
export function toRecordingFile({ blocks, media = null, start = 0, fps = 25, grace = GRACE, app = '', project = null, version = 0, sent = null, drive = null, video = null, zones = [], own = false }) {
  const kept = blocks.filter((b) => b.text.trim()), picks = pickupsFor(kept, sent);
  const where = readDrive(drive), copy = readSentVideo(video);
  const lines = kept.map(({ start: s, end, text, voice, speed, notes, extended, fix }, i) => ({
    start: s, end, text,
    ...(fixed({ text, fix }) && cleanFix(fix) ? { fixed: cleanFix(fix).from } : {}),
    ...(extended === true ? { extended: true } : {}),
    ...(typeof notes === 'string' && notes.trim() ? { notes: notes.slice(0, 2000) } : {}),
    ...(voice ? { voice } : {}),
    ...(speed ? { speed } : {}),
    ...(picks[i] ? { pickup: picks[i] } : {}),
  }));
  return {
    scribecueRecording: RECORDING_FORMAT,
    app,
    saved: new Date().toISOString(),
    ...(project ? { project, version } : {}),
    ...(own ? { own: true } : {}),
    media: media && media.name ? { name: media.name, size: media.size ?? null, duration: num(media.duration) ? media.duration : null } : null,
    start: Math.max(0, start),
    fps,
    grace: readGrace(grace),
    ...(where ? { drive: where } : {}),
    ...(copy ? { video: copy } : {}),
    ...(zones.length ? { zones: cleanZones(zones).map(({ start: a, end, label }) => ({ start: a, end, ...(label ? { label } : {}) })) } : {}),
    print: scriptPrint(lines),
    blocks: lines,
  };
}

// Reads a parsed recording file. Throws an Error in words for the narrator. `edited` is
// true when its script no longer matches the fingerprint it was saved with.
export function fromRecordingFile(json) {
  if (!json || typeof json !== 'object' || !('scribecueRecording' in json)) throw new Error('this isn’t a Scribecue recording file');
  if (!num(json.scribecueRecording) || json.scribecueRecording > RECORDING_FORMAT) {
    throw new Error('it was made by a newer version of Scribecue. Update Scribecue to open it');
  }
  if (!Array.isArray(json.blocks)) throw new Error('it has no blocks');
  const blocks = json.blocks
    .filter((b) => b && num(b.start) && num(b.end) && typeof b.text === 'string')
    .map((b) => ({
      start: Math.max(0, b.start), end: Math.max(b.start, b.end), text: b.text,
      ...(cleanWordings(b.fixed).length ? { fixed: cleanWordings(b.fixed) } : {}),
      ...(b.extended === true ? { extended: true } : {}),
      ...(typeof b.notes === 'string' && b.notes.trim() ? { notes: b.notes.slice(0, 2000) } : {}),
      ...(typeof b.voice === 'string' && b.voice ? { voice: b.voice.slice(0, 300) } : {}),
      ...(num(b.speed) ? { speed: b.speed } : {}),
      ...(readPickup(b.pickup) ? { pickup: readPickup(b.pickup) } : {}),
    }))
    .sort((a, z) => a.start - z.start);
  const m = json.media;
  const project = typeof json.project === 'string' && PROJECT_ID.test(json.project) ? json.project : null;
  const drive = readDrive(json.drive), video = readSentVideo(json.video), zones = cleanZones(json.zones);
  return {
    blocks,
    ...(project ? { project, version: Number.isInteger(json.version) && json.version > 0 ? json.version : 1 } : {}),
    ...(json.own === true && project ? { own: true } : {}),
    media: m && typeof m.name === 'string' ? { name: m.name, size: num(m.size) ? m.size : null, duration: num(m.duration) ? m.duration : null } : null,
    start: num(json.start) ? Math.max(0, json.start) : 0,
    fps: num(json.fps) && json.fps > 0 ? json.fps : 25,
    grace: readGrace(json.grace),
    edited: typeof json.print === 'string' && json.print !== scriptPrint(blocks),
    ...(drive ? { drive } : {}),
    ...(video ? { video } : {}),
    ...(zones.length ? { zones } : {}),
  };
}

// The recording file again, from what fromRecordingFile read. For a recording opened before
// Scribecue kept the file itself, so its session has one. Pickups are kept as they were.
export function asRecordingFile(r, app = '') {
  const blocks = r.blocks.map((b) => ({ ...b }));
  return { ...toRecordingFile({ ...r, blocks: [], app }), print: scriptPrint(blocks), blocks };
}

function readPickup(p) {
  if (!p || typeof p !== 'object') return null;
  const out = {
    ...(typeof p.note === 'string' ? { note: p.note.slice(0, 500) } : {}),
    ...(typeof p.was === 'string' ? { was: p.was.slice(0, 2000) } : {}),
    ...(p.added === true ? { added: true } : {}),
  };
  return Object.keys(out).length ? out : null;
}

// What goes into the narration WAV so the script it was recorded against can be checked,
// with the pickups asked for and their notes. only: a WAV of the pickups alone; picked: the
// numbers of the blocks whose pickups are in it.
// alts: for each block, the wording of its alt in the package, or null; altOnly: the WAV of
// the alts alone.
// pauses: where the video stops for extended blocks, on the WAV's timeline: [{ at, secs }]
// in the programme's time.
export const narrationNote = ({ blocks, edited = false, project = null, version = 0, only = false, picked = [], alts = [], altOnly = false, pauses = [] }) => ({
  scribecueNarration: 1, print: scriptPrint(blocks), edited: !!edited,
  ...(project ? { project, version } : {}),
  ...(only ? { only: true } : {}),
  ...(altOnly ? { altOnly: true } : {}),
  ...(picked.length ? { picked } : {}),
  ...(pauses.length ? { pauses } : {}),
  blocks: blocks.map(({ start, end, text, pickup, extended }, i) => ({ start, end, text, ...(extended ? { extended: true } : {}), ...(pickup ? { pickup } : {}), ...(typeof alts[i] === 'string' ? { alt: alts[i] } : {}) })),
});

// Whether a take is of a block's alt: the narrator's own wording, kept as alt. A block has
// one alt, with takes of its own and one of them chosen, beside the original's.
export const isAlt = (t) => typeof t?.alt === 'string';

// A block's marker in the narration WAV, which the mixer's software shows on its timeline.
// A pickup says so, with its note. b: a block; n: its number.
// alt: the wording of the block's alt, for its marker in the alts WAV.
export function markerLabel(b, n, alt = null) {
  if (alt != null) return `${n} ALT | ${alt.replace(/\s+/g, ' ').slice(0, 40)}`.slice(0, 200);
  const p = b.pickup, why = p ? p.note || (p.added ? 'new line' : p.was != null ? 'reworded' : '') : '';
  return `${n}${p ? ` PICKUP${why ? `: ${why}` : ''} |` : ''} ${b.text.replace(/\s+/g, ' ').slice(0, 40)}`.slice(0, 200);
}

// Matches takes to the blocks of the script open now, by what was read rather than where:
// each take keeps the line it was read for (line: { start, end, text }). A take moves to the
// block with the same text nearest where its line was, and moves with it in time, or failing
// that to a block whose script fix replaced that text (b.fixed: see scriptFix), taking its new
// wording. A take whose text is gone belongs to no block (block −1), and isn't chosen. Takes kept before
// lines were (from 0.67 and earlier) take theirs from `old`, the script their block numbers
// count in. An alt take whose wording is now a block's text becomes one of that block's
// takes, as when the writer used the alt. Returns the changes: [{ id, block, start, line,
// chosen, alt }], where alt is null once a take isn't an alt any more.
export function relink(takes, blocks, old = null) {
  const out = new Map(), now = [], byText = new Map(), byFix = new Map();
  const add = (map, w, i) => { if (map.has(w)) map.get(w).push(i); else map.set(w, [i]); };
  blocks.forEach((b, i) => { add(byText, words(b.text), i); for (const t of b.fixed || []) add(byFix, words(t), i); });
  for (const t of takes) {
    const line = t.line || (old?.[t.block] && { start: old[t.block].start, end: old[t.block].end, text: old[t.block].text });
    if (!line) continue;
    const nearest = (text) => {
      let k = -1, gap = Infinity;
      const w = words(text);
      for (const i of byText.get(w) || byFix.get(w) || []) if (Math.abs(blocks[i].start - line.start) < gap) { gap = Math.abs(blocks[i].start - line.start); k = i; }
      return k;
    };
    const used = isAlt(t) && words(t.alt) !== words(line.text) ? nearest(t.alt) : -1;
    const k = used >= 0 ? used : nearest(line.text), b = blocks[k], alt = used >= 0 || !isAlt(t) ? null : t.alt;
    const next = b ? { block: k, start: Math.round((t.start + b.start - line.start) * 1e6) / 1e6, line: { start: b.start, end: b.end, text: b.text }, chosen: !!t.chosen, alt }
      : { block: -1, start: t.start, line, chosen: false, alt };
    now.push({ t, next });
    const moved = next.block !== t.block || Math.abs(next.start - t.start) > 1e-9 || next.chosen !== !!t.chosen || !t.line
      || next.line.start !== t.line.start || next.line.end !== t.line.end || next.line.text !== t.line.text || next.alt !== (isAlt(t) ? t.alt : null);
    if (moved) out.set(t.id, { id: t.id, ...next });
  }
  // One chosen take a block, and one of its alt: if two lines became one, or an alt became
  // the line, the latest take stays chosen.
  const kept = new Map();
  for (const { t, next } of now.filter((x) => x.next.chosen).sort((a, z) => z.t.made - a.t.made)) {
    const side = `${next.block}|${next.alt != null}`;
    if (!kept.has(side)) { kept.set(side, t.id); continue; }
    out.set(t.id, { ...(out.get(t.id) || { id: t.id, ...next }), chosen: false });
  }
  return [...out.values()];
}

// Moves take t to the other side of its block: an alt take to the block's own takes, or one
// of those to its alt, read as `wording`. It goes into the export on its new side. If it was
// in the export on its old side, the latest take left there takes its place. Returns
// { change, choose }: t's change, as relink's, and the ids to choose after it, in order.
export function moveSide(takes, t, wording = null) {
  const toAlt = !isAlt(t);
  if (toAlt && typeof wording !== 'string') throw new Error('an alt needs its wording');
  const change = { id: t.id, block: t.block, start: t.start, line: t.line, chosen: false, alt: toAlt ? wording : null };
  const left = takes.filter((x) => x.id !== t.id && x.block === t.block && isAlt(x) !== toAlt).sort((a, z) => a.made - z.made);
  return { change, choose: [...(t.chosen && left.length ? [left.at(-1).id] : []), t.id] };
}

// Every alt take moved to its block's own takes, for a narrator who recorded the script as
// alts by mistake. Each block's alt take in the export goes into the export for the block.
// Returns { changes, choose, blocks, clash }: the changes, as relink's; the ids to choose
// after them; the blocks with alt takes; and those of them with takes of their own already.
export function allToOriginal(takes) {
  const alts = takes.filter((t) => isAlt(t) && t.block >= 0).sort((a, z) => a.made - z.made);
  const blocks = [...new Set(alts.map((t) => t.block))].sort((a, z) => a - z);
  const changes = alts.map((t) => ({ id: t.id, block: t.block, start: t.start, line: t.line, chosen: false, alt: null }));
  const choose = blocks.map((b) => (alts.find((t) => t.block === b && t.chosen) || alts.filter((t) => t.block === b).at(-1)).id);
  const clash = blocks.filter((b) => takes.some((t) => t.block === b && !isAlt(t)));
  return { changes, choose, blocks, clash };
}

// Whether a block's pickup is done: its chosen take was read for this version or later.
export const pickedUp = (take, version) => !!take && (take.ver || 0) >= version;

// The take a pickup is compared with: the block's take from before this version. The one
// in the export while it's still from then, otherwise the latest; failing that, the latest
// take of the old wording (old: the takes shown under the block for a reworded line).
export function originalTake(list, old, version) {
  const before = list.filter((t) => (t.ver || 0) < version);
  return before.find((t) => t.chosen) || before.at(-1) || old.filter((t) => (t.ver || 0) < version).at(-1) || null;
}

// The takes no export uses, for cleaning up: those not chosen for their block or its alt,
// and those of a line that's since been reworded or removed. A pickup's original take
// isn't in the export either, but Compare plays it, so it's listed apart and not chosen
// to start with. version: the recording file's. Returns [{ t, block, n, alt, why, size,
// keep }], in the order of the script: block is −1 for an old wording; n, the take's number
// under its block, as the list shows it; why, 'unused' | 'old' | 'original'.
export function unusedTakes(takes, blocks, version = 0) {
  const live = takes.filter((t) => !t.deleted);
  const under = (i, a) => live.filter((t) => t.block === i && isAlt(t) === a).sort((x, z) => x.made - z.made);
  const old = (i, a) => {
    const b = blocks[i];
    return live.filter((t) => t.block < 0 && isAlt(t) === a && t.line && Math.min(t.line.end, b.end) > Math.max(t.line.start, b.start)).sort((x, z) => x.made - z.made);
  };
  const size = (t) => t.size ?? t.wav?.size ?? 0;
  const out = [], seen = new Set();
  const add = (t, block, n, why) => {
    if (seen.has(t.id)) return;
    seen.add(t.id);
    out.push({ t, block, n, alt: isAlt(t), why, size: size(t), keep: why === 'original' });
  };
  blocks.forEach((b, i) => {
    for (const a of [false, true]) {
      const list = under(i, a);
      const orig = b.pickup && !a ? originalTake(list, old(i, a), version) : null;
      list.forEach((t, k) => { if (!t.chosen) add(t, i, k + 1, t === orig ? 'original' : 'unused'); });
      old(i, a).forEach((t, k) => add(t, i, k + 1, t === orig ? 'original' : 'old'));
    }
  });
  // Old wordings no block overlaps any more: listed last.
  live.filter((t) => t.block < 0).sort((x, z) => (x.line?.start ?? 0) - (z.line?.start ?? 0) || x.made - z.made)
    .forEach((t) => add(t, -1, 0, 'old'));
  return out;
}

// Checks the pickups before a WAV of them alone is exported. Like checkExport, but only for
// blocks with a pickup, and a chosen take from an earlier version doesn't count.
export function checkPickups(blocks, chosen, version, grace = GRACE, zones = []) {
  const fresh = blocks.map((b, i) => (b.pickup && pickedUp(chosen[i], version) ? chosen[i] : null));
  const all = checkExport(blocks, fresh.map((t) => t && placed(t)), grace, zones), mine = (x) => !!blocks[x.block - 1].pickup;
  return {
    stop: all.stop.filter(mine),
    warn: all.warn.filter(mine).map((x) => (x.why === 'has no take' && chosen[x.block - 1] ? { ...x, why: 'isn’t recorded again yet' } : x)),
    takes: fresh,
  };
}

// Checks the alts before a package with them is exported. Like checkExport, but only for
// blocks with an alt chosen, and each said to be the alt. alts: each block's chosen alt take, or null.
export function checkAlts(blocks, alts, grace = GRACE, zones = []) {
  const all = checkExport(blocks, alts.map((t) => t && placed(t)), grace, zones), mine = (x) => !!alts[x.block - 1];
  const alt = (x) => ({ ...x, why: `(alt) ${x.why}` });
  return { stop: all.stop.filter(mine).map(alt), warn: all.warn.filter(mine).map(alt) };
}

// Compares the script a narration was recorded against with the one open now.
// Returns { same, edited, lines: [{ line, why }], more } (line is 1-based, at most `max`).
export function compareScript(note, blocks, max = 20) {
  const ours = blocks.filter((b) => b.text.trim()), theirs = note.blocks || [];
  const near = (a, z) => Math.abs(a - z) < 0.0005;
  const all = [];
  for (let i = 0; i < Math.max(ours.length, theirs.length); i++) {
    const a = theirs[i], b = ours[i], line = i + 1;
    if (!a) all.push({ line, why: 'isn’t in the narration' });
    else if (!b) all.push({ line, why: 'is in the narration, but not in this script' });
    else {
      if (a.text.trim() !== b.text.trim()) all.push({ line, why: 'has different text' });
      if (!near(a.start, b.start) || !near(a.end, b.end)) all.push({ line, why: 'has different timings' });
      if (!a.extended !== !b.extended) all.push({ line, why: b.extended ? 'is extended here, but wasn’t recorded that way' : 'was recorded as extended, but isn’t now' });
    }
  }
  return { same: !all.length, edited: !!note.edited, lines: all.slice(0, max), more: Math.max(0, all.length - max) };
}

// Whether the narrator's video is the one the script was timed to: same name, and a
// length within a frame or two. (Size is not checked; a re-encode keeps the picture.)
// sent: the copy sent through Drive, maybe smaller (readSentVideo), which matches too.
export function sameVideo(saved, file, sent = null) {
  if (!saved) return true;
  const like = (v) => v.name === file.name && (!num(v.duration) || !num(file.duration) || Math.abs(v.duration - file.duration) < 0.1);
  return like(saved) || (!!sent && like(sent));
}

// Where each line may be recorded: from its block's start to its end, plus any grace,
// but never past the next block's start. An extended block is read with the video stopped,
// so its slot has no end: mark is where its marker ends. Returns [{ start, end, hold?, mark?,
// from?, stop? }] in block order.
// No-go zones: a slot ends where the next zone starts, at stop, and a take can't start before
// the zone before it ends, at from. A zone the block itself overlaps, from before the zone
// was made, doesn't count: a take in it is marked instead (see overrun).
export function slots(blocks, grace = GRACE, zones = []) {
  return blocks.map((b, i) => {
    const { lo, hi } = zoneLimits(zones, b.start, b.end);
    const near = { ...(lo > -Infinity ? { from: lo } : {}), ...(hi < Infinity && !b.extended ? { stop: hi } : {}) };
    if (b.extended) return { start: b.start, end: Infinity, hold: true, mark: b.end, ...near };
    const next = blocks[i + 1];
    const end = Math.min(b.end + grace, next ? Math.max(next.start, b.end) : Infinity, near.stop ?? Infinity);
    return { start: b.start, end, ...near };
  });
}

// How early block i's take may start: where the slot before it ends, or the no-go zone before
// it. A take of an extended block doesn't use up the programme, so the next block can start
// right after its start.
export const prevEnd = (sl, i) => Math.max(!i ? 0 : sl[i - 1].hold ? sl[i - 1].start : sl[i - 1].end, sl[i]?.from ?? 0);

// Loudest sample, in dBFS (−Infinity for silence). samples: Float32Array in −1…1.
export function peakDb(samples) {
  let p = 0;
  for (let i = 0; i < samples.length; i++) { const v = Math.abs(samples[i]); if (v > p) p = v; }
  return p ? 20 * Math.log10(p) : -Infinity;
}

// A peak for people to read, with a real minus sign.
export const dbText = (db) => (Number.isFinite(db) ? db.toFixed(1).replace('-', '−') : '−∞') + ' dBFS';

// The pocket a take's peak should land in, in dBFS. Quieter is fine for a softer
// delivery; above it is too loud.
export const POCKET = [-12, -6];
// Judges a take by its peak. 'good' is in the pocket; 'note' is below it, which is fine;
// 'quiet' (below −16) is worth a look; 'loud' (above −6) stops the export.
export function judgePeak(db) {
  if (db > POCKET[1]) return 'loud';
  if (db >= POCKET[0]) return 'good';
  if (db < -16) return 'quiet';
  return 'note';
}

// A take that runs past its slot is marked in red. take: { start, duration }, slot as above.
export const runsOver = (take, slot) => (take.start ?? slot.start) + take.duration > slot.end + 1e-6;

// What's wrong with where a take is: 'zone' if any of it is in a no-go zone, which stops the
// export; 'slot' if it runs past its slot, which only warns; or null. An extended block's take
// is read with the video stopped, so only where it starts counts.
export function overrun(take, slot, zones = []) {
  const a = take.start ?? slot.start;
  if (zones.length && (slot.hold ? zoneAt(zones, a) : inZone(zones, a, a + take.duration))) return 'zone';
  return runsOver(take, slot) ? 'slot' : null;
}
export const OVERRUN = { zone: 'runs into a no-go zone', slot: 'runs past its slot' };

// Editing a take. The narrator can split it into parts, at points in the recording, then
// move each part (`shift`, in seconds, later if positive) and trim `head` and `tail` seconds
// off its ends. The audio itself is never changed, so Reset brings it all back.
// edit: { splits: [seconds into the recording], parts: [{ shift, head, tail, cut? }] }, with
// one part more than splits. A part with `cut` set is deleted: not heard or exported. Takes saved before splitting existed have { shift, head, tail }.
// As in REAPER, a part is a window onto the whole recording: a negative head or tail
// reaches past its split points, so trimming an end back out brings back what a split, a
// trim or a deleted part took away.
export const EDIT_MIN = 0.1; // seconds of sound a part keeps, at least
const NO_EDIT = { shift: 0, head: 0, tail: 0 };
export function fullEdit(t) {
  const e = t.edit || {};
  const splits = Array.isArray(e.splits) ? e.splits : [];
  const parts = Array.isArray(e.parts) ? e.parts : [e];
  return { splits, parts: [...splits, 0].map((_, k) => ({ ...NO_EDIT, ...parts[k] })) };
}
const bounds = (t, splits) => [0, ...splits, t.duration];

// The parts of a take as heard and exported, in time order: { ...t, start, duration, head,
// part, key, fadeIn, fadeOut }, where head is how far into the recording the part's sound
// begins. A trim or split can cut into a word, and the jump to silence clicks, so each end
// fades over EDGE_FADE seconds (fadeIn, fadeOut). Where a part carries straight on from the
// one before, in the recording and in time, as after a split nobody moved, there's no fade.
export const EDGE_FADE = 0.005;
export function pieces(t) {
  const { splits, parts } = fullEdit(t), b = bounds(t, splits);
  const ps = parts.flatMap((p, k) => {
    if (p.cut) return [];
    const head = b[k] + p.head;
    return [{ ...t, start: t.start + head + p.shift, duration: Math.max(0, b[k + 1] - p.tail - head), head, part: k, key: `${t.id}:${k}` }];
  });
  const joins = (a, z) => !!a && !!z && Math.abs(a.head + a.duration - z.head) < 5e-4 && Math.abs(a.start + a.duration - z.start) < 5e-4;
  return ps.map((p, i) => {
    const f = Math.min(EDGE_FADE, p.duration / 2);
    return { ...p, fadeIn: joins(ps[i - 1], p) ? 0 : f, fadeOut: joins(p, ps[i + 1]) ? 0 : f };
  });
}

// While recording block `block`, the parts of other blocks' takes heard: those starting
// before the recording does at `t0`, so the lead-in has the narration around it.
export const leadInParts = (list, block, t0) => list.filter((p) => p.block !== block && p.start < t0);

// Where each part of a take ends, in video seconds, in order.
export const partEnds = (t) => pieces(t).map((p) => p.start + p.duration);
// The first end after `now`, or with dir −1 the last before it, going round at either end:
// the playhead steps through a take's part ends, to punch in from one.
export function stepEnd(ends, now, dir = 1, eps = 0.02) {
  if (!ends.length) return null;
  if (dir > 0) return ends.find((e) => e > now + eps) ?? ends[0];
  return ends.findLast((e) => e < now - eps) ?? ends[ends.length - 1];
}

// The whole take as edited, from its first sound to its last: { ...t, start, duration }.
export function placed(t) {
  const ps = pieces(t), a = ps[0], z = ps[ps.length - 1];
  return { ...t, start: a.start, duration: z.start + z.duration - a.start };
}

// An edit kept within bounds: each part keeps some sound from inside the recording, none
// starts before 0 or before the previous block's slot ends, and none overlaps the part
// before it. An end reaching past its split point stops at the part beside it; otherwise a
// later part is pushed along. Rounded to the millisecond.
export function clampEdit(t, edit, prevEnd = 0) {
  const ms = (v) => Math.round(v * 1000) / 1000;
  const { splits, parts } = fullEdit({ ...t, edit }), b = bounds(t, splits);
  // Where each part's sound begins and ends in the recording, before parts are kept apart.
  const win = parts.map((p, k) => {
    const a = Math.max(0, Math.min(b[k] + p.head, t.duration - EDIT_MIN));
    return [a, Math.max(a + EDIT_MIN, Math.min(b[k + 1] - p.tail, t.duration))];
  });
  let floor = Math.max(0, prevEnd);
  return {
    splits: splits.map(ms),
    parts: parts.map((p, k) => {
      let [a, z] = win[k], shift = ms(p.shift);
      const done = () => ({ shift, head: ms(a - b[k]), tail: ms(b[k + 1] - z) });
      if (p.cut) return { ...done(), cut: true }; // deleted: nothing to keep clear of
      const off = t.start + shift; // where the recording's 0 is on the video
      if (off + a < floor - 1e-9) {
        if (a < b[k]) a = Math.min(Math.max(a, floor - off), b[k], z - EDIT_MIN);
        if (off + a < floor - 1e-9) shift = ms(shift + floor - off - a);
      }
      const j = parts.findIndex((q, n) => n > k && !q.cut);
      if (z > b[k + 1] && j >= 0) {
        const next = parts[j].shift + win[j][0] - shift; // the next part's start, in this part's terms
        if (z > next) z = Math.max(next, Math.min(z, b[k + 1]), a + EDIT_MIN);
      }
      floor = t.start + shift + z;
      return done();
    }),
  };
}

// Deletes part k, unless it's the only one left: the new edit, or null.
export function cutPart(t, k) {
  const { splits, parts } = fullEdit(t);
  if (!parts[k] || parts[k].cut || parts.filter((p) => !p.cut).length < 2) return null;
  return { splits, parts: parts.map((p, j) => (j === k ? { ...p, cut: true } : p)) };
}

// Splits the take at `time` on the video, inside one of its parts: the new edit, or null if
// `time` isn't far enough inside one.
export function splitAt(t, time) {
  const { splits, parts } = fullEdit(t);
  const p = pieces(t).find((x) => time > x.start + EDIT_MIN && time < x.start + x.duration - EDIT_MIN);
  if (!p) return null;
  const at = Math.round((p.head + time - p.start) * 1000) / 1000, k = p.part, old = parts[k], b = bounds(t, splits);
  // The split point stays between its neighbours, so a split where the part reaches past
  // them is kept by the halves' head and tail instead.
  const s = Math.min(Math.max(at, b[k]), b[k + 1]), ms = (v) => Math.round(v * 1000) / 1000;
  return {
    splits: [...splits.slice(0, k), s, ...splits.slice(k)],
    parts: [...parts.slice(0, k), { ...old, tail: ms(s - at) }, { ...old, head: ms(at - s) }, ...parts.slice(k + 1)],
  };
}

// Where the sound begins and ends in a stretch of recording: { head, tail } to trim, in
// seconds, keeping `pad` of quiet at each end. pcm: Float32Array.
// Quiet is below `floorDb`, or a little above the room's own noise if that's louder. A short
// sound on its own at either end, such as the click of the key that stopped the recording,
// is left out: words closer together than `gap` count as one stretch of speech, and a
// stretch shorter than `blip` at an end is trimmed off, unless it's all there is.
export function silenceEnds(pcm, rate = RATE, { floorDb = -45, pad = 0.05, gap = 0.25, blip = 0.12 } = {}) {
  const W = Math.max(1, Math.round(rate / 100)), n = Math.ceil(pcm.length / W); // 10 ms windows
  const lv = new Float32Array(n);
  for (let w = 0; w < n; w++) {
    let m = 0;
    for (let i = w * W, e = Math.min(pcm.length, i + W); i < e; i++) { const v = Math.abs(pcm[i]); if (v > m) m = v; }
    lv[w] = m;
  }
  // The room: the quietest tenth of the windows. Quiet is 12 dB above it, but never closer
  // than 24 dB below the loudest moment, so a take with little pause in it isn't cut into.
  const sorted = Float32Array.from(lv).sort(), room = sorted[Math.floor(n * 0.1)] || 0, top = sorted[n - 1] || 0;
  const floor = Math.max(10 ** (floorDb / 20), Math.min(room * 4, top * 10 ** (-24 / 20)));
  // Stretches of sound, in windows, joined across short pauses.
  const runs = [];
  for (let w = 0; w < n; w++) {
    if (lv[w] < floor) continue;
    const last = runs[runs.length - 1];
    if (last && (w - last.z - 1) * W < gap * rate) { last.z = w; last.loud++; } else runs.push({ a: w, z: w, loud: 1 });
  }
  if (!runs.length) return { head: 0, tail: 0 }; // all quiet: leave it for the narrator
  const short = (r) => r.loud * W < blip * rate;
  let first = 0, end = runs.length - 1;
  while (first < end && short(runs[first])) first++;
  while (end > first && short(runs[end])) end--;
  // The exact samples, inside the first and last windows with sound.
  let a = runs[first].a * W, z = Math.min(pcm.length, runs[end].z * W + W) - 1;
  while (Math.abs(pcm[a]) < floor) a++;
  while (Math.abs(pcm[z]) < floor) z--;
  const p = Math.round(pad * rate);
  return { head: Math.max(0, a - p) / rate, tail: Math.max(0, pcm.length - 1 - z - p) / rate };
}

// Trim silence: the quiet cut off both ends of every part, looking at its stretch between
// split points and anything it reaches past them. pcm: the whole recording.
export function trimSilence(t, pcm, rate = RATE) {
  const { splits, parts } = fullEdit(t), b = bounds(t, splits);
  return { splits, parts: parts.map((p, k) => {
    const a = b[k] + Math.min(0, p.head), z = b[k + 1] - Math.min(0, p.tail);
    const s = silenceEnds(pcm.subarray(Math.round(a * rate), Math.round(z * rate)), rate);
    return { ...p, head: a + s.head - b[k], tail: b[k + 1] - (z - s.tail) };
  }) };
}

// Trimmed to end where its slot does, and moved to the slot's start first if it begins too
// late. Only the last part is trimmed.
export function fitSlot(t, slot, prevEnd = 0) {
  const e = fullEdit(t), p = placed(t);
  if (p.start > slot.end - EDIT_MIN) e.parts = e.parts.map((x) => ({ ...x, shift: x.shift + slot.start - p.start }));
  const q = placed({ ...t, edit: e }), last = e.parts.filter((x) => !x.cut).pop();
  // Rounded up to the millisecond, so rounding the edit can't leave it a hair over.
  if (q.start + q.duration > slot.end) last.tail += Math.ceil((q.start + q.duration - slot.end) * 1000 - 1e-6) / 1000;
  return clampEdit(t, e, prevEnd);
}

// Moved so its sound starts where the block does, parts and all.
export function startAtBlock(t, slot, prevEnd = 0) {
  const e = fullEdit(t), d = slot.start - placed(t).start;
  return clampEdit(t, { splits: e.splits, parts: e.parts.map((x) => ({ ...x, shift: x.shift + d })) }, prevEnd);
}

// Trim silence, then Start at block, in one step: what a narrator wants after most takes.
export function trimAndStart(t, pcm, slot, prevEnd = 0, rate = RATE) {
  return startAtBlock({ ...t, edit: trimSilence(t, pcm, rate) }, slot, prevEnd);
}

// Snapping while dragging: the target nearest `v` within `tol`, or `v` if none is.
export function snap(v, targets, tol) {
  let best = v, gap = tol;
  for (const s of targets) if (Number.isFinite(s) && Math.abs(s - v) <= gap) { best = s; gap = Math.abs(s - v); }
  return best;
}

// The clip under the pointer on the take track, at `time` on a timeline of `pps` pixels a
// second: { t, k, mode }, where k is the part and mode what dragging does ('head' and
// 'tail' trim an end, 'shift' moves it), or null. takes: the chosen ones. Ends are 6 px wide,
// reaching just outside the clip, but a narrow clip keeps a middle to grab.
export function clipAt(takes, time, pps) {
  const tol = 6 / pps;
  for (const t of takes) {
    for (const p of pieces(t)) {
      if (time < p.start - tol || time > p.start + p.duration + tol) continue;
      const edge = Math.min(6, p.duration * pps / 3) / pps;
      return { t, k: p.part, mode: time < p.start + edge ? 'head' : time > p.start + p.duration - edge ? 'tail' : 'shift' };
    }
  }
  return null;
}

// The take as edited, in one stretch from its first sound to its last, with silence between
// parts: { start, pcm }. pcm: the whole recording.
export function flatten(t, pcm, rate = RATE) {
  const ps = pieces(t), start = ps[0].start, z = ps[ps.length - 1];
  const out = new Float32Array(Math.round((z.start + z.duration - start) * rate));
  for (const p of ps) {
    const from = Math.round(p.head * rate), at = Math.round((p.start - start) * rate);
    out.set(pcm.subarray(from, from + Math.min(Math.round(p.duration * rate), out.length - at)), at);
  }
  return { start, pcm: out };
}

// The loudest sample in each of `cols` columns, for drawing a take. pcm: Float32Array.
export function wavePeaks(pcm, cols) {
  const out = new Float32Array(cols), per = pcm.length / cols;
  for (let c = 0; c < cols; c++) {
    let m = 0;
    for (let i = Math.floor(c * per), end = Math.min(pcm.length, Math.floor((c + 1) * per)); i < end; i++) { const v = Math.abs(pcm[i]); if (v > m) m = v; }
    out[c] = m;
  }
  return out;
}

// A take's waveform as it's recorded: the loudest sample in each column of `size` samples,
// added to as its sound arrives, so nothing is read twice. peaks: the full columns so far.
export function peakTrail(size) {
  let peaks = new Float32Array(1024), n = 0, m = 0, left = size;
  return {
    add(pcm) {
      for (let i = 0; i < pcm.length; i++) {
        const v = Math.abs(pcm[i]);
        if (v > m) m = v;
        if (--left) continue;
        if (n === peaks.length) { const p = new Float32Array(n * 2); p.set(peaks); peaks = p; }
        peaks[n++] = m; m = 0; left = size;
      }
    },
    get peaks() { return peaks.subarray(0, n); },
  };
}

// Checks the chosen takes before export. chosen[i] is block i's take
// ({ peak, duration }) or null. Returns { stop, warn }: lists of { block, why }, where
// block is a 1-based number. Any item in stop means the export must not go ahead.
export function checkExport(blocks, chosen, grace = GRACE, zones = []) {
  const sl = slots(blocks, grace, zones), stop = [], warn = [];
  blocks.forEach((b, i) => {
    const t = chosen[i], block = i + 1;
    if (!t) { warn.push({ block, why: 'has no take' }); return; }
    const j = judgePeak(t.peak);
    if (j === 'loud') stop.push({ block, why: `peaks at ${dbText(t.peak)}, above −6: retake it quieter` });
    else if (j === 'quiet') warn.push({ block, why: `is very quiet (${dbText(t.peak)}): check it’s meant to be` });
    const over = overrun(t, sl[i], zones);
    if (over === 'zone') stop.push({ block, why: `${OVERRUN.zone}: retake it faster, or trim it if the end is only silence` });
    else if (over) warn.push({ block, why: OVERRUN.slot });
  });
  return { stop, warn };
}

// How a narration's timeline stretches for extended blocks: the video stops for as long as
// each one's chosen take runs, from the block's start. takes[i]: block i's chosen take as
// placed, or null. Gives where each block now starts, how far each moves, how long each
// stops the video, and the pauses.
export function narrationTimeline(blocks, takes) {
  const secs = blocks.map((b, i) => (b.extended && takes[i] ? Math.max(0, takes[i].start + takes[i].duration - b.start) : 0));
  const { starts, pauses, added } = extendedTimeline(blocks.map((b, i) => ({ start: b.start, extended: b.extended, secs: secs[i] })));
  return { starts, moved: starts.map((s, i) => s - blocks[i].start), secs, pauses, added };
}

// The short report to send with the WAV.
export function exportReport({ stop, warn }) {
  const line = (x) => `Block ${x.block} ${x.why}`;
  return [...stop.map((x) => `STOPPED: ${line(x)}`), ...warn.map(line)].join('\n');
}

// Which recording a set of takes belongs to, for files from before projects: the same
// script, starting at the same time.
export const recordingId = ({ blocks, start }) => hash(JSON.stringify([start, blocks.map((b) => [b.start, b.end, b.text])])) + '-' + blocks.length;

// How long recording starts before the block's first moment: a breath of room.
// The lead-in before a take, in seconds: how much video plays first. Any length from
// REC_LEAD_MIN to REC_LEAD_MAX, in tenths; anything else, such as an empty box, gets REC_LEAD.
export const REC_LEAD = 3, REC_LEAD_MIN = 1, REC_LEAD_MAX = 5;
export function recLead(v) {
  const n = Math.round(parseFloat(v) * 10) / 10;
  return Number.isFinite(n) ? Math.min(REC_LEAD_MAX, Math.max(REC_LEAD_MIN, n)) : REC_LEAD;
}

export const PREROLL = 0.2;

// The heads-up over the video while a take's lead-in plays: the block counted down to in
// the top right, and its text faded in the meantime, unless another block is showing.
// t: the playhead; at: where the reading starts (the block, or the join for a punch-in);
// block: its index; active: the index of the block showing at t, or -1. null once at is reached.
export function headsUp(t, { block, at, active = -1 }) {
  if (!(t < at)) return null;
  const count = Math.max(1, Math.ceil(at - t - 1e-6));
  return { label: `Block ${block + 1} · ${count}`, early: active < 0 };
}

// Sound cues for a take, as video times, so the narrator needn't watch the screen: a pip on
// each of the last CUE_COUNT seconds before reading starts (at), as far as the video plays
// first (from); a warning CUE_WARN before the slot ends, when there's time to read before
// it; and the end of the slot. An extended block's slot has no end: only the count-in.
export const CUE_COUNT = 3, CUE_WARN = 1;
export function cueTimes(slot, { at = slot.start, from = -Infinity } = {}) {
  const out = [];
  for (let k = CUE_COUNT; k >= 1; k--) if (at - k >= from - 0.01) out.push({ t: at - k, kind: 'count' });
  if (!slot.hold && Number.isFinite(slot.end) && slot.end > at) {
    if (slot.end - CUE_WARN - at >= 1.5) out.push({ t: slot.end - CUE_WARN, kind: 'warn' });
    out.push({ t: slot.end, kind: 'end' });
  }
  return out;
}

// The cues to play now, as the video reaches now: those within ahead seconds, each with how
// long until it's heard. Cues already passed by more than late are dropped, not played late.
// Marks each cue it hands back, or drops, as done.
export const CUE_AHEAD = 0.3;
export function dueCues(cues, now, { ahead = CUE_AHEAD, late = 0.05 } = {}) {
  const out = [];
  for (const c of cues) {
    if (c.done || c.t - now > ahead) continue;
    c.done = true;
    if (now - c.t <= late) out.push({ kind: c.kind, in: Math.max(0, c.t - now) });
  }
  return out;
}

// The video's sound in Record mode, in dB: as it is (0) down to −30, so the narrator can
// follow the scene. Read from storage: anything else gives the quietest.
export const VIDEO_DB_MIN = -30;
export function videoDb(v) {
  const n = v == null || v === '' ? NaN : Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(VIDEO_DB_MIN, Math.min(0, n)) : VIDEO_DB_MIN;
}
export const videoDbText = (db) => (db ? `${String(db).replace('-', '−')} dB` : '0 dB');

// Where a take sits on the timeline. Capture starts when the picture reaches `t0`; what
// the microphone sent then was said `delay` seconds earlier (the sound reaching the
// narrator, plus the sound reaching Scribecue). The start never goes before the previous
// slot ends, so takes can't overlap: `skip` is how many leading samples to drop for that.
export function placeTake({ t0, delay, prevEnd = 0, rate = RATE }) {
  const first = Math.max(0, t0 - delay);
  const floor = Math.max(0, prevEnd);
  const skip = first < floor ? Math.ceil((floor - first) * rate) : 0;
  return { start: first + skip / rate, skip };
}

// Punching in: the narrator picks up partway through a take. The new take keeps the earlier
// one up to `at` (video seconds) and the new recording from there, with a short crossfade so
// the join doesn't click. A gap after the earlier take, if it stopped short, stays silent.
// base, add: { start, pcm: Float32Array }. Returns { start, pcm }.
export const PUNCH_FADE = 0.01;
export const PUNCH_MIN = 0.3; // seconds of the earlier take to keep, at least
export function punchIn(base, add, at, rate = RATE) {
  const c = Math.round((at - base.start) * rate);
  const a = Math.round((at - add.start) * rate);
  const h = Math.max(0, Math.min(Math.round(PUNCH_FADE / 2 * rate), c, a));
  const tail = Math.max(0, add.pcm.length - (a - h));
  const pcm = new Float32Array(c - h + tail);
  pcm.set(base.pcm.subarray(0, Math.min(c - h, base.pcm.length)));
  for (let k = 0; k < tail; k++) {
    const x = add.pcm[a - h + k] ?? 0;
    if (k < 2 * h) {
      // Linear, so the join is never louder than either take: the same voice in the
      // same room is alike on both sides, and an equal-power fade would lift it by 3 dB.
      const w = (k + 0.5) / (2 * h);
      pcm[c - h + k] = (base.pcm[c - h + k] ?? 0) * (1 - w) + x * w;
    } else pcm[c - h + k] = x;
  }
  return { start: base.start, pcm };
}

// Hearing the chosen takes while the video plays. takes: the chosen ones, in time order
// and not overlapping ({ start, duration }). What plays at `t`, and how far into it:
// { take, from }, or null.
export function takeAt(takes, t) {
  for (const take of takes) {
    if (take.start > t) break;
    if (t < take.start + take.duration) return { take, from: t - take.start };
  }
  return null;
}

// The next take to start after `t`, within `ahead` seconds, or null: it's got ready early,
// so it can start on time.
export const nextTake = (takes, t, ahead) => takes.find((x) => x.start > t && x.start - t <= ahead) || null;

// How far a playing take may drift from the picture before it's put back in step: about
// two frames, which nobody hears, while a jump back would be heard.
export const DRIFT = 0.08;

// Whether the sound output looks like Bluetooth, which delays sound by 150 to 300 ms,
// by its name or the delay the browser reports (seconds).
export const looksBluetooth = (label = '', latency = 0) => /bluetooth|airpods|buds|wireless|\bBT\b/i.test(label) || latency > 0.12;
