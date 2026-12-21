// Characters for AI help: a name, a few words, and up to two pictures of each person, cut
// from the video by the writer. They go with every AI request, so the model can tell who is
// who in the stills. Saved with the project, like its notes. No DOM here, so it can be tested.

export const MAX_PICS = 2; // pictures a character can have: a second for a costume change, or older
export const MANY = 12; // past this many characters with pictures, small models get confused
export const MAX_CHARACTERS = 40; // a hard stop, so a project file can't grow without end
export const PIC_SIZE = 256; // px: the longest side of a picture, enough to know a face
export const MIN_BOX = 16; // px on screen: a smaller box is taken as a click, not a drag
const MAX_NAME = 80, MAX_ABOUT = 200;
const B64 = /^[A-Za-z0-9+/]+=*$/;
const MAX_DATA = 200_000; // characters of base64: well over a 256 px JPEG

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const num = (v) => typeof v === 'number' && Number.isFinite(v);

export const newCharacterId = () => `ch${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// A picture: { data (base64 JPEG), at (seconds in the video, or null) }.
const cleanPic = (p) => (p && typeof p.data === 'string' && p.data.length <= MAX_DATA && B64.test(p.data)
  ? { data: p.data, at: num(p.at) && p.at >= 0 ? p.at : null } : null);

// [{ id, name, about, pics }], with anything malformed dropped. A character being written
// may have no name yet; it's kept, but not sent (see sendable).
export function cleanCharacters(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set(), out = [];
  for (const c of list) {
    if (!c || typeof c !== 'object') continue;
    const id = typeof c.id === 'string' && /^[\w-]{1,40}$/.test(c.id) && !seen.has(c.id) ? c.id : newCharacterId();
    seen.add(id);
    const pics = (Array.isArray(c.pics) ? c.pics : []).map(cleanPic).filter(Boolean).slice(0, MAX_PICS);
    const name = str(c.name, MAX_NAME), about = str(c.about, MAX_ABOUT);
    if (!pics.length && !name && !about) continue;
    out.push({ id, name, about, pics });
    if (out.length >= MAX_CHARACTERS) break;
  }
  return out;
}

// The characters that go to the AI: those with a name and a picture.
export const sendable = (list) => cleanCharacters(list).filter((c) => c.name && c.pics.length);

// How a character is named next to their picture: "Mara (the sister)".
export const labelOf = (c) => (c.about ? `${c.name} (${c.about})` : c.name);

// What's said before the pictures, so the model knows they're for recognising people and
// not stills from the scene. Naming rules still apply: knowing a face isn't the story
// naming them.
export const REFS_INTRO = 'Pictures of people in this video, from the writer, each after their name. They are not stills from this scene. Use them to tell who is who in the stills, and call these people by these names. A picture shows what someone looks like, not that the story has named them yet: the rules for names still apply. If you can\'t tell who someone is, describe them instead.';

// The pictures in order, each with its label: [{ label, data }].
export const refImages = (list) => sendable(list).flatMap((c) => c.pics.map((p) => ({ label: labelOf(c), data: p.data })));

// For a model that takes the pictures apart from the words (Ollama): which picture is whom,
// by number. "Picture 1 and 2: Mara (the sister). Picture 3: Theo."
export function numberedIntro(list) {
  let n = 0;
  const lines = sendable(list).map((c) => {
    const nums = c.pics.map(() => ++n);
    return `Picture${nums.length > 1 ? 's' : ''} ${nums.join(' and ')}: ${labelOf(c)}.`;
  });
  if (!lines.length) return '';
  return `${REFS_INTRO.replace('each after their name', 'numbered in the order they come')}\n${lines.join('\n')}\nThe pictures after picture ${n} are stills from the video.`;
}

// The part of the video a box drawn over it covers, in the video's own pixels. box and
// shown are in screen pixels, relative to the element: shown is where the picture is drawn
// inside it (it's letterboxed with object-fit: contain). Returns null for a box that misses
// the picture or is too small.
export function cropRect(box, shown, videoW, videoH) {
  const x0 = Math.max(box.x, shown.x), y0 = Math.max(box.y, shown.y);
  const x1 = Math.min(box.x + box.w, shown.x + shown.w), y1 = Math.min(box.y + box.h, shown.y + shown.h);
  if (x1 - x0 < MIN_BOX / 2 || y1 - y0 < MIN_BOX / 2 || !shown.w || !shown.h) return null;
  const kx = videoW / shown.w, ky = videoH / shown.h;
  const sx = Math.round((x0 - shown.x) * kx), sy = Math.round((y0 - shown.y) * ky);
  return { sx, sy, sw: Math.max(1, Math.min(videoW - sx, Math.round((x1 - x0) * kx))), sh: Math.max(1, Math.min(videoH - sy, Math.round((y1 - y0) * ky))) };
}

// Where a picture of aspect videoW:videoH is drawn in a box of w × h, with object-fit: contain.
export function containRect(w, h, videoW, videoH) {
  if (!videoW || !videoH || !w || !h) return { x: 0, y: 0, w, h };
  const k = Math.min(w / videoW, h / videoH), pw = videoW * k, ph = videoH * k;
  return { x: (w - pw) / 2, y: (h - ph) / 2, w: pw, h: ph };
}

// The size to save a crop at: no side over max, never larger than the crop.
export function picSize(w, h, max = PIC_SIZE) {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

// The box a drag made, from where it started to where it is, kept inside the picture.
export function dragBox(a, b, shown) {
  const cx = (v) => Math.max(shown.x, Math.min(shown.x + shown.w, v));
  const cy = (v) => Math.max(shown.y, Math.min(shown.y + shown.h, v));
  const x0 = cx(Math.min(a.x, b.x)), x1 = cx(Math.max(a.x, b.x)), y0 = cy(Math.min(a.y, b.y)), y1 = cy(Math.max(a.y, b.y));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// Extra room an Ollama model needs for the pictures, in tokens: about 300 each, in whole K.
export const ollamaRoom = (pictures) => Math.ceil(pictures * 300 / 1024) * 1024;
