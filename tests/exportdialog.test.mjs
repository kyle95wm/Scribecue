import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../app/css/style.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
const rule = sel => css.match(new RegExp(`^\\${sel} \\{([^}]*)\\}`, 'm'))?.[1] ?? '';

// Columns with a height limit grow sideways when the groups don't fit, so a short
// window had to scroll the Export window left and right to find some exports.
test('the Export window scrolls down, not sideways, in a short window', () => {
  assert.match(html, /<div class="expscroll">\s*<div class="expgroups"/);
  assert.match(rule('.expgroups'), /columns:/);
  assert.doesNotMatch(rule('.expgroups'), /max-height|overflow/);
  assert.match(rule('.expscroll'), /max-height/);
  assert.match(rule('.expscroll'), /overflow: hidden auto/);
});

const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
const dialog = (id) => html.match(new RegExp(`<dialog id="${id}"[\\s\\S]*?</dialog>`))?.[0] ?? '';

// They used to start at once with the last settings, before anyone could change them.
test('exports with choices open in their own window and wait', () => {
  for (const [action, ui, dlg, button, stop] of [
    ['exportTrack', 'trackUi', 'trackDlg', 'ttsExport', 'ttsExportStop'],
    ['exportMix', 'mixUi', 'mixDlg', 'ttsMixExport', 'ttsMixStop'],
    ['exportExtended', 'extUi', 'extDlg', 'ttsExtVideoExport', 'ttsExtStop'],
  ]) {
    assert.match(app, new RegExp(`^  ${action}: .*openExportWindow\\(${ui}\\)`, 'm'));
    assert.doesNotMatch(app, new RegExp(`\\b${button}\\.click\\(`));
    for (const id of [button, stop]) assert.ok(dialog(dlg).includes(`id="${id}"`), `${id} is in ${dlg}`);
    assert.match(dialog(dlg), /class="expopts"/);
  }
});

test('the exports’ choices are no longer in the text to speech settings', () => {
  assert.doesNotMatch(dialog('ttsDlg'), /id="tts(Export|MixAs|MixExport|Loudness|Stems|ExtVideoExport)"/);
});

test('the extended video offers the same loudness targets as the full mix', () => {
  const options = (id) => html.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`))[1];
  assert.equal(options('ttsExtLoudness'), options('ttsLoudness'));
});
