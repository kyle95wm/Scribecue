import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { SYSTEM, withNotes } from '../app/js/ai.js';
import { splitRecap } from '../app/js/aiscript.js';

const skill = '.claude/skills/scribecue-notes/SKILL.md';
const text = readFileSync(skill, 'utf8');
const html = readFileSync('app/index.html', 'utf8');

test('the notes skill is there for Claude and Codex', () => {
  assert.match(text, /^---\nname: scribecue-notes\ndescription: .+\n---\n/);
  assert.equal(realpathSync('.agents/skills/scribecue-notes/SKILL.md'), realpathSync(skill));
});

test('the notes skill names the places and settings as the app does', () => {
  for (const label of ['Notes for every project', 'Project notes', 'Look up the cast', 'Fastest pace', 'Spelling']) {
    assert.ok(html.includes(label), `${label} isn't in the app any more`);
    assert.ok(text.includes(`**${label}**`) || text.includes(`→ ${label}**`), `${label} is missing from the skill`);
  }
  assert.ok(html.includes('<h3>Notes for every project</h3>'));
});

test('the notes skill matches how notes reach the AI', () => {
  // Project notes come after the general ones and win where they disagree.
  const s = withNotes(SYSTEM, { general: 'GENERAL-NOTE', notes: 'PROJECT-NOTE' });
  assert.ok(s.indexOf('GENERAL-NOTE') < s.indexOf('PROJECT-NOTE') && /come first where the two disagree/.test(s));
  assert.match(text, /the project notes win/);
  // The skill warns against the heading Scribecue keeps for its own summary.
  assert.equal(splitRecap('Previously, up to 10:00:\nA recap.\n\nMara: a nurse.').notes, 'Mara: a nurse.');
  assert.match(text, /Never start project notes with "Previously, up to"/);
});

test('the notes skill sums up the built-in style it says not to repeat', () => {
  for (const idea of ['present tense', 'we see', "Don't censor", 'Logos and credits']) {
    assert.ok(SYSTEM.toLowerCase().includes(idea.toLowerCase()), `the built-in style no longer says "${idea}"`);
    assert.ok(text.toLowerCase().includes(idea.toLowerCase()), `the skill no longer says "${idea}"`);
  }
});
