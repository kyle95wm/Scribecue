import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const example = read('.env.example');
const compose = read('docker-compose.yml') + read('docker-compose.dev.yml');
// Filled in by scripts/docker-up.sh, not by people.
const BY_SCRIPT = ['SCRIBECUE_BRANCH', 'SCRIBECUE_VOICES_NETWORK'];

test('.env.example has every Docker setting, with its default', () => {
  const settings = [...compose.matchAll(/\$\{([A-Z_]+):-([^}]*)\}/g)].filter(([, name]) => !BY_SCRIPT.includes(name));
  assert.ok(settings.length);
  const lines = example.split('\n');
  for (const [, name, value] of settings) assert.ok(lines.includes(`# ${name}=${value}`), `add "# ${name}=${value}" to .env.example`);
});

test('.env.example lists every optional extra', () => {
  const extras = [...compose.matchAll(/profiles: \[(\w+)\]/g)].map((m) => m[1]);
  assert.ok(extras.length);
  for (const name of extras) assert.match(example, new RegExp(`^#   ${name} `, 'm'), `add ${name} to .env.example`);
});

test('copying .env.example changes nothing until a setting is turned on', () => {
  assert.deepEqual(example.split('\n').filter((l) => l && !l.startsWith('#')), []);
});
