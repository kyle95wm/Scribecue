// A short guided tour: it dims the page, lights up one part of it at a time, and says
// what it's for. It opens on a first visit, before the setup, and from the shortcuts
// overlay. Skippable at any step with Esc or Skip tour.
//
// The loop to work in has a card of its own (showLoop), shown once for each mode, after
// that mode's setup: on a first visit, or the first time someone switches to it.
import { HOSTED } from './config.js';
import { bindings, comboText } from './keymap.js';
import { keyChanges } from './keys.js';

// The key that does an action now, as the person has set it up, such as "⇧V".
const MAC = typeof navigator === 'undefined' || /Mac|iPhone|iPad/.test(navigator.platform);
export const keyFor = (id, changes = keyChanges()) => {
  const c = bindings(changes)[id]?.[0];
  return c ? comboText(c, MAC) : '(no key)';
};

// The loop to repeat through a programme, for each mode.
export function loop(mode, key = keyFor) {
  if (mode === 'qc') return [
    '1. Open the project or QC package and its matching video.',
    '2. Click QC under the video to choose original readings, programme sound or an approximate preview.',
    '3. Play and check each block in context. The script and timings stay fixed in comments-only packages. The creator can allow edits when making a package.',
    '4. Click Comment on a block, or right-click the timeline. Save and return the reviewed file.',
  ].join('\n');
  if (mode === 'record') return [
    'Most of the work is one loop, repeated through the script:',
    '1. Record it. Press Enter or R. The video plays from a few seconds before the block; read when the picture reaches the line, then press Enter or Space to stop.',
    '2. Tidy it. S trims the silence off both ends of the take and starts it where the block does. Not happy with it? Press Enter or R to record it again.',
    `3. Go on to the next block with ${key('blockNext')}.`,
    'Only the end went wrong? Punch in: E puts the playhead at the end of the take, ← steps back to where to pick up, and Shift+Enter or Shift+R records from there.',
    'Every take is kept, and the newest goes in the export.',
    `Rather not watch the screen? ${key('recCues')} turns on sound cues: pips count you in to each take, and tones mark the end of its time.`,
  ].join('\n');
  return mode === 'write'
    ? [
      'Most of the work is one loop, repeated through the programme:',
      `1. Find a gap. ${key('play')} plays and stops; stop where there’s room for a description, and ${key('frameBack')} ${key('frameFwd')} find the exact frame.`,
      `2. Write it. ${key('createEdit')} makes a block at the playhead. Type the line, then Esc.`,
      `3. Hear it. ${key('read')} reads it with the video. If its time is red, it doesn’t fit: shorten it, or use [ ] to read it faster. Reading it yourself instead? Hold ${key('hold')} while you read it; letting go sets its end. Need a breath? Let go, then hold ${key('hold')} again to carry on.`,
      'Then play on to the next gap.',
    ].join('\n')
    : [
      'Most of the work is one loop, repeated through the programme:',
      `1. Play to the next line with ${key('play')}.`,
      `2. Mark it. Hold ${key('hold')} while the narrator speaks, and let go when they stop. Playback pauses and the block opens.`,
      '3. Type the line, then Enter or Esc, and playback carries on.',
      `To hear a line again while you type, ${key('loopBlock')} loops its block.`,
    ].join('\n');
}

// Each step: what to light up (a selector, or none for a card in the middle), and what to
// say. text can depend on the mode, and on whether the setup comes next. only: shown in
// that mode only.
// ai: whether AI help is on, so its icon shows.
const panels = (mode, ai) => (mode === 'write' ? (ai ? 'Comments, Bookmarks and AI help open' : 'Comments and Bookmarks open') : ai ? 'Bookmarks and AI help open' : 'Bookmarks opens');
export const STEPS = [
  {
    title: 'Welcome to Scribecue',
    text: () => 'Scribecue is for writing and transcribing audio description: the narration that tells blind and partially sighted viewers what’s on screen, in the gaps between dialogue. This tour takes about a minute. Use → or Next to go on, and Esc to skip it.',
  },
  {
    target: '.modesw',
    title: 'Choose your mode',
    text: () => 'Transcribe is for timing a narration that’s already recorded: hold H while the narrator speaks to mark each line. Write is for writing new descriptions, with text to speech to hear whether they fit. QC is for listening and comments, with editing permission chosen when the package is made. Record is for narrating your own script, against the video; another narrator gets a recording file instead, so the script stays locked for them. Switch at any time.',
  },
  {
    target: '#stage',
    title: 'Your video',
    text: () => 'Open a video or audio file from File at the top, or drop it here. It plays straight from your computer and is never uploaded. Files with an audio description mix get an audio track picker. Drag the bar beside it to make it bigger, or to hide the list. Double-click the video to float it in a window you can move and resize.',
  },
  {
    target: '#tl',
    title: 'The timeline',
    text: (mode) => mode === 'record' ? `Each box is a block, locked while you record. Your takes show under them, as clips: drag one to move it, or drag its ends to trim it. Each block’s slot is shaded green, and any part of a take past it is red. Any no-go zones show hatched: takes can’t go there, and one that runs in stops the export. ${keyFor('recZoom')} zooms in on the block’s take. Drag the bar above the timeline to make it taller or shorter.`
      : mode === 'qc' ? 'Each box is a block. Click one to inspect it. Click the ruler to seek, or right-click it to comment at a time. If the package allows edits, move or resize blocks; reading lengths never change timings automatically. Any no-go zones show hatched: blocks can’t go there. Drag the bar above the timeline to make it taller or shorter.' : `Each box is a block: one description. Drag a block to move it, or drag across the empty lane to draw one. Shift+drag across blocks ticks them, and dragging a ticked one moves them all; Settings → Editing can swap the two drags. Alt+drag draws a no-go zone, where blocks can’t go, such as an ad break. Or press ${keyFor('zoneMark')} where one starts and again where it ends. ${mode === 'write' ? 'Enter makes a block at the playhead, ready to type. With text to speech on, a block ends where its reading does: change its speed to make it longer or shorter.' : 'Drag its edges to resize it. Holding H marks a block from when you press to when you let go.'} Drag the bar above the timeline to make it taller or shorter.`,
  },
  {
    target: '#list',
    title: 'All your blocks',
    text: (mode) => mode === 'qc' ? 'Select a block to inspect its text and timings. The package creator decides whether corrections are allowed. Comment opens the drawer ready to post a note on that block. Words underlined in red may be misspelled. Use search to find text or a block number.' : `Every block in order. The selected one opens right here to edit, as in Frazier: its start and end, buttons to move it a frame back, to the playhead or a frame forward, and its text. ${mode === 'write' ? 'With text to speech on, it also shows the speed, the voice and how long the reading takes, in red if it doesn’t fit. ' : 'Type in it once a block is marked; Enter or Esc carries on with the video. '}Press / to search. Select, beside it, ticks several blocks to delete, move or change at once; drag a ticked one on the timeline to move them all. Right-click a word underlined in red for its spelling. Ctrl/Cmd+Z undoes almost anything.`,
  },
  {
    target: '.transport',
    title: 'Playing and stepping',
    text: () => 'The scrubber covers the whole video, with your blocks marked along it. The buttons step by frame, by three seconds or by block, play just the selected block, or loop it. The last one hides the text over the video, or shows it again. Each one has a key, too.',
  },
  {
    target: '#ind',
    title: 'What’s on',
    text: (mode) => `Under the video: the playback speed, FOLLOW and LOOP, and the reaction offset for ${keyFor('hold')}. Settings show here while they’re on, such as REPLAY, which takes the playhead back to a block’s start when you finish editing it, so you hear it again. Click one to change it.${mode === 'write' ? ' TTS turns text to speech off or on for this project.' : ''}`,
  },
  {
    target: '#shareBtn',
    title: 'Working together',
    text: () => `Share makes a link and a password, so others can work on this project with you, live. Each link says what it allows: editing, suggesting changes or commenting.`,
  },
  {
    target: '#rail',
    title: 'Side panels',
    text: (mode, { ai = false } = {}) => mode === 'qc'
      ? 'Comments opens from the icon at the right edge. Click it to open the drawer beside the video, and again to close it. Comments go on blocks and times, and are saved with the package.'
      : `${panels(mode, ai)} from the ${mode === 'write' || ai ? 'icons down the right edge. Point at one for its name. Click it to open its drawer beside the video, and again to close it. Opening another closes the one that’s open.' : 'icon at the right edge. Click it to open its drawer beside the video, and again to close it.'}${mode === 'write' ? ' Comments holds notes on blocks and times, saved with the project.' : ''}`,
  },
  {
    target: '#bookmarksBtn',
    title: 'Bookmarks',
    text: () => `Bookmarks are your own notes along the timeline: who appears when, where an act starts, where you left off. Press ${keyFor('bookmarkAdd')} to add one at the playhead and name it. Each shows as a flag on the ruler: click it to go there. Markers in a Frazier script come in as bookmarks. QC packages and recording files leave them out.`,
  },
  {
    target: '#aiBtn',
    title: 'AI help',
    text: () => 'Ask about a scene or the script, have it suggest changes, or draft a block from its frames. Draft the script fills every free gap with a draft, tagged until you check it. Review the script comments on blocks a reviewer might send back. For programmes you mustn’t share, Ollama runs on your own computer instead. Change the provider in Settings, or forget it there to put AI help away.',
  },
  {
    target: 'nav [data-act="settings"]',
    title: 'Settings',
    text: (mode) => mode === 'qc' ? 'Click QC under the video to check voice availability and choose what you hear. Packaged readings need no key. Piper blocks are read on your computer. A substitute TTS preview is approximate and must be chosen explicitly.' : `Everything you set up is in Settings (${keyFor('settings')}). ${mode === 'write'
      ? 'Start with Text to speech: turn it on to hear your blocks read aloud, and check each one fits before the next line of dialogue. With a Piper voice, lengths are exact and you can export a description track.'
      : `Start with Transcribing: Whisper can type each line for you. When you let go of ${keyFor('hold')}, it listens to the block and fills in what the narrator said, ready to check. It runs on your computer, unless you choose OpenRouter there. If your file has the original sound on another track, it can find and type every line for you.`} AI help, your shortcuts, storage and how Scribecue looks are there too, and so are setup and this tour. Search at the top finds any setting.`,
  },
  {
    target: '#takesBtn',
    only: 'record',
    title: 'Looking after your takes',
    text: () => `Takes (${keyFor('takesMenu')}) has jobs for the takes you already have. Check the words has Whisper listen for anything you missed, and Clean up takes deletes the ones you didn’t use. For your own script, in a project in Google Drive, it can keep your takes there too, for your other computers. Your microphone, lead-in and sync are just below it.`,
  },
  {
    target: '#fileBtn',
    title: 'Projects and exports',
    text: (mode) => mode === 'record' ? `File has Open, Recents, Export and Close. Started in another DAW? Import takes brings in what you recorded, from one WAV. Export (${keyFor('exportDialog')}) makes the narration WAV for the mixer, or a package to carry on on another computer.`
      : `File has ${mode === 'qc' ? '' : 'New, '}Open, Recents, ${mode === 'qc' ? '' : 'Add a script, Fit to a new cut, Import no-go zones, '}Save, Export and Close. Rest on an item to see what it does. Save keeps everything as a Scribecue project, so you can pick up where you left off, and Save to Google Drive lets you open it on any computer. Export (${keyFor('exportDialog')}) opens a window of every file you can make. ${mode === 'write'
      ? 'It’s grouped by who it’s for: a QC package for a reviewer, with or without Scribecue, a recording file for a narrator, finished audio, and files for other tools: the script as SRT, WebVTT or Excel, DAW markers and a video with subtitles.'
      : 'It has the script as SRT, WebVTT or Excel, DAW markers or a video with subtitles, to hand off.'} It can check spelling and grammar first.`,
  },
  {
    title: 'Your work stays yours',
    text: () => `Your video and audio are opened straight from your computer, and only uploaded if you send one with a shared project or a recording file, encrypted first. Takes you record go to your own Google Drive only if you turn that on. Your work is kept in this browser and in the project files you save. ${HOSTED ? 'Only the app itself is downloaded, from Scribecue’s site. ' : ''}Scribecue only contacts anything else when you turn it on: online voices, AI help, speech to text with OpenRouter, sharing${HOSTED ? '' : ' or update checks'}. A shared project is encrypted on your computer first, so the sharing service can’t read it.`,
  },
  {
    target: 'nav [data-act="help"]',
    title: 'That’s the tour',
    text: (mode, { setupNext = false } = {}) => `Press ? any time for every keyboard shortcut, and to change them. ${setupNext ? 'Next comes a short setup; once you’ve picked a mode, you’ll see the loop to work in. ' : ''}Settings changes your choices later, and Settings and the shortcuts overlay can show you this tour again.`,
  },
];

// The steps for this mode whose part of the page is showing.
export function stepsFor(mode, visible = () => true) {
  return STEPS.filter((s) => (!s.only || s.only === mode) && (!s.target || visible(s.target)));
}

export const LOOP_STEP = {
  title: (mode) => ({ qc: 'The QC loop', write: 'The writing loop', record: 'The recording loop' })[mode] || 'The transcribing loop',
  text: (mode) => loop(mode),
};

const $ = (id) => document.getElementById(id);
let state = null; // { steps, k, mode, then, finish, single }

function place() {
  const { steps, k, mode } = state;
  const s = steps[k];
  const hole = $('tourHole'), card = $('tourCard');
  $('tourTitle').textContent = typeof s.title === 'function' ? s.title(mode) : s.title;
  $('tourText').textContent = s.text(mode, { setupNext: !!state.then, ai: document.body.classList.contains('ai-on') });
  $('tourText').scrollTop = 0;
  $('tourStep').textContent = state.single ? '' : `${k + 1} of ${steps.length}`;
  $('tourSkip').hidden = !!state.single;
  $('tourBack').hidden = k === 0;
  $('tourNext').textContent = k === steps.length - 1 ? state.finish : 'Next';
  const el = s.target && document.querySelector(s.target);
  const pad = 6, gap = 12, vw = innerWidth, vh = innerHeight;
  if (!el) {
    hole.hidden = true;
    $('tour').classList.add('dim');
    card.style.left = `${Math.max(8, (vw - card.offsetWidth) / 2)}px`;
    card.style.top = `${Math.max(8, (vh - card.offsetHeight) / 2)}px`;
    return;
  }
  $('tour').classList.remove('dim');
  const r = el.getBoundingClientRect();
  const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
  const w = Math.min(vw - 8, r.right + pad) - x, h = Math.min(vh - 8, r.bottom + pad) - y;
  Object.assign(hole.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  hole.hidden = false;
  // Below the part it's about if there's room, else above it, else inside it.
  const cw = card.offsetWidth, ch = card.offsetHeight;
  let top = y + h + gap;
  if (top + ch > vh - 8) top = y - gap - ch;
  if (top < 8) top = Math.max(8, Math.min(vh - ch - 8, y + 16));
  const left = Math.min(Math.max(8, x + w / 2 - cw / 2), vw - cw - 8);
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}

function go(d) {
  const k = state.k + d;
  if (k < 0) return;
  if (k >= state.steps.length) return endTour();
  state.k = k;
  place();
  $('tourNext').focus();
}

export function endTour() {
  if (!state) return;
  const { then } = state;
  state = null;
  $('tour').hidden = true;
  removeEventListener('resize', place);
  then?.();
  document.dispatchEvent(new Event('tourend'));
}

// mode: 'write' or 'transcribe'. then: what follows when the tour ends, finished or not;
// finish: the last button's words.
export function startTour(mode, { then = null, finish = 'Finish' } = {}) {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  const visible = (sel) => { const el = document.querySelector(sel); return !!el && el.getClientRects().length > 0; };
  state = { steps: stepsFor(mode, visible), k: 0, mode, then, finish };
  $('tour').hidden = false;
  addEventListener('resize', place);
  place();
  $('tourNext').focus();
}

// The loop for a mode, as a card on its own.
export function showLoop(mode) {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  state = { steps: [LOOP_STEP], k: 0, mode, then: null, finish: 'Got it', single: true };
  $('tour').hidden = false;
  addEventListener('resize', place);
  place();
  $('tourNext').focus();
}

// Shows a mode's loop the first time it's needed, once for each mode.
const SEEN = 'scribecue.loops';
export function loopSeen(mode) {
  try { return !!(JSON.parse(localStorage.getItem(SEEN)) || {})[mode]; } catch { return true; }
}
export function maybeShowLoop(mode) {
  if (loopSeen(mode) || state) return false;
  try { localStorage.setItem(SEEN, JSON.stringify({ ...(JSON.parse(localStorage.getItem(SEEN)) || {}), [mode]: true })); } catch { return false; }
  showLoop(mode);
  return true;
}

export function initTour() {
  $('tourNext').addEventListener('click', () => go(1));
  $('tourBack').addEventListener('click', () => go(-1));
  $('tourSkip').addEventListener('click', endTour);
  // While the tour is on, its keys are the only ones that do anything.
  document.addEventListener('keydown', (e) => {
    if (!state) return;
    if (e.key === 'Tab') return; // moving between the card's buttons
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); endTour(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  }, true);
}
