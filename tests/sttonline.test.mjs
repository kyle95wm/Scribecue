// Typing marked blocks with OpenRouter: the request, its names and cost, and what's said
// when it fails. OpenRouter itself is stood in for.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ONLINE_URL, blockRequest, costOf, namesFor, askOnline, BLOCK_CENTS_A_MINUTE, MAX_NAMES } from '../app/js/sttonline.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const answers = (...list) => { let n = 0; globalThis.fetch = async () => { const a = list[Math.min(n++, list.length - 1)]; if (a instanceof Error) throw a; return new Response(JSON.stringify(a[1] || {}), { status: a[0] }); }; return () => n; };

test('a block is sent with the names, and no timings are asked for', () => {
  const { url, init } = blockRequest(new Uint8Array([1, 2]), 'sk-test', ['Siobhán', 'Theo']);
  assert.equal(url, ONLINE_URL);
  assert.equal(init.headers.Authorization, 'Bearer sk-test');
  assert.equal(init.body.get('model'), 'openai/gpt-transcribe');
  assert.equal(init.body.get('response_format'), 'json');
  assert.deepEqual(init.body.getAll('keyterms[]'), ['Siobhán', 'Theo']);
  assert.deepEqual(init.body.getAll('timestamp_granularities[]'), []);
  assert.deepEqual(blockRequest(new Uint8Array(1), 'k').init.body.getAll('keyterms[]'), []);
});

test('names are the characters, then the accepted words, tidy and once each', () => {
  assert.deepEqual(namesFor([{ name: 'Mara' }, { name: '' }, { name: ' Theo\nLee ' }], ['Mara', '<Achterberg>', ' ']), ['Mara', 'Theo Lee', 'Achterberg']);
  assert.deepEqual(namesFor(), []);
  assert.equal(namesFor([{ name: 'Mara' }], Array.from({ length: 5000 }, (_, i) => `w${i}`)).length, MAX_NAMES);
});

test('the cost, in words', () => {
  assert.equal(costOf(60, BLOCK_CENTS_A_MINUTE), 'less than a cent');
  assert.equal(costOf(1200, BLOCK_CENTS_A_MINUTE), 'up to about 9 cents');
  assert.equal(costOf(3600, BLOCK_CENTS_A_MINUTE), 'up to about 27 cents');
});

test('a busy OpenRouter is asked again, but not for ever', async () => {
  let n = answers([429], [503], [200, { text: 'Mara waits.' }]);
  assert.deepEqual(await askOnline({ url: 'x' }, { where: 'here', wait: 1 }), { text: 'Mara waits.' });
  assert.equal(n(), 3);
  n = answers([503]);
  await assert.rejects(askOnline({ url: 'x' }, { where: 'here', wait: 1 }), /answered 503/);
  assert.equal(n(), 4);
});

test('a bad key, no credit and no connection each say so, once', async () => {
  for (const [answer, says] of [[[401], /didn’t accept the key. Check it in Settings$/], [[402], /no credit left/], [new TypeError('Failed to fetch'), /can’t be reached/]]) {
    const n = answers(answer);
    await assert.rejects(askOnline({ url: 'x' }, { where: 'Settings', wait: 1 }), says);
    assert.equal(n(), 1);
  }
});

test('Stop ends a wait to try again', async () => {
  answers([503]);
  const stop = new AbortController();
  setTimeout(() => stop.abort(), 20);
  await assert.rejects(askOnline({ url: 'x' }, { signal: stop.signal, where: 'here', wait: 60000 }), { name: 'AbortError' });
});
