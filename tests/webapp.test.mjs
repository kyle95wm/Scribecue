import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { GUIDES, repoPath } from '../app/js/guide.js';

const read = (p) => readFileSync(new URL(`../app/${p}`, import.meta.url), 'utf8');

test('the offline copy is named after the same version as the app', () => {
  const app = read('js/update.js').match(/export const VERSION = '([^']+)'/)[1];
  const sw = read('sw.js').match(/const VERSION = '([^']+)'/)[1];
  assert.equal(sw, app, 'update VERSION in app/sw.js to match app/js/update.js');
});

test('a new version’s offline copy is fetched fresh, not from the browser’s cache', async () => {
  // GitHub Pages lets browsers keep files for 10 minutes, so a release soon after a visit
  // once kept the old files under the new version's name.
  const { runInNewContext } = await import('node:vm');
  const added = [], on = {};
  const cache = { addAll: async (rs) => { added.push(...rs); }, add: async (r) => { added.push(r); } };
  runInNewContext(read('sw.js'), {
    self: { addEventListener: (type, f) => { on[type] = f; } }, URL, location: { origin: 'https://example.com' },
    Request: class { constructor(url, init = {}) { this.url = url; this.cache = init.cache; } },
    caches: { open: async () => cache },
  });
  let done;
  on.install({ waitUntil: (p) => { done = p; } });
  await done;
  assert.ok(added.length > 30);
  for (const r of added) assert.equal(typeof r === 'object' && r.cache, 'reload', `${r.url || r} may come from the browser’s cache`);
});

// The fetch handler, with a cache holding only index.html. net: what the network answers.
async function served(path, { mode = 'navigate', net = (u) => `network ${u}` } = {}) {
  const { runInNewContext } = await import('node:vm');
  const on = {};
  runInNewContext(read('sw.js'), {
    self: { addEventListener: (type, f) => { on[type] = f; } }, URL, location: { origin: 'https://example.com' },
    caches: { match: async (r) => ((r.url || r) === 'index.html' || String(r.url || r).endsWith('/index.html') ? 'the app' : undefined) },
    fetch: async (r) => net(r.url),
  });
  let answer;
  on.fetch({ request: { method: 'GET', mode, url: `https://example.com/${path}` }, respondWith: (p) => { answer = p; } });
  return answer;
}

test('a link to another page opens that page, not the app (#welcome Privacy link)', async () => {
  assert.equal(await served('privacy.html'), 'network https://example.com/privacy.html');
  // Offline, a page that isn't kept falls back to the app.
  assert.equal(await served('privacy.html', { net: () => { throw new TypeError('offline'); } }), 'the app');
});

test('every page the app links to is kept offline', () => {
  const files = read('sw.js').match(/const FILES = (\[[\s\S]*?\]);/)[1];
  for (const [, page] of read('index.html').matchAll(/href="([\w-]+\.html)"/g)) {
    assert.ok(files.includes(`'${page}'`), `${page} isn't kept offline (add it to FILES in app/sw.js)`);
  }
});

test('every file the offline copy keeps exists', () => {
  const list = read('sw.js').match(/const FILES = (\[[\s\S]*?\]);/)[1];
  const files = JSON.parse(list.replace(/'/g, '"').replace(/,\s*\]/, ']'));
  for (const f of files) if (f !== './') assert.ok(existsSync(new URL(`../app/${f}`, import.meta.url)), `${f} is missing`);
  // and every script the app loads is in it, so it works offline
  for (const js of ['qc', 'qcdrawer', 'qcplayer', 'extended', 'qc-worker', 'comments', 'commentsdrawer', 'bookmarks', 'bookmarksdrawer', 'app', 'browser', 'config', 'formats', 'project', 'tts', 'update', 'welcome', 'wave-worker', 'dialogue', 'polly', 'piper-engine', 'piper-worker', 'kokoro-engine', 'kokoro-worker', 'ai', 'aidrawer', 'nav', 'tour', 'keymap', 'keys', 'whatsnew', 'stt', 'whisper-worker', 'spelling', 'reminder', 'autosave', 'guide', 'offline', 'old', 'tmdb', 'findreplace', 'bulk', 'mp3', 'mp3-worker', 'mix-worker', 'audio', 'track-worker', 'ffcmd', 'codecs']) {
    assert.ok(files.includes(`js/${js}.js`), `js/${js}.js isn't kept offline`);
  }
});

test('every module the app imports is kept offline', async () => {
  const { readdirSync } = await import('node:fs');
  const files = read('sw.js').match(/const FILES = (\[[\s\S]*?\]);/)[1];
  for (const f of readdirSync(new URL('../app/js/', import.meta.url)).filter((n) => n.endsWith('.js'))) {
    for (const [, dep] of read(`js/${f}`).matchAll(/from '\.\/([\w-]+\.js)'/g)) {
      assert.ok(files.includes(`'js/${dep}'`), `js/${dep}, imported by ${f}, isn't kept offline`);
    }
  }
});

test('the app installs: its manifest names it and has the icons browsers need', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, 'Scribecue');
  assert.equal(m.display, 'standalone');
  const sizes = m.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
  for (const i of m.icons) assert.ok(existsSync(new URL(`../app/${i.src}`, import.meta.url)));
});

test('the copy in the repository is the Docker one; the web build switches it', () => {
  assert.match(read('js/config.js'), /export const HOSTED = false;/);
});

test('hidden buttons stay hidden, such as Install app until the browser offers it', () => {
  // Buttons are inline-flex, which beats the hidden attribute unless CSS says otherwise.
  assert.match(read('css/style.css'), /^button\[hidden\] \{ display: none; \}/m);
  assert.match(read('index.html'), /<button id="installBtn"[^>]* hidden/);
});

test('the guides and every screenshot they show are built in and kept offline', () => {
  const sw = read('sw.js');
  const shots = readdirSync(new URL('../docs/screenshots', import.meta.url)).filter((f) => f.endsWith('.png'));
  const samples = readdirSync(new URL('../docs/voices', import.meta.url)).filter((f) => f.endsWith('.mp3'));
  // Every guide the viewer has tabs for.
  const guides = Object.keys(GUIDES);
  for (const f of [...guides, ...shots.map((s) => `docs/screenshots/${s}`), ...samples.map((s) => `docs/voices/${s}`)]) {
    assert.ok(sw.includes(`'guides/${f}'`), `guides/${f} isn't kept offline (add it to GUIDES in app/sw.js)`);
  }
  const pages = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  const docker = readFileSync(new URL('../Dockerfile', import.meta.url), 'utf8');
  // The README and FEATURES at the top and the rest in Guides/, all copied into one guides/ folder.
  for (const f of guides) {
    assert.ok(existsSync(new URL(`../${repoPath(f)}`, import.meta.url)), `${repoPath(f)} is missing`);
  }
  assert.match(pages, /cp README\.md FEATURES\.md Guides\/\*\.md _site\/guides\//, 'pages.yml copies the README, FEATURES and Guides/ into the guides');
  assert.match(docker, /COPY README\.md FEATURES\.md Guides\/\*\.md \/usr\/share\/nginx\/html\/guides\//, 'the Dockerfile copies the README, FEATURES and Guides/ into the guides');
  // The voice samples the voices guide links to.
  assert.match(pages, /cp -R docs\/screenshots docs\/voices _site\/guides\/docs\//, 'pages.yml copies the voice samples');
  assert.match(docker, /COPY docs\/voices \/usr\/share\/nginx\/html\/guides\/docs\/voices/, 'the Dockerfile copies the voice samples');
  const voices = readFileSync(new URL('../Guides/VOICES.md', import.meta.url), 'utf8');
  for (const s of samples) assert.ok(voices.includes(`(../docs/voices/${s})`), `VOICES.md doesn't link to ${s}`);
});

test("the block editor's frame buttons and keys move the playhead to the block's new start", () => {
  const app = read('js/app.js');
  assert.match(app, /function nudgeFrame\(d\) \{[^}]*nudge\('move', d\);\s*if \(c && c\.start !== was\) seek\(c\.start\);/);
  for (const id of ['edBack', 'edFwd']) assert.match(app, new RegExp(`\\$\\('${id}'\\)\\.addEventListener\\('click', \\(e\\) => \\{ e\\.currentTarget\\.blur\\(\\); nudgeFrame\\(`));
  assert.match(app, /nudgeFrame\(e\.code === 'ArrowLeft' \? -frame\(\) : frame\(\)\);/);
});
