import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeTakes, sameCopy, transfers, buttonText, windowText } from '../app/js/drivetakes.js';
import { takeSync } from '../app/js/takesync.js';
import { openSession } from '../app/js/takestore.js';
import { wav24 } from '../app/js/bwf.js';
import { DirH } from './memdir.mjs';

const KEY = 'abcdefghijklmnop-0';
const recording = { scribecueRecording: 1, project: 'abcdefghijklmnop', version: 1, blocks: [{ start: 1, end: 3, text: 'She opens the door.' }] };
let ids = 0;
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const take = (over = {}) => ({ id: id(++ids), block: 0, start: 1, duration: 0.1, peak: -9, chosen: false, made: 1000 + ids,
  line: { start: 1, end: 3, text: 'She opens the door.' }, ver: 1, ...over });
const copy = (takes = [], gone = [], drafts = {}) => ({ takes: takes.map((t) => structuredClone(t)), gone, drafts });
const by = (m, t) => m.takes.find((x) => x.id === t.id);

// ---- bringing two copies together

test('takes new on either side are kept, and a lost one isn’t taken for deleted', () => {
  const a = take(), b = take(), c = take();
  const m = mergeTakes(copy([a]), copy([b]), copy([a, c]));
  assert.deepEqual(m.takes.map((t) => t.id).sort(), [a.id, b.id, c.id].sort(), 'a, missing here, comes back');
  assert.ok(sameCopy(m, copy([c, a, b])), 'whatever the order');
});

test('deleted for good on either side goes from both, even if the other changed it', () => {
  const a = take(), b = take();
  assert.deepEqual(mergeTakes(copy([a, b]), copy([b], [a.id]), copy([{ ...a, edit: { shift: 1 } }, b])).takes.map((t) => t.id), [b.id]);
  const m = mergeTakes(copy([a, b]), copy([a, b]), copy([b], [a.id]));
  assert.deepEqual([m.takes.map((t) => t.id), m.gone], [[b.id], [a.id]]);
});

test('a take changed on both sides keeps what each changed', () => {
  const a = take({ chosen: true });
  const m = mergeTakes(copy([a]), copy([{ ...a, edit: { shift: 0.2 } }]), copy([{ ...a, chosen: false }]));
  assert.deepEqual(by(m, a).edit, { shift: 0.2 });
  assert.equal(by(m, a).chosen, false);
  // Moved to another line here, and trimmed there: where it is stays together.
  const line = { start: 5, end: 6, text: 'x' };
  const n = mergeTakes(copy([a]), copy([{ ...a, block: 2, start: 5, line }]), copy([{ ...a, edit: { head: 1 } }]));
  assert.deepEqual([by(n, a).block, by(n, a).start, by(n, a).line, by(n, a).edit], [2, 5, line, { head: 1 }]);
  // Never agreed on: Drive's.
  assert.deepEqual(by(mergeTakes(null, copy([{ ...a, edit: { shift: 1 } }]), copy([a])), a).edit, undefined);
});

test('one take stays in the export for each block and its alt', () => {
  const old = take({ chosen: true }), mine = take(), theirs = take({ chosen: true }), alt = take({ alt: 'x', chosen: true });
  // Both chose since: the one recorded last.
  const m = mergeTakes(copy([old, mine]), copy([{ ...old, chosen: false }, { ...mine, chosen: true }]), copy([{ ...old, chosen: false }, mine, theirs, alt]));
  assert.deepEqual(m.takes.filter((t) => t.chosen).map((t) => t.id), [theirs.id, alt.id]);
  // Only one side chose: its pick, even an older take.
  const n = mergeTakes(copy([{ ...old, chosen: false }, { ...mine, chosen: true }]), copy([old, mine]), copy([{ ...old, chosen: false }, { ...mine, chosen: true }]));
  assert.deepEqual(n.takes.filter((t) => t.chosen).map((t) => t.id), [old.id]);
});

test('alt wording: the side that changed it, and this computer’s if both did', () => {
  const m = mergeTakes(copy([], [], { a: '1', b: '1', c: '1' }), copy([], [], { a: '2', b: '1', c: '2' }), copy([], [], { a: '1', b: '3', c: '3', d: '4' }));
  assert.deepEqual(m.drafts, { a: '2', b: '3', c: '2', d: '4' });
});

test('what moves: never a take waiting to be deleted', () => {
  const a = take(), b = take(), c = take({ deleted: true }), d = id(999);
  const t = transfers({ takes: [a, b, c], gone: [d] }, new Set([a.id, c.id]), new Map([[b.id, 'x'], [d, 'y']]));
  assert.deepEqual([t.up.map((x) => x.id), t.down.map((x) => x.id), t.bin], [[a.id], [b.id], [d]]);
});

test('what the button and the window say', () => {
  assert.equal(buttonText({ kind: 'offer', count: 1, bytes: 2e6 }), 'Download 1 take (2 MB)');
  assert.equal(buttonText({ kind: 'busy', up: 3 }), 'Sending 3 takes to Drive…');
  assert.equal(buttonText({ kind: 'none' }), '');
  const here = { count: 12, bytes: 84e6 };
  assert.deepEqual(windowText({ kind: 'none' }, { here }), { now: 'On this computer only: 12 takes, 84 MB.', go: 'Keep takes in Google Drive', remove: false });
  assert.equal(windowText({ kind: 'none' }, { here, inDrive: false }).go, '', 'the project goes first');
  assert.equal(windowText({ kind: 'saved' }, { here }).remove, true);
  for (const st of [{ kind: 'offer', count: 2, bytes: 1e6 }, { kind: 'busy', down: 1 }, { kind: 'error', text: 'x' }]) assert.equal(windowText(st, { here }).remove, false, `${st.kind}: this computer may not have them all`);
  assert.equal(windowText({ kind: 'error', text: 'x' }).go, 'Try again');
});

// ---- the sync itself, between two computers and a stand-in for Drive

function fakeDrive() {
  const d = { folders: 0, wavs: new Map(), index: null, rev: 0, log: [], fail: null, folder: null, space: null, n: 0 };
  const gate = (what) => { d.log.push(what); if (d.fail?.(what)) throw Object.assign(new Error('down'), { code: 'offline' }); };
  const gone = () => Object.assign(new Error('gone'), { code: 'gone' });
  const at = () => ({ folder: 'F', files: 'T', index: d.index ? 'I' : '' });
  d.api = {
    find: async () => { gate('find'); return d.folder ? at() : null; },
    create: async (name) => { gate('create'); d.folder = name; return at(); },
    list: async () => { gate('list'); return new Map([...d.wavs].map(([name, f]) => [name, f.id])); },
    revision: async () => { gate('revision'); return d.folder && d.index ? `r${d.rev}` : null; },
    read: async () => { gate('read'); return JSON.parse(d.index); },
    write: async (f, i, text) => { gate('write'); d.index = text; return { index: 'I', revision: `r${++d.rev}` }; },
    send: async (f, name, blob) => { gate('send'); const fid = `w${++d.n}`; d.wavs.set(name, { id: fid, blob }); return fid; },
    get: async (fid) => { gate('get'); for (const f of d.wavs.values()) if (f.id === fid) return f.blob; throw gone(); },
    bin: async (fid) => { gate('bin'); if (fid === 'F') { d.folder = null; d.index = null; d.wavs.clear(); } for (const [n, f] of d.wavs) if (f.id === fid) d.wavs.delete(n); },
    space: async () => d.space,
  };
  d.takes = () => JSON.parse(d.index).takes;
  return d;
}
const until = async (f, what) => { for (let i = 0; i < 300; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 5)); } throw new Error(`timed out: ${what}`); };
async function computer(drive, dir = new DirH('here'), more = {}) {
  const s = await openSession(dir, { key: KEY, recording });
  const c = { dir, s, states: [], told: [], pulled: 0, busy: false };
  c.sync = takeSync({ s, key: KEY, name: 'Pilot', drive: drive.api, settle: 1, busy: () => c.busy, show: (st) => c.states.push(st), tell: (t) => c.told.push(t), changed: async () => { c.pulled++; }, ...more });
  c.save = (t, choose = true) => s.save({ ...t, rec: KEY, wav: wav24(new Uint8Array(4801 * 3).map((_, i) => (i * t.made) % 200)) }, choose);
  c.list = () => s.list(KEY);
  c.close = async () => { await s.purge(); const { done } = c.sync.close(); return done; };
  c.saved = () => until(() => c.sync.state.kind === 'saved', 'saved');
  return c;
}

test('takes go to Drive as they’re recorded, and come to another computer when asked', async () => {
  const d = fakeDrive(), a = await computer(d), t1 = take(), t2 = take();
  await a.sync.look(true);
  assert.equal(a.sync.state.kind, 'none', 'nothing is sent unasked');
  assert.deepEqual(d.log, ['find']);
  await a.save(t1);
  await a.sync.start();
  assert.equal(a.sync.state.kind, 'saved');
  assert.equal(d.folder, 'Pilot takes');
  a.states.length = 0;
  await a.save(t2);
  await until(() => d.wavs.size === 2 && d.takes().length === 2, 'the second take follows');
  assert.deepEqual(a.states[0], { kind: 'busy', up: 1 }, 'it says so from the start');
  assert.deepEqual(d.takes().find((t) => t.chosen).id, t2.id);
  await a.s.choose(KEY, t1.id);
  await until(() => d.takes().find((t) => t.chosen).id === t1.id, 'so does the choice');
  assert.equal(d.log.filter((x) => x === 'send').length, 2, 'without sending sound again');

  const b = await computer(d);
  await b.sync.look(true);
  assert.deepEqual([b.sync.state.kind, b.sync.state.count], ['offer', 2]);
  assert.equal((await b.list()).length, 0, 'nothing comes unasked');
  await b.sync.start();
  const list = await b.list();
  assert.deepEqual(list.map((t) => t.id).sort(), [t1.id, t2.id].sort());
  assert.equal(list.find((t) => t.chosen).id, t1.id);
  assert.equal(b.pulled, 1);
  const [x, y] = await Promise.all([a, b].map(async (c) => new Uint8Array(await (await c.s.wavFile(t1.id)).arrayBuffer())));
  assert.deepEqual(x, y, 'the same sound');

  // From then on they follow by themselves, each way.
  await b.s.edit(KEY, t1.id, { shift: 0.2, head: 0, tail: 0 });
  await until(() => d.takes().find((t) => t.id === t1.id).edit, 'b’s trim is in Drive');
  a.sync.refresh(true);
  await until(async () => (await a.list()).find((t) => t.id === t1.id).edit, 'and on a');
});

test('a deleted take can be brought back till the recording closes, then goes everywhere', async () => {
  const d = fakeDrive(), a = await computer(d), t1 = take(), t2 = take();
  await a.save(t1); await a.save(t2); await a.sync.start();
  const b = await computer(d); await b.sync.start();
  await a.s.remove(KEY, t1.id);
  await until(() => d.takes().find((t) => t.id === t1.id).deleted, 'marked there');
  await a.s.restore(KEY, t1.id);
  await until(() => !d.takes().find((t) => t.id === t1.id).deleted, 'brought back there');
  await a.s.remove(KEY, t1.id);
  await a.close();
  assert.deepEqual([...d.wavs.keys()], [`${t2.id}.wav`]);
  assert.deepEqual(JSON.parse(d.index).gone, [t1.id]);
  b.sync.refresh(true);
  await until(async () => (await b.list()).length === 1, 'gone from b');
  await b.close();
  const again = await computer(d, b.dir);
  await again.sync.look(true); await again.saved();
  assert.deepEqual((await again.list()).map((t) => t.id), [t2.id]);
  assert.equal(d.wavs.size, 1, 'and not sent back');
});

test('a WAV lost here comes back from Drive, rather than being deleted there', async () => {
  const d = fakeDrive(), a = await computer(d), t = take();
  await a.save(t); await a.sync.start(); await a.close();
  await (await a.dir.getDirectoryHandle('takes')).removeEntry(`${t.id}.wav`);
  const b = await computer(d, a.dir);
  assert.equal((await b.list()).length, 0);
  await b.sync.look(false); await b.saved();
  assert.deepEqual((await b.list()).map((x) => [x.id, x.chosen]), [[t.id, true]]);
  assert.equal(d.wavs.size, 1);
});

test('every file wiped from this computer, even with the recording open: Drive keeps its copies', async () => {
  const d = fakeDrive(), a = await computer(d), t1 = take(), t2 = take();
  await a.save(t1); await a.save(t2); await a.sync.start();
  const safe = () => { assert.equal(d.wavs.size, 2); assert.deepEqual(d.takes().map((t) => t.id), [t1.id, t2.id]); assert.equal(JSON.parse(d.index).gone, undefined); assert.ok(!d.log.includes('bin')); };
  // The takes, then the whole folder, as rm -rf would.
  (await a.dir.getDirectoryHandle('takes')).kids.clear();
  a.sync.refresh(true);
  await new Promise((r) => setTimeout(r, 40));
  safe();
  a.dir.kids.clear();
  a.sync.refresh(true);
  await new Promise((r) => setTimeout(r, 40));
  await a.close().catch(() => {});
  safe();
  // Opened again in the empty folder: they're offered, and come back.
  const b = await computer(d, a.dir);
  await b.sync.look(true);
  if (b.sync.state.kind === 'offer') await b.sync.start();
  await b.saved();
  assert.deepEqual((await b.list()).map((t) => [t.id, t.chosen]), [[t1.id, false], [t2.id, true]]);
  for (const t of [t1, t2]) assert.ok(await b.s.wavFile(t.id));
  safe();
});

test('nothing moves or changes while a take is being recorded', async () => {
  const d = fakeDrive(), a = await computer(d), b = await computer(d);
  await a.save(take()); await a.sync.start(); await b.sync.start();
  await a.save(take()); await until(() => d.wavs.size === 2, 'sent');
  b.busy = true;
  b.sync.refresh(true);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal((await b.list()).length, 1);
  b.busy = false;
  await until(async () => (await b.list()).length === 2, 'after it');
});

test('offline, takes stay here and go later; closing sends what’s left', async () => {
  const d = fakeDrive(), a = await computer(d), t = take();
  await a.sync.start();
  d.fail = (w) => w === 'send';
  await a.save(t);
  await until(() => a.sync.state.kind === 'error', 'says so');
  assert.equal((await a.list()).length, 1);
  assert.equal(d.takes().length, 0, 'Drive never lists a take it doesn’t have');
  d.fail = null;
  assert.equal(await a.close(), 1);
  assert.deepEqual(d.takes().map((x) => x.id), [t.id]);
});

test('deleting them from Drive leaves the ones here, on both computers', async () => {
  const d = fakeDrive(), a = await computer(d), b = await computer(d);
  await a.save(take()); await a.sync.start(); await b.sync.start();
  await a.sync.remove();
  assert.equal(a.sync.state.kind, 'none');
  assert.equal((await a.list()).length, 1);
  b.sync.refresh(true);
  await until(() => b.sync.state.kind === 'none', 'b notices');
  assert.equal((await b.list()).length, 1);
  assert.match(b.told[0], /still on this computer$/);
  await b.save(take());
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(d.folder, null, 'and doesn’t put them back');
});

test('no room in Drive: it says so, and doesn’t start', async () => {
  const d = fakeDrive(), a = await computer(d);
  await a.save(take());
  d.space = { limit: 100, usage: 99 };
  await a.sync.start();
  assert.equal(a.sync.on, false);
  assert.equal(d.folder, null);
  assert.match(a.told[0], /it’s full/);
});

test('both computers recording at once: neither loses a take', async () => {
  const d = fakeDrive(), a = await computer(d), b = await computer(d);
  await a.sync.start(); await b.sync.start();
  await Promise.all([...Array(4)].flatMap(() => [a.save(take()), b.save(take())]));
  await until(() => d.wavs.size === 8 && d.takes().length === 8, 'all there');
  a.sync.refresh(true); b.sync.refresh(true);
  await until(async () => (await a.list()).length === 8 && (await b.list()).length === 8, 'and on both');
  for (const c of [a, b]) assert.equal((await c.list()).filter((t) => t.chosen).length, 1);
});
