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

// They used to start at once with the last settings, before anyone could change them.
test('exports with settings open at them and wait', () => {
  const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
  for (const [action, button] of [['exportTrack', 'ttsExport'], ['exportMix', 'ttsMixExport'], ['exportExtended', 'ttsExtVideoExport']]) {
    assert.match(app, new RegExp(`^  ${action}: .*showExport\\(${button}\\)`, 'm'));
    assert.doesNotMatch(app, new RegExp(`\\b${button}\\.click\\(`));
    assert.match(html, new RegExp(`<h3 id="${button}Head">`));
  }
});
