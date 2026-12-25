// Compares two tracks for the page, a stretch at a time (trackdiff.js), so the page stays free.
// In:  { id, cmd: 'try', mix, original }        -> { id, lag, sure, match, back }
//      { id, cmd: 'compare', mix, original, lag, part } -> { id, left, kept }
// mix and original: Float32Array, 16 kHz mono, from the same moment.
import { lagOf, compare, matchOf, ownFrames } from './trackdiff.js';

self.onmessage = ({ data: m }) => {
  try {
    if (m.cmd === 'try') {
      const { lag, sure } = lagOf(m.mix, m.original);
      postMessage({ id: m.id, lag, sure, match: matchOf(compare(m.mix, m.original, lag)), back: matchOf(compare(m.original, m.mix, -lag)) });
    } else {
      const { left, kept } = ownFrames(m.part, compare(m.mix, m.original, m.lag));
      postMessage({ id: m.id, left, kept }, [left.buffer, kept.buffer]);
    }
  } catch (e) { postMessage({ id: m.id, error: e.message || String(e) }); }
};
