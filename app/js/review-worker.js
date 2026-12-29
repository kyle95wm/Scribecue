// Makes a reviewer's video in the browser, for when ffmpeg isn't running: a smaller picture
// with the timecode on it, and the mix as its sound. A second mix is another track to switch
// to. It's read a piece at a time
// and written straight to the file chosen, so a long film never has to fit in memory.
//
//   in:  { cmd: 'look', video: File }
//   out: { type: 'done', can, sound }: whether this browser can make it, and has it sound
//   in:  { cmd: 'make', video, mixes: [{ blob: 16-bit WAV, name }], handle, fps, height, pauses }
//   out: { type: 'progress', done }  ...  then { type: 'done' }
//        or { type: 'error', message }
importScripts('../vendor/mediabunny.js');
const M = self.Mediabunny;
let plan = null, wavInfo = null;

self.onmessage = async ({ data: job }) => {
  try {
    if (!plan) { plan = await import('./reviewplan.js'); ({ wavInfo } = await import('./muxplan.js')); }
    postMessage({ type: 'done', ...(await (job.cmd === 'look' ? look(job) : make(job))) });
  } catch (e) {
    postMessage({ type: 'error', message: e?.message || String(e) });
  }
};

const open = (video) => new M.Input({ source: new M.BlobSource(video), formats: M.ALL_FORMATS });

async function look({ video }) {
  const input = open(video), v = await input.getPrimaryVideoTrack();
  if (!v || !(await v.canDecode())) return { can: false, sound: false };
  const { width, height } = plan.outSize(v.displayWidth, v.displayHeight);
  return { can: await M.canEncodeVideo('avc', { width, height, bitrate: plan.reviewBitrate(width, height, 30) }), sound: !!(await input.getPrimaryAudioTrack()) };
}

async function make({ video, mixes, handle, fps, height: wanted, pauses }) {
  const input = open(video), v = await input.getPrimaryVideoTrack();
  if (!v) throw new Error('the video has no picture');
  const { width, height } = plan.outSize(v.displayWidth, v.displayHeight, wanted);
  const sounds = [];
  for (const { blob, name } of mixes) {
    const wav = wavInfo(new DataView(await blob.slice(0, 4096).arrayBuffer()));
    sounds.push({ blob, name, wav, frame: 2 * wav.channels, pos: wav.start, end: wav.start + Math.min(wav.bytes, blob.size - wav.start) });
  }
  const wav = sounds[0]?.wav;
  const bitrate = 192000;
  if (wav && !(await M.canEncodeAudio('aac', { numberOfChannels: wav.channels, sampleRate: wav.rate, bitrate }))) {
    importScripts('../vendor/mediabunny-aac.js');
    self.MediabunnyAacEncoder.registerAacEncoder();
  }
  const mixSecs = wav ? wav.bytes / 2 / wav.channels / wav.rate : 0;
  const programme = await input.computeDuration() || 0;
  const total = (pauses.length && mixSecs) || programme + pauses.reduce((n, p) => n + p.secs, 0) || 1;

  const writable = await handle.createWritable();
  const output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: false }), target: new M.StreamTarget(writable, { chunked: true }) });
  const canvas = new OffscreenCanvas(width, height), g = canvas.getContext('2d', { alpha: false });
  // A picture that can be jumped to every 2 seconds, so going back and forth is quick.
  const picture = new M.VideoSampleSource({ codec: 'avc', bitrate: plan.reviewBitrate(width, height, fps), keyFrameInterval: 2 });
  output.addVideoTrack(picture);
  // Only the first is on, so a player doesn't play them together.
  sounds.forEach((s, i) => {
    s.source = new M.AudioSampleSource({ codec: 'aac', bitrate });
    output.addAudioTrack(s.source, { ...(s.name ? { name: s.name } : {}), disposition: { default: !i } });
  });

  // The sound up to a time, half a second at a time, so the file is written in time order.
  const at = ({ pos, wav: w, frame }) => (pos - w.start) / frame / w.rate;
  const soundTo = async (t) => {
    // Half a second of each in turn, so neither track waits for the other.
    for (let more = true; more;) {
      more = false;
      for (const s of sounds) {
        if (s.pos >= s.end || at(s) > t) continue;
        const { wav: w, frame } = s;
        const bytes = await s.blob.slice(s.pos, Math.min(s.end, s.pos + Math.round(w.rate / 2) * frame)).arrayBuffer(), usable = bytes.byteLength - (bytes.byteLength % frame);
        if (!usable) { s.pos = s.end; continue; }
        const sample = new M.AudioSample({ data: new Int16Array(bytes, 0, usable / 2), format: 's16', numberOfChannels: w.channels, sampleRate: w.rate, timestamp: at(s) });
        s.pos += bytes.byteLength;
        await s.source.add(sample);
        sample.close();
        more = true;
      }
    }
  };

  const drawTC = timecodePen(g, height);
  let n = 0, told = -1, held = null;
  // Frames up to number to, all showing the picture held.
  const upTo = async (to) => {
    for (; n < to; n++) {
      const t = n / fps;
      await soundTo(t + 0.5);
      held.draw(g, 0, 0, width, height);
      drawTC(plan.frameTC(n, fps));
      const f = new M.VideoSample(canvas, { timestamp: t, duration: 1 / fps });
      await picture.add(f);
      f.close();
      const done = Math.min(1, t / total);
      if (done - told >= 0.005) { told = done; postMessage({ type: 'progress', done }); }
    }
  };
  try {
    await output.start();
    const shown = plan.pausedTime(pauses);
    let start = null, over = 0;
    for await (const s of new M.VideoSampleSink(v).samples()) {
      // As ffmpeg: with pauses, the first picture is the start.
      start ??= pauses.length ? s.timestamp : 0;
      const at = shown(s.timestamp - start);
      if (held) { await upTo(plan.firstFrame(at, fps)); held.close(); }
      held = s;
      over = at + (s.duration || 1 / fps);
    }
    if (!held) throw new Error('the video’s picture couldn’t be read');
    // The last picture goes on as long as an extended video's sound.
    await upTo(Math.max(n + 1, Math.round((pauses.length && mixSecs ? Math.max(over, mixSecs) : over) * fps)));
    held.close();
    await soundTo(Infinity);
    picture.close(); for (const s of sounds) s.source.close();
    await output.finalize();
  } catch (e) {
    held?.close();
    await output.cancel().catch(() => {});
    await writable.abort?.().catch(() => {});
    throw e;
  }
  return {};
}

// The timecode at the top left, on a box: a twenty-fourth of the height, as ffmpeg's. Each
// character has a place of its own, drawn once, so the numbers don't shift about.
function timecodePen(g, height) {
  const size = height / 24, pad = 6, left = Math.round(height / 72), font = `${size}px "DejaVu Sans Mono", Menlo, Consolas, "Courier New", monospace`;
  g.font = font;
  const step = Math.ceil(Math.max(...[...'0123456789'].map((c) => g.measureText(c).width))), box = { w: step * 11 + pad * 2, h: Math.round(size * 1.05) + pad * 2 };
  const glyphs = new Map([...'0123456789:;'].map((c) => {
    const o = new OffscreenCanvas(step, box.h), p = o.getContext('2d');
    p.font = font; p.fillStyle = '#fff'; p.textAlign = 'center'; p.textBaseline = 'middle';
    p.fillText(c, step / 2, box.h / 2);
    return [c, o];
  }));
  return (tc) => {
    g.fillStyle = 'rgba(0,0,0,0.67)';
    g.fillRect(left - pad, left - pad, box.w, box.h);
    [...tc].forEach((c, i) => g.drawImage(glyphs.get(c), left + i * step, left - pad));
  };
}
