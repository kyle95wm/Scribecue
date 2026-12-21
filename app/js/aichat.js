// The AI help chat's reach beyond the selected block: the AI can ask for the script or for
// stills from a stretch of the video, and suggest new words for any blocks. All of it is
// plain text in the reply, so it works the same with every provider, Ollama included.
//
// The AI asks with lines such as [[script 00:10:00–00:20:00]] or [[look 00:12:30–00:12:45]],
// and suggests with lines such as [[edit #12]] New words for the block. The drawer
// (aidrawer.js) answers the asks and shows the edits with Apply buttons.

import { clock } from './ai.js';

// How many times one question may ask for more before the AI has to answer.
export const MAX_ASKS = 3;
// Stills sent for one [[look]].
export const LOOK_STILLS = 6;
// The most script sent at once, in characters: about 15,000 tokens online, and less for
// Ollama, whose models have less room.
export const SCRIPT_ROOM = 60000, SCRIPT_ROOM_LOCAL = 16000;

// Added to the instructions for the chat, not for drafts.
export const CHAT_TOOLS = `In this chat you can see more of the project, and suggest changes to it.

To see more, reply with only one or more of these lines, and nothing else. Scribecue sends what you ask for, then you answer the writer:
[[script all]] — every block, with its times and the dialogue between them.
[[script 00:10:00–00:20:00]] — the same, between two times.
[[look 00:12:30–00:12:45]] — ${LOOK_STILLS} stills from the video between two times. Use it to check what's on screen.
Ask only for what the question needs. Don't ask again for what you've already been sent.

To suggest new words for blocks, put each on its own line, after anything you want to say:
[[edit #12]] The new words for block 12.
Use the block numbers from the script you've been sent. Write the whole new text of the block, keep it within the block's time, and suggest only blocks that need changing. The writer applies them or not.

Write times as HH:MM:SS.`;

// A time as the AI writes it: 1:02:03, 01:02:03.500, 12:30 or 12:30.5.
const TIME = String.raw`\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?`;
export function readClock(s) {
  const m = String(s).trim().replace(',', '.').match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.(\d+))?$/);
  if (!m) return NaN;
  const [h, mm, ss] = m[3] != null ? [+m[1], +m[2], +m[3]] : [0, +m[1], +m[2]];
  if (mm > 59 || ss > 59) return NaN;
  return h * 3600 + mm * 60 + ss + (m[4] ? +`0.${m[4]}` : 0);
}

const ASK = new RegExp(String.raw`^\s*\[\[\s*(script|look)\s*(all|(${TIME})\s*(?:–|—|-|to)\s*(${TIME}))?\s*\]\]\s*$`, 'i');
const EDIT = /^\s*\[\[\s*edit\s*#?(\d+)\s*\]\]\s*(.*)$/i;

// What a reply asks for, suggests and says. asks: [{ kind: 'script' | 'look', from, to }],
// with from 0 and to Infinity for all of it. edits: [{ n, text }], with the block's number
// as the AI gave it. text: the reply without those lines.
export function readChatReply(reply) {
  const asks = [], edits = [], kept = [];
  for (const line of String(reply).split(/\r?\n/)) {
    const a = line.match(ASK);
    if (a) {
      const kind = a[1].toLowerCase();
      let from = 0, to = Infinity;
      if (a[3]) {
        from = readClock(a[3]); to = readClock(a[4]);
        if (!(to > from)) [from, to] = [Math.min(from, to), Math.max(from, to)];
      } else if (kind === 'look') { kept.push(line); continue; } // a look needs times
      if (Number.isFinite(from)) { asks.push({ kind, from, to }); continue; }
    }
    const e = line.match(EDIT);
    if (e) {
      const text = e[2].trim().replace(/^["“]|["”]$/g, '').trim();
      if (text) { edits.push({ n: +e[1], text }); continue; }
    }
    kept.push(line);
  }
  // The last suggestion for a block wins.
  const last = new Map(edits.map((x) => [x.n, x]));
  return { asks, edits: [...last.values()], text: kept.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// The script between two times, for the AI: each block with its number, times and length,
// and the dialogue in time order between them. Cut short at room characters, saying where.
// lines: the dialogue lane's [{ start, end, text }]. Returns { text, blocks, cut }.
export function scriptText(cues, lines, from = 0, to = Infinity, room = SCRIPT_ROOM, cps = 15) {
  const items = [];
  cues.forEach((c, i) => { if (c.end > from && c.start < to) items.push({ at: c.start, s: `#${i + 1} ${clock(c.start)}–${clock(c.end)} (${(c.end - c.start).toFixed(1)} s): ${c.text.trim() || '(empty)'}` }); });
  const blocks = items.length;
  for (const l of lines || []) if (l.end > from && l.start < to && l.text?.trim()) items.push({ at: l.start, said: true, s: `    ${clock(l.start)} said: "${l.text.trim().replace(/\s*\n\s*/g, ' / ')}"` });
  items.sort((a, b) => a.at - b.at || (a.said ? 1 : -1));
  const span = to === Infinity && from === 0 ? 'The whole script' : `The script from ${clock(from)}${to === Infinity ? '' : ` to ${clock(to)}`}`;
  const head = `${span}: ${blocks} block${blocks === 1 ? '' : 's'}. Lines starting "said" are the dialogue, from the subtitles. Read aloud, a block holds about ${Math.round(cps)} characters a second.`;
  const out = [head];
  let size = head.length, cut = null;
  for (const it of items) {
    if (size + it.s.length + 1 > room) { cut = it.at; break; }
    out.push(it.s);
    size += it.s.length + 1;
  }
  if (cut != null) out.push(`(Cut short here, at ${clock(cut)}. Ask for the script from there if you need the rest.)`);
  if (!blocks && !items.length) out.push('(Nothing here yet.)');
  return { text: out.join('\n'), blocks, cut };
}

// What the AI knows about the project as a whole, with every chat message, so it knows
// what it can ask for.
export function projectSize(cues, duration) {
  const n = cues.length;
  return `The script has ${n} block${n === 1 ? '' : 's'}${duration > 0 ? `, and the video is ${clock(duration)} long` : ''}.`;
}

// What to show for an ask, in the conversation.
export function askLabel({ kind, from, to }, blocks = null, cut = null) {
  const span = to === Infinity ? (from === 0 ? 'all of it' : `from ${clock(from)}`) : `${clock(from)}–${clock(to)}`;
  if (kind === 'look') return `Sent ${LOOK_STILLS} stills, ${span}`;
  const size = blocks != null ? ` (${blocks} block${blocks === 1 ? '' : 's'}${cut != null ? `, cut short at ${clock(cut)}` : ''})` : '';
  return `Sent the script, ${span}${size}`;
}

// Times and block numbers in a reply, so the drawer can make them links. Returns the text
// in pieces: [{ text }, { text, at }, { text, n }].
const LINKS = new RegExp(String.raw`(?<![\d:.])(${TIME})(?![\d:])|(?<![\w#])#(\d+)\b`, 'g');
export function linkPieces(text) {
  const out = [];
  let last = 0;
  for (const m of String(text).matchAll(LINKS)) {
    const piece = m[1] ? { text: m[0], at: readClock(m[1]) } : { text: m[0], n: +m[2] };
    if (piece.at != null && !Number.isFinite(piece.at)) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push(piece);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

// The edits as they stand against the script now: each with its block's id and current
// words, or why it can't be used. cues: the script now.
export function resolveEdits(edits, cues) {
  return edits.map(({ n, text }) => {
    const c = cues[n - 1];
    if (!c) return { n, text, missing: true };
    return { n, text, id: c.id, before: c.text, same: c.text.trim() === text.trim() };
  });
}
