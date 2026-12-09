// Diagnostics: what to send with a problem report, gathered in this browser and shown in
// Settings to copy or save. Nothing is sent anywhere. Recent errors, warnings, messages and
// actions are kept in memory only, and file names are left out unless asked for.

export const MAX_LOG = 200;
const MAX_TEXT = 500;

// The last `max` things that happened: { at, kind, text }, with { count, first } once the
// same thing happens again. kind: 'error', 'warning', 'message' or 'action'. An error that
// comes back moves to the end rather than taking another place, so one error repeating
// can't push out what came before it. An action counts as a repeat only straight after
// itself, so the order of what was done stays.
const NEAR = 10;
export function createLog(max = MAX_LOG, clock = () => Date.now()) {
  const entries = [];
  return {
    add(kind, text) {
      const t = String(text ?? '').replace(/\s+/g, ' ').trim();
      if (!t) return;
      const short = t.length > MAX_TEXT ? t.slice(0, MAX_TEXT - 1) + '…' : t, now = clock();
      const from = kind === 'action' ? entries.length - 1 : entries.length - NEAR;
      for (let i = entries.length - 1; i >= Math.max(0, from); i--) {
        const e = entries[i];
        if (e.kind !== kind || e.text !== short) continue;
        entries.splice(i, 1);
        entries.push({ ...e, at: now, count: (e.count || 1) + 1, first: e.first ?? e.at });
        return;
      }
      entries.push({ at: now, kind, text: short });
      if (entries.length > max) entries.splice(0, entries.length - max);
    },
    get entries() { return entries.map((e) => ({ ...e })); },
  };
}

// Where in the code something happened, from a stack: up to `n` places as file:line,
// innermost first, without the address. The report's own code is left out.
export function frames(stack, n = 4) {
  const out = [];
  for (const line of String(stack ?? '').split('\n')) {
    const m = /([^/\s()@]+\.m?js):(\d+)(?::\d+)?\)?\s*$/.exec(line);
    if (!m || m[1] === 'diagnostics.js') continue;
    out.push(`${m[1]}:${m[2]}`);
    if (out.length >= n) break;
  }
  return out;
}
const at = (places) => (places.length ? ` (at ${places.join(' < ')})` : '');

// One line for anything thrown or logged. Errors say where they came from.
export function describe(v) {
  if (v instanceof Error || (v && typeof v === 'object' && 'message' in v && 'name' in v)) {
    const msg = String(v.message ?? '');
    return `${v.name}: ${msg.length > 300 ? msg.slice(0, 299) + '…' : msg}${at(frames(v.stack))}`;
  }
  if (typeof v === 'string') return v;
  try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
}

const secs = (ms) => (ms < 1e3 ? `${Math.round(ms)} ms` : ms < 10e3 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 1000)} s`);

// Errors track has logged already, so they aren't logged again when nothing catches them.
const logged = new WeakSet();

// Runs fn as an action in the log: its start, then how long it took, or how it failed.
// The failure still reaches the caller. name says what it is, never what's in the project.
export async function track(log, name, fn, clock = () => performance.now()) {
  const t0 = clock();
  log.add('action', name);
  try {
    const out = await fn();
    log.add('action', `${name}: ended after ${secs(clock() - t0)}`);
    return out;
  } catch (e) {
    if (e && typeof e === 'object') logged.add(e);
    log.add('error', `${name} failed after ${secs(clock() - t0)}: ${describe(e)}`);
    throw e;
  }
}

// Adds the page's errors, and what it logs as errors and warnings, to the log. The console
// still shows them as before.
export function watchErrors(log, w = globalThis) {
  w.addEventListener?.('error', (e) => {
    if (!e.message) return; // a file that failed to load, already reported where it's used
    const places = frames(e.error?.stack);
    if (!places.length && e.filename) places.push(`${e.filename.replace(/^.*\//, '')}:${e.lineno}`);
    log.add('error', e.message + at(places));
  });
  w.addEventListener?.('unhandledrejection', (e) => { if (!(e.reason && typeof e.reason === 'object' && logged.has(e.reason))) log.add('error', describe(e.reason)); });
  for (const [level, kind] of [['error', 'error'], ['warn', 'warning']]) {
    const real = w.console?.[level];
    if (!real) continue;
    // Without an error to say where, the place that logged it does.
    w.console[level] = (...args) => {
      const where = args.some((a) => a instanceof Error) ? '' : at(frames(new Error().stack, 2));
      log.add(kind, args.map(describe).join(' ') + where);
      real.apply(w.console, args);
    };
  }
}

// Typical and slowest of some durations, in ms.
export function spread(ms) {
  if (!ms.length) return null;
  const s = [...ms].sort((a, b) => a - b);
  return { n: s.length, typical: s[Math.floor((s.length - 1) / 2)], slowest: s[s.length - 1] };
}

// How long a picture can stay the same while the film moves on, in seconds of film.
export const FREEZE_AFTER = 3;
const MOVED = 0.5, JUMPED = 1, STEP = 1, KEEP = 20;

// Whether the picture really changes, which the browser's own events can't say: a decoder
// can finish a jump, and the sound can play on, with the same frame on screen. Fed from the
// video's events, with times in seconds of film and `at` in ms. Nothing here runs per frame.
export function pictureWatch() {
  const jumps = [];
  let frameTime = null, lastTime = null, jumpAt = null, stuck = 0, freezes = 0, longest = 0;
  const thaw = () => {
    if (stuck >= FREEZE_AFTER) { freezes++; longest = Math.max(longest, stuck); }
    stuck = 0;
  };
  return {
    get jumping() { return jumpAt != null; },
    // A picture was shown. During a jump, only one from somewhere else ends it.
    frame(time, at) {
      thaw();
      const moved = frameTime == null || Math.abs(time - frameTime) >= MOVED;
      frameTime = time;
      lastTime = time;
      if (jumpAt == null || !moved) return;
      jumps.push(at - jumpAt);
      if (jumps.length > KEEP) jumps.shift();
      jumpAt = null;
    },
    // The film has reached `time` while playing. Steps are capped, so a page that was busy
    // for a while doesn't look like a frozen picture.
    playing(time) {
      if (lastTime != null && time > lastTime) stuck += Math.min(time - lastTime, STEP);
      lastTime = time;
    },
    // A jump began. A small step may land on the same frame, so no new picture comes.
    jump(time, at) {
      thaw();
      if (jumpAt == null && (lastTime == null || Math.abs(time - lastTime) >= JUMPED)) jumpAt = at;
      lastTime = time;
    },
    rest() { thaw(); lastTime = null; },
    // Out of sight the browser stops showing frames, so nothing can be measured.
    away() { this.rest(); jumpAt = null; },
    clear() { frameTime = lastTime = jumpAt = null; stuck = freezes = longest = 0; jumps.length = 0; },
    info(at) {
      const now = stuck >= FREEZE_AFTER ? stuck : 0;
      return { jumps: jumps.slice(), waiting: jumpAt == null ? 0 : at - jumpAt, freezes: freezes + (now ? 1 : 0), longest: Math.max(longest, now), frozen: !!now };
    },
  };
}

// Which kind of voice reads with this voice ID: what it is, not which voice.
export function voiceKind(uri) {
  const m = /^(piper|kokoro|google|polly):/.exec(String(uri || ''));
  return m ? { piper: 'Piper', kokoro: 'Kokoro', google: 'Google Cloud', polly: 'Amazon Polly' }[m[1]] : 'the browser';
}

// The Docker services the page reaches through its own server, asked now, all at once.
// Each answers with what it is, or says why not: nginx answers 502 while a service isn't
// running. Only the Docker version has them.
export const SERVICES = [
  ['Piper', 'tts/voices', (j) => `${Array.isArray(j?.voices) ? j.voices.length : Object.keys(j || {}).length} voices`],
  ['Kokoro', 'tts/kokoro/voices', (j) => `${j?.voices?.length ?? 0} voices`],
  ['Whisper', 'stt/status', (j) => (j?.model ? `model ${j.model}` : '')],
  ['ffmpeg', 'ffmpeg/status', (j) => (j?.ffmpeg ? `version ${j.ffmpeg}` : '')],
];
export async function checkServices({ fetcher = globalThis.fetch, wait = 2000, clock = () => performance.now() } = {}) {
  return Promise.all(SERVICES.map(async ([name, path, what]) => {
    const t0 = clock(), stop = new AbortController(), timer = setTimeout(() => stop.abort(), wait);
    try {
      const r = await fetcher(path, { cache: 'no-store', signal: stop.signal });
      const ms = clock() - t0;
      if (r.status >= 502 && r.status <= 504) return { name, state: 'off' };
      if (!r.ok) return { name, state: 'error', status: r.status, ms };
      let detail = '';
      try { detail = what(await r.json()); } catch { detail = 'an answer it couldn’t read'; }
      return { name, state: 'on', detail, ms };
    } catch {
      return stop.signal.aborted ? { name, state: 'slow', ms: wait } : { name, state: 'unreachable' };
    } finally { clearTimeout(timer); }
  }));
}

// Each name in the text, as ‹file›: whole words only, so a film called "Short" leaves
// "shortcuts" alone.
export function hideNames(text, names) {
  let out = text;
  for (const n of [...names].sort((a, b) => b.length - a.length)) {
    if (!n || n.length < 3) continue;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu');
    out = out.replace(re, '‹file›');
  }
  return out;
}

const size = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.round(b / 1e3)} KB`);
const clock = (s) => {
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
};
const ago = (ms) => `−${clock(Math.max(0, ms) / 1000)}`;
const pad = (label) => `  ${label.padEnd(13)}`;
const two = (n) => String(n).padStart(2, '0');

// Whether this copy is behind, in a few words. u is updateState() from update.js.
export function updatesLine(u, now) {
  if (u.web) {
    const kept = { kept: 'kept for offline use', other: 'the offline copy is from another version: reload', none: 'not kept for offline use yet', unsupported: 'this browser can’t keep it offline' }[u.offline] || '';
    return [u.ready && 'a newer version is ready, not used yet', kept].filter(Boolean).join('; ');
  }
  if (u.check === 'off') return 'update check off';
  if (u.check === 'unasked') return 'update check not set up';
  if (!u.latest) return 'no check yet';
  const days = Math.floor((now - u.at) / 864e5);
  const when = days < 1 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
  // Checked before this copy's release, so what it found is older than what's running.
  if (u.ahead) return `this copy is newer than ${u.latest}, which the last check found ${when}`;
  return `newest release ${u.latest}${u.newer ? ', newer than this copy' : ''}, checked ${when}`;
}

// The report, as plain text. info is gathered by the page (see diagnosticsInfo in app.js);
// any part can be missing. names: whether file names stay in.
export function report(info, { names = false } = {}) {
  const L = [];
  const row = (label, value) => { if (value != null && value !== '') L.push(pad(label) + value); };
  const d = new Date(info.now);
  L.push('Scribecue diagnostics');
  L.push(`Made ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`);

  const a = info.app || {};
  L.push('', 'App');
  row('Version', [a.version, a.branch && `${a.branch} branch`, a.web ? 'web version' : 'run with Docker', a.installed && 'installed app'].filter(Boolean).join(', '));
  row('Mode', a.mode);
  if (info.updates) row('Updates', updatesLine(info.updates, info.now));
  if (a.open != null) row('Open for', clock(a.open / 1000));

  const b = info.browser || {};
  L.push('', 'Computer');
  row('Browser', b.name);
  row('System', b.platform);
  row('CPU cores', b.cores);
  if (b.memory) row('Memory', b.memory >= 8 ? '8 GB or more' : `${b.memory} GB`);
  if (b.screen) row('Screen', `${b.screen} at ${b.dpr}×`);
  if (info.storage) row('Storage', `${size(info.storage.used)} used of ${size(info.storage.quota)}`);

  const v = info.video;
  L.push('', 'Video');
  if (!v) L.push(pad('') + 'none open');
  else {
    row('File', names ? v.name : '(name left out)');
    row('Size', [v.bytes && size(v.bytes), v.duration && clock(v.duration)].filter(Boolean).join(', '));
    row('Picture', [v.width && `${v.width}×${v.height}`, v.codec, v.fps && `${+v.fps.toFixed(3)} fps`].filter(Boolean).join(', '));
    if (v.decode?.supported === false) row('Decoding', 'this browser says it can’t decode this video');
    else if (v.decode) row('Decoding', `${v.decode.smooth ? 'smooth' : 'not smooth'}, ${v.decode.powerEfficient ? 'power-efficient (likely the graphics chip)' : 'not power-efficient (likely without the graphics chip)'}`);
    if (v.audio?.length) row('Audio', v.audio.join(', ') + (v.separate ? '; the chosen track plays alongside the video' : ''));
    if (v.frames?.total) row('Frames', `${Math.max(0, v.frames.total - v.frames.dropped)} shown, ${v.frames.dropped} dropped (${(100 * v.frames.dropped / v.frames.total).toFixed(1)}%)`);
  }

  const pr = info.project;
  if (pr) {
    L.push('', 'Project');
    const many = (n) => n.toLocaleString('en'), some = (n, one) => `${many(n)} ${one}${n === 1 ? '' : 's'}`;
    row('Blocks', pr.blocks ? `${many(pr.blocks)}, ${many(pr.withText)} with text${pr.lastAt ? `, the last at ${clock(pr.lastAt)}` : ''}` : 'none');
    if (pr.comments || pr.bookmarks) row('Notes', `${some(pr.comments || 0, 'comment')}, ${some(pr.bookmarks || 0, 'bookmark')}`);
    row('Voices', pr.voices == null ? 'text to speech off' : Object.entries(pr.voices).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} (${many(n)})`).join(', ') || 'no blocks to read');
    if (pr.kokoro) row('Kokoro', pr.kokoro);
    row('Transcribing', pr.stt);
    row('Google Drive', pr.drive);
    row('Sharing', pr.sharing);
  }

  if (info.services !== undefined) {
    L.push('', 'Services');
    if (!info.services) L.push(pad('') + 'none in the web version');
    for (const v of info.services || []) {
      row(v.name, v.state === 'on' ? [v.detail, `answered in ${secs(v.ms)}`].filter(Boolean).join(', ')
        : v.state === 'off' ? 'not running'
          : v.state === 'error' ? `answered with error ${v.status} in ${secs(v.ms)}`
            : v.state === 'slow' ? `no answer after ${secs(v.ms)}` : 'couldn’t be reached');
    }
  }

  const au = info.audio;
  if (au) {
    L.push('', 'Audio');
    const khz = (hz) => `${+(hz / 1000).toFixed(1)} kHz`, ms = (s) => `${Math.round(s * 1000)} ms`;
    if (au.out) row('Sound out', `${khz(au.out.rate)}${au.out.base ? `, base latency ${ms(au.out.base)}` : ''}`);
    const m = au.mic;
    if (!m) row('Microphone', 'not used since the page opened');
    else {
      row('Microphone', [m.rate ? `${khz(m.rate)}${m.to && m.rate !== m.to ? `, converted to ${khz(m.to)}` : ''}` : 'rate not given',
        `delay in ${ms(m.inLatency)}, out ${ms(m.outLatency)}`, m.bluetooth && 'output looks like Bluetooth', `last used ${ago(info.now - m.at)}`].filter(Boolean).join('; '));
      const f = m.frames;
      if (!f) row('Lost sound', 'this browser can’t say');
      else {
        const lost = Math.max(0, f.totalMs - f.deliveredMs), heard = secs(f.totalMs);
        row('Lost sound', lost >= 1 ? `${secs(lost)} of ${heard} (${(100 * lost / f.totalMs).toFixed(2)}%)` : `none, in ${heard}`);
      }
    }
    if (m || au.sync != null) row('Sync', au.sync == null ? 'the browser’s own figure' : `${String(au.sync).replace('-', '−')} ms, set by hand`);
  }

  L.push('', 'Performance');
  const w = info.waveform;
  if (w) row('Waveform', w.building ? `building, ${w.building}` : w.kept ? 'from the saved copy' : w.ms ? `built in ${secs(w.ms)}` : 'none');
  const j = spread(info.jumps || []);
  row('Jumps', j ? `last ${j.n}: typical ${secs(j.typical)}, slowest ${secs(j.slowest)}` : 'none yet');
  const p = info.picture;
  if (p) {
    const shown = spread(p.jumps), late = p.waiting >= 1e3 ? `not shown yet after ${secs(p.waiting)}` : '';
    row('Jump picture', [shown ? `last ${shown.n}: typical ${secs(shown.typical)}, slowest ${secs(shown.slowest)}` : !late && 'none yet', late].filter(Boolean).join('; '));
    row('Frozen video', p.freezes ? `${p.freezes} while playing, longest ${secs(p.longest * 1e3)}${p.frozen ? ', frozen now' : ''}` : 'none while playing');
  }
  if (info.memory) row('Page memory', `${size(info.memory.used)} of ${size(info.memory.limit)}`);
  if (info.job) row('Job now', info.job);
  const lt = info.longTasks;
  if (lt) row('Long tasks', lt.count ? `${lt.count} in the last ${lt.minutes} min, longest ${Math.round(lt.longest)} ms` : `none in the last ${lt.minutes} min`);

  const log = info.log || [];
  L.push('', `Recent activity${log.length ? ', newest last' : ''}`);
  if (!log.length) L.push(pad('') + 'none');
  for (const e of log) {
    const again = e.count > 1 ? ` (×${e.count}, first ${ago(info.now - e.first)})` : '';
    L.push(`  ${ago(info.now - e.at).padStart(8)}  ${e.kind.padEnd(8)} ${e.text}${again}`);
  }

  const text = L.join('\n') + '\n';
  return names ? text : hideNames(text, info.names || []);
}

// The same report as in Settings, for a tool driving the browser, such as Claude Code's
// browser, to read without opening Settings: `await scribecueDiagnostics()`. It only reads.
// File names are left out unless { names: true } is passed. gather is diagnosticsInfo.
export function exposeReport(gather, w = globalThis) {
  Object.defineProperty(w, 'scribecueDiagnostics', {
    value: async ({ names = false } = {}) => report(await gather(), { names: names === true }),
    configurable: true,
  });
}
