import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanCharacters, sendable, labelOf, refImages, numberedIntro, cropRect, containRect, picSize, dragBox, ollamaRoom,
  MAX_PICS, MAX_CHARACTERS, REFS_INTRO,
} from '../app/js/characters.js';
import { buildRequest, recentFrames } from '../app/js/ai.js';
import { toProject, fromProject } from '../app/js/project.js';
import { buildReview, readReview } from '../app/js/qc.js';

const mara = { id: 'ch1', name: 'Mara', about: 'the sister', pics: [{ data: 'TUFSQQ==', at: 12.5 }, { data: 'TUFSQTI=', at: 80 }] };
const theo = { id: 'ch2', name: 'Theo', about: '', pics: [{ data: 'VEhFTw==', at: null }] };
const turn = [{ role: 'user', text: 'Describe this.', images: [{ data: 'RlJBTUU=', at: 3 }] }];

test('characters are cleaned: bad pictures, extra pictures and empty entries go', () => {
  const out = cleanCharacters([
    { ...mara, pics: [...mara.pics, { data: 'RVhUUkE=' }] },
    { id: 'ch3', name: '  Lou   Reed ', pics: [{ data: 'not base64!' }, { data: 'T0s=', at: -4 }] },
    { id: 'ch4', name: '', about: '', pics: [] },
    'junk', null,
    { id: 'ch1', name: 'Same id', pics: [] },
  ]);
  assert.equal(out.length, 3);
  assert.equal(out[0].pics.length, MAX_PICS);
  assert.deepEqual(out[1].pics, [{ data: 'T0s=', at: null }]);
  assert.equal(out[1].name, 'Lou Reed');
  assert.notEqual(out[2].id, 'ch1', 'a repeated id gets a new one');
  assert.equal(cleanCharacters(Array.from({ length: 60 }, (_, i) => ({ name: `P${i}` }))).length, MAX_CHARACTERS);
  assert.deepEqual(cleanCharacters('nope'), []);
});

test('only characters with a name and a picture are sent', () => {
  const list = [mara, { id: 'x', name: '', pics: theo.pics }, { id: 'y', name: 'No picture', pics: [] }, theo];
  assert.deepEqual(sendable(list).map((c) => c.name), ['Mara', 'Theo']);
  assert.equal(labelOf(mara), 'Mara (the sister)');
  assert.deepEqual(refImages(list), [
    { label: 'Mara (the sister)', data: 'TUFSQQ==' }, { label: 'Mara (the sister)', data: 'TUFSQTI=' }, { label: 'Theo', data: 'VEhFTw==' },
  ]);
  assert.match(numberedIntro(list), /Pictures 1 and 2: Mara \(the sister\)\.\nPicture 3: Theo\.\nThe pictures after picture 3 are stills/);
  assert.equal(numberedIntro([]), '');
});

test('each provider gets the pictures first, each after its name, then the frames', () => {
  const characters = [mara, theo];
  const a = buildRequest('anthropic', { key: 'k', model: 'claude-opus-5-5', messages: turn, characters }).body.messages[0].content;
  assert.deepEqual(a.slice(0, 3), [
    { type: 'text', text: REFS_INTRO }, { type: 'text', text: 'Mara (the sister):' },
    { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'TUFSQQ==' } },
  ]);
  assert.equal(a.at(-2).source.data, 'RlJBTUU=', 'the frame comes after the pictures');
  assert.equal(a.at(-1).text, 'Describe this.');

  const o = buildRequest('openai', { key: 'k', model: 'gpt-x', messages: [{ role: 'user', text: 'Hi' }], characters }).body.messages[1].content;
  assert.ok(Array.isArray(o), 'a message with no frames still sends the pictures');
  assert.equal(o[2].image_url.url, 'data:image/jpeg;base64,TUFSQQ==');
  assert.equal(o.at(-1).text, 'Hi');

  const g = buildRequest('gemini', { key: 'k', model: 'g', messages: turn, characters }).body.contents[0].parts;
  assert.deepEqual(g[1], { text: 'Mara (the sister):' });
  assert.deepEqual(g[2], { inline_data: { mime_type: 'image/jpeg', data: 'TUFSQQ==' } });

  const l = buildRequest('ollama', { model: 'gemma4', messages: turn, characters }).body;
  assert.deepEqual(l.messages[1].images, ['TUFSQQ==', 'TUFSQTI=', 'VEhFTw==', 'RlJBTUU=']);
  assert.match(l.messages[1].content, /^Pictures of people.*\n[\s\S]*Picture 3: Theo\.[\s\S]*\n\nDescribe this\.$/);
  assert.equal(l.options.num_ctx, 8192 + ollamaRoom(3));
});

test('in a chat, the pictures go once, at the start, and survive old frames being dropped', () => {
  const chat = [
    { role: 'user', text: 'one', images: [{ data: 'MQ==' }] }, { role: 'assistant', text: 'a' },
    { role: 'user', text: 'two', images: [{ data: 'Mg==' }] }, { role: 'assistant', text: 'b' },
    { role: 'user', text: 'three', images: [{ data: 'Mw==' }] }, { role: 'assistant', text: 'c' },
    { role: 'user', text: 'four', images: [] },
  ];
  const body = buildRequest('anthropic', { key: 'k', model: 'm', messages: recentFrames(chat), characters: [theo] }).body;
  const images = body.messages.map((m) => (Array.isArray(m.content) ? m.content.filter((c) => c.type === 'image').map((c) => c.source.data) : []));
  assert.deepEqual(images, [['VEhFTw=='], [], ['Mg=='], [], ['Mw=='], [], []]);
});

test('no characters, no change to the request', () => {
  for (const p of ['anthropic', 'openai', 'gemini', 'ollama']) {
    assert.deepEqual(buildRequest(p, { key: 'k', model: 'm', messages: turn, characters: [] }), buildRequest(p, { key: 'k', model: 'm', messages: turn }));
    assert.deepEqual(buildRequest(p, { key: 'k', model: 'm', messages: turn, characters: [{ id: 'z', name: 'Nameless pics', pics: [] }] }),
      buildRequest(p, { key: 'k', model: 'm', messages: turn }));
  }
});

test('a box over a letterboxed video becomes a crop in the video’s own pixels', () => {
  // A 1920 × 800 video in a 960 × 540 element: drawn 960 × 400, from y = 70.
  const shown = containRect(960, 540, 1920, 800);
  assert.deepEqual(shown, { x: 0, y: 70, w: 960, h: 400 });
  assert.deepEqual(cropRect({ x: 480, y: 170, w: 100, h: 200 }, shown, 1920, 800), { sx: 960, sy: 200, sw: 200, sh: 400 });
  // Running into the black bars is cut at the picture's edge.
  assert.deepEqual(cropRect({ x: 900, y: 0, w: 200, h: 200 }, shown, 1920, 800), { sx: 1800, sy: 0, sw: 120, sh: 260 });
  assert.equal(cropRect({ x: 10, y: 480, w: 100, h: 50 }, shown, 1920, 800), null, 'all in the bar');
  assert.deepEqual(cropRect(shown, shown, 1920, 800), { sx: 0, sy: 0, sw: 1920, sh: 800 }, 'the whole frame');
  assert.deepEqual(dragBox({ x: 500, y: 600 }, { x: 400, y: 10 }, shown), { x: 400, y: 70, w: 100, h: 400 });
});

test('pictures are saved small', () => {
  assert.deepEqual(picSize(1920, 800), { w: 256, h: 107 });
  assert.deepEqual(picSize(120, 260), { w: 118, h: 256 });
  assert.deepEqual(picSize(100, 80), { w: 100, h: 80 }, 'never made larger');
});

test('characters are saved with the project, and left out of a QC package', async () => {
  const saved = JSON.parse(JSON.stringify(toProject({ blocks: [], characters: [mara, theo, { id: 'e' }] })));
  assert.equal(saved.characters.length, 2);
  assert.deepEqual(fromProject(saved).characters, [mara, theo]);
  assert.equal('characters' in toProject({ blocks: [] }), false);
  assert.deepEqual(fromProject({ scribecue: 1, blocks: [] }).characters, []);
  const p = toProject({ blocks: [{ start: 3, end: 6, text: 'Mara arrives.' }], characters: [mara], settings: { mode: 'write', ttsBase: 1, ttsVoice: 'kokoro:bf_emma' } });
  const make = async (b) => ({ blob: new Blob([new Uint8Array(100)], { type: 'audio/wav' }), secs: b.end - b.start, voice: 'kokoro:bf_emma' });
  const r = await readReview(await buildReview(p, make));
  assert.equal('characters' in r.project, false);
  assert.equal(p.characters.length, 1, 'the project itself keeps them');
});
