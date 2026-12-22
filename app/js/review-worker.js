// Makes a reviewer's video in the browser, for when ffmpeg isn't running: a smaller picture
// with the timecode and script on it, and the mix as its sound. It's read a piece at a time
// and written straight to the file chosen, so a long film never has to fit in memory.
//
//   in:  { cmd: 'look', video: File }
//   out: { type: 'done', can, sound }: whether this browser can make it, and has it sound
//   in:  { cmd: 'make', video, mix: Blob (16-bit WAV) or null, handle, fps, height, pauses,
//          timecode, subs: [{ start, end, text }] or null, look: { size, bg, pos } }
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

async function make({ video, mix, handle, fps, height: wanted, pauses, timecode, subs, look: style }) {
  const input = open(video), v = await input.getPrimaryVideoTrack();
  if (!v) throw new Error('the video has no picture');
  const { width, height } = plan.outSize(v.displayWidth, v.displayHeight, wanted);
  let wav = null;
  if (mix) wav = wavInfo(new DataView(await mix.slice(0, 4096).arrayBuffer()));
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
  const sound = wav && new M.AudioSampleSource({ codec: 'aac', bitrate });
  if (sound) output.addAudioTrack(sound);

  // The mix up to a time, half a second at a time, so the file is written in time order.
  let pos = wav?.start ?? 0;
  const frame = wav ? 2 * wav.channels : 1, end = wav ? wav.start + Math.min(wav.bytes, mix.size - wav.start) : 0;
  const soundTo = async (t) => {
    while (sound && pos < end && (pos - wav.start) / frame / wav.rate <= t) {
      const bytes = await mix.slice(pos, Math.min(end, pos + Math.round(wav.rate / 2) * frame)).arrayBuffer(), usable = bytes.byteLength - (bytes.byteLength % frame);
      if (!usable) { pos = end; break; }
      const sample = new M.AudioSample({ data: new Int16Array(bytes, 0, usable / 2), format: 's16', numberOfChannels: wav.channels, sampleRate: wav.rate, timestamp: (pos - wav.start) / frame / wav.rate });
      pos += bytes.byteLength;
      await sound.add(sample);
      sample.close();
    }
  };

  const drawTC = timecode && timecodePen(g, height), drawScript = subs && scriptPen(g, width, height, subs, style || {});
  let n = 0, told = -1, held = null;
  // Frames up to number to, all showing the picture held.
  const upTo = async (to) => {
    for (; n < to; n++) {
      const t = n / fps;
      await soundTo(t + 0.5);
      held.draw(g, 0, 0, width, height);
      drawTC?.(plan.frameTC(n, fps));
      drawScript?.(t + 0.001);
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
    picture.close(); sound?.close();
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
// The script, drawn once for each block and then copied onto each frame.
function scriptPen(g, width, height, blocks, style) {
  const at = plan.scriptAt(blocks), k = plan.scriptLook(style, height), layer = new OffscreenCanvas(width, height), p = layer.getContext('2d');
  p.font = `${k.font}px "DejaVu Sans", Verdana, Arial, sans-serif`;
  p.textAlign = 'center'; p.textBaseline = 'middle'; p.lineJoin = 'round';
  let was = null;
  return (t) => {
    const on = at(t);
    if (!on.length) { was = on; return; }
    if (on !== was) {
      was = on;
      p.clearRect(0, 0, width, height);
      const lines = on.flatMap((b) => plan.wrapLines(b.text, width - 2 * k.side - 2 * k.edge, (s) => p.measureText(s).width));
      const top = k.top ? k.margin : height - k.margin - lines.length * k.line;
      lines.forEach((s, i) => {
        const y = top + (i + 0.5) * k.line;
        if (k.box) {
          const w = p.measureText(s).width + 2 * k.edge;
          p.fillStyle = `rgba(0,0,0,${k.box})`; p.fillRect((width - w) / 2, top + i * k.line, w, k.line);
        } else {
          p.fillStyle = p.strokeStyle = 'rgba(0,0,0,0.5)'; p.lineWidth = 2 * k.edge;
          p.strokeText(s, width / 2 + 1.5 * k.edge, y + 1.5 * k.edge);
          p.strokeStyle = '#000'; p.strokeText(s, width / 2, y);
        }
        p.fillStyle = '#fff'; p.fillText(s, width / 2, y);
      });
    }
    g.drawImage(layer, 0, 0);
  };
}
