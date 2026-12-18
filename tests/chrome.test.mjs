import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startChrome } from '../scripts/chrome.mjs';

// A stand-in for Chrome that notes each start's profile folder, then runs a line of its own.
function fake(t, body) {
  const dir = mkdtempSync(join(tmpdir(), 'scribecue-fake-chrome-')), path = join(dir, 'chrome'), starts = join(dir, 'starts');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path, `#!${process.execPath}
const fs = require('node:fs');
fs.appendFileSync(${JSON.stringify(starts)}, process.argv.find((a) => a.startsWith('--user-data-dir=')).slice(16) + '\\n');
const n = fs.readFileSync(${JSON.stringify(starts)}, 'utf8').trim().split('\\n').length;
const listen = () => { console.error('DevTools listening on ws://127.0.0.1:1/x' + n); setInterval(() => {}, 1e3); };
const hang = () => { console.error('still warming up'); setInterval(() => {}, 1e3); };
${body}
`, { mode: 0o755 });
  return { path, profiles: () => readFileSync(starts, 'utf8').trim().split('\n') };
}

test('Chrome that starts is used once, and stopping it removes its profile', async (t) => {
  const f = fake(t, 'listen();'), said = [];
  const b = await startChrome(f.path, { wait: 10e3, log: (m) => said.push(m) });
  assert.equal(b.wsUrl, 'ws://127.0.0.1:1/x1');
  assert.ok(existsSync(f.profiles()[0]));
  await b.stop();
  assert.ok(!existsSync(f.profiles()[0]));
  assert.deepEqual([f.profiles().length, said], [1, []]);
});

test('Chrome that hangs is stopped and tried again with a new profile', async (t) => {
  const f = fake(t, 'n === 1 ? hang() : listen();'), said = [];
  const b = await startChrome(f.path, { wait: 5e3, log: (m) => said.push(m) });
  assert.equal(b.wsUrl, 'ws://127.0.0.1:1/x2');
  const [first, second] = f.profiles();
  assert.notEqual(first, second);
  assert.ok(!existsSync(first), 'the first profile is gone');
  assert.match(said.join(), /didn’t start in 5 s[\s\S]*still warming up[\s\S]*Trying again/);
  await b.stop();
});

test('Chrome that keeps failing gives up, and says what it said', async (t) => {
  const f = fake(t, "console.error('no display'); process.exitCode = 3;");
  await assert.rejects(startChrome(f.path, { wait: 10e3, log: () => {} }), /Chrome exited \(3\)[\s\S]*no display/);
  assert.equal(f.profiles().length, 2);
});

test('a path that isn’t there fails at once', async () => {
  const said = [];
  await assert.rejects(startChrome('/no/such/chrome', { log: (m) => said.push(m) }), /couldn’t be run/);
  assert.deepEqual(said, []);
});
