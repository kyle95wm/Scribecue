// AI help for writing audio description: a chat about the scene and a draft of the
// selected block, from the person's own AI provider. Nothing is sent anywhere until they
// connect a provider and send a message or ask for a draft.
//
// Providers are called straight from the browser with the person's own key, or through
// OpenRouter's sign-in, or Ollama on their own computer. This file builds the requests and
// reads the replies; the drawer that uses it is in app.js.

import { refImages, REFS_INTRO, numberedIntro, ollamaRoom } from './characters.js';

export const PROVIDERS = {
  anthropic: {
    name: 'Claude (Anthropic)', keyUrl: 'https://console.anthropic.com/settings/keys',
    keyHint: 'sk-ant-…', defaultModel: 'claude-opus-5-6',
  },
  openai: { name: 'OpenAI', keyUrl: 'https://platform.openai.com/api-keys', keyHint: 'sk-…' },
  gemini: { name: 'Gemini (Google)', keyUrl: 'https://aistudio.google.com/app/apikey', keyHint: 'AIza…' },
  openrouter: { name: 'OpenRouter', keyUrl: 'https://openrouter.ai/settings/keys', keyHint: 'sk-or-…', signIn: true },
  ollama: { name: 'Ollama (on this computer)', local: true, base: 'http://localhost:11434' },
};

const ANTHROPIC_VERSION = '2026-10-21';
// Claude's current models, best first, then the ones before them. Anthropic's model list
// can't be read from a web page, so this is the list offered.
export const CLAUDE_MODELS = [
  'claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5', 'claude-fable-5-2',
  'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-1',
];
// The model a key is checked with. Not Opus 5.6 or Fable: they turn down accounts that keep
// no data at Anthropic, whose keys still work with the others.
const CLAUDE_KEY_CHECK = 'claude-haiku-5-5';
// Models that can hand a declined request on to another Claude model by themselves.
const CLAUDE_FALLBACKS = new Set([
  'claude-fable-5-2', 'claude-fable-5-1', 'claude-opus-5-6', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-6', 'claude-sonnet-5-5',
]);

// The instructions every provider gets.
export const SYSTEM = `You help a writer create audio description: short narration of what's on screen for blind and partially sighted viewers, read in the gaps between dialogue.

What to describe, most important first:
- What a listener needs to follow the story and couldn't get from the sound: the main characters, what they do, and where. Don't describe everything. Leave room for dialogue, songs that matter, important sounds and silence.
- People: what can be seen, such as build, age, hair, skin, eyes, clothes, expression and how they move. Describe everyone in the same factual way. Don't assume race, ethnicity or gender identity the story hasn't made clear.
- Expressions and body language, above all when they say something different from the words.
- Place, time of day and weather when they matter. Give directions from the viewer's side.
- Text on screen that matters and that no one says aloud: signs, messages, captions and the title, as written.
- Logos and credits when there's room, the main names first. Group them when time is short.
- A cut or camera angle only when it matters; then say where people are in the new shot.
- Montages: a few of the most telling images. Flashbacks, dreams and jumps in time: say so, tied to the characters, in the same words each time.

Names:
- Don't name someone until the dialogue or the story does, unless they're famous or the name is needed to avoid confusion. Never name someone the story keeps hidden.
- When the script first names someone, put a short description with the name.
- Keep the names, words and descriptions the script already uses for people, places and things.

How to write:
- Present tense, third person, plain and conversational. Match the film's words, genre and audience; keep it simple for young children.
- Strong, specific verbs rather than adverbs. Specific everyday words; a general word when unsure. Brand names only when they matter, and small details, such as shades, only when there's room. Clear pronouns.
- Describe, don't judge or interpret: no opinions, no explaining the plot, no "we see".
- Use current, respectful words for people.
- Don't censor. Describe violence, nudity and sex plainly, in words that suit the audience.
- Describe in step with the picture. Don't give away what's coming, such as a joke or a twist.

Timing: fit the time available. A description that runs past its gap gets in the way of the dialogue. Don't describe over dialogue or lyrics that matter. In tense or frightening scenes, leave the silences.

Video frames you're given are stills from the video, each with its timecode.`;

// The instructions with the English to use (englishFor in spelling.js) and the writer's
// notes, which can say what the frames can't. Notes for every project (Settings) come
// first: the team's style, what to leave out. The notes about this project come last, so
// they win where the two disagree.
export function withNotes(base, { english = '', general = '', notes = '', intro = "Follow them, and use the names they give:" } = {}) {
  const g = general.trim(), n = notes.trim();
  let s = base;
  if (english) s += `\n\n${english}`;
  if (g) s += `\n\nThe writer's notes for every project. Follow them:\n${g}`;
  if (n) s += `\n\nThe writer's notes about this video${g ? ', which come first where the two disagree' : ''}. ${intro}\n${n}`;
  return s;
}
export const systemWith = (notes = '', base = SYSTEM, general = '') => withNotes(base, { general, notes });

// The instructions for summarising scenes, before any drafting.
export const SCENE_SYSTEM = `You help a writer prepare audio description for blind and partially sighted viewers. Before they draft, you sum up each part of the video from stills and the subtitles, so later descriptions know who people are and what has happened.

Be factual and brief. Use the names the writer's notes or the dialogue give; otherwise describe people briefly by what can be seen ("a woman in a red coat"), the same way each time. Say when a name comes up for the first time, so drafts don't name someone too early. Don't guess at what the stills and dialogue don't show, such as race, ethnicity or gender identity. Tell what happens, not what the stills or subtitles are: "she finds her keys", not "the subtitle says she finds her keys".`;

// Drafts aim for this share of the block, since the voice's speed is only an estimate.
export const FIT_AIM = 0.9;
// How much fits in a block: the voice's characters per second times the block's length,
// at the block's reading speed, less a margin. About six characters make a word, with its space.
export function fitBudget(secs, cps = 15, speed = 1, aim = FIT_AIM) {
  const chars = Math.max(0, Math.floor(secs * cps * speed * aim));
  return { chars, words: Math.max(1, Math.floor(chars / 6)) };
}

// The fastest pace a draft may be read at, as a block speed: normal (1), fast or very fast.
export const PACES = [[1, 'normal (never faster)'], [1.15, 'fast (+15%)'], [1.3, 'very fast (+30%)']];
export const DEFAULT_PACE = 1.15;
export const toPace = (v) => (PACES.some(([p]) => p === v) ? v : DEFAULT_PACE);

// The speed a draft needs to be read in its block. said1: how long it takes at speed 1 (with
// the base speed); from: the block's speed now; max: the fastest it may go. A draft that fits
// at from keeps it. One that doesn't is sped up to fill FIT_AIM of the block, in 1% steps,
// but never past max. fits is false when it runs past even at max.
export function draftSpeed(said1, secs, from = 1, max = DEFAULT_PACE, runOver = 0.1) {
  const top = Math.max(from, max);
  if (!(said1 > 0) || said1 / from <= secs + runOver) return { speed: from, fits: true };
  if (said1 / top > secs + runOver) return { speed: top, fits: false };
  const aim = Math.ceil((said1 / (secs * FIT_AIM)) * 100 - 1e-6) / 100;
  return { speed: Math.min(top, Math.max(from, aim)), fits: true };
}

// What to ask when a draft runs past its block: said is how long it takes to read, in seconds.
export function shortenPrompt(text, said, secs, budget) {
  return [
    `This takes about ${said.toFixed(1)} s to read aloud, but the block is ${secs.toFixed(1)} s:`,
    `"${text.trim()}"`,
    `Shorten it to at most ${budget.words} words (${budget.chars} characters). Keep what matters most to the story.`,
    'Reply with only the description, without quotes or notes.',
  ].join('\n');
}

export const clock = (t) => {
  const ms = Math.round(Math.max(0, t) * 1000), s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
};

// The blocks around block i, so replies match the script and don't repeat it.
export function nearbyScript(cues, i, before = 4, after = 2) {
  const lines = [];
  for (let k = Math.max(0, i - before); k <= Math.min(cues.length - 1, i + after); k++) {
    const c = cues[k];
    lines.push(`${k === i ? '>' : ' '} #${k + 1} ${clock(c.start)}–${clock(c.end)}: ${c.text.trim() || '(empty)'}`);
  }
  return lines.join('\n');
}

// The subtitles either side of a block, so the description fits what's being said.
// dialogue: { before: [lines], after: [lines] }, from dialogueAround in aiscript.js.
// heard: words speech to text heard in the block itself, which the subtitles don't have.
function dialogueText({ before = [], after = [], heard = '' } = {}) {
  if (!before.length && !after.length && !heard) return '';
  const q = (l) => `  "${l}"`;
  return [
    ...(before.length || after.length ? ['Dialogue around it, from the subtitles:'] : []),
    ...(before.length ? ['Before:', ...before.map(q)] : []),
    ...(after.length ? ['After:', ...after.map(q)] : []),
    ...(heard ? [`Someone may be speaking during this block, with no subtitle: "${heard}". Keep the description short, and don't describe the speech.`] : []),
    '',
  ].join('\n');
}

// Where a block is in the story, from the scene summaries: { summary, story }, from
// sceneContext in aiscript.js.
function sceneText(scene) {
  if (!scene) return '';
  const lines = [
    scene.story ? `The story so far: ${scene.story}` : '',
    scene.summary ? `This scene, some of it still to come: ${scene.summary}` : '',
  ].filter(Boolean);
  return lines.length ? `${lines.join('\n')}\n` : '';
}

// What to ask for when drafting block i. budget from fitBudget. dialogue: the subtitles
// either side, when there's a dialogue lane. scene: from the scene summaries, if any.
// fast: what fits at the fastest pace drafts may use, when that's more than budget.
export function draftPrompt(cues, i, budget, frameTimes = [], dialogue = null, scene = null, fast = null) {
  const c = cues[i], secs = c.end - c.start;
  return [
    sceneText(scene),
    `Here is the script around block #${i + 1} (marked >):`,
    nearbyScript(cues, i),
    '',
    dialogueText(dialogue || {}),
    `Write the description for block #${i + 1}, from ${clock(c.start)} to ${clock(c.end)} (${secs.toFixed(1)} s). ` +
      `At most ${budget.words} words (${budget.chars} characters) fit when it's read aloud. Fewer is fine if that says it well.`,
    fast && fast.words > budget.words
      ? `If keeping to that would leave out something the viewer needs to follow the story, you may use up to ${fast.words} words (${fast.chars} characters), and it will be read a little faster. Don't use the extra room otherwise.`
      : '',
    c.text.trim() ? `It currently says: "${c.text.trim()}". Improve it, or write a better one.` : '',
    frameTimes.length ? `The frames are from ${frameTimes.map(clock).join(', ')}.` : 'There are no frames, so work from the script and say if you need to see the scene.',
    'Reply with only the description, without quotes or notes.',
  ].filter(Boolean).join('\n');
}

// Context for a chat message: where the writer is, and where that is in the story.
export function chatContext(cues, i, playhead, scene = null) {
  const at = `${sceneText(scene)}The playhead is at ${clock(playhead)}.`;
  if (i < 0) return at;
  return `${at} The selected block is #${i + 1}. The script around it:\n${nearbyScript(cues, i)}`;
}

// ---- requests

// Earlier messages keep their words but not their frames, beyond the last few: frames
// are most of what's sent, and older ones are rarely needed again.
export function recentFrames(messages, keep = 2) {
  let seen = 0;
  return messages.slice().reverse().map((m) => {
    if (m.role !== 'user' || !m.images?.length) return m;
    return ++seen <= keep ? m : { ...m, images: [] };
  }).reverse();
}

// Claude ties each reply's thinking to everything sent before it: the instructions, the
// characters' pictures and every earlier message, stills included. If any of that changes,
// Claude turns the whole request down. So a conversation with Claude goes back exactly as it
// was, and when something has to change, the earlier replies go back without their thinking.
export const CLAUDE_STILLS = 16; // the most stills in a conversation before older ones go

const isThinking = (b) => b.type === 'thinking' || b.type === 'redacted_thinking';
const withoutThinking = (m) => (m.raw ? { ...m, raw: m.raw.filter((b) => !isThinking(b)) } : m);
const samePictures = (a, b) => a.length === b.length && a.every((r, i) => r.label === b[i].label && r.data === b[i].data);

// The conversation to send Claude before a new turn. sent: what this returned as sent for
// the last request that was answered, or null. Returns { chat, sent }, to keep once this
// request is answered too.
export function claudeChat(chat, turn, { system, characters = [], sent = null }) {
  const now = { system, refs: refImages(characters) };
  const stills = [...chat, turn].reduce((n, m) => n + (m.images?.length || 0), 0);
  const full = stills > CLAUDE_STILLS;
  if (!full && sent && sent.system === system && samePictures(sent.refs, now.refs)) return { chat, sent };
  const kept = full ? recentFrames([...chat, turn]).slice(0, -1) : chat;
  return { chat: kept.map(withoutThinking), sent: now };
}

// Ollama's room for the words of a request, in tokens: 8,192, or more for a long chat,
// in steps of 4,096 so the model isn't reloaded for every message.
export function ollamaContext(system, messages) {
  const chars = system.length + messages.reduce((n, m) => n + (m.text?.length || 0), 0);
  const need = Math.ceil(chars / 3) + 4096 + 300 * messages.reduce((n, m) => n + (m.images?.length || 0), 0);
  return Math.max(8192, Math.ceil(need / 4096) * 4096);
}

// messages: [{ role: 'user' | 'assistant', text, images: [{ data (base64 JPEG), at }], raw }]
// raw is Claude's own content for an assistant turn, sent back unchanged.
// characters: the project's characters (characters.js). Their pictures go at the start of
// the first message, each after its name, so every request knows who is who.
export function buildRequest(provider, { key, model, base, system = SYSTEM, messages, characters = [] }) {
  const json = { 'Content-Type': 'application/json' };
  const refs = refImages(characters), first = messages.findIndex((m) => m.role === 'user');
  const refsOf = (m) => (refs.length && m === messages[first] ? refs : []);
  if (provider === 'anthropic') {
    const body = {
      model, max_tokens: 16000, stream: true, system,
      output_config: { effort: 'medium' },
      messages: messages.map((m) => ({
        role: m.role,
        content: m.role === 'assistant' ? (m.raw?.length ? m.raw : [{ type: 'text', text: m.text }]) : [
          ...(refsOf(m).length ? [{ type: 'text', text: REFS_INTRO }] : []),
          ...refsOf(m).flatMap((r) => [{ type: 'text', text: `${r.label}:` }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: r.data } }]),
          ...(m.images || []).map((im) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: im.data } })),
          { type: 'text', text: m.text },
        ],
      })),
    };
    const headers = {
      ...json, 'x-api-key': key, 'anthropic-version': ANTHROPIC_VERSION,
      'anthropic-dangerous-direct-browser-access': 'true',
    };
    const betas = [];
    if (CLAUDE_FALLBACKS.has(model)) { body.fallbacks = 'default'; betas.push('server-side-fallback-2026-07-01'); }
    // In case earlier thinking still doesn't match (see claudeChat): Claude leaves it out,
    // rather than turning the request down.
    if (messages.some((m) => m.raw?.some(isThinking))) {
      body.thinking = { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } };
      betas.push('thinking-binding-controls-2026-08-01');
    }
    if (betas.length) headers['anthropic-beta'] = betas.join(',');
    return { url: 'https://api.anthropic.com/v1/messages', headers, body };
  }
  if (provider === 'openai' || provider === 'openrouter') {
    const url = provider === 'openai' ? 'https://api.openai.com/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
    const headers = { ...json, Authorization: `Bearer ${key}` };
    if (provider === 'openrouter') headers['X-Title'] = 'Scribecue';
    return {
      url, headers,
      body: {
        model, stream: true,
        messages: [{ role: 'system', content: system }, ...messages.map((m) => ({
          role: m.role,
          content: m.role === 'assistant' || (!m.images?.length && !refsOf(m).length) ? m.text : [
            ...(refsOf(m).length ? [{ type: 'text', text: REFS_INTRO }] : []),
            ...refsOf(m).flatMap((r) => [{ type: 'text', text: `${r.label}:` }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${r.data}` } }]),
            { type: 'text', text: m.text },
            ...(m.images || []).map((im) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${im.data}` } })),
          ],
        }))],
      },
    };
  }
  if (provider === 'gemini') {
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
      headers: { ...json, 'x-goog-api-key': key },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [
            ...(refsOf(m).length ? [{ text: REFS_INTRO }] : []),
            ...refsOf(m).flatMap((r) => [{ text: `${r.label}:` }, { inline_data: { mime_type: 'image/jpeg', data: r.data } }]),
            ...(m.images || []).map((im) => ({ inline_data: { mime_type: 'image/jpeg', data: im.data } })), { text: m.text },
          ],
        })),
      },
    };
  }
  if (provider === 'ollama') {
    return {
      url: `${(base || PROVIDERS.ollama.base).replace(/\/+$/, '')}/api/chat`,
      headers: json,
      body: {
        model, stream: true,
        // Room for several frames and the script around a block. Ollama's default can be
        // smaller, and it quietly drops the start of anything that doesn't fit.
        // Each character's picture needs room too.
        // A chat that's been sent the script needs more: about 3 characters a token.
        options: { num_ctx: ollamaContext(system, messages) + ollamaRoom(refs.length) },
        messages: [{ role: 'system', content: system }, ...messages.map((m) => {
          // Ollama takes a message's pictures apart from its words, so they're numbered.
          const r = refsOf(m), images = [...r.map((x) => x.data), ...(m.images || []).map((im) => im.data)];
          return { role: m.role, content: r.length ? `${numberedIntro(characters)}\n\n${m.text}` : m.text, ...(images.length ? { images } : {}) };
        })],
      },
    };
  }
  throw new Error(`unknown provider ${provider}`);
}

// ---- replies

// The lines of a streamed body, as they arrive.
async function* lines(body) {
  const reader = body.getReader(), dec = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    rest += dec.decode(value || new Uint8Array(), { stream: !done });
    const parts = rest.split(/\r?\n/);
    rest = parts.pop();
    for (const p of parts) yield p;
    if (done) break;
  }
  if (rest) yield rest;
}
// Server-sent events: the JSON of each data: line.
async function* events(body) {
  for await (const l of lines(body)) {
    if (!l.startsWith('data:')) continue;
    const d = l.slice(5).trim();
    if (!d || d === '[DONE]') continue;
    try { yield JSON.parse(d); } catch { /* a keep-alive or a partial line */ }
  }
}

// Reads a streamed reply, calling onText with each piece of text. Returns
// { text, raw, stop } where raw is Claude's content to send back next turn.
export async function readReply(provider, response, onText = () => {}) {
  let text = '', stop = '';
  const add = (t) => { if (t) { text += t; onText(t, text); } };
  if (provider === 'anthropic') {
    const blocks = [];
    for await (const e of events(response.body)) {
      if (e.type === 'message_start') {
        const lost = (e.message?.input_transformations || []).filter((x) => x.reason === 'prefix_binding_mismatch');
        if (lost.length) console.warn(`Claude left out earlier thinking that no longer matched: ${lost.map((x) => x.path).join(', ')}`);
      } else if (e.type === 'content_block_start') blocks[e.index] = { ...e.content_block };
      else if (e.type === 'content_block_delta') {
        const b = blocks[e.index], d = e.delta;
        if (d.type === 'text_delta') { b.text = (b.text || '') + d.text; add(d.text); }
        else if (d.type === 'thinking_delta') b.thinking = (b.thinking || '') + d.thinking;
        else if (d.type === 'signature_delta') b.signature = (b.signature || '') + d.signature;
      } else if (e.type === 'message_delta') stop = e.delta?.stop_reason || stop;
      else if (e.type === 'error') throw new Error(e.error?.message || 'Claude stopped with an error');
    }
    // When another Claude model took over partway, the first one's thinking can't go back.
    const over = blocks.findLastIndex((b) => b?.type === 'fallback');
    return { text, raw: blocks.filter((b, i) => b && !(i < over && isThinking(b))), stop };
  }
  if (provider === 'openai' || provider === 'openrouter') {
    for await (const e of events(response.body)) {
      if (e.error) throw new Error(e.error.message || 'the provider stopped with an error');
      const ch = e.choices?.[0];
      add(ch?.delta?.content);
      if (ch?.finish_reason) stop = ch.finish_reason;
    }
    return { text, stop };
  }
  if (provider === 'gemini') {
    for await (const e of events(response.body)) {
      if (e.error) throw new Error(e.error.message || 'Gemini stopped with an error');
      const cand = e.candidates?.[0];
      for (const p of cand?.content?.parts || []) if (!p.thought) add(p.text);
      if (cand?.finishReason) stop = cand.finishReason;
      if (e.promptFeedback?.blockReason) stop = 'refusal';
    }
    return { text, stop };
  }
  // Ollama: one JSON object per line
  for await (const l of lines(response.body)) {
    if (!l.trim()) continue;
    let e;
    try { e = JSON.parse(l); } catch { continue; }
    if (e.error) throw new Error(e.error);
    add(e.message?.content);
    if (e.done) stop = e.done_reason || 'stop';
  }
  return { text, stop };
}

// Why a request failed, in words for the writer.
export async function failure(provider, response) {
  let msg = '';
  try {
    const j = await response.json();
    msg = (typeof j.error === 'string' ? j.error : j.error?.message || j.message || '').trim().replace(/\.+$/, '');
  } catch { /* not JSON */ }
  const who = PROVIDERS[provider]?.name || provider;
  if (response.status === 401 || response.status === 403 || (response.status === 400 && /api.?key/i.test(msg))) return `${who} didn't accept the key${msg ? `: ${msg}` : ''}. Check it in AI settings.`;
  if (response.status === 404) return `${who} doesn't know that model${msg ? `: ${msg}` : ''}. Pick another in AI settings.`;
  if (response.status === 429) return `${who} says too many requests or no credit left${msg ? `: ${msg}` : ''}.`;
  return `${who} answered ${response.status}${msg ? `: ${msg}` : ''}.`;
}

// ---- models

// The models this provider offers, best first where we know, otherwise by name.
// Only models that can look at the frames and write a description are offered; ones
// that can't, such as speech, image-making or text-only models, would only fail or
// mislead. Asking also checks the key, where the provider needs one.

// OpenAI's and Gemini's lists don't say what a model can do, so these are left out by
// name: speech and audio, image and video making, embeddings and search, code and agent
// models, and older models that can't see images.
const OPENAI_SKIP = /audio|realtime|transcribe|tts|speech|image|dall-e|sora|search|embedding|moderation|codex|computer-use|instruct|oss|^gpt-3\.5|^gpt-4(-\d|-turbo-preview|$)|^o1-mini|^o3-mini|^o1-preview/;
const GEMINI_SKIP = /embedding|aqa|imagen|veo|image|tts|audio|live|robotics|learnlm|-exp-\d{4}|gemini-1\.0|gemini-pro$/;
export const usefulOpenAI = (id) => /^(gpt|o\d|chatgpt)/.test(id) && !OPENAI_SKIP.test(id);
export const usefulGemini = (m) => (m.supportedGenerationMethods || []).includes('generateContent')
  && /gemini/.test(m.name) && !GEMINI_SKIP.test(m.name.replace(/^models\//, ''));
// On OpenRouter, ":batch" versions are for slow bulk work, not a draft you're waiting for.
export const usefulOpenRouter = (m) => {
  const a = m.architecture || {};
  return !/:batch$/.test(m.id) && (a.input_modalities || []).includes('image') && !(a.output_modalities || []).includes('image')
    && (a.output_modalities || ['text']).includes('text');
};

export async function listModels(provider, { key, base }, fetcher = fetch) {
  const get = async (url, headers = {}, opts = {}) => {
    const r = await fetcher(url, { headers, ...opts });
    if (!r.ok) throw new Error(await failure(provider, r));
    return r.json();
  };
  if (provider === 'anthropic') {
    // Counting tokens is free, and says whether the key works.
    await get('https://api.anthropic.com/v1/messages/count_tokens', {
      'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': ANTHROPIC_VERSION,
      'anthropic-dangerous-direct-browser-access': 'true',
    }, { method: 'POST', body: JSON.stringify({ model: CLAUDE_KEY_CHECK, messages: [{ role: 'user', content: 'Hi' }] }) });
    return [...CLAUDE_MODELS];
  }
  if (provider === 'openai') {
    const j = await get('https://api.openai.com/v1/models', { Authorization: `Bearer ${key}` });
    return (j.data || []).map((m) => m.id).filter(usefulOpenAI).sort();
  }
  if (provider === 'gemini') {
    const j = await get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { 'x-goog-api-key': key });
    return (j.models || []).filter(usefulGemini).map((m) => m.name.replace(/^models\//, '')).sort().reverse();
  }
  if (provider === 'openrouter') {
    if (key) await get('https://openrouter.ai/api/v1/key', { Authorization: `Bearer ${key}` }); // the list itself is public
    const j = await get('https://openrouter.ai/api/v1/models');
    return (j.data || []).filter(usefulOpenRouter).map((m) => m.id).sort();
  }
  // Ollama says what each downloaded model can do. One without "vision" can't see the
  // frames; a model Ollama is too old to describe is kept, rather than hidden by mistake.
  const root = (base || PROVIDERS.ollama.base).replace(/\/+$/, '');
  const j = await get(`${root}/api/tags`);
  const names = (j.models || []).map((m) => m.name).sort();
  const seeing = await Promise.all(names.map(async (name) => {
    try {
      const info = await get(`${root}/api/show`, { 'Content-Type': 'application/json' }, { method: 'POST', body: JSON.stringify({ model: name }) });
      return !Array.isArray(info.capabilities) || info.capabilities.includes('vision');
    } catch { return true; }
  }));
  return names.filter((_, k) => seeing[k]);
}

// ---- OpenRouter sign-in (OAuth with PKCE: no secret is needed in the page)

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function pkcePair() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  return { verifier, challenge };
}
export const openRouterAuthUrl = (callback, challenge) =>
  `https://openrouter.ai/auth?callback_url=${encodeURIComponent(callback)}&code_challenge=${challenge}&code_challenge_method=S256`;
export async function openRouterKey(code, verifier, fetcher = fetch) {
  const r = await fetcher('https://openrouter.ai/api/v1/auth/keys', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: 'S256' }),
  });
  if (!r.ok) throw new Error(await failure('openrouter', r));
  const j = await r.json();
  if (!j.key) throw new Error('OpenRouter didn’t send a key');
  return j.key;
}
