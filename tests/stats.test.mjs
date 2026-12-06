import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayKey, emptyStats, cleanStats, addTo, merge, gapCredit, countScript, writingGain, periodStart, summarize, rate, hoursText, countText, IDLE, MIN_RATE } from '../app/js/stats.js';

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();

test('a day is the local date, which sorts as dates do', () => {
  assert.equal(dayKey(at(2026, 3, 4, 23)), '2026-03-04');
  assert.ok(dayKey(at(2026, 12, 31)) < dayKey(at(2027, 1, 1)));
});

test('a gap counts when it is shorter than a break, and not at all when longer', () => {
  const t = at(2026, 12, 6);
  assert.equal(gapCredit(0, t), 0); // the first thing done starts the count
  assert.equal(gapCredit(t, t + 30e3), 30);
  assert.equal(gapCredit(t, t + (IDLE - 1) * 1000), IDLE - 1);
  assert.equal(gapCredit(t, t + IDLE * 1000), 0);
  assert.equal(gapCredit(t, t - 5000), 0); // a clock that went back
});

test('the script counts blocks with text and their words', () => {
  assert.deepEqual(countScript(['She opens the door.', '', '  ', 'He  waits\nquietly.']), { b: 2, w: 7 });
  assert.deepEqual(countScript([]), { b: 0, w: 0 });
});

test('writing counts only what the script gains past its mark', () => {
  let high = { b: 10, w: 100 };
  let r = writingGain(high, { b: 11, w: 108 });
  assert.deepEqual(r.gain, { b: 1, w: 8 });
  high = r.high;
  r = writingGain(high, { b: 5, w: 50 }); // blocks deleted
  assert.deepEqual(r.gain, { b: 0, w: 0 });
  high = r.high;
  r = writingGain(high, { b: 11, w: 108 }); // and the delete undone
  assert.deepEqual(r.gain, { b: 0, w: 0 });
  r = writingGain(r.high, { b: 12, w: 110 });
  assert.deepEqual(r.gain, { b: 1, w: 2 });
});

test('counts add up by day and project, and tabs merge', () => {
  const s = emptyStats(1);
  addTo(s, '2026-12-06', 'a', { n: 'Lights', t: { write: 60 }, b: 2, w: 10 });
  addTo(s, '2026-12-06', 'a', { t: { write: 30, record: 20 }, k: 1, r: 4.5, rb: 1 });
  assert.deepEqual(s.days['2026-12-06'].a, { n: 'Lights', t: { write: 90, record: 20 }, b: 2, w: 10, k: 1, r: 4.5, rb: 1 });
  const other = emptyStats(2);
  addTo(other, '2026-12-06', 'a', { n: 'Lights 2', t: { write: 10 }, b: 1 });
  addTo(other, '2026-12-07', 'b', { n: 'Dark', t: { qc: 5 } });
  merge(s, other);
  assert.equal(s.days['2026-12-06'].a.t.write, 100);
  assert.equal(s.days['2026-12-06'].a.n, 'Lights 2');
  assert.equal(s.days['2026-12-07'].b.t.qc, 5);
  assert.equal(s.since, 1);
});

test('damaged stats are cleaned, and unreadable ones start again', () => {
  assert.deepEqual(cleanStats(null, 5), emptyStats(5));
  assert.deepEqual(cleanStats({ v: 2, days: {} }, 5), emptyStats(5));
  const s = cleanStats({ v: 1, since: 3, days: { 'not a day': { a: {} }, '2026-12-06': { a: { n: 7, t: { write: -4, qc: 'x', record: 12, mixing: 9 }, b: NaN, w: 3 } } } }, 5);
  assert.deepEqual(s, { v: 1, since: 3, days: { '2026-12-06': { a: { n: '', t: { record: 12 }, b: 0, w: 3, k: 0, r: 0, rb: 0 } } } });
});

test('a period is today and the days before it', () => {
  const now = at(2026, 12, 6);
  assert.equal(periodStart('week', now), '2026-11-30');
  assert.equal(periodStart('month', now), '2026-11-07');
  assert.equal(periodStart('all', now), '');
});

test('the summary totals a period, with rates and a row per project', () => {
  const s = emptyStats(1);
  addTo(s, '2026-11-01', 'old', { n: 'Old', t: { write: 3600 }, b: 40 });
  addTo(s, '2026-12-05', 'a', { n: 'Lights', t: { write: 1800, transcribe: 1800 }, b: 30, w: 300 });
  addTo(s, '2026-12-06', 'a', { n: 'Lights (final)', t: { record: 3600 }, k: 90, r: 600, rb: 60 });
  addTo(s, '2026-12-04', 'b', { n: 'Dark', t: { qc: 7200 } });
  addTo(s, '2026-12-06', 'empty', { n: 'Nothing' });
  const now = at(2026, 12, 6);

  const week = summarize(s, 'week', now);
  assert.equal(week.total, 3600 * 4);
  assert.deepEqual(week.time, { write: 1800, transcribe: 1800, qc: 7200, record: 3600 });
  assert.equal(week.projects, 2);
  assert.equal(week.b, 30);
  assert.equal(week.writeRate, 30);  // 30 blocks in an hour of writing and transcribing
  assert.equal(week.recRate, 60);
  assert.equal(week.takesPerBlock, 1.5);
  assert.deepEqual(week.rows.map((r) => [r.name, r.secs, r.last]), [['Lights (final)', 7200, '2026-12-06'], ['Dark', 7200, '2026-12-04']]);

  const all = summarize(s, 'all', now);
  assert.equal(all.projects, 3);
  assert.equal(all.b, 70);
});

test('rates need enough time to mean anything', () => {
  assert.equal(rate(5, MIN_RATE - 1), null);
  assert.equal(rate(5, 3600), 5);
  assert.equal(summarize(emptyStats(), 'all').takesPerBlock, null);
});

test('times and numbers read as people write them', () => {
  assert.equal(hoursText(0), '0 min');
  assert.equal(hoursText(59), '0 min');
  assert.equal(hoursText(45 * 60), '45 min');
  assert.equal(hoursText(3 * 3600 + 5 * 60 + 30), '3 h 05 min');
  assert.equal(countText(null), '—');
  assert.equal(countText(1.5), (1.5).toLocaleString(undefined, { minimumFractionDigits: 1 }));
  assert.equal(countText(2), '2');
});

test('Stats is a section of Settings, kept out of settings backups', () => {
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /addSection\('stats', 'Stats'/);
  const backup = readFileSync(new URL('../app/js/settingsfile.js', import.meta.url), 'utf8');
  assert.doesNotMatch(backup, /'stats'/);
});

test('the tracker counts this person’s writing, and not others’ changes or opened scripts', async () => {
  // A stand-in page: no timers or events, and storage in memory.
  const store = new Map();
  Object.assign(globalThis, {
    addEventListener() {}, setInterval() {},
    document: { addEventListener() {} },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
  });
  const stats = await import('../app/js/stats.js?tracker');
  const S = { id: 'p1', gen: 0, cues: [] };
  const set = (texts) => { S.cues = texts.map((text) => ({ text })); S.gen++; };
  stats.initStats({
    project: () => ({ id: S.id, name: 'Lights', empty: !S.cues.length }),
    mode: () => 'write', busy: () => false,
    script: () => ({ gen: S.gen, cues: S.cues }),
  });
  const written = () => { const e = stats.readStats().days[dayKey(Date.now())]?.[S.id]; return e ? [e.b, e.w] : [0, 0]; };

  stats.check();                        // seen while empty: everything written counts
  set(['She opens the door.']);         // pasted, with no key pressed
  assert.deepEqual(written(), [1, 4]);

  set(['She opens the door.', 'He waits']);  // typing, then someone else's block arrives
  stats.check();
  set(['She opens the door.', 'He waits', 'Rain falls on the roof.']);
  stats.rebase();
  assert.deepEqual(written(), [2, 6]);

  stats.check();                        // a QC package back from review, with the same id
  set(['She opens the old door.', 'He waits', 'Rain falls on the roof.', 'A dog barks.']);
  stats.rebase();
  assert.deepEqual(written(), [2, 6]);

  set(['She opens the old door.', 'He waits by the window.', 'Rain falls on the roof.', 'A dog barks.']);
  assert.deepEqual(written(), [2, 9]);  // and writing after it counts again
});
