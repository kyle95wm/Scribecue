// Your own relay, set in .env: scripts/docker-addresses.sh puts it in the app Docker builds,
// and relay/deploy.mjs in the relay's settings. Neither changes a file git tracks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as stock from '../app/js/config.js';
import { localConfig } from '../relay/deploy.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');
const FILES = ['js/config.js', 'index.html', 'nginx.conf'];
const relayHost = new URL(stock.RELAY).host;

function build(t, env) {
  const dir = mkdtempSync(join(tmpdir(), 'scribecue-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'js'));
  copyFileSync(join(root, 'app/js/config.js'), join(dir, 'js/config.js'));
  copyFileSync(join(root, 'app/index.html'), join(dir, 'index.html'));
  copyFileSync(join(root, 'nginx.conf'), join(dir, 'nginx.conf'));
  const r = spawnSync('sh', [join(root, 'scripts/docker-addresses.sh'), dir, join(dir, 'nginx.conf')], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });
  const files = FILES.map((f) => readFileSync(join(dir, f), 'utf8'));
  return { ...r, files, config: () => import(`data:text/javascript,${encodeURIComponent(files[0])}`) };
}
const OWN = { SCRIBECUE_RELAY: 'wss://share.example.com', SCRIBECUE_WEB_APP: 'https://scribecue.example.com' };

test('with nothing in .env, the app and the relay are unchanged', (t) => {
  const r = build(t, {});
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.files, [read('app/js/config.js'), read('app/index.html'), read('nginx.conf')]);
  assert.equal(localConfig(read('relay/wrangler.toml'), {}), null);
});

test('your own relay goes into the app and both security policies', async (t) => {
  const r = build(t, OWN);
  assert.equal(r.status, 0, r.stderr);
  const c = await r.config();
  assert.equal(c.RELAY, 'wss://share.example.com');
  assert.equal(c.SIGNIN, 'https://share.example.com');
  assert.equal(c.WEB_APP, 'https://scribecue.example.com/', 'the closing slash is added');
  assert.equal(c.REPO, stock.REPO, 'updates still come from the same place');
  assert.deepEqual([c.GOOGLE_CLIENT_ID, c.GOOGLE_API_KEY], ['', ''], 'Google Drive is off until it’s set up');
  for (const f of r.files.slice(1)) {
    const csp = f.match(/connect-src ([^;"]+)/)[1].split(/\s+/);
    assert.ok(csp.includes('wss://share.example.com') && csp.includes('https://share.example.com'));
    assert.ok(!csp.some((s) => s.includes(relayHost)), 'the usual relay is gone');
  }
});

test('Google settings go in, and a relay alone has no web version', async (t) => {
  const c = await build(t, { SCRIBECUE_RELAY: 'wss://share.example.com/', SCRIBECUE_GOOGLE_CLIENT_ID: '12-ab.apps.googleusercontent.com', SCRIBECUE_GOOGLE_API_KEY: 'AIza_x-1' }).config();
  assert.equal(c.RELAY, 'wss://share.example.com');
  assert.equal(c.WEB_APP, '');
  assert.equal(c.GOOGLE_CLIENT_ID, '12-ab.apps.googleusercontent.com');
  assert.equal(c.GOOGLE_API_KEY, 'AIza_x-1');
});

test('a wrong address stops the build and says which', (t) => {
  for (const [env, says] of [
    [{ SCRIBECUE_RELAY: 'share.example.com' }, /SCRIBECUE_RELAY/],
    [{ SCRIBECUE_RELAY: "wss://a.com';alert(1)//" }, /SCRIBECUE_RELAY/],
    [{ SCRIBECUE_RELAY: 'wss://a.com\nx' }, /more than one line/],
    [{ ...OWN, SCRIBECUE_WEB_APP: 'http://a.com' }, /SCRIBECUE_WEB_APP/],
    [{ SCRIBECUE_WEB_APP: 'https://a.com' }, /need SCRIBECUE_RELAY/],
  ]) {
    const r = build(t, env);
    assert.notEqual(r.status, 0, JSON.stringify(env));
    assert.match(r.stderr, says);
  }
});

test('the relay is deployed at your address, for your pages, and keeps the rest of wrangler.toml', () => {
  const toml = read('relay/wrangler.toml');
  const r = localConfig(toml, { ...OWN, SCRIBECUE_ORIGINS: 'https://studio.example.ts.net/, https://scribecue.example.com' });
  assert.match(r.toml, /^routes = \[\{ pattern = "share\.example\.com", custom_domain = true \}\]$/m);
  assert.match(r.toml, /^ORIGINS = "https:\/\/scribecue\.example\.com,https:\/\/studio\.example\.ts\.net"$/m);
  assert.match(r.toml, /^GOOGLE_CLIENT_ID = ""$/m);
  const rest = (s) => s.split('\n').filter((l) => !/^(routes|ORIGINS|GOOGLE_CLIENT_ID) = |^# Written by/.test(l));
  assert.deepEqual(rest(r.toml), rest(toml));
  for (const env of [{ SCRIBECUE_RELAY: 'share.example.com' }, { SCRIBECUE_RELAY: 'wss://a.com/x' }, { ...OWN, SCRIBECUE_ORIGINS: 'nope' }, { SCRIBECUE_WEB_APP: 'https://a.com' }]) {
    assert.throws(() => localConfig(toml, env), /In \.env/);
  }
});

test('both Docker copies pass every address to the build', () => {
  const names = [...read('Dockerfile').matchAll(/^ARG (SCRIBECUE_\w+)=$/gm)].map((m) => m[1]);
  assert.equal(names.length, 4);
  for (const f of ['docker-compose.yml', 'docker-compose.dev.yml']) for (const n of names) assert.ok(read(f).includes(`${n}: \${${n}:-}`), `${n} in ${f}`);
  assert.match(read('.env.example'), /^# SCRIBECUE_ORIGINS=$/m);
});
