// Keeps a recording's takes in the writer's Google Drive as well as on this computer, so they
// come with a project kept there. A take is always saved here first (takestore.js). Then,
// while nothing is being recorded, new takes are sent, and choices, trims and deletions
// follow. Takes from another computer come in the same way. How two copies are brought
// together is in drivetakes.js, and the Drive calls in googledrive.js, passed in here, so
// tests/drivetakes.test.mjs can stand in for Drive.
import { STATE_FILE, mergeTakes, sameCopy, takeText, transfers, totalSize, folderName } from './drivetakes.js';
import { toSession, fromSession, takeFile, takeIdOf } from './session.js';
import { driveRoom, sizeText } from './sharedvideo.js';
import { oneAtATime } from './driveprojects.js';
import { blobCrc } from './zip.js';

const SETTLE = 1500; // after a change, wait this long for more
const RETRY = 60e3;  // after Drive couldn't be reached
const AGAIN = 30e3;  // coming back to the window looks again if it's been longer than this
const EMPTY = { takes: [], gone: [], drafts: {} };
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const failed = (code, message) => Object.assign(new Error(message), { code });
// One sync at a time, so a recording closed and opened again carries on after the last of
// the one before.
const turn = oneAtATime();

// s: the session (openSession). key: where its takes are kept. name: the project's.
// drive: driveTakes in googledrive.js. busy(): recording, or saving a take, so wait.
// show(state): the state changed. changed(): takes came in, or changed, from Drive.
// tell(text): a message. State: { kind }, which is
//  'none': not kept in Drive; 'offer' { count, bytes }: there, and not all of them here yet;
//  'busy' { up?, down? }: how many are still to move; 'saved'; 'error' { code, text }.
export function takeSync({ s, key, name = '', app = '', drive, busy = () => false, show = () => {}, changed = async () => {}, tell = () => {}, settle = SETTLE }) {
  let on = null;      // what's kept in drive.json while on: { on, key, folder, files, index, revision, seen }
  let there = null;   // the takes with a WAV in Drive: id → Drive id
  let state = { kind: 'none' }, closed = false, timer = 0, lookedAt = 0;
  const lost = new Set(); // takes whose WAV has gone from here since: nothing to send
  const set = (st) => { state = st; show(st); };
  const keep = () => s.writeNote(STATE_FILE, on || { on: false });
  const idle = async () => { while (busy()) await sleep(400); };
  const poke = (ms = settle) => { if (!on || closed) return; clearTimeout(timer); timer = setTimeout(() => turn(() => run()), ms); };
  const hereIds = (mine) => new Set(mine.takes.map((t) => t.id));
  // What Drive should list: only takes whose WAV is there.
  const listed = (m) => ({ ...m, takes: m.takes.filter((t) => there.has(t.id)) });
  // Whether Drive has everything here, going by what was last agreed.
  function settled() {
    const mine = s.now(), m = mergeTakes(on.seen, mine, on.seen || EMPTY);
    return !!on.seen && there && sameCopy(listed(m), on.seen) && !transfers(m, hereIds(mine), there).up.some((t) => !lost.has(t.id));
  }

  async function readIndex(index) {
    let got;
    try { got = fromSession(await drive.read(index)); } catch (e) { throw e.code ? e : failed('damaged', 'the list of takes in Drive can’t be read'); }
    if (got.key !== key) throw failed('damaged', 'the takes in Drive are of another recording');
    return got;
  }
  // One round: take in what's new there, then send what's new here. last: the recording has
  // closed, so nothing here may change any more. Returns false if it has to go round again.
  async function round(last) {
    let theirs = EMPTY, revision = '';
    if (on.index) {
      revision = await drive.revision(on.index);
      if (revision === null) throw failed('gone', 'gone');
      if (revision !== on.revision || !on.seen) { if (last) return true; theirs = await readIndex(on.index); there = null; } else theirs = on.seen;
    }
    there ||= new Map([...await drive.list(on.files)].map(([n, id]) => [takeIdOf(n), id]).filter(([id]) => id));
    let mine = s.now(), m = mergeTakes(on.seen, mine, theirs);
    if (!last) {
      const { down } = transfers(m, hereIds(mine), there);
      let left = down.length;
      for (const t of down) {
        set({ kind: 'busy', down: left-- });
        await idle();
        if (closed) return true;
        let wav;
        try { wav = await drive.get(there.get(t.id)); } catch (e) { if (e.code !== 'gone') throw e; there.delete(t.id); continue; }
        if (t.size && wav.size !== t.size || t.crc != null && await blobCrc(wav) !== t.crc) throw failed('damaged', 'a take in Drive didn’t arrive whole');
        await s.putWav(t.id, wav);
      }
      await idle();
      if (closed) return true;
      // Again, as a take may have been recorded or chosen meanwhile.
      mine = s.now(); m = mergeTakes(on.seen, mine, theirs);
      const had = new Map(mine.takes.map((t) => [t.id, t])), got = new Set(down.filter((t) => there.has(t.id)).map((t) => t.id));
      const takes = m.takes.filter((t) => had.has(t.id) || got.has(t.id));
      if (takes.some((t) => !had.has(t.id) || takeText(t) !== takeText(had.get(t.id))) || m.gone.some((id) => had.has(id) ? !had.get(id).deleted : !mine.gone.includes(id))
        || JSON.stringify(Object.entries(m.drafts).sort()) !== JSON.stringify(Object.entries(mine.drafts).sort())) {
        await s.take({ takes, gone: m.gone, drafts: m.drafts });
        if (!closed) await changed();
      }
    }
    const up = transfers(m, hereIds(mine), there).up.filter((t) => !lost.has(t.id));
    let left = up.length;
    for (const t of up) {
      set({ kind: 'busy', up: left-- });
      await idle();
      const wav = await s.wavFile(t.id);
      if (!wav) { lost.add(t.id); continue; }
      there.set(t.id, await drive.send(on.files, takeFile(t.id), wav));
    }
    const next = listed(m);
    if (!on.index || !sameCopy(next, theirs)) {
      if (on.index && await drive.revision(on.index) !== revision) return false; // changed meanwhile: look again
      const { recording } = s.now();
      Object.assign(on, await drive.write(on.folder, on.index, JSON.stringify(toSession({ key, recording, app, ...next }), null, 1)));
    } else on.revision = revision;
    on.seen = { takes: next.takes, gone: next.gone, drafts: next.drafts };
    await keep();
    // Deleted for good: their WAVs go to Drive's bin, once nothing lists them.
    for (const id of transfers(m, new Set(), there).bin) { await drive.bin(there.get(id)); there.delete(id); }
    return settled();
  }
  async function run(last = false) {
    if (!on || (closed && !last)) return;
    clearTimeout(timer);
    lookedAt = Date.now();
    try {
      for (let n = 0; n < 20 && !await round(last) && !(closed && !last); n++);
      if (on) set({ kind: 'saved' });
    } catch (e) {
      if (closed && !last) return; // stopped: there's no one to tell
      there = null;
      if (e.code === 'gone') {
        on = null;
        await keep().catch(() => {});
        set({ kind: 'none' });
        tell('The takes’ folder isn’t in the Google Drive connected here any more. Your takes are still on this computer');
        return;
      }
      const text = e.code === 'offline' ? 'Google Drive couldn’t be reached' : e.message || String(e);
      if (state.kind !== 'error' && e.code !== 'offline') tell(`Couldn’t keep every take in Google Drive: ${text}. They’re safe on this computer`);
      set({ kind: 'error', code: e.code || '', text });
      if (e.code === 'offline' || e.code === 'drive') poke(RETRY);
    }
  }
  // A change here: nothing to do if it only brought in what Drive has already.
  s.onsave = () => {
    if (!on || closed) return;
    // A new take isn't in Drive yet, so it mustn't say so while it waits its turn.
    if (state.kind === 'saved') s.list(key).then((l) => {
      const up = there ? l.filter((t) => !there.has(t.id) && !lost.has(t.id)).length : 0;
      if (up && state.kind === 'saved' && !closed) set({ kind: 'busy', up });
    });
    clearTimeout(timer);
    timer = setTimeout(() => turn(() => { if (on && (state.kind !== 'saved' || !settled())) return run(); }), settle);
  };

  return {
    get state() { return state; },
    get on() { return !!on; },
    // Takes still moving, so closing Scribecue now would leave some behind.
    get pending() { return !!on && state.kind === 'busy'; },
    // Carries on if this session is kept in Drive. Otherwise, if ask, looks whether another
    // computer kept its takes there: they're offered, unless they're all here already.
    look: (ask) => turn(async () => {
      const was = await s.readNote(STATE_FILE);
      if (closed) return;
      if (was?.on && was.key === key) { on = was; set({ kind: 'busy' }); return run(); }
      if (!ask) return;
      try {
        const found = await drive.find(key);
        if (!found?.index || closed) return;
        const { takes } = await readIndex(found.index), mine = s.now(), here = hereIds(mine);
        const more = takes.filter((t) => !t.deleted && !here.has(t.id) && !mine.gone.includes(t.id));
        if (closed) return;
        if (more.length) return set({ kind: 'offer', count: more.length, bytes: totalSize(more) });
        on = { on: true, key, ...found, revision: '', seen: null };
        await keep();
        await run();
      } catch { /* offline, or not connected for projects: nothing to offer */ }
    }),
    // Keeps the takes in Drive from now on, and brings in those already there. Says why it can't.
    start: () => turn(async () => {
      if (closed) return;
      if (on) return run();
      const was = state;
      set({ kind: 'busy' });
      try {
        const need = totalSize(s.now().takes), { ok, free } = driveRoom(need, await drive.space().catch(() => null));
        if (!ok) throw failed('full', `they need ${sizeText(need)}, and ${free < 1e6 ? 'it’s full' : `${sizeText(free)} is free`}`);
        on = { on: true, key, ...(await drive.find(key) || await drive.create(folderName(name), key)), revision: '', seen: null };
        await keep();
      } catch (e) {
        on = null;
        set(was);
        return tell(`Couldn’t keep the takes in Google Drive: ${e.message}`);
      }
      await run();
    }),
    // Deletes them from Drive. The ones here stay.
    remove: () => turn(async () => {
      const at = on || await drive.find(key);
      if (at) await drive.bin(at.folder);
      on = null; there = null;
      await keep();
      set({ kind: 'none' });
    }),
    // Coming back to the window, or back online: another computer may have changed them.
    refresh(now = false) { if (on && !closed && (now || Date.now() - lookedAt > AGAIN)) poke(0); },
    // The session moved to another folder: what was agreed goes with it.
    copyTo: (to) => to.writeNote(STATE_FILE, on || { on: false }),
    // The recording closed. What's left to send still goes, while Scribecue is open: resolves
    // to how many takes that was, once they're all there, or null if they couldn't be sent.
    // send: false when the session has only moved, and a new sync takes over.
    close({ send = true } = {}) {
      clearTimeout(timer);
      closed = true;
      s.onsave = null;
      if (!on || !send) return { left: 0, done: Promise.resolve(0) };
      const has = new Set((on.seen?.takes || []).map((t) => t.id));
      const left = s.now().takes.filter((t) => !t.deleted && !has.has(t.id) && !lost.has(t.id)).length;
      return { left, done: turn(async () => { if (!settled()) await run(true); return state.kind === 'error' || !settled() ? null : left; }) };
    },
  };
}
