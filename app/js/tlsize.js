// How tall the timeline is. In a tall window it has its usual height; in a short one it
// shrinks, so the video and the list keep some room. Dragging the bar above it sets a height,
// in px, which holds until the window is too short for it. null is the usual height.

// px: the header and the footer, slimmer in a window 640 px tall or less, as in style.css.
export const SHORT = 640;
export const chromeHeight = (winH) => (winH <= SHORT ? 36 + 22 : 44 + 28);
export const MAIN_MIN = 200; // px always left for the list and the video
export const SNAP = 12; // px: this close to the usual height, it snaps back to it
export const STEP = 20; // px moved by one arrow key

// Record mode's timeline has the takes too, so it's taller.
const SIZES = { usual: [210, 290], share: [0.3, 0.4], least: [110, 180] };
const pick = (k, record) => SIZES[k][record ? 1 : 0];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const leastHeight = (record = false) => pick('least', record);
// The tallest it can be in a window `winH` tall.
export const mostHeight = (winH, record = false) => Math.max(leastHeight(record), winH - chromeHeight(winH) - MAIN_MIN);

// The usual height, as the CSS has it: a share of the window, at most 210 px (290 in Record).
export const usualHeight = (winH, record = false) =>
  clamp(Math.round(winH * pick('share', record)), leastHeight(record), Math.min(pick('usual', record), mostHeight(winH, record)));

// The height in px for a stored height.
export function heightOf(px, winH, record = false) {
  if (px === null || px === undefined) return usualHeight(winH, record);
  return clamp(Math.round(px), leastHeight(record), mostHeight(winH, record));
}

// The height to keep for a timeline dragged to `px` tall.
export function heightFor(px, winH, record = false) {
  if (!(winH > 0)) return null;
  if (Math.abs(px - usualHeight(winH, record)) <= SNAP) return null;
  return clamp(Math.round(px), leastHeight(record), mostHeight(winH, record));
}

// One arrow key from `px`: dir is +1 for taller, −1 for shorter.
export function stepHeight(px, dir, winH, record = false) {
  const now = heightOf(px, winH, record);
  const next = now + dir * STEP;
  // Passing the usual height stops there first.
  const usual = usualHeight(winH, record);
  if ((now < usual && next > usual) || (now > usual && next < usual)) return null;
  return heightFor(next, winH, record);
}

// A stored height, or null for the usual height when it's missing or doesn't make sense.
export function readHeight(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const v = Number(raw);
  return Number.isFinite(v) && v > 0 && v < 10000 ? v : null;
}
