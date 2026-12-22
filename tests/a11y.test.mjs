import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { speakable, blockLabel, keepsFocusAfterDialog, toastMs, playLabel } from '../app/js/a11y.js';

test('key symbols are read as words', () => {
  assert.equal(speakable('Undo with ⌘Z'), 'Undo with Command Z');
  assert.equal(speakable('⌥⇧H opens it'), 'Option Shift H opens it');
  assert.equal(speakable('⌥⇧H opens it', false), 'Alt Shift H opens it');
  assert.equal(speakable('Block #3 marked — type it, then ↵ or Esc to carry on'), 'Block #3 marked, type it, then Enter or Esc to carry on');
  assert.equal(speakable('Start of this block (⌥⇧←)'), 'Start of this block (Option Shift Left arrow)');
  assert.equal(speakable('text → IN → OUT'), 'text Right arrow IN Right arrow OUT');
});

test('a block in the list is read with its number, time, length and text', () => {
  assert.equal(blockLabel({ n: 3, start: '00:00:20.000', secs: '3.80', text: 'A pale <i>blue</i> streak.' }),
    'Block 3, at 00:00:20.000, 3.80 seconds: A pale blue streak.');
  assert.equal(blockLabel({ n: 6, start: '00:00:47.000', secs: '2.50', text: '' }), 'Block 6, at 00:00:47.000, 2.50 seconds: empty');
  assert.match(blockLabel({ n: 1, start: '00:00:01.000', secs: '1.00', text: 'Long line', tooLong: true }), /too long to read in time/);
});

test('a block whose reading is ready says so', () => {
  assert.equal(blockLabel({ n: 2, start: '00:00:11.500', secs: '2.50', text: 'The colours fold.', ready: true }),
    'Block 2, at 00:00:11.500, 2.50 seconds, reading ready: The colours fold.');
});

test('every Export choice sits in a named group, and each one is an action', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  const dlg = html.slice(html.indexOf('<dialog id="exportDlg"'), html.indexOf('</dialog>', html.indexOf('<dialog id="exportDlg"')));
  const groups = dlg.split('<section class="expgroup').slice(1);
  assert.equal(groups.length, 7);
  for (const g of groups) {
    const id = /aria-labelledby="(\w+)"/.exec(g)?.[1];
    assert.ok(id && g.includes(`<h3 id="${id}">`), `group ${id} has no heading`);
  }
  const picks = [...dlg.matchAll(/name="expPick" value="(\w+)"/g)].map((m) => m[1]);
  assert.equal(picks.length, 15);
  for (const act of picks) assert.match(app, new RegExp(`\\n  ${act}: `), `${act} has no action`);
});

test('Export is in the File menu, not the header', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const file = html.slice(html.indexOf('id="fileMenu"'), html.indexOf('</div>', html.indexOf('id="fileMenu"')));
  assert.match(file, /data-act="exportDialog"/);
  assert.ok(!html.includes('id="exportMenu"') && !html.includes('id="exportBtn"'));
});

test('a reviewer with a QC package open in QC has no Export: they save and send the package', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../app/css/style.css', import.meta.url), 'utf8');
  assert.match(html, /data-act="exportDialog" class="export-item"/);
  assert.match(css, /\.mode-qc\.qc-package \.export-item \{ display: none; \}/);
  assert.ok(!html.includes('exportReturn'), 'no Return package item');
});

test('Esc out of a dialog goes to the timeline, unless a dialog, block or drawer is still in use', () => {
  const inside = (found) => ({ closest: (s) => (found && s.includes(found) ? {} : null) });
  assert.equal(keepsFocusAfterDialog(inside(null), false), false);
  assert.equal(keepsFocusAfterDialog(null, false), false);
  assert.equal(keepsFocusAfterDialog(inside(null), true), true);
  assert.equal(keepsFocusAfterDialog(inside('#editor'), false), true);
  assert.equal(keepsFocusAfterDialog(inside('.aidrawer'), false), true);
});

test('messages show in a slice under the header, not in the footer', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const at = html.indexOf('id="toast"');
  assert.ok(at > html.indexOf('</header>') && at < html.indexOf('<main>'), 'the slice sits between the header and the main area');
  const footer = html.slice(html.indexOf('<footer class="status">'), html.indexOf('</footer>'));
  assert.ok(!footer.includes('id="toast"'));
  assert.ok(footer.includes('id="announce"'), 'screen readers still hear messages');
});

test('a running job shows its progress and Stop in a slice under the header, above messages', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const at = html.indexOf('id="jobBox"');
  assert.ok(at > html.indexOf('</header>') && at < html.indexOf('<main>'), 'the job slice sits between the header and the main area');
  assert.ok(at < html.indexOf('id="toast"'), 'messages show under a running job');
  const box = html.slice(at, html.indexOf('</div>', at));
  for (const id of ['jobText', 'jobBar', 'jobStop']) assert.ok(box.includes(`id="${id}"`), id);
  const footer = html.slice(html.indexOf('<footer class="status">'), html.indexOf('</footer>'));
  assert.ok(!footer.includes('id="jobBox"'));
});

test('messages stay up long enough to read, longer for longer ones', () => {
  assert.equal(toastMs('Saved'), 6000);
  assert.ok(toastMs('x'.repeat(100)) > toastMs('x'.repeat(60)));
  assert.equal(toastMs('x'.repeat(500)), 12000);
});

test('a message closes when clicked', () => {
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /toastEl\.onclick = \(\) => \{ hideToast\(\);/);
  const css = readFileSync(new URL('../app/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /#toast\.fade \{[^}]*pointer-events: none/);
});

test('a message that needs reading is a dialog with OK', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  assert.match(html, /<dialog id="noticeDlg" class="updbox" aria-labelledby="noticeTitle" aria-describedby="noticeText">/);
  assert.match(html, /id="noticeOk" class="hl">OK</);
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  for (const why of ['endedNotice(detail, false)', 'endedNotice(detail, true)', 'refusedNotice(detail)', "notice('Autosave stopped'", "notice('Project not saved'"]) assert.ok(app.includes(why), why);
  const rec = readFileSync(new URL('../app/js/record.js', import.meta.url), 'utf8');
  assert.ok(rec.includes("h.notice('Take not kept'"));
});

test('the play button says what it will do, and keeps its key', () => {
  assert.equal(playLabel('Play / pause (Space)', false), 'Play (Space)');
  assert.equal(playLabel('Play (Space)', true), 'Pause (Space)');
  assert.equal(playLabel('Pause', false), 'Play');
});

test('screen readers reach what they can use, and nothing silent', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const tl = html.slice(html.indexOf('<section class="timeline" id="tl"'), html.indexOf('</section>', html.indexOf('<section class="timeline" id="tl"')));
  // The timeline isn't hidden as a whole, or its zoom buttons would be Tab stops that say nothing.
  assert.doesNotMatch(tl.slice(0, tl.indexOf('>')), /aria-hidden/);
  for (const id of ['ruler', 'bmHot', 'lane', 'dialTrack', 'takeTrack', 'overview', 'playhead']) {
    assert.match(tl, new RegExp(`<\\w+ aria-hidden="true"[^>]*id="${id}"`), `${id} is drawn for the eye only`);
  }
  assert.match(tl, /id="tlZoom" role="group" aria-label="Timeline zoom"/);
  // The open block's fields sit inside the list on screen, but a list of blocks can't hold them.
  assert.match(html, /<div id="editorOwner" aria-owns="editor"><\/div>/);
  assert.ok(html.indexOf('id="editorOwner"') > html.indexOf('id="editor"'), 'the owner comes after the list');
  // The clock's name is the time; what a click does is its description.
  assert.doesNotMatch(/<button[^>]*id="clock"[^>]*>/.exec(html)[0], /aria-label/);
  assert.match(html, /id="scrub" role="slider" tabindex="0"/);
  assert.match(html, /<div class="helpbox" tabindex="-1">/);
});

test('each row in the block list fills its number, times and length by name, not by place', () => {
  // The tick box at the start of a row once shifted every field one place along: the
  // number went missing, and the times and text no longer lined up.
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  const fill = app.slice(app.indexOf('function fillRow('), app.indexOf('n.textContent = i + 1'));
  assert.doesNotMatch(fill, /\[n, t, d\] = r\.children\[0\]\.children/);
  for (const k of ['n', 't', 'd']) assert.match(fill, new RegExp(`${k} = rh\\.querySelector\\('\\.${k}'\\)`));
});

test('the File menu fits a short window: one line an item, and it scrolls inside', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../app/css/style.css', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  const file = html.slice(html.indexOf('id="fileMenu"'), html.indexOf('</div>', html.indexOf('id="fileMenu"')));
  assert.ok(!file.includes('class="dim"'), 'no explanation lines under the items');
  for (const item of file.match(/<button role="menuitem"[^>]*>/g)) assert.match(item, /data-tip="[^"]+"/, `${item} has no tooltip`);
  assert.match(css, /\.navwrap > \.navmenu \{ overflow-y: auto;/);
  assert.match(app, /function fitMenu\(menu\)/);
});

test('Record mode: looking after takes is in Takes, importing is in File, and the lead-in section is only settings', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const file = html.slice(html.indexOf('id="fileMenu"'), html.indexOf('</div>', html.indexOf('id="fileMenu"')));
  assert.match(file, /data-act="importTakes" id="importTakesItem" class="record-only"/);
  assert.match(file, /data-act="ownTiming" id="ownTiming" class="own-only"/);
  const takes = html.slice(html.indexOf('id="takesMenu"'), html.indexOf('</div>', html.indexOf('id="takesMenu"')));
  assert.deepEqual([...takes.matchAll(/role="menuitem" id="(\w+)" data-tip="[^"]+"/g)].map((m) => m[1]), ['recWords', 'recClean', 'recMove', 'recDriveItem', 'recAllOrig']);
  const opts = html.slice(html.indexOf('<details class="recopts">'), html.indexOf('</details>', html.indexOf('<details class="recopts">')));
  assert.deepEqual([...opts.matchAll(/<button id="(\w+)"/g)].map((m) => m[1]), ['recTest']);
});

test('a click outside a drawer takes the keys out of it', async () => {
  const { leavesDrawer } = await import('../app/js/a11y.js');
  const el = (parents) => ({ closest: (sel) => parents[sel] ?? null });
  const drawer = { contains: (t) => t === inDrawer };
  const inDrawer = el({ '.aidrawer': drawer });
  const timeline = el({});
  const dialog = el({ dialog: {} });
  assert.equal(leavesDrawer(inDrawer, timeline), true);
  assert.equal(leavesDrawer(inDrawer, inDrawer), false);
  assert.equal(leavesDrawer(inDrawer, dialog), false);
  assert.equal(leavesDrawer(timeline, inDrawer), false);
  assert.equal(leavesDrawer(null, timeline), false);
});
