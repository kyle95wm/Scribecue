// Reads a WAV from another DAW off the page: first its levels, a slice at a time, then each
// take asked for. The file is never held in memory.
// in:  { type: 'scan', file } → { type: 'progress', done } … { type: 'scanned', fmt, levels, runs }
//      { type: 'take', id, a, z } → { type: 'take', id, pcm, duration, peak }
// out: or { type: 'error', id?, message }
import { wavInfo } from './bwf.js';
import { createLevels, speech, readTake } from './takeimport.js';

const SLICE = 4 * (1 << 20); // bytes, or the whole frames nearest to it
let file = null, fmt = null, use = [0];

async function scan(f) {
  file = f;
  fmt = await wavInfo(file);
  const lv = createLevels(fmt), frame = fmt.channels * fmt.bits / 8, step = Math.floor(SLICE / frame) * frame;
  for (let o = 0; o < fmt.len; o += step) {
    lv.push(new Uint8Array(await file.slice(fmt.at + o, fmt.at + Math.min(fmt.len, o + step)).arrayBuffer()));
    postMessage({ type: 'progress', done: Math.min(1, (o + step) / fmt.len) });
  }
  const end = lv.end();
  use = end.use;
  postMessage({ type: 'scanned', fmt, levels: end.levels, runs: speech(end.levels) });
}

self.onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'scan') return await scan(m.file);
    const t = await readTake(file, fmt, use, m.a, m.z);
    postMessage({ type: 'take', id: m.id, ...t }, [t.pcm.buffer]);
  } catch (e) {
    postMessage({ type: 'error', id: m.id, message: e.name === 'NotReadableError' ? 'the file has moved or changed' : e.message });
  }
};
