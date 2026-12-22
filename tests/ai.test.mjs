import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROVIDERS, SYSTEM, SCENE_SYSTEM, systemWith, withNotes, usefulOpenAI, usefulGemini, buildRequest, recentFrames, claudeChat, CLAUDE_STILLS, readReply, failure, listModels, fitBudget, shortenPrompt, nearbyScript, draftPrompt, draftSpeed, toPace, PACES, DEFAULT_PACE,
  pkcePair, openRouterAuthUrl, openRouterKey,
} from '../app/js/ai.js';

const turn = [{ role: 'user', text: 'Describe this.', images: [{ data: 'QUJD', at: 3 }] }];
const streamOf = (text) => new Response(text);

test('each provider gets the frames and words in its own format', () => {
  const a = buildRequest('anthropic', { key: 'k', model: 'claude-opus-5-5', messages: turn });
  assert.equal(a.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(a.headers['x-api-key'], 'k');
  assert.equal(a.headers['anthropic-dangerous-direct-browser-access'], 'true');
  assert.equal(a.body.stream, true);
  assert.equal(a.body.fallbacks, 'default');
  assert.equal(a.headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
  assert.deepEqual(a.body.messages[0].content[0], { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'QUJD' } });
  assert.ok(!('temperature' in a.body));
  for (const model of ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-fable-5-2']) {
    const n = buildRequest('anthropic', { key: 'k', model, messages: turn });
    assert.equal(n.body.model, model);
    assert.equal(n.body.fallbacks, 'default', model);
    assert.deepEqual(n.body.output_config, { effort: 'medium' });
    assert.equal(n.body.thinking, undefined); // always on: these models refuse other settings
  }
  // Haiku has no fallbacks
  const h = buildRequest('anthropic', { key: 'k', model: 'claude-haiku-5-5', messages: turn });
  assert.equal(h.body.fallbacks, undefined);
  assert.equal(h.headers['anthropic-beta'], undefined);

  const o = buildRequest('openai', { key: 'k', model: 'gpt-x', messages: turn });
  assert.equal(o.headers.Authorization, 'Bearer k');
  assert.equal(o.body.messages[0].role, 'system');
  assert.equal(o.body.messages[1].content[1].image_url.url, 'data:image/jpeg;base64,QUJD');

  const r = buildRequest('openrouter', { key: 'k', model: 'x/y', messages: turn });
  assert.equal(r.url, 'https://openrouter.ai/api/v1/chat/completions');

  const g = buildRequest('gemini', { key: 'k', model: 'gemini-x', messages: [...turn, { role: 'assistant', text: 'Ok' }] });
  assert.match(g.url, /models\/gemini-x:streamGenerateContent\?alt=sse$/);
  assert.equal(g.headers['x-goog-api-key'], 'k');
  assert.deepEqual(g.body.contents[0].parts[0], { inline_data: { mime_type: 'image/jpeg', data: 'QUJD' } });
  assert.equal(g.body.contents[1].role, 'model');

  const l = buildRequest('ollama', { model: 'llava', base: 'http://localhost:11434/', messages: turn });
  assert.equal(l.url, 'http://localhost:11434/api/chat');
  assert.deepEqual(l.body.messages[1].images, ['QUJD']);
  assert.ok(l.body.options.num_ctx >= 8192, 'room for frames and the script');
});

test('Claude’s own reply goes back unchanged on the next turn', () => {
  const raw = [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'text', text: 'Hi' }];
  const a = buildRequest('anthropic', { key: 'k', model: 'claude-opus-5-5', messages: [...turn, { role: 'assistant', text: 'Hi', raw }] });
  assert.deepEqual(a.body.messages[1].content, raw);
});

test('streamed replies are read for each provider', async () => {
  const seen = [];
  const claude = await readReply('anthropic', streamOf([
    'event: message_start', 'data: {"type":"message_start","message":{}}', '',
    'data: {"type":"content_block_start","index":0,"content_block":{"type":"thinking","thinking":""}}',
    'data: {"type":"content_block_delta","index":0,"delta":{"type":"signature_delta","signature":"abc"}}',
    'data: {"type":"content_block_start","index":1,"content_block":{"type":"text","text":""}}',
    'data: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"A woman "}}',
    'data: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"waves."}}',
    'data: {"type":"message_delta","delta":{"stop_reason":"end_turn"}}', '',
  ].join('\n')), (t) => seen.push(t));
  assert.equal(claude.text, 'A woman waves.');
  assert.deepEqual(seen, ['A woman ', 'waves.']);
  assert.equal(claude.stop, 'end_turn');
  assert.deepEqual(claude.raw, [{ type: 'thinking', thinking: '', signature: 'abc' }, { type: 'text', text: 'A woman waves.' }]);

  const openai = await readReply('openai', streamOf('data: {"choices":[{"delta":{"content":"Hi"}}]}\n\ndata: {"choices":[{"delta":{"content":" there"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n'));
  assert.equal(openai.text, 'Hi there');

  const gemini = await readReply('gemini', streamOf('data: {"candidates":[{"content":{"parts":[{"text":"thinking","thought":true},{"text":"Rain falls."}]}}]}\r\n\r\n'));
  assert.equal(gemini.text, 'Rain falls.');

  const ollama = await readReply('ollama', streamOf('{"message":{"content":"A "}}\n{"message":{"content":"dog."},"done":true,"done_reason":"stop"}\n'));
  assert.equal(ollama.text, 'A dog.');
  assert.equal(ollama.stop, 'stop');

  await assert.rejects(readReply('anthropic', streamOf('data: {"type":"error","error":{"message":"Overloaded"}}\n')), /Overloaded/);
});

test('failures say what to do', async () => {
  const r = new Response(JSON.stringify({ error: { message: 'invalid x-api-key' } }), { status: 401 });
  assert.match(await failure('anthropic', r), /didn't accept the key: invalid x-api-key\. Check it in AI settings/);
  assert.match(await failure('gemini', new Response('{"error":{"message":"API key not valid."}}', { status: 400 })), /didn't accept the key/);
  assert.match(await failure('ollama', new Response('{"error":"model \\"x\\" not found"}', { status: 404 })), /doesn't know that model/);
});

test('model lists keep chat models that can see frames', async () => {
  const fake = (json) => async () => new Response(JSON.stringify(json));
  assert.deepEqual(await listModels('openai', { key: 'k' }, fake({ data: [{ id: 'gpt-x' }, { id: 'text-embedding-3' }, { id: 'gpt-x-audio' }, { id: 'o9' }] })), ['gpt-x', 'o9']);
  // Ollama: only models that say they can see
  const ollama = async (url, o) => {
    if (url.endsWith('/api/tags')) return new Response(JSON.stringify({ models: [{ name: 'gemma3:12b' }, { name: 'llama3.1:8b' }, { name: 'old:1b' }] }));
    const name = JSON.parse(o.body).model;
    return new Response(JSON.stringify(name === 'old:1b' ? {} : { capabilities: name === 'gemma3:12b' ? ['completion', 'vision'] : ['completion', 'tools'] }));
  };
  assert.deepEqual(await listModels('ollama', {}, ollama), ['gemma3:12b', 'old:1b']); // a model too old to say is kept
  let asked;
  const claude = await listModels('anthropic', { key: 'k' }, async (url, o) => { asked = { url, o }; return new Response('{"input_tokens":8}'); });
  assert.equal(claude[0], 'claude-opus-5-6');
  assert.equal(claude[0], PROVIDERS.anthropic.defaultModel);
  for (const m of ['claude-sonnet-5-6', 'claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-1']) assert.ok(claude.includes(m), m);
  // The key is checked with a model that doesn't need Anthropic to keep data for 30 days.
  assert.equal(JSON.parse(asked.o.body).model, 'claude-haiku-5-5');
  assert.equal(asked.url, 'https://api.anthropic.com/v1/messages/count_tokens');
  assert.equal(asked.o.method, 'POST');
  assert.equal(asked.o.headers['x-api-key'], 'k');
  assert.deepEqual(await listModels('openrouter', {}, fake({ data: [
    { id: 'a', architecture: { input_modalities: ['text'], output_modalities: ['text'] } },
    { id: 'b', architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] } },
    { id: 'makes-pictures', architecture: { input_modalities: ['text', 'image'], output_modalities: ['image', 'text'] } },
    { id: 'b:batch', architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] } },
  ] })), ['b']);
  assert.deepEqual(await listModels('gemini', { key: 'k' }, fake({ models: [{ name: 'models/gemini-a', supportedGenerationMethods: ['generateContent'] }, { name: 'models/embedding', supportedGenerationMethods: ['embedContent'] }] })), ['gemini-a']);
  assert.deepEqual(await listModels('ollama', {}, fake({ models: [{ name: 'llava' }, { name: 'gemma3' }] })), ['gemma3', 'llava']);
});

test('drafts know how much fits and what is around them', () => {
  // Aims for 90% of the block, since the voice's speed is an estimate.
  assert.deepEqual(fitBudget(3, 15, 1), { chars: 40, words: 6 });
  assert.deepEqual(fitBudget(3, 15, 1.5), { chars: 60, words: 10 });
  assert.deepEqual(fitBudget(3, 15, 1, 1), { chars: 45, words: 7 });
  assert.deepEqual(fitBudget(0.2, 15, 1), { chars: 2, words: 1 });
  const cues = [
    { start: 1, end: 3, text: 'Mara walks in.' },
    { start: 5, end: 8.5, text: '' },
    { start: 10, end: 12, text: 'She sits.' },
  ];
  assert.match(nearbyScript(cues, 1), /^ {2}#1 00:00:01\.000–00:00:03\.000: Mara walks in\.\n> #2 00:00:05\.000–00:00:08\.500: \(empty\)\n {2}#3/);
  const p = draftPrompt(cues, 1, fitBudget(3.5), [5, 6.75]);
  assert.match(p, /block #2, from 00:00:05\.000 to 00:00:08\.500 \(3\.5 s\)/);
  assert.match(p, /At most 7 words \(47 characters\)/);
  assert.match(p, /frames are from 00:00:05\.000, 00:00:06\.750/);
  assert.match(p, /Reply with only the description/);
  assert.doesNotMatch(p, /currently says/);
});

test('OpenRouter sign-in uses PKCE and swaps the code for a key', async () => {
  const { verifier, challenge } = await pkcePair();
  assert.match(verifier, /^[\w-]{43}$/);
  assert.match(challenge, /^[\w-]{43}$/);
  assert.equal(openRouterAuthUrl('https://x.test/app/', challenge),
    `https://openrouter.ai/auth?callback_url=https%3A%2F%2Fx.test%2Fapp%2F&code_challenge=${challenge}&code_challenge_method=S256`);
  let sent;
  const key = await openRouterKey('c0de', verifier, async (url, o) => { sent = { url, body: JSON.parse(o.body) }; return new Response('{"key":"sk-or-1"}'); });
  assert.equal(key, 'sk-or-1');
  assert.deepEqual(sent, { url: 'https://openrouter.ai/api/v1/auth/keys', body: { code: 'c0de', code_verifier: verifier, code_challenge_method: 'S256' } });
  assert.ok(PROVIDERS.openrouter.signIn);
});

test('only the latest messages keep their frames', () => {
  const im = [{ data: 'x', at: 1 }];
  const msgs = [
    { role: 'user', text: 'one', images: im }, { role: 'assistant', text: 'a' },
    { role: 'user', text: 'two', images: im }, { role: 'assistant', text: 'b' },
    { role: 'user', text: 'three', images: im },
  ];
  const out = recentFrames(msgs);
  assert.deepEqual(out.map((m) => m.images?.length ?? null), [0, null, 1, null, 1]);
  assert.equal(out[0].text, 'one'); // the words stay
  assert.equal(msgs[0].images.length, 1); // and the conversation itself is unchanged
});

// Claude's own rule: each reply's thinking is signed with everything sent before it, and a
// request where that has changed, or where earlier thinking is missing, is turned down.
const prefixOf = (body, i) => JSON.stringify([body.system, body.messages.slice(0, i)]);
function strictClaude() {
  let chat = [], sent = null;
  return {
    get chat() { return chat; },
    ask(text, stills = 0, { system = 'S', characters = [], fails = false } = {}) {
      const turn = { role: 'user', text, images: Array.from({ length: stills }, (_, i) => ({ data: `${text}${i}`, at: i })) };
      const c = claudeChat(chat, turn, { system, characters, sent });
      const { body } = buildRequest('anthropic', { key: 'k', model: 'claude-opus-5-5', system, characters, messages: [...c.chat, turn] });
      body.messages.forEach((m, i) => {
        for (const b of m.role === 'assistant' ? m.content : []) if (b.type === 'thinking') assert.equal(b.signature, prefixOf(body, i), `thinking in message ${i} still matches`);
      });
      if (fails) return body;
      const raw = [{ type: 'thinking', thinking: '', signature: prefixOf(body, body.messages.length) }, { type: 'text', text: `re ${text}` }];
      chat = [...c.chat, turn, { role: 'assistant', text: `re ${text}`, raw }];
      sent = c.sent;
      return body;
    },
  };
}
const thinkingIn = (body) => body.messages.filter((m) => m.role === 'assistant' && m.content.some((b) => b.type === 'thinking')).length;
const stillsIn = (body) => body.messages.map((m) => m.content.filter((b) => b.type === 'image').length);

test('a conversation with Claude goes back unchanged, stills and all', () => {
  const c = strictClaude();
  for (const q of ['one', 'two', 'three']) c.ask(q, 3);
  const body = c.ask('four', 3);
  assert.deepEqual(stillsIn(body), [3, 0, 3, 0, 3, 0, 3]);
  assert.equal(thinkingIn(body), 3);
  assert.equal(body.thinking.block_binding.prefix_mismatch_behavior, 'drop_block');
});

test('older stills go once there are many, with the thinking that saw them', () => {
  const c = strictClaude();
  let most = 0, dropped = false;
  for (let i = 0; i < 20; i++) {
    const body = c.ask(`q${i}`, 3), n = stillsIn(body).reduce((a, b) => a + b, 0);
    most = Math.max(most, n);
    if (i && !thinkingIn(body)) { dropped = true; assert.equal(n, 6, 'the last two lots stay'); }
    assert.equal(body.messages.length, i * 2 + 1, 'the words stay');
  }
  assert.ok(dropped && most <= CLAUDE_STILLS);
});

test('new instructions or characters go to Claude without the thinking from before them', () => {
  const c = strictClaude(), mara = [{ id: 'a', name: 'Mara', about: '', pics: [{ data: 'QUJD', at: 1 }] }];
  c.ask('one', 1); c.ask('two', 1);
  assert.equal(thinkingIn(c.ask('draft', 1, { system: 'T' })), 0);
  assert.equal(thinkingIn(c.ask('again', 1, { system: 'T' })), 1);
  assert.equal(thinkingIn(c.ask('who', 1, { system: 'T', characters: mara })), 0);
  assert.equal(thinkingIn(c.ask('who else', 1, { system: 'T', characters: mara })), 1);
  // A removed character's picture doesn't go again.
  assert.doesNotMatch(JSON.stringify(c.ask('gone', 0, { system: 'T' }).messages), /QUJD/);
  // A request that failed changes nothing for the next.
  const before = c.chat;
  c.ask('lost', 1, { system: 'U', fails: true });
  assert.equal(c.chat, before);
  assert.equal(thinkingIn(c.ask('back', 1, { system: 'T' })), 1);
});

test('thinking from before another Claude model took over isn’t sent back', async () => {
  const on = (index, content_block) => `data: ${JSON.stringify({ type: 'content_block_start', index, content_block })}`;
  const r = await readReply('anthropic', streamOf([
    on(0, { type: 'thinking', thinking: '', signature: 'a' }), on(1, { type: 'text', text: 'Hi' }), on(2, { type: 'fallback' }),
    on(3, { type: 'thinking', thinking: '', signature: 'b' }), on(4, { type: 'text', text: ' there' }), '',
  ].join('\n')));
  assert.deepEqual(r.raw.map((b) => b.signature || b.type), ['text', 'fallback', 'b', 'text']);
});

test('project notes go with the instructions, and nothing extra goes without them', () => {
  assert.equal(systemWith(''), SYSTEM);
  assert.equal(systemWith('  \n '), SYSTEM);
  const s = systemWith('Mara: red coat.\nSet in Leeds.');
  assert.ok(s.startsWith(SYSTEM));
  assert.match(s, /notes about this video.*\nMara: red coat\.\nSet in Leeds\.$/s);
  // and they reach every provider
  for (const p of ['anthropic', 'openai', 'gemini', 'ollama']) {
    const r = JSON.stringify(buildRequest(p, { key: 'k', model: 'm', system: s, messages: [{ role: 'user', text: 'hi' }] }).body);
    assert.match(r, /Mara: red coat/, p);
  }
});

test('notes for every project go first, and the project’s own notes win', () => {
  assert.equal(withNotes(SYSTEM, { general: ' \n ', notes: '' }), SYSTEM);
  const g = systemWith('', SYSTEM, 'Skip the credits.');
  assert.ok(g.startsWith(SYSTEM));
  assert.match(g, /notes for every project.*\nSkip the credits\.$/s);
  assert.doesNotMatch(g, /about this video/);
  const both = systemWith('Mara: red coat.', SYSTEM, 'Skip the credits.');
  assert.ok(both.indexOf('Skip the credits.') < both.indexOf('Mara: red coat.'));
  assert.match(both, /about this video, which come first where the two disagree/);
  // project notes alone read as before
  assert.doesNotMatch(systemWith('Mara: red coat.'), /every project|disagree/);
});

test('the English to use comes after the instructions, before the notes', () => {
  const s = withNotes(SYSTEM, { english: 'Use American English.', general: 'Skip the credits.', notes: 'Mara: red coat.' });
  assert.ok(s.startsWith(`${SYSTEM}\n\nUse American English.\n\n`));
  assert.ok(s.indexOf('Use American English.') < s.indexOf('Skip the credits.'));
  // so the notes can still ask for something else
  assert.ok(s.indexOf('Skip the credits.') < s.indexOf('Mara: red coat.'));
  // the instructions themselves lean to neither English
  for (const w of [/programme/, /labell?ed/, /summari[sz]e/, /colou?r/]) assert.doesNotMatch(SYSTEM, w);
});

test('models that can’t see the frames or write a description aren’t offered', () => {
  const keep = ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-nano', 'gpt-5', 'gpt-5-mini', 'gpt-5.4', 'o1', 'o3', 'o4-mini', 'gpt-4-turbo', 'gpt-4-turbo-2024-04-09', 'chatgpt-4o-latest'];
  const skip = ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-0613', 'gpt-4-0125-preview', 'gpt-4-turbo-preview', 'o1-mini', 'o3-mini', 'gpt-image-1', 'dall-e-3', 'gpt-4o-audio-preview',
    'gpt-4o-realtime-preview', 'gpt-4o-search-preview', 'gpt-4o-transcribe', 'gpt-4o-mini-tts', 'text-embedding-3-large', 'omni-moderation-latest', 'gpt-5-codex', 'codex-mini-latest',
    'computer-use-preview', 'gpt-oss-120b', 'gpt-3.5-turbo-instruct', 'sora-2', 'tts-1', 'whisper-1'];
  for (const id of keep) assert.ok(usefulOpenAI(id), `${id} should be offered`);
  for (const id of skip) assert.ok(!usefulOpenAI(id), `${id} shouldn’t be offered`);
  const g = (name, methods = ['generateContent']) => usefulGemini({ name: `models/${name}`, supportedGenerationMethods: methods });
  for (const n of ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-3.8-flash', 'gemini-3.1-flash-lite']) assert.ok(g(n), n);
  for (const n of ['gemini-2.5-flash-image', 'gemini-2.5-flash-preview-tts', 'gemini-2.0-flash-live-001', 'gemini-embedding-001', 'gemini-pro', 'gemini-2.5-flash-native-audio-dialog']) assert.ok(!g(n), n);
  assert.ok(!g('gemini-2.5-flash', ['embedContent']));
});

test('a draft that runs long is asked to shorten', () => {
  const p = shortenPrompt(' "Mara crosses the empty square to the fountain." ', 4.26, 3, fitBudget(3));
  assert.match(p, /about 4\.3 s to read aloud, but the block is 3\.0 s/);
  assert.match(p, /"Mara crosses the empty square to the fountain\."/);
  assert.match(p, /at most 6 words \(40 characters\)/);
  assert.match(p, /Reply with only the description/);
});

test('every draft and chat gets the audio description style rules', () => {
  for (const rule of [
    /present tense/i, /no "we see"/, /Don't name someone until the dialogue or the story does/,
    /Don't assume race, ethnicity or gender identity/, /Don't censor/, /Don't give away what's coming/,
    /Don't describe over dialogue or lyrics that matter/, /same words each time|in the same words/,
  ]) assert.match(SYSTEM, rule);
  // Prompts stay neutral, so the English chosen under Spelling decides.
  assert.doesNotMatch(SYSTEM, /colour|programme|label/i);
  // Scene summaries keep the naming rules, so drafts don't name people too early.
  assert.match(SCENE_SYSTEM, /first time/);
  assert.match(SCENE_SYSTEM, /gender identity/);
});

test('a draft may offer a faster budget, for when it needs the room', () => {
  const cues = [{ start: 0, end: 2, text: 'A' }, { start: 4, end: 7, text: '' }];
  const plain = draftPrompt(cues, 1, fitBudget(3));
  assert.doesNotMatch(plain, /a little faster/);
  const p = draftPrompt(cues, 1, fitBudget(3), [], null, null, fitBudget(3, 15, 1.15));
  assert.match(p, /At most 6 words \(40 characters\)/);
  assert.match(p, /up to 7 words \(46 characters\), and it will be read a little faster/);
  assert.match(p, /Don't use the extra room otherwise/);
  // No more room at the faster pace, nothing to offer.
  assert.doesNotMatch(draftPrompt(cues, 1, fitBudget(3), [], null, null, fitBudget(3)), /faster/);
});

test('a draft is sped up only as much as it needs, and never past the fastest pace', () => {
  // Fits at the block's speed: left as it is.
  assert.deepEqual(draftSpeed(2.9, 3), { speed: 1, fits: true });
  assert.deepEqual(draftSpeed(3.1, 3), { speed: 1, fits: true }); // within the run-over
  assert.deepEqual(draftSpeed(0, 3), { speed: 1, fits: true });
  // Needs a little more: fills 90% of the block, in 1% steps.
  assert.deepEqual(draftSpeed(3.2, 3, 1, 1.15), { speed: 1.15, fits: true });
  assert.deepEqual(draftSpeed(3.2, 3, 1, 1.3), { speed: 1.19, fits: true });
  // Fits at the fastest pace but not with the margin: read at the fastest.
  assert.deepEqual(draftSpeed(3.4, 3, 1, 1.15), { speed: 1.15, fits: true });
  // Too long even at the fastest pace.
  assert.deepEqual(draftSpeed(4, 3, 1, 1.15), { speed: 1.15, fits: false });
  // Normal pace only: never sped up.
  assert.deepEqual(draftSpeed(3.4, 3, 1, 1), { speed: 1, fits: false });
  // Never slows a block already set faster than the fastest pace.
  assert.deepEqual(draftSpeed(3.4, 3, 1.3, 1.15), { speed: 1.3, fits: true });
  assert.deepEqual(draftSpeed(4.5, 3, 1.3, 1.15), { speed: 1.3, fits: false });
});

test('the fastest pace is one of the set choices, fast unless chosen', () => {
  assert.equal(DEFAULT_PACE, 1.15);
  assert.deepEqual(PACES.map(([v]) => v), [1, 1.15, 1.3]);
  assert.equal(toPace(1), 1);
  assert.equal(toPace(1.3), 1.3);
  assert.equal(toPace(undefined), 1.15);
  assert.equal(toPace(2), 1.15);
});

test('AI help messages can be selected and copied', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../app/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /#aiLog \.aimsg \{[^}]*user-select: text/);
});
