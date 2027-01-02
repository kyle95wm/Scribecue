import './syncstart.js'; // first: uses settings that came from Google Drive, before anything reads them
import { startNewProject } from './newproject.js';
import { createQcPlayer } from './qcplayer.js';
import { REVIEW_EXT, isReview, openReview, resaveReview, liveBlock, reviewAllowsEdits, reviewReading, playbackReading, rewriteSpec, readingVoiceChanged, appendRewrite, previousReading, storedReview, voiceReport, openingMode, withProjectReading, projectReadingOf, qcReadsAhead, reviewAudioKey } from './qc.js';
import { reviewedRewrite, speechKey, rereads, canReread, bundledFor, keyName } from './qcspeech.js';
import { offerLiveVoices, initQc, refreshQc, openQcPlayback, openQcExport } from './qcdrawer.js';
import { cleanComments, commentsAllowed, newCommentId } from './comments.js';
import { cleanEdited, stampEdits, seedEdits, editorCount, editedLine, blockSig } from './edits.js';
import { savedName, saveName, editorId, validEditorId } from './profile.js';
import { initComments, toggleComments, refreshComments, openBlockComments, showName } from './commentsdrawer.js';
import { planCut, timeInCut, blocksInCut, stretchesInCut } from './cutmatch.js';
import { bookmarksAllowed, cleanBookmarks, newBookmarkId, adcBookmarks, bookmarkNear, shownTitle, KINDS as BOOKMARK_KINDS } from './bookmarks.js';
import { initBookmarks, toggleBookmarks, refreshBookmarks, addBookmark, revealBookmark, bookmarksOpen } from './bookmarksdrawer.js';
import { readSubs, skippedNote, parseAdc, tidyText, scriptVoices, scriptVoicesHere, swapVoices, toSRT, toVTT, fmtTC, fmtTime, parseTC } from './formats.js';
import { initUpdates, openUpdates, updateChoice, renderUpdates, updateState } from './update.js';
import { HOSTED, BRANCH } from './config.js';
import { CHOICES, DEFAULTS, shownAppearance, loadAppearance, saveAppearance, applyAppearance, fillChoices, markChoices } from './appearance.js';
import { initFloat, loadKind, saveKind, canOwnWindow } from './floatvideo.js';
import { initAi, toggleAi, aiNotesChanged, addCharacter, openAiSettings, openDraftScript, openReviewScript, storedKey, storeKey, generalNotes, aiConnected, writeRecap } from './aidrawer.js';
import { LABEL as HEARD, PART_LOCAL, PART_ONLINE, PART_WEB, partsOf, linesFrom, keepIn, onlineCost, span, timeLeft, onlineRequest, onlineHeard } from './heardlane.js';
import { PROVIDERS } from './ai.js';
import { askOnline, namesFor } from './sttonline.js';
import { partsOf as comparedParts, linesFrom as comparedLines, triesOf, verdict, linesOf, blocksFor } from './trackdiff.js';
import { cleanScenes, splitRecap, withRecap, plainRecap } from './aiscript.js';
import { initCheck, openCheck, checkFirst, spellingLanguage } from './proofdialog.js';
import { initSpellMarks, spellSoon, wrongIn, unseen } from './spellmarks.js';
import { textPieces } from './proofing.js';
import { initWelcome, openWelcome, openModeSetup, modeSetUp, welcomed, markWelcomed } from './welcome.js';
import { collaborationJob, retainHistory, makesFiles } from './collaboration.js';
import { initReviewCompare, openReviewCompare, finishReview } from './qcreviewdrawer.js';
import { initPending, startPending, addPending, endPending, pendingGhost, livePending, pendingBusy } from './qcpending.js';
import { readWorkbook, readReturned } from './qcsheet.js';
import { cleanCharacters } from './characters.js';
import { toProject, fromProject, sameMedia, PROJECT_EXT, cleanPickup, cleanNotes, rowNotes, cleanWords, cleanRecording, cleanOwnRecording, cleanReading, newIdentity, validIdentity, cleanReviewHistory, cleanReviewAudio, projectTitle as titleOf, shownName, UNTITLED } from './project.js';
import { headsUp, RECORDING_EXT, isRecordingFile, askedAnyway, scriptFix, fixed as isFixed, cleanFix, toRecordingFile, fromRecordingFile, readGrace, GRACE, sameVideo, compareScript, nextRecording, typedStartOver, pickupsFor, takesKey, nextOwn } from './recording.js';
import { readNote, narrationSound, from24, wav24 } from './bwf.js';
import { matchTakes } from './takeimport.js';
import { prepareWords, syncWords, forWhisper } from './wordscheck.js';
import { inPause } from './narrationscan.js';
import { readZip } from './zip.js';
import { toXlsx, toQcXlsx, scriptLanguage } from './xlsx.js';
import { notesRunning } from './qcnotes.js';
import { initRecord } from './record.js';
import { takesInfo, takeGroups, deleteTakesOf, unpackSession, rememberSession, browserFolder, canUseFolders, canKeepInBrowser } from './takestore.js';
import { isSessionPackage, fromSession, SESSION_FILE } from './session.js';
import { KINDS, kindOf, kindLabel, addRecent, filterRecents, whenText } from './recents.js';
import { picker, refused, videoOut } from './pickers.js';
import { HOW_TO, zipName, howTo, askZip, saveZip, removeHalfMade, tempFile, zipFiles, qcIn, DOWNLOAD_TIME } from './qczip.js';
import { canMux } from './muxplan.js';
import { browserName, noticeItems, needsNotice, noticeTitle, isMobile, readProblem } from './browser.js';
import { afterEdit, blockFromPlayhead, blockUnder, nudgeFor, nudges, NUDGE, takeFrom, stopAt, returnsToStart, scrubber, cleanLead, leadFrom } from './nav.js';
import { readShare, shareFor, stepShare, widthOf, LIST_MIN, VIDEO_MIN } from './split.js';
import { readHeight, heightOf, heightFor, stepHeight, leastHeight, mostHeight } from './tlsize.js';
import { sizeWatcher, MIN_W, MIN_H } from './winsize.js';
import { initTour, startTour, showLoop, maybeShowLoop, loopSeen } from './tour.js';
import { initDockerTip } from './dockertip.js';
import { initFfHelp, installSentence } from './ffhelp.js';
import { initWhatsNew, openWhatsNew } from './whatsnew.js';
import { initSettings, addSection, adopt, share, place, openSettings, closeSettings } from './settings.js';
import { initStats, initStatsView, showStats, check as statsCheck, rebase as statsRebase } from './stats.js';
import { initReminder } from './reminder.js';
import { announce, speakable, speakKeys, playLabel, blockLabel, keepsFocusAfterDialog, leavesDrawer, toastMs } from './a11y.js';
import { initOffline, openOffline, keepStorage } from './offline.js';
import { initSettingsFile } from './settingsfile.js';
import { initDrive, refreshDrive, connected as driveOn, canConnect as canDrive, canProjects, connect as connectDrive, listProjects, listProjectVideos, readProject, createProject, projectInfo, driveHandle, firstSave, setSaveNew, uploadVideo, deleteVideo, canShareVideo, videoUrl, driveSpace, ownVideoUrl, videoToken, openToAnyone, makePrivate, newRecordingFile, writeRecordingFile } from './googledrive.js';
import * as sv from './sharedvideo.js';
import { sealRecording, openRecording as openSealedRecording, endedNote, sendPlan, sentVideo, NAME_EXT as REC_DRIVE_EXT, smallerOffer, sameLength, copyName, SMALL_HEIGHT, versionStep, CHECK_EVERY, driveAnswer, tidyStep, tidyDue, KEEP_DAYS, DAY } from './recdrive.js';
import { cleanProjectVideo, projectVideo, inDriveAlready, isCopy, isMediaCopy, mediaFor, smallName, windowText } from './projectvideo.js';
import { projectName } from './driveprojects.js';
import { isDriveRef, filterProjects, newerInDrive, isKnown, stillThere, videoTabs, tabToShow } from './driveprojects.js';
import { initGuides, openGuide, guidesHere } from './guide.js';
import { matcher, count as countMatches, replaceIn, nextMatch } from './findreplace.js';
import { rangeIds, moveLimit, moveTicked, dragTicked, crossLimit, jumpZone, parseAmount, blockList } from './bulk.js';
import { zonesAllowed, zonesShown, cleanZones, zoneAt, inZone, zoneLimits, parseSegments, zonesFromSegments, blocksInZones, newZoneId, zoneEdgeTo, markedZone, MIN_ZONE, LABEL_MAX } from './nogo.js';
import { joinSentences } from './mergetext.js';
import { splitAtShare, splitAtCursor, shareOf, lastWord } from './splittext.js';
import { ADDABLE, readScript, pickBlocks, asProjectName, span as scriptSpan, endsAt, shiftScript, mergeScenes, mergeWords, countOverlaps, leftOutNote } from './addscript.js';
import { autosaveState, AUTOSAVE_LABEL, AUTOSAVE_TIP, nextSave, canAutosave } from './autosave.js';
import { comboOf, lookup, REC_LOCKED, bindings, comboText } from './keymap.js';
import { isExtended, blockToHold, stillHeard, extendedSecs, addedTime, extendedTimeline, timedScript, pauseList } from './extended.js';
import { initKeys, keyChanges, openKeys, shortcutEntries } from './keys.js';
import { VERSION } from './update.js';
import { initOpenSubs, openOpenSubs } from './osdialog.js';
import { FIT_MIN, MAX_SPEED, RUN_OVER, runsPast, writeWav, pcmToWav, readingStarting, missingVoiceAdvice, hasGoogleKey, hasPollyKey, isPersonalGoogleKey, checkGoogleKey, setProjectGoogleKey, usingProjectGoogleKey, useProjectVoice, useProjectReading, restoreReading, VOICE_LOCKED } from './tts.js';
import { trackFormat, mixFormat, encodeMp3 } from './mp3.js';
import { ffmpegCommands, holdFilter, extendedCommand, burnCommand, burnASS, needsASS, needsSubs, AHEADS, BURN_HEIGHTS, burnHeights, burnHeight, ffRate, ffExact, plainName, narratorJob, narratorCopyFrom, reviewJob, reviewCommand, REVIEW_TRACKS } from './ffcmd.js';
import { buildDawMarkers, DAW_KINDS } from './dawmarkers.js';
import { videoName, missing, silentSound, copiesSound, ownTrack, advice, noBrowserOpens, copyKind, TESTS } from './codecs.js';
import { createLog, watchErrors, pictureWatch, track, voiceKind, checkServices, report as diagReport, exposeReport } from './diagnostics.js';
import { waveKey, loadWave, saveWave, loadSound, saveSound } from './wavestore.js';
import { buildDialogue, spansOf, gapsOf, gapFrom, freeGaps, placeInGap, speechIn, MIN_CLASH, bestTrack, drawDialogue, dialogueKey, loadDialogue, saveDialogue, cleanLaneEdits, editLines, retimeLine, lineAt, MIN_LINE, MAX_TEXT } from './dialogue.js';
import { stt, initStt, openStt, canFill, transcribe, transcribeMarked, transcribeTimed, checkStt, toWav, spelled, warmStt, RATE as STT_RATE } from './stt.js';
import { soundsLike, hasWord, mergeSay } from './tts.js';
import { everyWords, changeEvery, editEvery, cleanEvery, everyIn, blockSay, usedSay, initEvery } from './saywords.js';
import { startTips } from './tooltip.js';
import { tts, webKokoro, kokoroReport, initTts, openTts, openWith, speak, stop as stopSpeech, duration as speechLength, spoken, readWav, SPEEDS, isSpeed, toBase, baseFromSpeed, speedLabel,
  isBlockSpeed, topSpeed, lowSpeed, speedLimitWhy, speedName, speedPercent, typedSpeed, nudgeSpeed, MIN_SPEED, speedToFit, speedFromReadings, nextFitSpeed, bestFit, readingsOf, fixedShare, LANES,
  reviewVoices, voicesSettled, usingAudioVoice, measure, prefetch, readAhead, blocksToReadAhead, wakeVoice, renderTrack, makeReadings, chosenVoice, chosenVoiceName, chosenVoiceInfo, voiceName, voiceLabel, fillVoiceSelect, showCloudCost, cloudOf, setTtsOption, startFresh, onlyNotes, mixLevels, setMix, stepDip, dipLevel, LOUDNESS, DIP_BYS, isDip, FADES, isDipBy, typedDipBy, blockDipOf, dipFor, isVol, typedVol, volGain,
  savedReadings, clearSavedReadings, checkFfmpeg } from './tts.js';

const $ = (id) => document.getElementById(id);
// Errors, warnings and messages, kept from the start for Diagnostics in Settings.
const diagLog = createLog();
watchErrors(diagLog);
// What the user did, for the same log: what it is, never what's in the project.
const act = (what) => diagLog.add('action', what);
// Every file name seen since the page opened. The report leaves them all out, not only
// the ones open now: the log can name a project closed since.
const seenNames = new Set();
const noteNames = (...names) => { for (const n of names) if (n) seenNames.add(n); };

// Phones and tablets get a notice instead of the editor, which needs a keyboard and a
// bigger screen. Nothing else starts.
if (isMobile({ ua: navigator.userAgent, mobile: navigator.userAgentData?.mobile, touchPoints: navigator.maxTouchPoints })) {
  document.body.classList.add('blocked');
  $('mobileBlock').hidden = false;
  throw new Error('Scribecue needs a computer');
}

// Tooltips, kept inside the window and above any panel or dialog.
window.scribecueTips = startTips(); // for the developer tests
const video = $('video'), stage = $('stage'), overlay = $('overlay'), list = $('list');
const tl = $('tl'), ruler = $('ruler'), lane = $('lane'), wave = $('wave'), cuesLayer = $('cues'), takeWave = $('takeWave'), dialTrack = $('dialTrack'), dialWave = $('dialWave');
const playheadEl = $('playhead'), dragtip = $('dragtip'), overview = $('overview'), ovWin = $('ovWin');
const TEXT_HINT = $('edText').placeholder;
const edText = $('edText'), edStart = $('edStart'), edEnd = $('edEnd'), edNotes = $('edNotes');
const editor = $('editor'), edTts = $('edTts');
const edIdx = $('edIdx'), edDur = $('edDur'), edClash = $('edClash'), edStats = $('edStats'), edSpeed = $('edSpeed'), edSpeedWrap = $('edSpeedWrap'), edSpeedBox = $('edSpeedBox'), edSpeedBoxWrap = $('edSpeedBoxWrap'), edAuto = $('edAuto');
const SPEED_TIP = edSpeedWrap.dataset.tip; // the speed menu's own tooltip, before any voice's limit is added
const PICKUP_TIP = $('edPickup').dataset.tip; // Pickup's own, for blocks not asked for anyway (see updateEditor)
const clockEl = $('clock'), durEl = $('durEl'), ind = $('ind');
const toastEl = $('toast'), helpEl = $('help'), fileSubs = $('fileSubs'), fileVideo = $('fileVideo');
// A recording file sent through Google Drive (recdrive.js): the one open, watched for new
// versions, and a newer version waiting. Here, as the indicators under the video read them.
let recWatch = null; // { project, version, drive, name }
let recNewer = null; // { r, raw }

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
// Mac key symbols as Windows and Linux users know them: ⌥⇧← becomes Alt+Shift+←.
const writing = () => S.mode === 'write';
const qc = () => S.mode === 'qc';
const canComment = () => commentsAllowed(S.mode);
// In a project shared with you, your link decides: Can review edits in QC, as suggestions;
// Can comment only comments. (myShare: what this browser keeps for the project open.)
let myShare = null;
const sharedLimited = () => myShare?.role === 'review' || myShare?.role === 'comment';
// Only the owner of a shared project saves or exports it: no Save or Export, keys or reminders.
const canMakeFiles = () => makesFiles(myShare);
// QC in a shared project, without a package's saved readings: blocks are read here, live,
// with the project's voices, as in Write.
const sharedQc = () => !!myShare && !S.review;
// Live readings in a shared project; programme sound in one of its own, until a package opens.
function sharedQcSource() { if (!S.review) S.qcSource = myShare ? 'preview' : 'video'; }
const qcEditable = () => myShare?.role === 'comment' ? false : myShare?.role === 'review' ? true : S.reviewId ? reviewAllowsEdits(S.review) : !!S.reviewAudio;
const qcLocked = () => qc() && !qcEditable();
const readingControls = () => ttsOn() || (qc() && qcEditable());
// QC blocks whose new reading is being made on its own, and what that has set (see autoRewrite).
const autoMaking = new Set(), autoAgain = new Set(), autoTimers = new Map();
// Blocks ticked in the list, to change several at once, while ticking is on (the Select button).
// Not saved with the project. tickAnchor is where a Shift+click's range starts.
const ticked = new Set();
let ticking = false, tickAnchor = null;
// The speech each block had when last seen in QC, and the blocks whose speech changed there.
const fitFor = new WeakMap(), edited = new WeakSet();
// Text to speech is on in this browser and not turned off for this project.
const ttsHere = () => tts.on && !S.ttsOff;
// Turns text to speech off or on for this project, and shows it under the video.
function setTtsOff(off) {
  S.ttsOff = off;
  updateInd();
  showMix();
}
const ttsOn = () => ttsHere() && writing();
const pcKeys = (s) => (IS_MAC ? s : s
  .replace(/⌘(?=\S)/g, 'Ctrl+').replace(/⌘/g, 'Ctrl')
  .replace(/⌥(?=\S)/g, 'Alt+').replace(/⌥/g, 'Alt')
  .replace(/⇧(?=\S)/g, 'Shift+').replace(/⇧/g, 'Shift'));
const MIN_DUR = 0.1;
const MAX_PPS = 1500;
const DEFAULT_LEN = 2;
const STORE_KEY = 'scribecue.v1';
// Nothing saved yet, under this name or the old one: a new user, who gets the welcome wizard.
const FIRST_RUN = (() => {
  try { return !Object.keys(localStorage).some((k) => k.startsWith('scribecue.') || k.startsWith('subed.')); } catch { return false; }
})();
// Carry over work and settings saved under the editor's old name.
try {
  for (const k of ['v1', 'offset']) {
    const old = localStorage.getItem('subed.' + k);
    if (old !== null && localStorage.getItem('scribecue.' + k) === null) localStorage.setItem('scribecue.' + k, old);
    localStorage.removeItem('subed.' + k);
  }
  // Settings for features that have been removed: reading speed (CPS) and snapping.
  for (const k of ['cps', 'snap']) { localStorage.removeItem('subed.' + k); localStorage.removeItem('scribecue.' + k); }
} catch { /* storage blocked */ }
const PEAK_RATE = 200; // waveform bins per second
const OFFSETS = [0, 0.1, 0.15, 0.2, 0.25, 0.3]; // hold-to-mark reaction offsets, ⇧H cycles

// The look chosen in Settings, under Appearance, before the colours are read below.
let look = loadAppearance();
applyAppearance(look);
const css = getComputedStyle(document.documentElement);
const C = Object.fromEntries(['panel', 'line', 'dim', 'faint', 'accent', 'bg', 'cue', 'text'].map((k) => [k, css.getPropertyValue('--' + k).trim()]));
C.wave = '#3b7f86';
const BM_COLOR = Object.fromEntries(BOOKMARK_KINDS.map((k) => [k.id, css.getPropertyValue(k.token).trim()]));
C.grid = '#1b2028';

// Modes show the features for the task at hand. Transcribe: existing audio description
// at its original timing, with hold-to-mark. Write: new audio description, with text to
// speech. Someone who already turned text to speech on starts in Write.
const savedMode = (() => { try { return localStorage.getItem('scribecue.mode'); } catch { return null; } })();
const S = {
  mode: savedMode === 'write' || savedMode === 'transcribe' || savedMode === 'qc' ? savedMode : tts.on ? 'write' : 'transcribe',
  cues: [],
  sel: null,
  activeId: null,
  pps: 60,
  view: 0,
  follow: true,
  loop: false,
  loopOnce: false, // loop started with L: ends when the block editor closes
  offset: (() => { try { const v = parseFloat(localStorage.getItem('scribecue.offset')); return OFFSETS.includes(v) ? v : 0.2; } catch { return 0.2; } })(),
  // After editing a block, go back to its start, to hear it again. On unless turned off.
  replay: (() => { try { return localStorage.getItem('scribecue.replay') !== '0'; } catch { return true; } })(),
  // Lead-in: how many seconds before a block hearing it again starts. 0 starts at the block.
  lead: (() => { try { return cleanLead(localStorage.getItem('scribecue.lead')); } catch { return 0; } })(),
  // Return to start: stopping puts the playhead back where that playback began. Record mode
  // only (see returning). Off unless turned on.
  returnToStart: (() => { try { return localStorage.getItem('scribecue.returnToStart') === '1'; } catch { return false; } })(),
  // Dragging across the empty timeline: 'draw' draws a block and Shift+drag ticks blocks;
  // 'tick' swaps them. Settings → Editing.
  laneDrag: (() => { try { return localStorage.getItem('scribecue.laneDrag') === 'tick' ? 'tick' : 'draw'; } catch { return 'draw'; } })(),
  // The total length shows the time remaining instead.
  remaining: (() => { try { return localStorage.getItem('scribecue.remaining') === '1'; } catch { return false; } })(),
  // The block's text shows over the video. On unless turned off in this browser.
  videoText: (() => { try { return localStorage.getItem('scribecue.videoText') !== '0'; } catch { return true; } })(),
  // Record's heads-up while a take's lead-in plays (Settings → Appearance).
  recHeads: (() => { try { return localStorage.getItem('scribecue.rec.heads') !== '0'; } catch { return true; } })(),
  extendedAll: false, // every block with a reading pauses the video
  ttsOff: false, // text to speech turned off for this project only, when its script was opened
  resumeAfterEdit: false, // hold-to-mark paused playback; closing the editor resumes it
  rate: 1,
  fps: 25, // the video's frame rate, for timecode and frame steps (see setFps)
  hasVideo: false,
  videoFile: null,
  vt: 0,
  vplaying: false,
  playUntil: null,
  peaks: null, // raw peak level per bin; drawn relative to peakMax
  peakLen: 0,
  peakMax: 0,
  waveStatus: '',
  subTracks: [],    // the video's subtitle tracks, from the worker
  heardKept: null,  // a dialogue lane speech to text made for this video, kept to pick again
  dialogue: null,   // the dialogue lane: { base, lines, spans, choice, label, source }
  laneEdits: {},    // the writer's edits to the lane, by source (see dialogue.js); saved in the project
  laneSel: null,    // the selected dialogue line's key, while one is selected instead of a block
  zoneSel: null,    // the selected no-go zone's id, while one is selected instead of a block
  laneGen: 0,       // counts changes to the lane's lines, so it's drawn again
  dialStatus: '',   // and how reading it is going
  tracks: [], // audio tracks in the media file, as listed by the worker
  track: 0,
  maxEnd: 0,
  subName: 'untitled.srt', // the open project or script's file name
  dirty: false, // changed since the project was last saved or opened
  handle: null, // where the project saves to, when the browser allows saving in place
  projectMedia: null, // { name, size } of the video the open project belongs to
  driveVideo: null, // where the project's video is in the writer's Google Drive (projectvideo.js)
  recVideo: null, // in Record mode, the copy of the video sent through Drive (recording.js, readSentVideo)
  pendingPlayhead: null, // where to put the playhead once that video is open
  previousAudio: null, review: null, reviewId: '', qcSource: 'video', qcPreviewVoice: '', qcSettings: null, loadingProject: false, makingReview: false,
  comments: [], // comments at fixed timeline times
  bookmarks: [], // the writer's own bookmarks: { id, time, title, notes, kind }
  zones: [], // no-go zones, where blocks can't go: { id, start, end, label } (nogo.js)
  notes: '', // the writer's notes about the programme, for AI help
  characters: [], // who's who, with pictures from the video, for AI help (characters.js)
  scenes: [], // AI help's summary of each stretch: [{ start, end, text, edited }]
  words: [], // names and terms the spelling check accepts in this project
  projectId: newIdentity(), reviewHistory: null, reviewAudio: null,
  recording: null, // this project's recording files: { id, version, sent } (see cleanRecording)
  ownRec: null, // the writer's own recording of it, without a file (see nextOwn)
};
// Recording your own script: Record mode opened from the project rather than a recording
// file. The project waits in its autosave, which save() leaves alone meanwhile.
let recOwn = false;
let ownFrom = null; // recording your own script: the takes key of the recording file the project sent
let ownInDrive = false; // recording your own script: the project is saved in Google Drive
let ownVideoInDrive = false; // and its video is there too

// Times show as SMPTE timecode at the video's frame rate, and typed times can be timecode
// or seconds. A frame step is one of the video's frames.
const tc = (t) => fmtTC(t, S.fps);
const readTime = (s) => parseTC(s, S.fps);
const frame = () => 1 / S.fps;
// The usual frame rates, to tidy a measured one: 23.976, 29.97 and 59.94 exactly.
const RATES = [24000 / 1001, 24, 25, 30000 / 1001, 30, 48000 / 1001, 48, 50, 60000 / 1001, 60];
function setFps(f) {
  if (!(f > 1 && f < 1000)) return;
  const near = RATES.find((r) => Math.abs(r - f) / r < 0.004);
  const fps = near ?? Math.round(f * 1000) / 1000;
  S.fpsKnown = true;
  if (fps === S.fps) return;
  S.fps = fps;
  updateEditor();
  applyFilter();
  showDur();
  tlDirty = true;
}
// For a video whose file doesn't say its frame rate: measured from the frames shown as it
// plays, once enough have played. Averaged over the steps of one frame (skipped frames
// make longer ones), as some files round frame times to the millisecond.
function measureFps() {
  if (!video.requestVideoFrameCallback) return;
  const src = video.src, steps = [];
  let last = null;
  const onFrame = (_, m) => {
    if (S.fpsKnown || video.src !== src) return;
    if (last != null && m.mediaTime > last) steps.push(m.mediaTime - last);
    last = m.mediaTime;
    if (steps.length >= 40) {
      const ok = steps.filter((d) => d > 0.004), one = ok.filter((d) => d < Math.min(...ok) * 1.5);
      return setFps(one.length / one.reduce((a, d) => a + d, 0));
    }
    video.requestVideoFrameCallback(onFrame);
  };
  video.requestVideoFrameCallback(onFrame);
}

let nextId = 1;
// speed: the block's own text to speech speed, if it has one.
const mk = (start, end, text = '', speed) => ({ id: nextId++, uid: newIdentity(), start, end, text, ...(isBlockSpeed(speed) ? { speed } : {}) });
// A saved block back as a block: voice (its own text to speech voice), auto (end follows
// the reading), fit (speed follows the length), pinned (speed picked by hand, so
// resizing leaves it alone), dip or dipBy (how far the programme goes down under it) and
// vol (how loud its reading is). notes: what the narrator is told, never read aloud.
const revive = (b) => Object.assign(mk(b.start, b.end, b.text, b.speed),
  validIdentity(b.uid) ? { uid: b.uid } : {},
  Number.isSafeInteger(b.qcReading) ? { qcReading: b.qcReading } : {},
  typeof b.voice === 'string' && b.voice ? { voice: b.voice } : {},
  blockDipOf(b), isVol(b.vol) ? { vol: b.vol } : {},
  b.auto ? { auto: true } : {}, b.fit ? { fit: true } : {}, b.pinned ? { pinned: true } : {},
  cleanComments(b.comments).length ? { comments: cleanComments(b.comments) } : {},
  b.say?.length ? { say: b.say } : {},
  cleanPickup(b.pickup) ? { pickup: cleanPickup(b.pickup) } : {},
  cleanFix(b.fix) ? { fix: cleanFix(b.fix) } : {},
  b.extended === true ? { extended: true } : {},
  cleanNotes(b.notes) ? { notes: cleanNotes(b.notes) } : {},
  cleanEdited(b.edited) ? { edited: cleanEdited(b.edited) } : {},
  b.ai === true ? { ai: true } : {},
  b.ai === true && typeof b.heard === 'string' && b.heard ? { heard: b.heard.slice(0, 200) } : {});
// What text to speech reads for a block: its text, with its "sounds like" words.
const said = (c) => soundsLike(c.text, blockSay(c.text, c.say, everySay()));
// The words for every project that are read with here: this browser's, or in QC the project's
// own, and in someone else's shared project its owner's.
const NO_WORDS = [];
let ownerSay = NO_WORDS;
const everySay = () => (qc() && S.qcSettings ? S.qcSettings.ttsSay || NO_WORDS : voiceLocked() ? ownerSay : everyWords());
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const idx = (id) => S.cues.findIndex((c) => c.id === id);
const selIdx = () => (S.sel == null ? -1 : idx(S.sel));
const selCue = () => S.cues[selIdx()] || null;
const sortCues = () => S.cues.sort((a, b) => a.start - b.start || a.end - b.end);
const plain = (s) => s.replace(/<[^>]*>|\{[^}]*\}/g, '');
let tlDirty = true;

// ---------------------------------------------------------------- time / playback

function duration() {
  const d = S.hasVideo && Number.isFinite(video.duration) ? video.duration : 0;
  return d > 0 ? Math.max(d, S.maxEnd) : Math.max(60, S.maxEnd + 30, commentEnd);
}
// While a drag waits for a slow seek, the playhead shows where it's going.
const scrub = scrubber(() => video.seeking, (t) => setTime(t));
const now = () => (S.hasVideo ? scrub.target ?? video.currentTime : S.vt);
const qcPlayer = createQcPlayer({ now, duck: (on) => duckAudio(on || !!tts.speaking), error: (message) => toast(message) });
// Extended audio description: the programme stops at the block's start while it's read.
// While it's held, playback still counts as playing, though the video is paused.
let extHold = null, heard = null, keepStart = null, jumpedHere = false;
const isExt = (c) => isExtended(c, S.extendedAll);
const hasExtended = () => S.cues.some((c) => isExt(c) && spoken(c.text));
// Whether exports stop the programme for extended blocks.
const withPauses = () => tts.keepPauses && hasExtended();
const isPlaying = () => (S.hasVideo ? (!video.paused && !video.ended) || !!extHold : S.vplaying);
// For return to start: where playback began, moved along by any jump while playing.
let playStart = null;
// While a lead-in plays or waits, the block it leads to, and a reading to start on reaching it.
let leadTo = null, leadRead = null;

function setTime(t) {
  leaveHold();
  heard = null;
  jumpedHere = true;
  scrub.clear();
  leadTo = null; leadRead = null;
  stopPreviousReading();
  qcPlayer.stop();
  t = clamp(t, 0, duration());
  if (tts.speaking && Math.abs(t - now()) > 0.05) stopSpeech(); // a jump ends the reading
  if (S.hasVideo) video.currentTime = t;
  else S.vt = t;
  if (isPlaying()) { playStart = t; keepStart = null; }
}
// The block clicked open in the list: the playhead goes to it when the block is closed.
// Moving the playhead yourself in the meantime cancels that.
let seekOnClose = null;
function seek(t, reveal = true) {
  seekOnClose = null;
  setTime(t);
  if (reveal) ensureVisible(now());
}
// Seeks while dragging the playhead: see scrubber in nav.js.
function scrubTo(t, reveal = true) {
  seekOnClose = null;
  if (!S.hasVideo) return seek(t, reveal);
  leaveHold();
  scrub.to(clamp(t, 0, duration()));
  if (reveal) ensureVisible(now());
  tlDirty = true;
}
function seekBy(d) {
  S.playUntil = null;
  seek(now() + d);
}
function play() {
  if (extHold) return; // it carries on when the reading ends
  stopPreviousReading();
  wakeVoice();
  if (qc()) qcPlayer.unlock();
  if (S.hasVideo) {
    // Pausing before the video has started cancels the play: that's no failure.
    video.play().catch((e) => { if (e.name !== 'AbortError') toast('Playback failed: ' + e.message); });
    if (video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) videoWaiting(true);
  } else { S.vplaying = true; playStart = now(); }
  updateInd();
}
// A slow computer can take a moment to start the video, or to carry on after a jump, so
// say it's loading rather than look as if play did nothing. Only after a moment, so a
// quick start doesn't flicker.
let waitTimer = 0;
// Says so under the video when it's slow to load, or to show the place you jumped to.
function videoWaiting(on, seeking = false) {
  clearTimeout(waitTimer);
  if (on) waitTimer = setTimeout(() => {
    $('vidWait').textContent = seeking ? 'Seeking…' : 'Loading…';
    $('vidWait').hidden = seeking ? !video.seeking : video.paused;
  }, 300);
  else $('vidWait').hidden = true;
}
video.addEventListener('waiting', () => videoWaiting(true));
video.addEventListener('seeking', () => videoWaiting(true, true));
video.addEventListener('seeked', () => { videoWaiting(false); scrub.seeked(); });
video.addEventListener('emptied', () => { extHold = null; scrub.clear(); });
for (const ev of ['playing', 'pause', 'emptied']) video.addEventListener(ev, () => videoWaiting(false));
// Record mode plays the video itself, so where playback began is taken from the video.
video.addEventListener('play', () => { playStart = keepStart ?? video.currentTime; keepStart = null; });
const returning = () => returnsToStart(S.returnToStart, S.mode);
video.addEventListener('ended', () => { const t = stopAt(returning(), playStart, now()); if (t !== now()) seek(t); });
// Stops the programme at the block's start, and carries on when the reading ends, or if
// it can't be read. read(done): starts the reading, and calls done as it ends.
function startHold(c, read) {
  const h = { id: c.id };
  extHold = h;
  if (S.hasVideo) {
    video.pause();
    if (video.currentTime - c.start > 0.1) video.currentTime = c.start; // a slow frame went past it
  } else {
    S.vplaying = true;
    S.vt = Math.min(S.vt, c.start);
  }
  updateInd();
  read(() => {
    if (extHold !== h) return;
    extHold = null;
    heard = c;
    carryOn();
  });
}
function carryOn() {
  if (S.hasVideo) { keepStart = playStart; play(); }
  updateInd();
}
// A jump while the programme is held ends the reading, and playback carries on from there.
function leaveHold() {
  if (!extHold) return;
  extHold = null;
  stopSpeech();
  qcPlayer.stop();
  carryOn();
}
function pause() {
  extHold = null;
  leadRead = null;
  stopPreviousReading();
  qcPlayer.stop();
  stopSpeech();
  if (S.hasVideo) video.pause();
  else S.vplaying = false;
  updateInd();
}
// Only play and stop by hand go back to the start: not a block that stops at its end, nor
// a pause for editing.
function togglePlay() {
  S.playUntil = null;
  if (isPlaying()) {
    const t = stopAt(returning(), playStart, now());
    pause();
    if (t !== now()) seek(t);
    return;
  }
  play();
}
function playCue() {
  const c = selCue();
  if (!c) return togglePlay();
  leadBefore(c);
  S.playUntil = c.end;
  play();
}
// Where hearing a block again starts. Record mode has a lead-in of its own, for recording.
const heardFrom = (c) => (S.mode === 'record' ? c.start : leadFrom(c.start, S.lead));
// Goes to where hearing the block starts. read: starts its reading, now or on reaching it.
function leadBefore(c, go = setTime, read = null) {
  const t = heardFrom(c);
  go(t);
  if (t < c.start) { leadTo = c.id; leadRead = read; } else read?.();
}
// The block a lead-in is leading to, while the playhead is still in the lead-in. Keys that
// act on the block here mean this one, not whichever block the lead-in passes through.
function leadingTo(t = now()) {
  const c = leadTo != null && leadTo === S.sel ? selCue() : null;
  return c && t < c.start ? c : null;
}
// Called as the playhead moves: the lead-in ends at the block's start.
function reachBlock(t) {
  if (leadTo == null) return;
  const c = S.cues[idx(leadTo)];
  if (c && t < c.start) return;
  const read = leadRead;
  leadTo = null; leadRead = null;
  if (c) read?.();
}
function setRate(r) {
  S.rate = clamp(Math.round(r * 100) / 100, 0.25, 3);
  video.playbackRate = S.rate;
  updateInd();
  toast(`Speed ${S.rate.toFixed(2)}×`);
}

// ---------------------------------------------------------------- view

// Sizes of the timeline's parts, kept up to date as they change. Reading clientWidth on
// every frame made the browser lay out the whole page again whenever the list had
// changed, which held up slower computers in long jobs.
const sizes = new WeakMap();
const sizer = new ResizeObserver((entries) => {
  for (const e of entries) sizes.set(e.target, [e.target.clientWidth, e.target.clientHeight]);
  tlDirty = true;
});
function box(el) {
  let s = sizes.get(el);
  if (!s) { s = [el.clientWidth, el.clientHeight]; sizes.set(el, s); sizer.observe(el); }
  return s;
}
const boxW = (el) => box(el)[0];
const visSec = () => boxW(tl) / S.pps;
const xToT = (clientX) => S.view + (clientX - tl.getBoundingClientRect().left) / S.pps;
const clampView = (v) => clamp(v, 0, Math.max(0, duration() - visSec() * 0.5));
const minPps = () => Math.max(0.5, boxW(tl) / duration());

function setView(v) {
  v = clampView(v);
  if (v !== S.view) { S.view = v; tlDirty = true; }
}
function ensureVisible(t) {
  const vis = visSec();
  if (t < S.view || t > S.view + vis) setView(t - vis * 0.25);
}
function revealRange(a, b) {
  const vis = visSec();
  if (a >= S.view && b <= S.view + vis) return;
  setView(b - a > vis * 0.8 ? a - vis * 0.1 : (a + b) / 2 - vis / 2);
}
function zoom(f, anchorT) {
  takeZoom = null;
  const t = anchorT ?? (now() >= S.view && now() <= S.view + visSec() ? now() : S.view + visSec() / 2);
  const x = (t - S.view) * S.pps;
  S.pps = clamp(S.pps * f, minPps(), MAX_PPS);
  S.view = clampView(t - x / S.pps);
  tlDirty = true;
  updateInd();
}
function fitAll() {
  S.pps = clamp(boxW(tl) / duration(), 0.5, MAX_PPS);
  S.view = 0;
  takeZoom = null;
  tlDirty = true;
  updateInd();
}
// Zoom to take (Z, Record mode): the selected block's slot and take fill the timeline, for
// placing it precisely; again goes back to the zoom from before. takeZoom: { id, pps, view }.
let takeZoom = null;
function zoomToTake() {
  const c = selCue();
  if (takeZoom && (!c || takeZoom.id === c.id)) {
    ({ pps: S.pps } = takeZoom);
    S.view = clampView(takeZoom.view);
    takeZoom = null;
  } else {
    if (!c) return toast('Select a block to zoom to its take');
    const back = takeZoom || { pps: S.pps, view: S.view };
    const { start, end } = recorder.span(selIdx());
    const pad = Math.max(0.15, (end - start) * 0.08);
    S.pps = clamp(boxW(tl) / (end - start + pad * 2), minPps(), MAX_PPS);
    S.view = clampView(start - pad);
    takeZoom = { id: c.id, pps: back.pps, view: back.view };
  }
  tlDirty = true;
  updateInd();
}
$('tlZoom').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  b.blur(); // keep the keys for the timeline
  ({ in: () => zoom(1.5), out: () => zoom(1 / 1.5), fit: fitAll, take: zoomToTake })[b.dataset.zoom]();
});
function followPlayhead(t) {
  const vis = visSec();
  if (t > S.view + vis * 0.92 || t < S.view) setView(t - vis * 0.08);
}

// ---------------------------------------------------------------- undo

const undoStack = [], redoStack = [];
let lastUndoTag = null, lastUndoTime = 0;
// Checkpoints are immutable: undo shares them rather than copying whole scripts.
const snapshot = () => ({ data: JSON.stringify({ cues: S.cues, sel: S.sel, comments: S.comments, bookmarks: S.bookmarks, zones: S.zones, laneEdits: S.laneEdits, projectId: S.projectId, extendedAll: S.extendedAll, ttsOff: S.ttsOff }), reviewHistory: S.reviewHistory, reviewAudio: S.reviewAudio, authorReadings: S.reviewId ? null : S.review });

// `tag` coalesces repeated identical actions (e.g. holding a nudge key) into one undo step.
function pushUndo(snap = snapshot(), tag = null) {
  noteSpeech();
  const t = performance.now();
  if (tag && tag === lastUndoTag && t - lastUndoTime < 1000) { lastUndoTime = t; return; }
  lastUndoTag = tag; lastUndoTime = t;
  // While shared, the step also starts a new step in the shared copy's own undo.
  if (sharedUndo) snap = { ...snap, shared: sharedUndo, mark: sharedUndo.step() };
  undoStack.push(snap);
  if (undoStack.length > 300) undoStack.shift();
  redoStack.length = 0;
}
// Adding a script also changes scenes and names and terms, which other steps leave alone:
// that step, and the step that takes it back, carry them too.
const withExtras = (back, snap) => (snap.scenes ? { ...back, scenes: S.scenes, words: S.words } : back);
function restoreExtras(snap) {
  if (snap.scenes) S.scenes = snap.scenes;
  if (snap.words) S.words = snap.words;
}
function restore(snap) {
  const o = JSON.parse(snap.data);
  if (qcLocked()) {
    S.comments = o.comments || [];
    for (const c of S.cues) c.comments = o.cues.find((b) => b.id === c.id)?.comments || [];
    changed(); return;
  }
  restoreExtras(snap);
  S.projectId = validIdentity(o.projectId) ? o.projectId : newIdentity();
  S.reviewHistory = snap.reviewHistory;
  if (!S.reviewId) { S.reviewAudio = snap.reviewAudio || null; S.review = snap.authorReadings || null; S.qcSource = S.review ? 'package' : 'video'; syncQcPermission(); }
  S.cues = o.cues;
  S.comments = o.comments || [];
  S.bookmarks = o.bookmarks || [];
  S.zones = o.zones || [];
  S.laneEdits = o.laneEdits || {};
  applyLaneEdits();
  S.extendedAll = o.extendedAll === true;
  setTtsOff(o.ttsOff === true);
  nextId = S.cues.reduce((m, c) => Math.max(m, c.id), 0) + 1;
  changed();
  select(o.sel != null && idx(o.sel) >= 0 ? o.sel : null, { seek: false });
}
function qcUndoAllowed(snap) {
  if (!qcLocked()) return true;
  const script = (cues) => JSON.stringify(cues.map(({ comments, ...b }) => b));
  if (script(JSON.parse(snap.data).cues) === script(S.cues)) return true;
  toast('This review allows comments only. Block changes cannot be undone here'); return false;
}
// While shared, undo takes back only this computer's changes, so others' words stay. The
// script's own steps still say where each step starts; parts not shared (pickups, review
// audio) come back from the step as before.
const sharedStep = (snap) => sharedUndo && snap.shared === sharedUndo;
function restoreLocal(snap) {
  if (qcLocked()) return;
  const o = JSON.parse(snap.data), keep = new Set(['id', 'uid', 'text', 'comments', ...sharedLib.SHARED_FIELDS]);
  restoreExtras(snap);
  S.reviewHistory = snap.reviewHistory;
  if (!S.reviewId) { S.reviewAudio = snap.reviewAudio || null; S.review = snap.authorReadings || null; S.qcSource = S.review ? 'package' : 'video'; syncQcPermission(); }
  S.extendedAll = o.extendedAll === true;
  S.laneEdits = o.laneEdits || {};
  applyLaneEdits();
  const was = new Map(o.cues.map((b) => [b.uid, b]));
  for (const c of S.cues) {
    const b = was.get(c.uid);
    if (!b) continue;
    for (const k of new Set([...Object.keys(c), ...Object.keys(b)])) if (!keep.has(k)) { if (k in b) c[k] = b[k]; else delete c[k]; }
  }
  updateInd();
  changed();
  // Selection by uid: a block that came back has a new id here.
  const uid = o.cues.find((b) => b.id === o.sel)?.uid, c = uid && S.cues.find((b) => b.uid === uid);
  select(c ? c.id : null, { seek: false });
}
function doUndo() {
  if (!undoStack.length) return toast('Nothing to undo');
  const snap = undoStack.at(-1);
  if (sharedStep(snap)) {
    undoStack.pop();
    const back = sharedUndo.undoTo(snap.mark);
    redoStack.push(withExtras({ ...snapshot(), shared: sharedUndo, redo: back }, snap));
    restoreLocal(snap);
  } else {
    if (!qcUndoAllowed(snap)) return;
    redoStack.push(withExtras(snapshot(), snap));
    restore(undoStack.pop());
  }
  lastUndoTag = null;
  if (edit) edit.pushed = false;
  notesPushed = false;
  toast('Undo');
}
function doRedo() {
  if (!redoStack.length) return toast('Nothing to redo');
  const snap = redoStack.at(-1);
  if (sharedStep(snap)) {
    redoStack.pop();
    const mark = sharedUndo.depth();
    sharedUndo.redo(snap.redo);
    undoStack.push(withExtras({ ...snapshot(), shared: sharedUndo, mark }, snap));
    restoreLocal(snap);
  } else {
    if (!qcUndoAllowed(snap)) return;
    undoStack.push(withExtras(snapshot(), snap));
    restore(redoStack.pop());
  }
  lastUndoTag = null;
  if (edit) edit.pushed = false;
  notesPushed = false;
  toast('Redo');
}

// ---------------------------------------------------------------- change propagation

let saveTimer = 0;
let commentTimes = [], commentEnd = 0;
// Who last changed each block. Edits change the list in place; opening a file or undoing
// replaces it, and keeps the names it had. Record mode leaves the script as it is.
const editSigs = new Map();
let editList = null, editors = 0;
function noteEdits(id) {
  // Someone else's changes keep their name: remember how the blocks look, without stamping.
  if (sharedIn) {
    for (const c of S.cues) if (sharedIn.has(c.uid)) editSigs.set(c.uid, blockSig(c));
    editors = editorCount(S.cues);
    return;
  }
  if (S.cues !== editList || S.mode === 'record') { editList = S.cues; seedEdits(S.cues, editSigs); }
  else {
    const c = id == null ? null : S.cues[idx(id)];
    if (id != null && !c) return;
    const name = savedName();
    stampEdits(S.cues, editSigs, { ...(name ? { by: name } : {}), at: new Date().toISOString(), who: editorId() }, c ? c.uid : null);
  }
  editors = editorCount(S.cues);
}
// The shared copy for working with others (shared.js). Sharing is on unless
// scribecue.sharedCopy in this browser's storage says '0'. Tabs of this browser with the same
// project open share changes, as the service does.
let shared = null, sharedLib = null, sharedList = null, sharedProjectId = null, unlinkTabs = () => {};
const unsent = new Map(); // blocks changed here, and when: others may not have them yet
let sharedIn = null, sharedStarting = null, sharedUndo = null, sharedToken = null; // uids being applied from others; undo of this tab's changes
// The shared copy, Yjs and the connection load only for a project that's shared, so a
// project of your own runs as it would without sharing. `all`, for the developer tests, keeps
// a shared copy for every project, linking this browser's tabs.
// Opening a share link turns sharing back on in a browser where it was turned off.
const shareLinkIn = (hash) => /(?:^#|[#&])share=[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{12}\.[A-Za-z0-9_-]{22}(?:&|$)/.test(hash);
const sharedSetting = (() => {
  try {
    const v = localStorage.getItem('scribecue.sharedCopy');
    if (v !== '0' || !shareLinkIn(location.hash)) return v;
    localStorage.setItem('scribecue.sharedCopy', '1');
    return '1';
  } catch { return null; }
})();
const sharedOn = sharedSetting !== '0', sharedEvery = sharedSetting === 'all';
let copyLib = null;
const loadCopy = () => (copyLib ||= Promise.all([import('./shared.js'), import('./relayclient.js')]).then(([a, c]) => Object.assign(sharedLib, a, c)));
// The separate Google key the owner shared with the project, read with by those who have no
// key of their own. Taking it out tells them, as their Google voices stop.
let projectGoogleKey = '';
function noteGoogleKey(key, quiet = false) {
  const was = projectGoogleKey;
  projectGoogleKey = key;
  setProjectGoogleKey(key);
  if (!quiet && was && !key && myShare && myShare.link !== 'owner' && !hasGoogleKey()) toast('The project’s Google key was taken out. Google voices need your own key now');
  shareUi?.update();
}
// The project's voice, base speed and notes setting: the owner's, for everyone. Only the
// owner changes them, or a block's own voice; others read with them, as with a QC package's.
const voiceLocked = () => !!shared && !!myShare && myShare.link !== 'owner' && !S.loadingProject;
function shareVoice() {
  if (!shared || myShare?.link !== 'owner') return;
  const r = readingSettings();
  shared.setVoice(r.ttsVoice); shared.setBase(r.ttsBase); shared.setSkipNotes(r.ttsSkipNotes);
  shareSay();
}
// The owner's words for every project that this script uses. Sent when they change here, so
// two of the owner's browsers with different lists don't keep replacing each other's.
let saySent = '';
function shareSay() {
  if (!shared || myShare?.link !== 'owner' || !S.cues.length || qc()) return;
  const list = usedSay(everyWords(), S.cues), key = `${sharedProjectId}|${JSON.stringify(list)}`;
  if (key === saySent) return;
  saySent = key;
  shared.setSay(list);
}
function noteProjectReading() {
  if (!shared) return;
  // The owner opening it again, here or on another computer, reads with the voice it already
  // has. Sending theirs instead would give everyone the voice of the last project they had
  // open. Only a project with no voice yet, as when sharing starts, takes theirs.
  if (myShare?.link === 'owner') {
    const kept = projectReadingOf(shared);
    if (!kept) { shareVoice(); return; }
    useProjectVoice(kept.ttsVoice);
    useProjectReading({ base: kept.ttsBase, skipNotes: kept.ttsSkipNotes });
    shareSay();
    updateEditor();
    return;
  }
  if (voiceLocked()) {
    const owner = { ttsVoice: shared.voice(), ttsBase: shared.base(), ttsSkipNotes: shared.skipNotes(), ttsSay: shared.say() };
    const reworded = JSON.stringify(ownerSay) !== JSON.stringify(owner.ttsSay);
    if (reworded) ownerSay = owner.ttsSay;
    if (owner.ttsVoice) useProjectVoice(owner.ttsVoice);
    useProjectReading({ base: owner.ttsBase, skipNotes: owner.ttsSkipNotes });
    const qcNow = withProjectReading(S.qcSettings, owner);
    if (qcNow) {
      S.qcSettings = qcNow;
      refreshQc(); updateInd();
      clearTimeout(saveTimer); saveTimer = setTimeout(save, 400);
    }
    if (reworded) readingsChanged();
  }
  updateEditor();
}
// The project's name, as the owner has it: others list the shared project by it.
// A shared project never saved as a file goes by its shared name, so reopening it keeps it.
const sharedTitle = () => (myShare && sharedLib?.getShare(S.projectId)?.title) || '';
const projectTitle = () => titleOf(S.subName, sharedTitle(), S.videoFile?.name);
function shareName() {
  if (!shared || sharedProjectId !== S.projectId || myShare?.link !== 'owner') return;
  const name = projectTitle();
  if (name) { shared.setName(name); sharedLib.noteShare(S.projectId, { title: name }); }
}
async function startShared() {
  const id = S.projectId, token = sharedToken = {};
  shared = null; sharedUndo = null; sharedStarting = id; unlinkTabs(); unlinkTabs = () => {}; stopRelay();
  noteGoogleKey('', true);
  showSharedOffer(null);
  window.scribecueShared = null;
  // A project shared on the relay keeps its copy in this browser between visits.
  const record = sharedLib.getShare(id);
  myShare = record;
  if (record?.link === 'owner') takeShareVideo(record);
  sharedQcSource(); syncQcPermission(); showAutosave();
  if (record) sharedLib.noteShare(id, { opened: Date.now() });
  showDocName();
  showSharedBtn();
  if (!record && !sharedEvery) { endLive(); return; } // a project of its own: no shared copy
  try { await loadCopy(); } catch { copyLib = null; if (sharedToken === token) toast('Couldn’t load sharing. Reload Scribecue to try again'); return; }
  if (sharedToken !== token) return; // started again meanwhile
  const copy = new sharedLib.SharedProject();
  // A copy kept for another room, as from a link since turned off, isn't this one's.
  let saved = record ? await handleStore.get('shared:' + id) : null;
  if (saved && saved.room !== record.room) saved = null;
  if (sharedToken !== token) return; // started again meanwhile
  if (saved) try { for (const d of sharedLib.DOCS) if (saved[d]) copy.apply(d, saved[d], 'saved'); } catch { /* starts again from the relay */ }
  const link = sharedLib.linkTabs(copy, id);
  unlinkTabs = link.stop;
  const joined = await link.ready;
  if (sharedToken !== token) return; // another project opened meanwhile, and started its own
  shared = copy; sharedProjectId = id; sharedList = S.cues; sharedUndo = null;
  shared.observe(applyShared);
  shared.onGoogleKey((key) => { if (shared === copy) noteGoogleKey(key); });
  noteGoogleKey(shared.googleKey(), true);
  for (const on of [shared.onVoice, shared.onBase, shared.onSkipNotes, shared.onSay]) on.call(shared, () => { if (shared === copy) noteProjectReading(); });
  const noteName = (name) => { if (shared === copy && name && myShare?.link !== 'owner') { sharedLib.noteShare(id, { title: name }); showDocName(); } };
  shared.onName(noteName);
  noteName(shared.name());
  noteProjectReading();
  shared.onVideo(() => { if (shared === copy) noteSharedVideo(true); });
  noteSharedVideo();
  window.scribecueShared = shared; // for the developer tests
  // Another tab had it open: take its copy as it is. Joined but not kept here yet: take the
  // relay's. Otherwise start the copy from this script, or bring it up to date. The owner
  // starting to share sends the script; one whose copy here is lost takes the relay's.
  const fresh = !!record && !saved && !joined && (record.link !== 'owner' || record.created);
  // Opened again from its link: the script is empty, so it comes from the copy kept here,
  // and what that holds and the relay doesn't is sent once it's online.
  const fill = reopening === id && !!saved;
  reopening = null;
  if (joined || fill) applyShared([...new Set([...shared.blocks.keys(), ...S.cues.map((c) => c.uid)])], true, false, true);
  else if (!fresh) writeShared(null);
  if (!record) endLive(); else refreshLive();
  // Undo from here on takes back this tab's changes only; earlier steps undo as before.
  sharedUndo = shared.undoer();
  if (record) { shareName(); startRelay(record, copy, fresh, saved?.seq || 0, saved?.seen); }
}
// The connection to the relay for a shared project, and keeping its copy in this browser.
let relay = null, relayOff = () => {};
function stopRelay() { clearTimeout(expiryTimer); relay?.stop(); relay = null; relayOff(); relayOff = () => {}; window.scribecueRelay = null; shareUi?.update(); if (here.length) { here = []; showHere(); } }
async function startRelay(record, copy, fresh, seq, seen) {
  const id = S.projectId, owner = record.link === 'owner';
  const create = owner && !record.created ? await sharedLib.signedLinks(record) : null;
  if (shared !== copy) return;
  let keep = 0;
  const store = () => handleStore.set({ ...Object.fromEntries(sharedLib.DOCS.map((d) => [d, copy.update(d)])), seq: client.safeSeq, seen: client.seen, room: record.room }, 'shared:' + id);
  const persist = () => {
    clearTimeout(keep);
    keep = setTimeout(() => { keep = 0; if (relay === client) store(); }, 1500);
  };
  const client = relay = new sharedLib.RelayClient({
    url: record.relay, room: record.room, who: sharedLib.who(record), shared: copy, create, seed: !fresh,
    onPresence: (people) => { if (relay === client) { here = people; showHere(); } },
    onLinks: async (read, signed) => {
      if (relay !== client) return;
      // Another browser of the owner's changed the links: this one catches up, keeping what it
      // changed meanwhile, which then goes back to the relay.
      if (owner) {
        const now = sharedLib.getShare(id), r = now ? await sharedLib.rebaseLinks(now, signed) : null;
        if (r && relay === client && sharedLib.getShare(id)?.n === now.n) {
          const next = r.changed && client.synced ? sharedLib.settle(r.record, client.seen) : r.record;
          sharedLib.setShare(id, next);
          if (r.dropped.length) toast(`Your other browser made a new ${r.dropped.map((l) => ROLE_NAMES[l.role]).join(' and ')} link meanwhile. That one is kept`);
          if (r.changed) sendNewLinks(id, next);
        }
      }
      shareUi?.update();
    },
    onStatus: (status, detail) => {
      if (relay !== client) return;
      act(`Live link: ${status}${detail ? ` (${detail})` : ''}`);
      if (status === 'online') {
        let now = sharedLib.getShare(id);
        if (now && create && !now.created) { now.created = true; sharedLib.setShare(id, now); }
        if (now && owner) ownerOnline(client, id, now);
        // Just joined: the relay's copy is the project. Blocks only here go.
        if (fresh) { fresh = false; applyShared([...new Set([...copy.blocks.keys(), ...S.cues.map((c) => c.uid)])], true); }
        refreshLive(); // caught up: what's waiting in Pending review
        persist();
      }
      // Scribecue and the relay speak different versions: nothing is lost, and the tag says
      // which needs updating. It connects again once it's updated and reopened.
      if (status === 'old-app') toast('Update Scribecue to keep working on this shared project. Your changes stay here');
      if (status === 'old-relay') toast('The sharing service needs updating before this project connects. Your changes stay here');
      // The relay refused a change: too big for it, or the project is full there. Said once.
      if ((detail === 'too-big' || detail === 'room-full') && !client.told) {
        client.told = true;
        const n = sharedLib.refusedNotice(detail);
        notice(n.title, n.text);
      }
      if (status === 'ended') {
        sharedLib.dropShare(id); handleStore.set(null, 'shared:' + id);
        myShare = null; sharedQcSource(); syncQcPermission(); showAutosave(); endLive();
        tidyKeptVideos();
        if (owner) {
          // The owner's own project, stopped from another of their browsers: it stays here,
          // as a plain project.
          const n = sharedLib.endedNotice(detail, true);
          notice(n.title, n.text);
          queueMicrotask(startShared);
        } else {
          // Someone else's: it closes, and nothing of it stays in this browser.
          stopRelay();
          newProject(false);
          undoStack.length = 0; redoStack.length = 0;
          const n = sharedLib.endedNotice(detail, false);
          notice(n.title, n.text);
        }
      }
      window.dispatchEvent(new CustomEvent('scribecue-relay', { detail: { status, detail } }));
    },
  });
  client.seq = seq;
  if (seen && typeof seen === 'object') client.seen = seen;
  lastPresence = '';
  queueMicrotask(notePresence); // once `relay` is this client
  const off = copy.onUpdate(persist);
  // Stopping keeps what's waiting to be kept, such as changes not sent yet, unless the
  // project has gone from this browser meanwhile.
  relayOff = () => { off(); if (keep) { clearTimeout(keep); keep = 0; if (sharedLib.getShare(id)?.room === record.room) store(); } };
  window.scribecueRelay = client; // for the developer tests
  if (edit) client.hold(true); // sharing started while a block is being typed
  client.start();
}
// The owner back online: links turned off while offline get where each stops, now that this
// side is up to date, and the relay gets the newest list. Then links turned off are sealed.
async function ownerOnline(client, id, now) {
  now = expireNow(id, now, client);
  const settled = sharedLib.settle(now, client.seen);
  if (settled !== now) sharedLib.setShare(id, settled);
  // The relay's list has changes from another browser of the owner's: they're combined with
  // this one's first, when the list arrives (see onLinks), so neither is lost.
  if (client.links && sharedLib.lacksFrom(settled, client.links)) return;
  if (client.links && settled.n > client.links.n && !(await client.sendLinks(await sharedLib.signedLinks(settled)))) return;
  await sealLinks(client, id);
}
// Links that have expired are turned off, as by hand, once the owner is up to date. While
// online, this happens again when the next one expires. Returns the record as it is now.
function expireNow(id, now, client) {
  clearTimeout(expiryTimer);
  const next = sharedLib.expireLinks(now, Date.now(), client.synced ? client.seen : null);
  if (next !== now) { sharedLib.setShare(id, next); shareUi?.update(); }
  const at = sharedLib.nextExpiry(next);
  if (at != null) expiryTimer = setTimeout(() => {
    if (relay !== client || client.status !== 'online') return;
    const before = sharedLib.getShare(id), after = before && expireNow(id, before, client);
    if (after && after !== before) sendNewLinks(id, after);
  }, Math.min(Math.max(at - Date.now(), 0) + 1000, 2 ** 31 - 1));
  return next;
}
let expiryTimer = 0;
// A link turned off: the owner sends the whole of each document, which holds all the link
// did, then marks it sealed, so nothing more from it counts. Tried again on reconnecting.
async function sealLinks(client, id) {
  if (client.sealing || relay !== client) return;
  const ids = sharedLib.unsealed(sharedLib.getShare(id) || { links: [] });
  if (!ids.length) return;
  client.sealing = true;
  try {
    if (!(await client.compact()) || relay !== client) return;
    const next = sharedLib.sealLinks(sharedLib.getShare(id), ids);
    sharedLib.setShare(id, next);
    await client.sendLinks(await sharedLib.signedLinks(next));
  } finally { client.sealing = false; }
}
// Who else is here, in a shared project: from the relay, by connection. This person's own
// presence goes to them as it changes: name, mode, the selected block and whether it's open
// for editing.
let here = [], lastPresence = '';
const initials = (name) => (name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('') || '?').toUpperCase();
const hereLine = (p) => `${p.name || 'Someone'}, in ${MODE_NAMES[p.mode] || 'Scribecue'}`;
function notePresence() {
  if (!relay) return;
  const c = selCue();
  const me = { name: savedName() || '', mode: S.mode, block: c?.uid || '', editing: !!edit && document.activeElement === edText };
  const json = JSON.stringify(me);
  if (json === lastPresence) return;
  lastPresence = json;
  relay.setPresence(me);
}
function whoChip(p) {
  const chip = document.createElement('span');
  chip.className = 'who' + (p.editing ? ' editing' : '');
  chip.textContent = initials(p.name || '');
  return chip;
}
const placed = new Set(); // rows showing who's in them
function showHere() {
  const people = $('sharePeople');
  people.hidden = !here.length;
  people.replaceChildren(...here.slice(0, 4).map(whoChip), ...(here.length > 4 ? [Object.assign(document.createElement('span'), { className: 'who', textContent: `+${here.length - 4}` })] : []));
  people.dataset.tip = here.map((p) => hereLine(p) + (p.editing ? ', editing' : '')).join('; ');
  people.setAttribute('aria-label', here.length === 1 ? `1 other person here: ${here[0].name || 'Someone'}` : `${here.length} other people here`);
  // A badge on each block someone has selected.
  for (const r of placed) r.querySelector('.here')?.remove();
  placed.clear();
  const byBlock = new Map();
  for (const p of here) if (p.block) byBlock.set(p.block, [...(byBlock.get(p.block) || []), p]);
  if (byBlock.size) for (const c of S.cues) {
    const ps = byBlock.get(c.uid), r = ps && rowMap.get(c.id);
    if (!r) continue;
    const badge = document.createElement('span');
    badge.className = 'here';
    badge.dataset.tip = ps.map((p) => `${p.name || 'Someone'} ${p.editing ? 'is editing' : 'has it open'}`).join('; ');
    badge.append(...ps.slice(0, 3).map(whoChip));
    r.querySelector('.rh').insertBefore(badge, r.querySelector('.rowdel'));
    placed.add(r);
  }
  const c = selCue();
  if (c) showOthersHere(c);
}
// In the editor: who else has this block open.
function showOthersHere(c) {
  const el = $('edOthers'), ps = here.filter((p) => p.block && p.block === c.uid);
  el.hidden = !ps.length;
  if (!ps.length) return;
  const names = ps.map((p) => p.name || 'Someone');
  const list = names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  const editing = ps.some((p) => p.editing);
  el.textContent = `${list} ${editing ? (ps.length === 1 ? 'is editing' : 'are editing') : (ps.length === 1 ? 'has it open' : 'have it open')}`;
  el.classList.toggle('editing', editing);
}

// Starting to share this project, changing its links, and joining one from a link.
let shareUi = null, joinUi = null, sharedListUi = null;
// The Shared projects button, while this browser keeps any.
function showSharedBtn() {
  if (!sharedLib) return;
  const n = sharedLib.sharesHere();
  $('sharedBtn').hidden = !(n.owned + n.joined);
}
// The last numbers had from each link, when this side has everything from the relay; else
// null, and a link turned off gets them on reconnecting.
const upToDate = () => (relay?.synced ? relay.seen : null);
// The owner's changed list to the relay, when online, then sealing any link it turned off.
// Offline, both happen on reconnecting.
async function sendNewLinks(id, record) {
  const client = relay;
  if (client?.status !== 'online') return;
  if (await client.sendLinks(await sharedLib.signedLinks(record))) await sealLinks(client, id);
}
// Opens a shared project. With a new link, its copy fills from the relay, even when it's
// the project already here. keep: opened again with the same link, it starts from the copy
// kept here, which may hold changes not sent yet.
let reopening = null;
async function openShared(record, id, keep = false) {
  act('Open a shared project');
  await stopJob();
  await endRecording();
  stopRelay(); shared = null; sharedStarting = null; // keeps what's waiting to be kept
  if (keep) reopening = id;
  else await handleStore.set(null, 'shared:' + id);
  undoStack.length = 0; redoStack.length = 0;
  S.projectId = id;
  S.subName = UNTITLED; // the header shows the shared project's name, not the last project's
  sharedLib.setShare(S.projectId, record);
  S.reviewHistory = null; S.cues = []; S.comments = []; S.bookmarks = []; S.zones = []; S.laneEdits = {}; applyLaneEdits(); S.handle = null; handleStore.set(null);
  S.driveVideo = null; showOwnOffer(null);
  clearReview(); // a QC package open here isn't the shared project's
  changed();
  select(null);
  setMode(record.role === 'edit' || record.role === 'owner' ? 'write' : 'qc', true);
  return record.role;
}
const sharingTools = {
  // `expires`: for each role, when its link stops working, if it does.
  async start(passwords, expires = {}) {
    const record = await sharedLib.startSharing(S.projectId, sharedLib.relayUrl(), passwords, undefined, expires);
    sharedLib.setShare(S.projectId, record);
    await startShared();
    return sharedLib.linksOf(record, sharedLib.linkBase(location.href));
  },
  async join(url, password) {
    // A new link to the shared project open here: its changes are in the shared project, once
    // they've all been sent. The copy here is fetched again with the new link.
    const l = sharedLib.parseLink(new URL(url).hash);
    if (l && myShare && myShare.room === l.room && relay?.unsent()) throw new Error('unsent');
    const record = await sharedLib.joinShare(new URL(url).hash, password, sharedLib.relayUrl());
    const again = !!myShare && sharedLib.shareForRoom(record.room)?.project === S.projectId;
    if (!again && !okToReplace('Open the shared project')) return false;
    return openShared(record, record.project || newIdentity());
  },
  // A shared project kept here, opened again from its own link: no password needed.
  async reopen(found) {
    if (!okToReplace('Open the shared project')) return false;
    return openShared(found.record, found.project, true);
  },
  // What kind of link this is, before its password: 'owner' for a recovery link.
  async peek(url) {
    const l = sharedLib.parseLink(new URL(url).hash);
    if (!l) throw new Error('bad-link');
    return (await sharedLib.fetchBox(sharedLib.relayUrl(), l.room, l.id)).role;
  },
  // A link for `role` with its password, starting to share if this is the first. `days`:
  // how long it works for, or none for as long as it's on.
  async make(role, password, days = null) {
    const id = S.projectId, record = sharedLib.getShare(id), expires = sharedLib.expiryIn(days);
    if (!record) { await sharingTools.start({ [role]: password }, { [role]: expires }); return; }
    const next = await sharedLib.addLink(record, role, password, undefined, upToDate(), expires);
    sharedLib.setShare(id, next);
    sendNewLinks(id, next);
  },
  async turnOff(linkId) {
    const id = S.projectId, next = sharedLib.removeLink(sharedLib.getShare(id), linkId, upToDate());
    sharedLib.setShare(id, next);
    sendNewLinks(id, next);
    toast('Link turned off. The project closes for anyone using it');
  },
  // The recovery link, made or turned off.
  async makeRecovery(password) {
    const id = S.projectId, record = sharedLib.getShare(id);
    if (!record || record.link !== 'owner') throw new Error('offline');
    const next = await sharedLib.addRecovery(record, password);
    sharedLib.setShare(id, next);
    sendNewLinks(id, next);
    toast('Recovery link made. Keep it and its password somewhere safe, apart from each other');
  },
  async turnOffRecovery() {
    const id = S.projectId, next = sharedLib.removeRecovery(sharedLib.getShare(id));
    sharedLib.setShare(id, next);
    sendNewLinks(id, next);
    toast('Recovery link turned off. It no longer opens this project');
  },
  // The owner ends sharing: the relay deletes its copy. This one stays, as a plain project.
  async stop() {
    const video = sharedVideo();
    if (!relay?.deleteRoom()) throw new Error('offline');
    const id = S.projectId;
    stopRelay();
    if (video) releaseVideo(video).catch(() => toast(isOwnVideo(video)
      ? 'Couldn’t make the video private again. People who had a link could still download it. To stop that, delete it with File → Video in Google Drive'
      : 'Couldn’t delete the shared video from your Google Drive. Delete it from the Scribecue folder there'));
    sharedLib.dropShare(id); handleStore.set(null, 'shared:' + id);
    await startShared();
    toast('Stopped sharing. Your copy stays here');
  },
  // The owner lets others read Google voices with a separate key, or takes it out.
  // Resolves to '' or what's wrong with the key.
  async shareGoogleKey(key) {
    const copy = shared;
    if (!copy) throw new Error('offline');
    if (key) {
      if (/\s/.test(key) || key.length > 512) return 'That doesn’t look like a Google key. Copy all of it and try again';
      if (isPersonalGoogleKey(key)) return 'Use a separate key. This is your main Google key';
      const problem = await checkGoogleKey(key);
      if (problem) return problem;
      if (shared !== copy) throw new Error('offline');
    }
    copy.setGoogleKey(key);
    noteGoogleKey(key, true);
    toast(key ? 'Google key shared. Others can now hear and use this project’s Google voices' : 'Google key taken out. Delete it in Google Cloud too');
    return '';
  },
  // Someone who joined leaves. `keep`: their copy stays, as a project of its own; otherwise
  // it goes from this browser, undo included, and a new project starts.
  async leave(keep = false) {
    const id = S.projectId;
    if (!keep && relay?.unsent() && !confirm('Your last changes haven’t reached the shared project yet, and will be lost. Leave anyway? To keep them, wait until you’re online.')) return;
    stopRelay();
    sharedLib.dropShare(id); handleStore.set(null, 'shared:' + id);
    if (!keep) { if (openKeptId) closeVideo(); tidyKeptVideos(); }
    if (keep) {
      S.projectId = newIdentity();
      changed();
      toast('Left the shared project. Your copy stays here');
      return;
    }
    newProject(false);
    undoStack.length = 0; redoStack.length = 0;
    toast('Left the shared project. It’s no longer in this browser');
  },
};
// What a new link to a shared project lets someone do, once it's replaced their old one.
const ROLE_NAMES = { edit: 'Can edit', review: 'Can review', comment: 'Can comment' };
const LINK_NOW = { edit: 'You can edit it now', review: 'You can suggest changes in QC now', comment: 'You can comment now' };
// A share link opened in this browser: ask for its password, unless it's the project here.
// On a first visit it waits for the tour and setup, which would close its window, and opens
// once they're done.
let shareLinkWaits = FIRST_RUN;
function shareLinkAfterSetup() {
  if (!shareLinkWaits) return;
  shareLinkWaits = false;
  whenClear(openShareLink, Infinity);
}
function openShareLink() {
  if (shareLinkWaits || !sharedLib) return;
  const l = sharedLib.parseLink(location.hash);
  if (!l) return;
  const clear = () => history.replaceState(null, '', location.pathname + location.search);
  const action = sharedLib.linkAction(sharedLib.shareForRoom(l.room), S.projectId, l);
  if (action === 'same') { clear(); return; }
  if (action === 'own') { clear(); toast('That’s a link to your own shared project. You stay its owner'); return; }
  if (action === 'reopen') {
    clear();
    sharingTools.reopen(sharedLib.shareForRoom(l.room)).then((ok) => { if (ok) toast('Opened the shared project again'); }, () => toast('Couldn’t open the shared project. Try its link again'));
    return;
  }
  joinUi.open(action === 'switch');
}
if (sharedOn) {
  Promise.all([import('./sharing.js'), import('./sharekeys.js'), import('./sharedialog.js')])
    .then(([b, d, ui]) => {
      sharedLib = { ...b, parseLink: d.parseLink };
      window.scribecueSharing = sharingTools;
      tidyKeptVideos();
      shareUi = ui.shareDialog({
        $, toast,
        record: () => sharedLib.getShare(S.projectId),
        links: () => { const r = sharedLib.getShare(S.projectId); return r ? sharedLib.linksOf(r, sharedLib.linkBase(location.href)) : []; },
        status: () => relay?.status || 'connecting',
        name: () => savedName(), setName: (v) => saveName(v),
        make: sharingTools.make, turnOff: sharingTools.turnOff, stop: sharingTools.stop, leave: sharingTools.leave,
        googleKey: () => (shared ? shared.googleKey() : null), shareGoogleKey: sharingTools.shareGoogleKey,
        video: videoState, sendVideo: sendSharedVideo, takeOutVideo: takeOutSharedVideo, connectDrive,
        // When this person's own link stops working, if it does.
        recovery: () => { const r = sharedLib.getShare(S.projectId); return r ? sharedLib.recoveryUrl(r, sharedLib.linkBase(location.href)) : null; },
        webLinks: () => sharedLib.linksGoToWeb(location.href),
        makeRecovery: sharingTools.makeRecovery, turnOffRecovery: sharingTools.turnOffRecovery, recoveryMin: sharedLib.RECOVERY_MIN, driveOn,
        myExpiry: () => (myShare && myShare.link !== 'owner' ? relay?.links?.links.get(myShare.link)?.expires ?? null : null),
        maxDays: sharedLib.MAX_DAYS,
      });
      joinUi = ui.joinDialog({
        $, name: () => savedName(), setName: (v) => saveName(v),
        peek: () => sharingTools.peek(location.href),
        join: async (password) => {
          const l = sharedLib.parseLink(location.hash);
          const again = !!l && sharedLib.linkAction(sharedLib.shareForRoom(l.room), S.projectId, l) === 'switch';
          const ok = await sharingTools.join(location.href, password);
          if (ok) {
            history.replaceState(null, '', location.pathname + location.search);
            toast(ok === 'owner' ? `You’re the owner of this shared project again. ${sharedVideo() ? 'Its video is in the video area' : 'Open your copy of the video to watch along'}`
              : again ? `Opened with the new link. ${LINK_NOW[ok] || ''}`
                : sharedVideo() ? 'Opened the shared project. Download its video from the video area' : 'Opened the shared project. Open your copy of the video to watch along');
          }
          return ok;
        },
      });
      sharedListUi = ui.sharedListDialog({
        $,
        list: () => sharedLib.sharedProjects(),
        current: () => (myShare ? S.projectId : null),
        check: (record) => sharedLib.shareState(record),
        forget: (id) => { sharedLib.dropShare(id); handleStore.set(null, 'shared:' + id); showSharedBtn(); tidyKeptVideos(); },
        changed: showSharedBtn,
        open: async (it) => {
          const record = sharedLib.getShare(it.project);
          if (!record) { toast('That project is no longer in this browser'); return false; }
          try {
            const ok = await sharingTools.reopen({ project: it.project, record });
            if (ok) toast(it.title ? `Opened ${it.title}` : 'Opened the shared project');
            return ok;
          } catch { toast('Couldn’t open the shared project. Try its link instead'); return false; }
        },
      });
      window.addEventListener('scribecue-relay', () => { shareUi.update(); showSharedBtn(); });
      window.addEventListener('storage', (e) => { if (!e.key || e.key.startsWith('scribecue.share.')) showSharedBtn(); });
      window.addEventListener('hashchange', openShareLink);
      window.addEventListener('online', () => relay?.reconnect());
      $('shareBtn').hidden = false;
      startShared();
      openShareLink();
    })
    .catch(() => { /* stays off */ });
} else {
  // A share link pasted into an open tab: sharing turns on, and the page opens it.
  window.addEventListener('hashchange', () => {
    if (!shareLinkIn(location.hash)) return;
    try { localStorage.setItem('scribecue.sharedCopy', '1'); } catch { return; }
    location.reload();
  });
}
function noteShared(id) {
  if (!sharedLib || sharedIn) return;
  // A different project starts its own copy. Edits while it starts are in the script it reads.
  if (S.projectId !== (shared ? sharedProjectId : sharedStarting)) { startShared(); return; }
  if (!shared) return;
  const c = id == null ? null : S.cues[idx(id)];
  if (S.cues !== sharedList || !c) { sharedList = S.cues; writeShared(null); }
  else writeShared([c.uid]);
}
// Copies this person's changes in: block changes into the script, or as suggestions for a
// reviewer; a commenter's go no further than their comments.
function writeShared(only) {
  const role = myShare?.role;
  // Blocks changed here that others may not have yet: once everything has reached the
  // relay, none are.
  if (relay?.status === 'online' && !relay.unsent()) unsent.clear();
  if (only && role !== 'review' && role !== 'comment') for (const uid of only) unsent.set(uid, performance.now());
  const script = role !== 'review' && role !== 'comment';
  shared.write(S.cues, S.comments, only, { script, bookmarks: script ? S.bookmarks : null, zones: script ? S.zones : null });
  if (role === 'review') shared.propose(S.cues, only, { link: myShare.link, name: savedName(), who: editorId() });
}
// The caret, after someone else's letters arrive in the text being typed: it stays with the
// letters around it.
function keepCaret(was, now) {
  const [a, b] = [edText.selectionStart, edText.selectionEnd];
  let start = 0;
  while (start < was.length && start < now.length && was[start] === now[start]) start++;
  let end = 0;
  while (end < was.length - start && end < now.length - start && was[was.length - 1 - end] === now[now.length - 1 - end]) end++;
  const move = (p) => p <= start ? p : p >= was.length - end ? p + now.length - was.length : start + (now.length - start - end);
  edText.value = now;
  edText.setSelectionRange(move(a), move(b));
}
// Puts others' changes into the script: blocks by uid, with their comments, and the timeline
// comments. Pickups, readings and selection here stay as they are.
function applyShared(uids, timeline, suggestions = false, marks = false) {
  if (!uids.length && !timeline && !marks) return;
  // Suggestions are for the owner and editors to choose from; a reviewer sees their own.
  if (suggestions && myShare?.role !== 'review') { refreshLive(); return; }
  statsCheck(); // what this person wrote counts; what arrives from others doesn't
  const incoming = shared.readBlocks(uids);
  if (myShare?.role === 'review') {
    const mine = shared.myProposals(myShare.link);
    for (const uid of uids) {
      if (!mine.has(uid)) continue;
      const p = mine.get(uid), now = incoming.get(uid);
      incoming.set(uid, p ? { ...p, uid, ...(now?.edited ? { edited: now.edited } : {}), ...(now?.comments ? { comments: now.comments } : {}) } : null);
    }
  }
  const at = new Map(S.cues.map((c, i) => [c.uid, i]));
  let one = null, many = false, gone = false;
  for (const [uid, b] of incoming) {
    const i = at.get(uid);
    if (!b) { gone ||= i != null; continue; }
    if (i == null) { S.cues.push(revive(b)); many = true; continue; }
    const c = S.cues[i], was = c.text;
    c.text = b.text;
    for (const k of sharedLib.SHARED_FIELDS) if (k in b) c[k] = b[k]; else delete c[k];
    if (b.comments) c.comments = b.comments; else delete c.comments;
    if (edit?.id === c.id && document.activeElement === edText && was !== c.text) keepCaret(was, c.text);
    if (one == null) one = c.id; else many = true;
  }
  let lostSel = false;
  const lost = [];
  if (gone) for (let i = S.cues.length - 1; i >= 0; i--) {
    const c = S.cues[i];
    if (!incoming.has(c.uid) || incoming.get(c.uid)) continue;
    if (edit?.id === c.id) { edit = null; edText.blur(); }
    lostSel ||= c.id === S.sel;
    // Deleted by someone else before this person's change to it reached them.
    if ((unsent.get(c.uid) ?? -1) > (relay?.sentAt ?? Infinity) && myShare?.role !== 'review') lost.unshift({ c, n: i + 1 });
    unsent.delete(c.uid);
    S.cues.splice(i, 1);
  }
  if (timeline) S.comments = shared.readTimeline();
  if (marks) { S.bookmarks = shared.readBookmarks(); S.zones = shared.readZones(); }
  sharedIn = new Set(uids);
  try { changed(gone || many || timeline || marks || one == null ? null : one); } finally { sharedIn = null; }
  if (lostSel) select(null, { seek: false });
  if (!suggestions) refreshLive();
  if (lost.length) noteLost(lost);
  statsRebase();
}
// Blocks someone else deleted while this person's change to them was on its way. Their
// version waits in Pending review, in this browser only, until they choose: accepting
// brings it back for everyone.
const lostKey = () => 'scribecue.lost.' + S.projectId;
function readLost() { try { return JSON.parse(localStorage.getItem(lostKey())) || {}; } catch { return {}; } }
function keepLost(kept) {
  try { if (Object.keys(kept).length) localStorage.setItem(lostKey(), JSON.stringify(kept)); else localStorage.removeItem(lostKey()); } catch { /* storage blocked: kept until reload */ }
}
function noteLost(lost) {
  const kept = readLost();
  for (const { c } of lost) kept[c.uid] = { uid: c.uid, ...blockBody(c), ...(c.comments?.length ? { comments: c.comments } : {}) };
  keepLost(kept);
  refreshLive();
  const which = lost.length === 1 ? `Block #${lost[0].n} was` : `Blocks ${listNums(lost.map((l) => `#${l.n}`))} were`;
  toast(`${which} deleted by someone else before your change reached them. Your version is in Pending review`);
}
// Reviewers' suggestions, in Pending review for the owner and editors, as they come.
const LIVE = { name: 'Suggestions', live: true };
let liveCount = 0;
const blockBody = (c) => Object.fromEntries(['text', ...sharedLib.SHARED_FIELDS].filter((k) => k !== 'edited' && c[k] !== undefined && c[k] !== null && c[k] !== false).map((k) => [k, c[k]]));
function endLive() { if (livePending(LIVE, [])) liveCount = 0; }
function refreshLive() {
  if (!shared || !myShare || (myShare.role !== 'owner' && myShare.role !== 'edit')) return;
  const at = new Map(S.cues.map((c) => [c.uid, c]));
  const items = shared.readProposals().map((p) => {
    const c = at.get(p.uid), ours = c ? blockBody(c) : null;
    const theirs = p.block ? { ...p.block, edited: { by: p.name || 'a reviewer', suggested: true } } : null;
    return { kind: 'block', uid: p.uid, conflict: false, start: Math.min(c?.start ?? Infinity, p.block?.start ?? Infinity), ours, theirs, name: p.name };
  }).filter((i) => (i.ours || i.theirs) && JSON.stringify(i.ours) !== JSON.stringify(i.theirs && blockBody(i.theirs)));
  // This person's versions of blocks deleted under them, until they choose or it's back.
  const kept = readLost(), lost = [];
  let back = false;
  for (const [uid, b] of Object.entries(kept)) {
    // Back in the shared project, as when brought back from another tab: it's settled.
    if (relay?.synced && shared.blocks.has(uid)) { delete kept[uid]; back = true; continue; }
    lost.push({ kind: 'block', uid, conflict: false, start: b.start, ours: null, theirs: { ...b, lost: true }, lost: true });
  }
  if (back) keepLost(kept);
  if (!livePending(LIVE, [...items, ...lost].sort((a, z) => a.start - z.start))) return;
  // While the copy catches up with the relay, suggestions already chosen pass through on
  // their way out: only once it's caught up does it say what's new.
  if (!relay?.synced) return;
  if (items.length > liveCount) {
    const names = [...new Set(items.map((i) => i.name).filter(Boolean))];
    toast(`${names.length === 1 ? names[0] : 'Reviewers'} suggested ${items.length === 1 ? 'a block change' : items.length + ' block changes'}. See Pending review`);
  }
  liveCount = items.length;
}
// The owner's or an editor's choices: accepted suggestions go into the script, credited to
// whoever suggested them; every suggestion chosen leaves the list, for everyone.
function acceptLive(decisions) {
  const props = new Map(shared.readProposals().map((p) => [p.uid, p])), done = [];
  statsCheck(); // accepted suggestions are the reviewers' writing, not this person's
  pushUndo();
  const kept = readLost();
  for (const d of decisions) {
    if (d.kind !== 'block') continue;
    // A block deleted under this person: accepting brings their version back.
    if (kept[d.uid]) {
      const block = { ...kept[d.uid], ...(d.edit || {}) };
      delete block.lost; delete kept[d.uid];
      if (d.choice === 'remote' && !S.cues.some((c) => c.uid === d.uid)) S.cues.push(revive(block));
      continue;
    }
    done.push(d.uid);
    const p = props.get(d.uid);
    if (!p || d.choice !== 'remote') continue;
    const i = S.cues.findIndex((c) => c.uid === d.uid), block = p.block && { ...p.block, ...(d.edit || {}) };
    if (!block) {
      if (i < 0) continue;
      const c = S.cues[i];
      if (edit?.id === c.id) { edit = null; edText.blur(); }
      if (S.sel === c.id) select(null, { seek: false });
      S.cues.splice(i, 1);
      continue;
    }
    let c = S.cues[i];
    if (!c) { c = revive({ uid: d.uid, ...block }); S.cues.push(c); }
    c.text = block.text;
    for (const k of sharedLib.SHARED_FIELDS) if (k !== 'edited') { if (k in block) c[k] = block[k]; else delete c[k]; }
    const stamp = { by: p.name, at: p.at, who: p.who };
    if (validEditorId(p.who)) c.edited = Object.fromEntries(Object.entries(stamp).filter(([, v]) => v));
    editSigs.set(c.uid, blockSig(c));
  }
  keepLost(kept);
  changed();
  statsRebase();
  shared.clearProposals(done);
  liveCount = 0;
  refreshLive();
  toast('Done. Accepted changes are in the script for everyone');
}
// ---------------------------------------------------------------- a reviewer's spreadsheet
// Notes from a spreadsheet sent to someone without Scribecue: a window says what's in it, then
// the notes become comments and the changes go to Pending review.
const sheetDlg = $('sheetDlg');
let sheetIn = null; // { name, book, found }
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
function readSheet(book) {
  const found = readReturned(book, { blocks: projectData().blocks, fps: S.fps, follows: (b) => following(b),
    lengthOf: (text) => speechLength(soundsLike(text, blockSay(text, [], everySay()))).secs });
  // Opened before: comments it brought then aren't added twice.
  const at = new Map(S.cues.map((c) => [c.uid, c]));
  const all = found.comments.length;
  found.comments = found.comments.filter((c) => !(at.get(c.uid)?.comments || (at.has(c.uid) ? [] : S.comments)).some((x) => x.text === c.text));
  return { ...found, again: all - found.comments.length };
}
async function openQcSheet(file) {
  act('Open QC notes');
  if (S.reviewId || sharedLimited()) return toast('Open the writer’s project to bring in a spreadsheet of QC notes');
  if (!canComment()) return toast('Switch to Write or QC to bring in a spreadsheet of QC notes');
  if (sheetDlg.open) return;
  if (pendingBusy()) return toast('Finish or close Pending review first, then open the spreadsheet');
  try {
    const book = await readWorkbook(file), found = readSheet(book);
    if (sheetDlg.open) return;
    sheetIn = { name: file.name, book };
    showSheet(found);
    sheetDlg.showModal();
    ($('sheetGo').hidden ? $('sheetCancel') : $('sheetGo')).focus();
  } catch (e) { console.error(e); toast(`Couldn’t read ${file.name}: ${e.message}`); }
}
function showSheet({ items, comments, unclear, gone, again, done }) {
  const some = items.length || comments.length, bits = [];
  if (items.length) bits.push(`${count(items.length, 'block change')} to choose from in Pending review`);
  if (comments.length) bits.push(`${count(comments.length, 'comment')} to add`);
  $('sheetWhat').textContent = [some ? `${sheetIn.name} has ${bits.join(', and ')}.` : `There’s nothing new in ${sheetIn.name}.`,
    unclear.length || gone.length ? 'To check:' : ''].filter(Boolean).join(' ');
  const list = [...unclear.map((u) => [`Row ${u.row}`, `${u.why[0].toUpperCase()}${u.why.slice(1)}.${u.words ? ` “${u.words}”` : ''}`]),
    ...(gone.length ? [[`${gone.length === 1 ? 'A row is' : `${gone.length} rows are`} missing`, `${gone.length === 1 ? `Block ${gone[0]} is` : `Blocks ${listNums(gone)} are`} still in your script. If ${gone.length === 1 ? 'it was' : 'they were'} meant to go, remove ${gone.length === 1 ? 'it' : 'them'} yourself.`]] : [])];
  $('sheetList').hidden = !list.length;
  $('sheetList').replaceChildren(...list.map(([name, text]) => {
    const li = document.createElement('li');
    li.innerHTML = '<span class="what"><strong></strong><span class="dim small"></span></span>';
    li.querySelector('strong').textContent = name;
    li.querySelector('.small').textContent = text;
    return li;
  }));
  const note = [unclear.length ? 'Each row to check is kept as a comment.' : '', again + done ? `${again + done} already in your project.` : ''].filter(Boolean).join(' ');
  $('sheetNote').textContent = note;
  $('sheetNote').hidden = !note;
  $('sheetGo').hidden = !some;
  $('sheetCancel').textContent = some ? 'Cancel' : 'Close';
}
function takeSheet() {
  const { name, book } = sheetIn, found = readSheet(book); // as the script is now
  sheetDlg.close();
  if (found.comments.length) {
    pushUndo();
    const at = new Map(S.cues.map((c) => [c.uid, c])), created = new Date().toISOString(), author = found.by || 'Reviewer';
    for (const c of found.comments) {
      const b = at.get(c.uid), made = { id: newCommentId(), text: c.text, author, created, resolved: false };
      if (b) (b.comments ||= []).push(made); else S.comments.push({ ...made, time: c.time || 0 });
    }
    changed();
    if (!found.items.length) toggleComments(true);
  }
  if (found.items.length) startPending({ name, live: true, sheet: true, items: found.items }, found.items);
  const n = found.comments.length;
  toast([n ? `${count(n, 'comment')} added` : '', found.items.length ? `${count(found.items.length, 'block change')} to choose from in Pending review` : ''].filter(Boolean).join('. '));
}
$('sheetGo').addEventListener('click', takeSheet);
$('sheetCancel').addEventListener('click', () => sheetDlg.close());
document.addEventListener('keydown', (e) => { if (sheetDlg.open) e.stopPropagation(); }, true);
// The choices: only what the reviewer changed is taken, so anything else changed since stays.
function acceptSheet({ items }, decisions) {
  const asked = new Map(items.map((i) => [i.uid, i])), take = decisions.filter((d) => d.choice === 'remote' && asked.has(d.uid)), missed = [];
  if (take.length) {
    statsCheck(); // the reviewer's writing, not this person's
    pushUndo();
    const touched = [];
    for (const d of take) {
      const { ours, theirs } = asked.get(d.uid), i = S.cues.findIndex((c) => c.uid === d.uid);
      if (!ours) {
        if (i >= 0) continue;
        const { edited, ...block } = { ...theirs, ...(d.edit || {}) }, c = revive({ ...block, uid: d.uid });
        S.cues.push(c); adapt(c); touched.push(c);
        continue;
      }
      const c = S.cues[i];
      if (!c) { missed.push(d); continue; }
      if (!theirs) {
        if (edit?.id === c.id) { edit = null; edText.blur(); }
        if (S.sel === c.id) select(null, { seek: false });
        S.cues.splice(i, 1);
        continue;
      }
      const to = { ...theirs, ...(d.edit || {}) };
      if (to.text !== ours.text) { c.text = to.text; adapt(c); }
      if (to.start !== ours.start || to.end !== ours.end) { c.start = to.start; c.end = to.end; }
      touched.push(c);
    }
    sortCues();
    for (const c of touched) fitAuto(c);
    changed();
    statsRebase();
  }
  endPending();
  refreshLive();
  toast(`${take.length - missed.length ? `Done. ${count(take.length - missed.length, 'block change')} made — ${undoHint()}` : 'Done. No blocks were changed'}${missed.length ? `. ${count(missed.length, 'block')} deleted meanwhile` : ''}`);
}
function changed(id = null) {
  noteEdits(id);
  noteShared(id);
  stopPreviousReading();
  S.lastChange = Date.now();
  S.changeGen = (S.changeGen || 0) + 1;
  spellSoon(); // the text, or the words that count as right
  commentEnd = S.comments.reduce((end, c) => Math.max(end, c.time + 5), 0);
  commentTimes = [...S.comments.filter((c) => !c.resolved).map((c) => c.time), ...S.cues.filter((b) => b.comments?.some((c) => !c.resolved)).map((b) => b.start)].sort((a, b) => a - b);
  S.maxEnd = S.cues.reduce((m, c) => Math.max(m, c.end), 0);
  if (!S.dirty) { S.dirty = true; showDocName(); }
  if (id != null) {
    const i = idx(id), c = S.cues[i];
    const ordered = c && (i === 0 || S.cues[i - 1].start <= c.start) &&
      (i === S.cues.length - 1 || c.start <= S.cues[i + 1].start);
    if (ordered) {
      const r = rowMap.get(id);
      if (r) fillRow(r, c, i);
    } else {
      sortCues();
      renderList();
    }
  } else {
    sortCues();
    renderList();
  }
  updateEditor();
  refreshComments();
  refreshBookmarks();
  configureQcAudio();
  if (id != null && !sharedIn) { const c = S.cues[idx(id)]; if (c && qc() && !qcLocked()) noteEdit(c); scheduleAutoRewrite(id); }
  S.activeId = undefined; // force overlay/active refresh
  tlDirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 400);
  if (S.dirty) scheduleAutosave();
}

function save() {
  // Recording your own script: the project's autosave stays as it was, for Leave to bring back.
  if (recOwn) return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      projectId: S.projectId, reviewHistory: S.reviewHistory, reviewAudio: S.reviewId ? null : S.reviewAudio,
      subName: S.subName,
      dirty: S.dirty,
      // The open video, so it can be reopened after a reload, or else the project's.
      projectMedia: mediaNow(),
      driveVideo: S.driveVideo,
      notes: S.notes,
      characters: S.characters,
      scenes: S.scenes,
      words: S.words,
      comments: S.comments,
      bookmarks: S.bookmarks,
      zones: S.zones,
      laneEdits: S.laneEdits,
      extendedAll: S.extendedAll,
      ttsOff: S.ttsOff,
      reviewId: S.reviewId, qcSettings: S.qcSettings, recording: S.recording, ownRecording: S.ownRec,
      // The project's voice, base speed and Skip notes: restoring brings them back with it.
      reading: { ttsVoice: tts.voice, ttsBase: tts.base, ttsSkipNotes: tts.skipNotes },
      cues: S.cues.map(({ uid, start, end, text, speed, voice, dip, dipBy, vol, auto, fit, pinned, say, comments, qcReading, pickup, fix, extended, notes, edited, ai, heard }) => ({ uid, start, end, text, speed, voice, dip, dipBy, vol, auto, fit, pinned, say, comments, qcReading, pickup, fix, extended, notes, edited, ai, heard })),
    }));
  } catch { /* storage full or blocked */ }
}
function loadSaved() {
  try {
    const o = JSON.parse(localStorage.getItem(STORE_KEY));
    if (o && (o.cues?.length || o.comments?.length || o.bookmarks?.length || o.zones?.length || validIdentity(o.projectId))) {
      S.projectId = validIdentity(o.projectId) ? o.projectId : newIdentity();
      S.reviewHistory = cleanReviewHistory(o.reviewHistory);
      S.cues = (o.cues || []).map(revive);
      S.comments = cleanComments(o.comments, true);
      S.bookmarks = cleanBookmarks(o.bookmarks);
      S.zones = cleanZones(o.zones);
      S.laneEdits = cleanLaneEdits(o.laneEdits);
      S.reviewId = typeof o.reviewId === 'string' ? o.reviewId : '';
      S.reviewAudio = S.reviewId ? null : cleanReviewAudio(o.reviewAudio);
      S.qcSettings = o.qcSettings && typeof o.qcSettings === 'object' ? { ...o.qcSettings, ttsSay: cleanEvery(o.qcSettings.ttsSay) } : null;
      S.subName = o.subName || S.subName;
      S.savedDirty = o.dirty !== false;
      S.projectMedia = o.projectMedia || null;
      S.driveVideo = cleanProjectVideo(o.driveVideo);
      S.notes = typeof o.notes === 'string' ? o.notes : '';
      S.characters = cleanCharacters(o.characters);
      S.scenes = cleanScenes(o.scenes);
      S.extendedAll = o.extendedAll === true;
      S.ttsOff = o.ttsOff === true;
      S.words = cleanWords(o.words);
      S.recording = cleanRecording(o.recording);
      S.ownRec = cleanOwnRecording(o.ownRecording);
      restoreReading(cleanReading(o.reading));
      return S.cues.length || S.comments.length || S.bookmarks.length;
    }
  } catch { /* ignore */ }
  return 0;
}

// ---------------------------------------------------------------- selection

// toTop: the block's row goes to the top of the list, so the blocks after it show below.
// Not for a row just clicked, which stays where it is under the pointer.
function select(id, { seek: doSeek = true, reveal = true, toTop = true } = {}) {
  queueMicrotask(notePresence);
  // A block picked while another is being typed in (on the timeline, or with the buttons
  // under the video, which keep the focus) ends that edit first. Otherwise the text box
  // stays tied to the first block: it keeps the wrong words, and typing goes to the wrong block.
  if (edit && edit.id !== id && document.activeElement === edText) edText.blur();
  // The same for the note boxes, which would keep the first block's notes.
  if (S.sel !== id && (document.activeElement === edNotes || document.activeElement === $('edPickupNote'))) document.activeElement.blur();
  if (id != null) { S.laneSel = null; S.zoneSel = null; }
  if (S.sel !== id) {
    rowMap.get(S.sel)?.classList.remove('sel');
    rowMap.get(S.sel)?.setAttribute('aria-selected', 'false');
  }
  S.sel = id;
  refreshComments();
  const r = rowMap.get(id);
  r?.classList.add('sel');
  r?.setAttribute('aria-selected', 'true');
  // The list says which block is selected, so a screen reader in it reads each as you move.
  if (r) list.setAttribute('aria-activedescendant', r.id); else list.removeAttribute('aria-activedescendant');
  placeEditor();
  const shown = editor.hidden ? r : editor;
  if (shown && toTop) list.scrollTop += shown.getBoundingClientRect().top - list.getBoundingClientRect().top;
  else shown?.scrollIntoView({ block: 'nearest' });
  const c = selCue();
  if (c && doSeek) { S.playUntil = null; seek(c.start); }
  if (c && reveal) revealRange(c.start, c.end);
  updateEditor();
  tlDirty = true;
}
function selectRel(d) {
  if (!S.cues.length) return toast('No text blocks yet — press Enter to create one');
  let i = selIdx();
  if (i < 0) {
    const t = now();
    i = d > 0 ? S.cues.findIndex((c) => c.end > t) : S.cues.findLastIndex((c) => c.start < t);
    if (i < 0) i = d > 0 ? S.cues.length - 1 : 0;
  } else {
    i = clamp(i + d, 0, S.cues.length - 1);
  }
  select(S.cues[i].id);
}
// ⌥⇧← ⌥⇧→ and the buttons under the video: previous / next block from the playhead
// (see nav.js). ↑ ↓ step through the list from the selected block instead.
function playheadBlock(d) {
  if (!S.cues.length) return toast('No text blocks yet — press Enter to create one');
  const i = blockFromPlayhead(S.cues, now(), d, isPlaying());
  if (i < 0) return toast(d < 0 ? 'No text block before the playhead' : 'No text block after the playhead');
  select(S.cues[i].id);
}

function cueAt(t) {
  // last cue starting at or before t that still covers t
  let lo = 0, hi = S.cues.length - 1, found = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (S.cues[m].start <= t) { found = m; lo = m + 1; } else hi = m - 1;
  }
  for (let i = found; i >= 0 && i > found - 4; i--) if (S.cues[i].end > t) return S.cues[i];
  return null;
}

// ---------------------------------------------------------------- edit operations

// Allowed range for cue i so it never newly overlaps its neighbours.
// How far block i can go: to its neighbours, the ends of the programme, and the edges of
// no-go zones.
function bounds(i) {
  const c = S.cues[i], p = S.cues[i - 1], n = S.cues[i + 1], z = zoneLimits(activeZones(), c.start, c.end);
  return {
    lo: Math.max(p ? Math.min(p.end, c.start) : 0, z.lo),
    hi: Math.min(n ? Math.max(n.start, c.end) : Math.max(duration(), c.end), z.hi),
  };
}
// No-go zones show, and keep blocks out, in Write, Transcribe and QC. Only Write and
// Transcribe change them (zonesAllowed).
const NO_ZONES = [];
const activeZones = () => (zonesShown(S.mode) ? S.zones : NO_ZONES);
const zoneName = (z) => z.label || 'No-go zone';
// The blocks and no-go zones, in time order: what free gaps leave out.
const taken = () => (activeZones().length ? [...S.cues, ...activeZones()].sort((a, b) => a.start - b.start) : S.cues);
// Where a new block from start to end can go: null if start is in a no-go zone, after
// saying so, or the end cut short where the next zone begins.
function roomOutsideZones(start, end) {
  const zs = activeZones(), z = zoneAt(zs, start);
  if (z) { toast(`That’s in a no-go zone: ${zoneName(z)}, to ${tc(z.end)}`); return null; }
  return Math.min(end, zoneLimits(zs, start, start).hi);
}
function needSel() {
  const c = selCue();
  if (!c) toast('No text block selected — use ↑/↓ or C to pick one');
  return c;
}

function nudge(what, d) {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  if (what === 'move' && nudgesTicked()) return nudgeTicked(d);
  const c = needSel(); if (!c) return;
  if (what === 'end' && endLocked(c)) return;
  const { lo, hi } = bounds(selIdx());
  const step = what === 'move' ? keyStep(new Set([c.id]), d) : null;
  if (step && Math.abs(step.d) < 0.0005) return;
  pushUndo(undefined, step?.jump ? 'jump' : 'nudge-' + what + c.id);
  if (what === 'start') { c.start = clamp(c.start + d, lo, c.end - MIN_DUR); resized(c, 'start'); }
  else if (what === 'end') { c.end = clamp(c.end + d, c.start + MIN_DUR, hi); resized(c, 'end'); }
  else {
    c.start += step.d; c.end += step.d;
    fitAuto(c);
  }
  const before = S.cues[selIdx() - 1]; // it may have room now
  if (what !== 'end' && before && fitAuto(before)) changed(before.id);
  changed(c.id);
  revealRange(c.start, c.end);
}

// How far the move keys take the blocks in set: as far as d goes, up to a no-go zone. Pressed
// again against the zone, rather than held, they jump past it, if there's room. { d, jump }
let keyHeld = false;
addEventListener('keydown', (e) => { keyHeld = e.repeat; }, true);
addEventListener('keyup', () => { keyHeld = false; }, true);
function keyStep(set, d) {
  const zs = activeZones(), x = moveLimit(S.cues, set, d, duration(), zs);
  if (Math.abs(x) >= 0.0005 || keyHeld || !zs.length) return { d: x, jump: false };
  const j = jumpZone(S.cues, set, Math.sign(d), duration(), zs);
  return { d: j, jump: Math.abs(j) >= 0.0005 };
}

// With several blocks ticked, the move keys move them all, as dragging one does. The start
// and end keys still trim only the selected block. A selected block that isn't ticked moves
// on its own.
const nudgesTicked = () => ticking && ticked.size > 1 && (S.sel == null || ticked.has(S.sel));
function nudgeTicked(d) {
  const step = keyStep(ticked, d);
  if (Math.abs(step.d) < 0.0005) return null;
  pushUndo(undefined, step.jump ? 'jump' : 'nudge-ticked');
  moveTicked(S.cues, ticked, step.d, duration());
  const grown = S.cues.filter((t, k) => (ticked.has(t.id) || ticked.has(S.cues[k + 1]?.id)) && fitAuto(t) && !ticked.has(t.id));
  for (const t of grown) changed(t.id);
  // Their order doesn't change, so refilling their rows is enough, as when dragging them.
  // Rebuilding the whole list on every press makes a held key lag on a long script.
  const c = (ticked.has(S.sel) && selCue()) || tickedCues()[0];
  changed(c.id);
  S.cues.forEach((t, k) => { const r = ticked.has(t.id) && t.id !== c.id && rowMap.get(t.id); if (r) fillRow(r, t, k); });
  revealRange(c.start, c.end);
  return c;
}
// The ticked blocks' frame buttons and keys (Alt+Shift+← →): they all move a frame, and the
// playhead goes to the new start of the selected one, or the first, as in the block editor.
function frameTicked(d) {
  if (qcLocked() || !ticking || !ticked.size) return;
  const c = nudgeTicked(d);
  if (c) seek(c.start);
}

function setEdge(which) {
  if (qcLocked()) return;
  const c = needSel(); if (!c) return;
  const t = now(), { lo, hi } = bounds(selIdx());
  if (which === 'start') {
    if (t > c.end - MIN_DUR) return toast('Playhead is after this cue’s end');
    pushUndo();
    c.start = Math.max(lo, t);
    resized(c, 'start');
  } else {
    if (endLocked(c)) return;
    if (t < c.start + MIN_DUR) return toast('Playhead is before this cue’s start');
    pushUndo();
    c.end = Math.min(hi, t);
    resized(c, 'end');
  }
  changed(refit() ? null : c.id);
}

// The pencil in the block editor: the block starts at the playhead, keeping its length.
function moveToPlayhead() {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  const c = needSel(); if (!c) return;
  const { lo, hi } = bounds(selIdx()), len = c.end - c.start, t = now();
  if (t < lo || t + len > hi) return toast('The block doesn’t fit there without running into another one');
  pushUndo();
  c.start = t; c.end = t + len;
  changed(refit() ? null : c.id);
  revealRange(c.start, c.end);
}
// The block editor's frame buttons and keys: the block moves a frame and the playhead goes
// to its new start, so you see and hear where it now begins.
function nudgeFrame(d) {
  const c = selCue(), was = c?.start;
  nudge('move', d);
  if (c && c.start !== was) seek(c.start);
}
$('edBack').addEventListener('click', (e) => { e.currentTarget.blur(); nudgeFrame(-frame()); });
$('edFwd').addEventListener('click', (e) => { e.currentTarget.blur(); nudgeFrame(frame()); });
$('edHere').addEventListener('click', (e) => { e.currentTarget.blur(); moveToPlayhead(); });
$('edComment').addEventListener('click', () => openBlockComments());
// Pickup: the block goes in the next recording file as one to record again, with a note.
$('edPickup').addEventListener('click', () => {
  const c = selCue();
  if (!c) return;
  pushUndo();
  if (c.pickup) delete c.pickup; else c.pickup = { note: '' };
  changed(c.id);
  updateEditor();
  if (c.pickup) $('edPickupNote').focus();
});
// Script fix: a reworded block whose take still fits (see scriptFix) isn't asked for, and the
// narrator's takes of its old wording stay with it.
$('edFix').addEventListener('click', () => {
  const c = selCue(), sent = S.recording?.sent;
  if (!c) return;
  const fix = isFixed(c) ? null : scriptFix(c, sent);
  if (!fix && !isFixed(c)) return;
  pushUndo();
  if (fix) c.fix = fix; else delete c.fix;
  changed(c.id);
  updateEditor();
  toast(fix ? `Block #${idx(c.id) + 1} is a script fix. The narrator’s take is kept, and the block isn’t asked for` : `Block #${idx(c.id) + 1} is asked for again`);
});
$('edExtended').addEventListener('click', () => {
  const c = selCue();
  if (!c || S.extendedAll) return;
  pushUndo();
  if (c.extended) delete c.extended; else { holdLength(c); c.extended = true; }
  settleExtended(c);
  changed(c.id);
  tlDirty = true;
  toast(`Block #${idx(c.id) + 1} ${c.extended ? 'pauses the video while it’s read' : 'reads over the video again'}`);
});
// An extended block is a short marker, so the length it had by hand is kept for when it
// stops being one. A block that follows its reading goes back to following it.
function holdLength(c) {
  if (!c.auto && c.ownSecs == null) c.ownSecs = c.end - c.start;
}
function settleExtended(c) {
  if (!isExt(c) && c.ownSecs != null) {
    const { hi } = bounds(idx(c.id));
    c.end = clamp(c.start + c.ownSecs, c.start + MIN_DUR, Math.max(hi, c.start + MIN_DUR));
    delete c.ownSecs;
    delete c.auto;
    return;
  }
  adapt(c);
  fitAuto(c);
}
// Extended for the whole project, and how much it adds, shown in the text to speech settings.
function showExtended() {
  $('ttsExtendedAll').setAttribute('aria-pressed', String(S.extendedAll));
  const { secs, blocks, exact } = extendedSecs(S.cues.filter((c) => spoken(c.text)), S.extendedAll, (c) => speechLength(said(c), c.speed, c.voice));
  $('ttsExtendedTotal').textContent = blocks ? `${blocks === 1 ? '1 block pauses' : `${blocks} blocks pause`} the video, adding ${exact ? '' : 'about '}${addedTime(secs)} to the running time.` : '';
  const any = hasExtended();
  $('ttsExtExports').hidden = !any;
  for (const el of document.querySelectorAll('.exppauses')) el.hidden = !withPauses();
  $('ttsMixInto').disabled = withPauses();
}
$('ttsExtendedAll').addEventListener('click', () => {
  pushUndo();
  if (!S.extendedAll) S.cues.forEach(holdLength);
  S.extendedAll = !S.extendedAll;
  S.cues.forEach(settleExtended);
  changed();
  tlDirty = true;
  updateInd();
  showExtended();
});
// Each visit to a note box is one undo step, taken at the first change, so a visit that
// changes nothing leaves no empty step behind.
let notesPushed = false;
$('edPickupNote').addEventListener('focus', () => { notesPushed = false; });
$('edPickupNote').addEventListener('input', (e) => {
  const c = selCue();
  if (!c?.pickup) return;
  if (!notesPushed) { pushUndo(); notesPushed = true; }
  c.pickup.note = e.target.value;
  changed(c.id);
});
$('edPickupNote').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); } });
// Notes: for the narrator only. Text to speech never reads them, and they leave the timing alone.
edNotes.addEventListener('focus', () => { notesPushed = false; });
edNotes.addEventListener('input', () => {
  const c = selCue();
  if (!c || edNotes.readOnly) return;
  if (!notesPushed) { pushUndo(); notesPushed = true; }
  if (edNotes.value.trim()) c.notes = edNotes.value; else delete c.notes;
  changed(c.id);
});
edNotes.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (editorKeys(e, edNotes)) return;
  if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); closeEditor(true); return; }
  fileKeys(e);
});
// A package's Piper blocks have no saved audio: this computer reads them.
const liveRead = (c) => liveBlock(S.review, c, reviewSettings());
const liveVoiceOf = (c) => c.voice || reviewSettings().ttsVoice;
const liveVoiceHere = (c) => reviewVoices().some((v) => v.id === liveVoiceOf(c));
function stopPreviousReading() {
  if (!S.previousAudio) return;
  S.previousAudio.audio.pause(); URL.revokeObjectURL(S.previousAudio.url); S.previousAudio = null;
  $('qcPrevious').textContent = 'Hear previous reading';
  $('qcPrevious').setAttribute('aria-pressed', 'false');
}
// Makes the new reading of a QC block's changed wording or speed and saves it in the
// package. Returns it, or null when the block changed again meanwhile. The reviewer's own
// key goes first; if it fails, the writer's key in the package reads it instead.
async function makeRewrite(block) {
  const review = S.review, reviewId = S.reviewId;
  const spec = rewriteSpec(review, block, reviewSettings());
  if (!spec) return null;
  const captured = { ...block, say: block.say?.map((p) => [...p]) }, project = projectData();
  let fellBack = false;
  const made = await reviewedRewrite(spec, bundledFor(review.reviewAccess, spec.voice), () => {
    const current = S.cues.find((b) => b.id === block.id), currentSpec = current && rewriteSpec(S.review, current, reviewSettings());
    fellBack = qc() && S.review === review && S.reviewId === reviewId && !!currentSpec && speechKey(currentSpec) === speechKey(spec);
    return fellBack;
  });
  if (S.review !== review || S.reviewId !== reviewId) return null;
  const next = await appendRewrite(review, project, captured, made);
  if (S.review !== review || S.reviewId !== reviewId) return null;
  S.review = next;
  const kept = await storedReview({ id: reviewId, file: next.file });
  if (S.review !== next || S.reviewId !== reviewId) return null;
  changed();
  if (fellBack) toast(`Your ${keyName(spec.voice)} key didn’t work, so the writer’s key read block #${idx(block.id) + 1}`);
  else if (!kept) toast('Reading ready. Save the QC package to keep it');
  const current = S.cues.find((b) => b.id === block.id), currentSpec = current && rewriteSpec(next, current, reviewSettings());
  if (!currentSpec || speechKey(currentSpec) !== speechKey(spec)) return null;
  return playbackReading(next, current, reviewSettings());
}
// A changed Google or Polly block is read once the edit ends, as in Write mode, and its end
// moves to where the new reading finishes. It needs a key for that voice: the reviewer's own,
// or the writer's in the package. The end can still
// be set by hand afterwards: it only follows a reading the first time it's heard.
// Such a block keeps its voice, since a new one would need a fresh package. The list
// stays for a block whose voice was already changed, so it can be changed back. A block
// added in review reads with the package's voice, so it has no list either.
function voiceFixed(c) {
  if (!qc() || !S.review) return false;
  const previous = previousReading(S.review, c), voice = previous?.voice || c.voice || reviewSettings().ttsVoice;
  if (!autoRewrites(voice)) return false;
  if (previous) return rereads(previous.voice) && !readingVoiceChanged(S.review, c, reviewSettings());
  return !!S.review.byUid?.size && !!S.review.rereadVoices?.has(voice);
}
function autoRewrites(voice) { return qc() && !!S.reviewId && qcEditable() && canReread(voice, S.review?.reviewAccess); }
// Whether any of the package's voices can make new readings here.
const packageRereads = () => [...(S.review?.rereadVoices || [])].some((v) => canReread(v, S.review.reviewAccess));
// Edits in QC can change a block's reading: a new reading, or back to the original.
function scheduleAutoRewrite(id) {
  if (!qc() || qcLocked() || !S.review) return;
  if (autoMaking.has(id)) { autoAgain.add(id); return; }
  clearTimeout(autoTimers.get(id));
  autoTimers.set(id, setTimeout(() => { autoTimers.delete(id); autoRewrite(id); }, 500));
}
async function autoRewrite(id) {
  const block = S.cues.find((b) => b.id === id), reviewId = S.reviewId;
  // A block being typed in is read when the typing ends, since every reading is counted.
  if (!qc() || qcLocked() || !S.review || !block || edit?.id === id || autoMaking.has(id)) return;
  let r = playbackReading(S.review, block, reviewSettings());
  const spec = !r && rewriteSpec(S.review, block, reviewSettings());
  if (spec && autoRewrites(spec.voice)) {
    autoMaking.add(id); updateEditor();
    try { r = await makeRewrite(block); }
    catch (error) { if (S.reviewId === reviewId) toast(`Block #${idx(id) + 1}: ${error.message}`); }
    finally {
      autoMaking.delete(id); updateEditor(); refreshQc();
      // Changed again while it was being read: read the latest.
      if (autoAgain.delete(id)) scheduleAutoRewrite(id);
    }
  }
  if (!r) return;
  const review = S.review, secs = await voiceSecs(review, r), c = S.cues.find((b) => b.id === id);
  if (!c || S.review !== review || playbackReading(review, c, reviewSettings()) !== r || !fitQc(c, secs)) return;
  changed(c.id);
  if (c.end < c.start + secs - RUN_OVER) toast(`Block #${idx(id) + 1}: the reading takes ${secs.toFixed(1)} s, but the next block starts first, so the end stops there`);
}
// Where the voice stops in a packaged reading. Packages made before 0.73.4 give the whole
// file's length, with the silence at its end, so that's read from the audio, once.
const voiceEnds = new WeakMap();
async function voiceSecs(review, r) {
  if (!voiceEnds.has(r)) {
    let secs = r.secs;
    try { secs = readWav(await review.file.slice(r.offset, r.offset + r.bytes).arrayBuffer()).secs; } catch { /* the stated length */ }
    voiceEnds.set(r, Math.min(secs, r.secs));
  }
  return voiceEnds.get(r);
}
// In QC, as in Write mode, a block marked auto ends where its reading finishes. New words
// or a new speed mark it; setting its end by hand unmarks it.
function speechOf(c) { return JSON.stringify([said(c), c.speed || 1, c.voice || reviewSettings().ttsVoice]); }
function noteSpeech() { if (qc()) for (const c of S.cues) if (!fitFor.has(c)) fitFor.set(c, speechOf(c)); }
function noteEdit(c) {
  const key = speechOf(c), was = fitFor.get(c);
  fitFor.set(c, key);
  if (was === key || (was == null && previousReading(S.review, c))) return; // a block added in review has no reading yet
  c.auto = true;
  edited.add(c);
}
function fitQc(c, secs) {
  if (!c.auto || qcLocked() || isExt(c)) return false;
  const i = idx(c.id);
  if (i < 0) return false;
  const { hi } = bounds(i);
  const end = clamp(c.start + secs, c.start + MIN_DUR, Math.max(hi, c.start + MIN_DUR));
  if (Math.abs(end - c.end) < 0.0005) return false;
  c.end = end;
  return true;
}
// On opening a package, or coming to QC: blocks with new readings that don't end where
// those finish, such as ones saved by earlier versions. The writer's own readings keep
// the writer's timings.
async function fitQcAll() {
  const review = S.review;
  if (!qc() || qcLocked() || !review) return;
  let any = false;
  for (const c of [...S.cues]) {
    const r = c.auto && playbackReading(review, c, reviewSettings());
    if (!r || r === previousReading(review, c)) continue;
    const secs = await voiceSecs(review, r);
    if (S.review === review && S.cues.includes(c) && playbackReading(review, c, reviewSettings()) === r && fitQc(c, secs)) any = true;
  }
  if (any) changed();
}
$('qcPrevious').addEventListener('click', () => {
  const c = selCue(), r = c && previousReading(S.review, c);
  if (!qc() || !r) return;
  if (S.previousAudio?.kind === 'original') { stopPreviousReading(); return; }
  pause(); stopSpeech(); stopPreviousReading();
  const url = URL.createObjectURL(S.review.file.slice(r.offset, r.offset + r.bytes, 'audio/wav'));
  const audio = new Audio(url); S.previousAudio = { audio, url, kind: 'original' };
  $('qcPrevious').textContent = 'Stop previous reading'; $('qcPrevious').setAttribute('aria-pressed', 'true');
  audio.onended = () => { if (S.previousAudio?.audio === audio) stopPreviousReading(); };
  audio.onerror = () => { if (S.previousAudio?.audio === audio) { stopPreviousReading(); toast('The previous reading could not play'); } };
  audio.play().catch(() => { stopPreviousReading(); toast('The previous reading could not play'); });
  toast('Previous reading only: it does not match the edited block. Programme playback is paused');
});
$('edDel').addEventListener('click', (e) => { e.currentTarget.blur(); del(); });

function newCue() {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  const t = now();
  const covering = blockUnder(t, cueAt, frame() / 2);
  if (covering) {
    select(covering.id, { seek: false });
    return toast(`Playhead is inside block #${idx(covering.id) + 1}`);
  }
  const next = S.cues.find((c) => c.start > t);
  const end = Math.min(t + DEFAULT_LEN, next ? next.start : Infinity);
  if (end - t < MIN_DUR) return toast('No room for a block here');
  return addBlock(t, end);
}

function addBlock(start, end) {
  const room = roomOutsideZones(start, end);
  if (room == null) return null;
  if (room - start < MIN_DUR) { toast('No room for a block before the no-go zone'); return null; }
  end = room;
  pushUndo();
  const c = mk(start, end);
  // A block written with text to speech on takes its end from the reading.
  if (ttsOn()) c.auto = true;
  S.cues.push(c);
  changed();
  select(c.id, { seek: false });
  return c;
}

const lettersRead = (s) => spoken(s).length;
const splitsAt = (c, t) => t > c.start + MIN_DUR && t < c.end - MIN_DUR;

// X: the words split about where they've got to at the playhead (see splittext.js).
function split() {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  const c = needSel(); if (!c) return;
  const t = now();
  if (!splitsAt(c, t)) return toast('Move the playhead inside the selected block to split it');
  splitInto(c, t, splitAtShare(c.text, (t - c.start) / (c.end - c.start), lettersRead));
}

// Ctrl/Cmd+Enter while typing: the words split at the text cursor, and typing carries on in
// the second half. The time splits at the playhead, or if that's outside the block, about
// where those words are said.
function splitHere() {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  const c = needSel(); if (!c) return;
  const halves = splitAtCursor(edText.value, edText.selectionStart);
  if (!halves) return toast('Put the text cursor between two words to split the block there');
  const t = splitsAt(c, now()) ? now() : c.start + (c.end - c.start) * shareOf(halves, lettersRead);
  if (!splitsAt(c, t)) return toast('This block is too short to split there');
  edText.blur();
  splitInto(c, t, halves);
  editText();
  edText.setSelectionRange(0, 0);
  edit.split = true;
}

function splitInto(c, t, [a, b]) {
  pushUndo();
  // The second half reads as the first did: same voice, volume, dip and chosen speed.
  const c2 = Object.assign(mk(t, c.end, b, c.speed), c.voice ? { voice: c.voice } : {}, blockDipOf(c),
    isVol(c.vol) ? { vol: c.vol } : {}, c.pinned ? { pinned: true } : {});
  if (c.extended) c2.extended = true;
  if (c.say) c2.say = c.say.map((x) => [...x]); // each half keeps the words; unused ones do nothing
  c.end = t; c.text = a;
  delete c.auto; delete c.fit;
  S.cues.push(c2);
  sortCues();
  // With text to speech on, each half ends where its reading does.
  for (const x of [c, c2]) { adapt(x); fitAuto(x); }
  changed();
  select(c2.id, { seek: false });
  toast(b ? `Split after “${lastWord(a)}”` : 'Split');
}

function merge() {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  const c = needSel(); if (!c) return;
  const i = selIdx(), n = S.cues[i + 1];
  if (!n) return toast('No next cue to merge with');
  pushUndo();
  c.end = Math.max(c.end, n.end);
  c.text = joinSentences(c.text, n.text);
  const words = new Set((c.say || []).map(([w]) => w.toLocaleLowerCase()));
  const more = (n.say || []).filter(([w]) => !words.has(w.toLocaleLowerCase()));
  if (n.comments?.length) c.comments = [...(c.comments || []), ...n.comments];
  if (n.notes) c.notes = [c.notes, n.notes].filter(Boolean).join('\n');
  if (n.extended) c.extended = true;
  if (more.length) c.say = [...(c.say || []), ...more];
  delete c.auto; delete c.fit;
  S.cues.splice(i + 1, 1);
  adapt(c);
  fitAuto(c);
  changed();
  select(c.id, { seek: false });
  toast('Merged');
}

// Deletes the selected block, or the one given (the list's × buttons).
function del(c = needSel()) {
  if (qcLocked()) return;
  if (!c) return;
  const i = idx(c.id);
  if (i < 0) return;
  const wasSel = c.id === S.sel;
  pushUndo();
  S.cues.splice(i, 1);
  fitAuto(S.cues[i - 1]); // its reading may have room now
  changed();
  if (wasSel) {
    const n = S.cues[Math.min(i, S.cues.length - 1)];
    select(n ? n.id : null, { seek: false });
  }
  toast(`Deleted block #${i + 1} — ${IS_MAC ? '⌘' : 'Ctrl+'}Z to undo`);
}

function selectAtPlayhead() {
  const c = cueAt(now());
  if (c) select(c.id, { seek: false });
  else toast('No cue under the playhead');
}

function gotoSel(end) {
  const c = needSel(); if (!c) return;
  S.playUntil = null;
  seek(end ? c.end : c.start);
}

// ---------------------------------------------------------------- text + time editor

let edit = null; // { id, orig, pushed }
// Whether the selected block is open in the list to edit. Esc closes it, leaving it selected.
let edOpen = false;

function updateEditor() {
  const c = selCue();
  // Record mode: the block is locked, but with Alt on its text box holds the narrator's wording.
  const rec = S.mode === 'record', alt = rec && !!recorder?.side;
  edText.readOnly = rec ? !alt : qcLocked();
  edStart.readOnly = rec || qcLocked();
  edText.placeholder = alt ? 'Your wording for this block. ↵ when done, then ↵ or R to record it' : TEXT_HINT;
  edText.setAttribute('aria-label', alt ? 'Alt wording' : 'Block text');
  if (rec) recorder?.render();
  edTts.hidden = !(c && readingControls());
  $('edPickup').setAttribute('aria-pressed', String(!!c?.pickup));
  const edExt = $('edExtended');
  edExt.hidden = !c || !ttsOn();
  edExt.disabled = S.extendedAll;
  edExt.setAttribute('aria-pressed', String(!!c && isExt(c)));
  $('edPickupNote').hidden = !c?.pickup;
  // A block new or reworded since the recording file sent last is asked for anyway, so its
  // Pickup button only adds a note, and says so. Once the note is on, its field takes the room.
  // A reworded block can be marked a script fix instead, and then isn't asked for.
  const seen = c && S.mode === 'write' ? askedAnyway(c, S.recording?.sent) : null, edAsked = $('edAsked'), edPick = $('edPickup');
  const asked = seen === 'fixed' ? null : seen, edFix = $('edFix');
  edFix.hidden = seen !== 'reworded' && seen !== 'fixed';
  edFix.setAttribute('aria-pressed', String(seen === 'fixed'));
  edAsked.hidden = !asked || !!c.pickup;
  edPick.textContent = !asked ? 'Pickup' : c.pickup ? 'Note' : 'Add a note';
  edPick.dataset.tip = !asked ? PICKUP_TIP : c.pickup ? 'Remove the note for the narrator' : 'Add a note for the narrator, such as how to say a name. This block is asked for anyway';
  if (asked) {
    edAsked.textContent = `${asked === 'added' ? 'New' : 'Reworded'}: asked for anyway`;
    edAsked.dataset.tip = `${asked === 'added' ? 'Added' : 'Reworded'} since version ${S.recording.version} of the recording file, so the next one asks the narrator to record it`;
  }
  if (c?.pickup && document.activeElement !== $('edPickupNote')) $('edPickupNote').value = c.pickup.note || '';
  edNotes.readOnly = qcLocked() || rec;
  if (document.activeElement !== edNotes) edNotes.value = c?.notes || '';
  // QC and Record can read the notes but not change them, so an empty box would only be in the way.
  edNotes.hidden = (qcLocked() || rec) && !c?.notes;
  if (!c) {
    edSpeedWrap.hidden = true;
    edVoiceWrap.hidden = true;
    edDipWrap.hidden = true;
    edVolWrap.hidden = true;
    edAuto.hidden = true;
    edIdx.textContent = '#–';
    if (document.activeElement !== edStart) edStart.value = '';
    if (document.activeElement !== edEnd) edEnd.value = '';
    edDur.textContent = '';
    edClash.hidden = true;
    showAiDraft(null);
    edStats.textContent = '';
    if (!edit) edText.value = '';
    return;
  }
  const i = selIdx();
  edIdx.textContent = `#${i + 1}`;
  if (document.activeElement !== edStart) edStart.value = tc(c.start);
  if (document.activeElement !== edEnd) edEnd.value = tc(c.end);
  // The end comes from the reading with text to speech on.
  edEnd.readOnly = rec || qcLocked() || following(c);
  if (edEnd.readOnly) edEnd.dataset.tip = rec ? 'The script is locked in Record mode' : qc() ? 'The script and timings are fixed in QC mode' : isExt(c) ? extendedTip : 'Where the reading ends. Change the block’s speed to move it'; else delete edEnd.dataset.tip;
  edAuto.hidden = !(c.auto && ttsOn());
  edDur.textContent = `${(c.end - c.start).toFixed(3)} s`;
  edSpeedWrap.hidden = !readingControls();
  edVoiceWrap.hidden = !readingControls() || voiceFixed(c) || voiceLocked();
  if (readingControls() && document.activeElement !== edVoice) fillEdVoice(c);
  edDipWrap.hidden = !(ttsOn() && tts.duck);
  if (!edDipWrap.hidden && document.activeElement !== edDip && document.activeElement !== edDipCustom) fillEdDip(c);
  edVolWrap.hidden = !ttsOn();
  if (ttsOn()) fillEdVol(c);
  const custom = c.speed && !isSpeed(c.speed);
  // Speeds the block's voice can't read at are greyed out, with why in the tooltip.
  const top = topSpeed(c.voice), low = lowSpeed(c.voice);
  let off = false;
  for (const o of edSpeed.options) if (o !== edSpeedCustom) off = (o.disabled = +o.value > top + 1e-9 || +o.value < low - 1e-9) || off;
  edSpeedWrap.dataset.tip = SPEED_TIP + (off ? `. ${speedLimitWhy(c.voice)}` : '');
  edSpeedCustom.textContent = custom ? 'custom' + (c.speed > top + 1e-9 ? ', faster than this voice reads' : c.speed < low - 1e-9 ? ', slower than this voice reads' : c.fit ? ', fits the block' : '') : 'custom…';
  if (document.activeElement !== edSpeed && document.activeElement !== edSpeedBox) {
    edSpeed.value = custom ? 'custom' : String(c.speed || 1);
    edSpeedBoxWrap.hidden = !custom;
    edSpeedBox.value = speedPercent(c.speed || 1);
  }
  if (rec) { if (document.activeElement !== edText) edText.value = alt ? recorder.altText(i) : c.text; }
  else if (!edit || edit.id !== c.id) edText.value = c.text;
  edStats.textContent = '';
  // A shared project shows it from the start: others are working on it.
  const editedBy = editedLine(c.edited, myShare ? Math.max(editors, 2) : editors);
  $('edEdited').textContent = editedBy; $('edEdited').hidden = !editedBy;
  showOthersHere(c);
  $('qcPrevious').hidden = true;
  $('qcBlockInfo').textContent = '';
  if (qc()) {
    const r = playbackReading(S.review, c, reviewSettings()), previous = previousReading(S.review, c);
    $('qcPrevious').hidden = r === previous || !previous;
    const live = liveRead(c), newVoice = !live && !r && !!previous && readingVoiceChanged(S.review, c, reviewSettings());
    if (newVoice) $('qcBlockInfo').dataset.tip = 'A different voice can’t make new audio in QC. Ask the writer for a fresh package to hear it, or change the voice back';
    else delete $('qcBlockInfo').dataset.tip;
    const unread = !r && rewriteSpec(S.review, c, reviewSettings());
    $('qcBlockInfo').textContent = live && S.qcSource === 'package' ? (liveVoiceHere(c) ? `Read here with ${voiceLabel(liveVoiceOf(c))}` : `Needs ${voiceLabel(liveVoiceOf(c))}`)
      : newVoice ? 'New voice · needs a fresh package' : autoMaking.has(c.id) ? 'Making reading…'
      : unread && !autoRewrites(unread.voice) ? `Needs ${keyName(unread.voice) === 'AWS' ? 'an AWS' : 'a Google'} key` : !r && previous ? 'Original reading out of date'
      : S.qcSource === 'package' ? (r ? `${r === previous ? 'Original' : 'New reading'} ${(voiceEnds.get(r) ?? r.secs).toFixed(1)} s${isExt(c) ? ' · pauses the video' : runsPast(voiceEnds.get(r) ?? r.secs, c.end - c.start) ? ' · runs past block' : ''}`
          : previous || !S.review?.byUid?.size ? 'Original reading missing' : rewriteSpec(S.review, c, reviewSettings()) ? 'New block · not read yet' : 'New block · no reading')
        : S.qcSource === 'preview' ? (!sharedQc() ? 'Approximate TTS preview' : liveVoiceHere(c) ? `Read here with ${voiceLabel(liveVoiceOf(c))}` : `${voiceLabel(liveVoiceOf(c))} isn’t here · another voice reads it`) : 'Programme sound';
  }
  if (ttsOn() && spoken(c.text)) {
    // How long the voice takes to read it: "~" until it has actually been read.
    const { secs, exact } = speechLength(said(c), c.speed, c.voice);
    const s = document.createElement('span');
    const ext = isExt(c), tooLong = !ext && runsPast(secs, c.end - c.start);
    s.textContent = `TTS ${exact ? '' : '~'}${secs.toFixed(1)} s${ext ? ' · pauses the video' : tooLong ? ' · too long' : ''}`;
    s.className = 'tts ' + (tooLong ? 'bad' : '');
    edStats.append(s);
    if (!exact) schedulePrefetch(c);
  } else if (ttsOn() && onlyNotes(c.text)) {
    const s = document.createElement('span');
    s.textContent = 'TTS: notes only';
    s.className = 'dim';
    edStats.append(s);
  }
  const clash = overDialogue(c);
  const heard = heardUnder(c);
  edClash.hidden = !clash && !heard;
  edClash.textContent = clash ? `${clash.toFixed(1)} s over dialogue` : heard ? `Speech under it? Heard “${heard}”` : '';
  showAiDraft(c);
}
// An AI draft nobody has checked yet: a button in the editor accepts it.
function showAiDraft(c) {
  $('edAi').hidden = !(c?.ai && writing());
}

// With a Piper or Google voice, make the selected block's reading once typing pauses, so its
// length is exact rather than estimated. Google counts every reading, so with a Google voice
// a block being typed in is only read when the editing ends (see the blur handler).
let prefetchTimer = 0;
function schedulePrefetch(c) {
  clearTimeout(prefetchTimer);
  if (edit?.id === c.id && cloudOf(c.voice)) return;
  const text = said(c), { speed, voice } = c;
  prefetchTimer = setTimeout(() => prefetch(text, speed, voice), 500);
}

// Frazier "Enter": edit the block under the playhead, or create one there.
function createOrEdit() {
  const c = leadingTo() || blockUnder(now(), cueAt, frame() / 2) || newCue();
  if (!c) return;
  select(c.id, { seek: false });
  editText();
}

function editText(field = edText) {
  if (!selCue()) return toast('No text block selected — press Enter to create one at the playhead');
  openEditor();
  field.focus();
  if (field === edText || field === edNotes) field.setSelectionRange(field.value.length, field.value.length);
  else field.select();
}

// finished: closed with Esc or ↵, rather than by opening something else.
function closeEditor(finished = false) {
  document.activeElement?.blur();
  if (finished) { edOpen = false; placeEditor(); }
  if (S.loopOnce) stopLoop();
  // With Replay on, the playhead goes back to the block just edited, or its lead-in, so it
  // can be heard again, and playback carries on from there if it was playing. A block
  // clicked open gets its playhead now, whether Replay is on or not.
  if (finished) {
    const c = selCue(), clicked = !!c && seekOnClose === c.id;
    if (clicked) S.playUntil = null;
    const go = c ? afterEdit(S.replay, clicked) : null;
    if (go === 'heard') leadBefore(c, seek);
    else if (go === 'start') seek(c.start);
    seekOnClose = null;
  }
  if (S.resumeAfterEdit) {
    S.resumeAfterEdit = false;
    play();
  }
}

function setReturnToStart(on) {
  S.returnToStart = on;
  try { localStorage.setItem('scribecue.returnToStart', on ? '1' : '0'); } catch { /* ignore */ }
  $('setReturn').setAttribute('aria-pressed', String(on));
  updateInd();
}

function setReplay(on, quiet = false) {
  S.replay = on;
  try { localStorage.setItem('scribecue.replay', on ? '1' : '0'); } catch { /* ignore */ }
  updateInd();
  if (!quiet) toast(on ? 'Replay on: Esc or ↵ after editing a block goes back to its start' : 'Replay off: the playhead stays put, unless you clicked the block to open it');
}

function setLead(v) {
  S.lead = cleanLead(v);
  $('setLead').value = S.lead;
  try { localStorage.setItem('scribecue.lead', String(S.lead)); } catch { /* ignore */ }
  updateInd();
}

function confirmDelete() {
  const c = needSel(); if (!c) return;
  const label = `#${selIdx() + 1}${c.text ? ` “${plain(c.text).slice(0, 40)}”` : ''}`;
  const field = document.activeElement;
  if (!confirm(`Delete text block ${label}?`)) { field?.focus?.(); return; }
  document.activeElement?.blur();
  del();
}

// Wrap the textarea selection in <b>/<i>/<u>, or unwrap it if it already is.
function toggleTag(tag) {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  const open = `<${tag}>`, close = `</${tag}>`;
  let { selectionStart: a, selectionEnd: b, value: v } = edText;
  const sel = v.slice(a, b);
  if (sel.startsWith(open) && sel.endsWith(close)) {
    edText.setRangeText(sel.slice(open.length, -close.length), a, b, 'select');
  } else if (v.slice(a - open.length, a) === open && v.slice(b, b + close.length) === close) {
    edText.setSelectionRange(a - open.length, b + close.length);
    edText.setRangeText(sel, a - open.length, b + close.length, 'select');
  } else {
    // execCommand keeps the change on the textarea's native undo stack
    if (!document.execCommand('insertText', false, open + sel + close)) edText.setRangeText(open + sel + close, a, b);
    edText.setSelectionRange(a + open.length, a + open.length + sel.length);
  }
  edText.dispatchEvent(new Event('input'));
}

// Keys shared by every field of the block editor (Frazier "Editor / Document").
const FIELDS = [edText, edStart, edEnd, edNotes];
function editorKeys(e, field) {
  const mod = e.metaKey || e.ctrlKey, os = e.altKey && e.shiftKey;
  if (e.key === 'Escape') { e.preventDefault(); closeEditor(true); return true; }
  if (e.key === 'Tab') {
    e.preventDefault();
    const fields = FIELDS.filter((f) => f.offsetParent), i = fields.indexOf(field);
    editText(fields[(i + (e.shiftKey ? fields.length - 1 : 1)) % fields.length]);
    return true;
  }
  if (qcLocked() && ((os && ['ArrowLeft', 'ArrowRight', 'KeyD'].includes(e.code)) || (mod && ['b','i','u','z','y'].includes(e.key.toLowerCase())))) { e.preventDefault(); return true; }
  if (os && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    e.preventDefault();
    nudgeFrame(e.code === 'ArrowLeft' ? -frame() : frame());
    updateEditorTimes();
    return true;
  }
  if (os && e.code === 'KeyD') { e.preventDefault(); confirmDelete(); return true; }
  if (mod && ['s', 'e', 'o'].includes(e.key.toLowerCase())) return false; // let file keys through
  // Windows keeps Alt+Space for the window menu, so Ctrl+Space works too off the Mac.
  if (e.code === 'Space' && (e.altKey || (!IS_MAC && e.ctrlKey)) && !e.shiftKey) { e.preventDefault(); togglePlay(); return true; }
  return false;
}

function blockStep(d, field) {
  const i = selIdx() + d;
  if (!S.cues[i]) return toast(d < 0 ? 'First text block' : 'Last text block');
  field.blur();
  select(S.cues[i].id);
  editText(field);
}

// Leaving the block editor ends an L loop. Moving between its fields (or to the next
// block with ↑ ↓) blurs and refocuses, so check once focus has settled.
for (const f of FIELDS) {
  f.addEventListener('blur', () => setTimeout(() => {
    if (FIELDS.includes(document.activeElement)) return;
    S.resumeAfterEdit = false;
    if (S.loopOnce) stopLoop();
  }));
}

// In Record mode a locked field gives the focus straight back, so Enter and R still record.
for (const f of [edText, edStart, edEnd, edNotes]) f.addEventListener('focus', () => { if (S.mode === 'record' && f.readOnly) f.blur(); });
// Pasting into a block's text or notes brings the words tidied (see tidyText). Pasted with
// insertText, so the browser's own undo still works while typing.
function pasteTidy(e) {
  const t = e.clipboardData?.getData('text/plain');
  if (!t || e.target.readOnly) return;
  const tidy = tidyText(t);
  if (tidy === t) return;
  e.preventDefault();
  const el = e.target;
  if (!document.execCommand('insertText', false, tidy)) {
    el.setRangeText(tidy, el.selectionStart, el.selectionEnd, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
edText.addEventListener('paste', pasteTidy);
edNotes.addEventListener('paste', pasteTidy);
edText.addEventListener('focus', () => {
  const c = selCue();
  if (qcLocked() || S.mode === 'record') return;
  if (!c) { edText.blur(); return; }
  edit = { id: c.id, orig: c.text, pushed: false };
  relay?.hold(true); // others see the block once it's done, not letter by letter
  editor.classList.add('editing');
  notePresence();
});
edText.addEventListener('input', () => {
  if (S.mode === 'record') { if (recorder.side) recorder.setAltText(selIdx(), edText.value); return; }
  if (qcLocked()) { updateEditor(); return; }
  if (!edit) return;
  const c = S.cues[idx(edit.id)];
  if (!c) return;
  if (!edit.pushed) { pushUndo(); edit.pushed = true; }
  c.text = edText.value;
  if (c.ai) { delete c.ai; delete c.heard; showAiDraft(c); }
  adapt(c);
  fitAuto(c);
  changed(c.id);
});
edText.addEventListener('blur', () => {
  const was = edit && S.cues.find((c) => c.id === edit.id);
  edit = null;
  relay?.hold(false);
  editor.classList.remove('editing');
  notePresence();
  updateEditor();
  // The block just edited, even when another one is now selected: with a Google voice,
  // this is when it's read.
  if (was && ttsOn() && spoken(was.text)) prefetch(said(was), was.speed, was.voice);
  if (was) scheduleAutoRewrite(was.id);
});
edText.addEventListener('keydown', (e) => {
  e.stopPropagation();
  // The alt's wording: Enter and Esc go back to the keys, so Enter records it next.
  if (S.mode === 'record') {
    if (e.key === 'Escape' && recorder.active) recorder.finish(true);
    if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); edText.blur(); }
    else if (e.key === 'Tab') e.preventDefault();
    return;
  }
  if (e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && e.code === 'KeyP') { e.preventDefault(); openSay(); return; }
  if (editorKeys(e, edText)) return;
  const mod = e.metaKey || e.ctrlKey;
  if (e.key === 'Enter' && mod && !e.shiftKey && !e.altKey) { e.preventDefault(); if (!e.repeat) splitHere(); return; }
  if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); closeEditor(true); return; }
  // Straight after a split at the text cursor there's no typing to undo, so undo joins the block again.
  if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && edit?.split && !edit.pushed) { e.preventDefault(); edText.blur(); doUndo(); editText(); return; }
  if (mod && !e.shiftKey && !e.altKey && ['KeyB', 'KeyI', 'KeyU'].includes(e.code)) {
    e.preventDefault();
    toggleTag(e.code[3].toLowerCase());
    return;
  }
  // ↑ ↓ stay in the text, to move the caret through wrapped lines. Enter, then ↑ ↓, moves on.
  fileKeys(e);
});

function bindTimeInput(input, which) {
  const apply = () => {
    if (qcLocked()) { updateEditorTimes(); return; }
    const c = selCue();
    if (!c) return;
    const t = readTime(input.value);
    const cur = which === 'start' ? c.start : c.end;
    if (Number.isNaN(t)) { toast('Invalid time — use hh:mm:ss:ff, or seconds'); }
    else if (Math.abs(t - cur) > 0.0005 && which === 'end' && endLocked(c)) input.value = tc(c.end);
    else if (Math.abs(t - cur) > 0.0005) {
      pushUndo();
      if (which === 'start') c.start = clamp(t, 0, c.end - MIN_DUR);
      else c.end = Math.max(t, c.start + MIN_DUR);
      resized(c, which);
      refit();
      changed();
      select(c.id, { seek: false });
    }
    input.value = tc(which === 'start' ? c.start : c.end);
  };
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Tab') apply();
    if (editorKeys(e, input)) return;
    if (e.key === 'Enter') { e.preventDefault(); apply(); closeEditor(true); }
    else if (!e.shiftKey && !e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      apply();
      blockStep(e.key === 'ArrowUp' ? -1 : 1, input);
    } else fileKeys(e);
  });
  input.addEventListener('blur', apply);
  input.addEventListener('focus', () => {
    if (!selCue()) { input.blur(); return; }
    editor.classList.add('editing');
  });
  input.addEventListener('blur', () => { if (!FIELDS.includes(document.activeElement)) editor.classList.remove('editing'); });
}
function updateEditorTimes() {
  const c = selCue();
  edStart.value = c ? tc(c.start) : '';
  edEnd.value = c ? tc(c.end) : '';
}
bindTimeInput(edStart, 'start');
bindTimeInput(edEnd, 'end');

// ---------------------------------------------------------------- list

const rowMap = new Map();

// ---- list search
const listSearch = $('listSearch'), listCount = $('listCount');
let query = '';
const noResults = document.createElement('div');
noResults.className = 'emptyhint';

function matches(c, i) {
  if (!query) return true;
  if (/^#\d+$/.test(query)) return String(i + 1) === query.slice(1);
  return plain(c.text).toLowerCase().includes(query);
}

// Row text with every occurrence of the query wrapped in <mark>, and misspelled words underlined.
function fillText(tx, c) {
  tx.textContent = '';
  const text = c.text || '(empty)';
  const find = query.startsWith('#') ? '' : query, wrong = wrongIn(c);
  if (!c.text || (!find && !wrong.length)) { tx.textContent = text; return; }
  tx.append(...textPieces(text, find, wrong).map((p) => {
    if (!p.found && p.at == null) return p.text;
    const el = document.createElement(p.found ? 'mark' : 'span');
    el.textContent = p.text;
    if (p.at != null) { el.className = 'misspelled'; el.dataset.at = p.at; }
    return el;
  }));
}

function applyFilter() {
  S.cues.forEach((c, i) => { const r = rowMap.get(c.id); if (r) fillRow(r, c, i); });
  showFilter();
}
function showFilter() {
  const n = query ? S.cues.reduce((k, c, i) => k + (matches(c, i) ? 1 : 0), 0) : S.cues.length;
  listCount.textContent = query ? `${n} of ${S.cues.length}` : '';
  noResults.textContent = `No text blocks match “${listSearch.value.trim()}”`;
  if (query && !n && S.cues.length) list.append(noResults); else noResults.remove();
  tlDirty = true;
}

function stepMatch(d) {
  const hits = S.cues.filter((c, i) => matches(c, i));
  if (!hits.length) return toast('No matches');
  const cur = hits.findIndex((c) => c.id === S.sel);
  const next = cur < 0 ? (d > 0 ? 0 : hits.length - 1) : (cur + d + hits.length) % hits.length;
  select(hits[next].id);
}

// In a long script, waits for a pause in the typing rather than searching at every key.
let searchTimer = 0;
listSearch.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const go = () => { query = listSearch.value.trim().toLowerCase(); applyFilter(); };
  if (S.cues.length > 300) searchTimer = setTimeout(go, 150); else go();
});
listSearch.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') {
    e.preventDefault();
    if (recorder.active) recorder.finish(true);
    clearTimeout(searchTimer);
    if (listSearch.value || query) { listSearch.value = ''; query = ''; applyFilter(); }
    listSearch.blur();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (!S.cues.some((c) => c.id === S.sel && matches(c, idx(c.id)))) stepMatch(1);
    listSearch.blur();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    stepMatch(e.key === 'ArrowDown' ? 1 : -1);
  } else fileKeys(e);
});

function fillRow(r, c, i) {
  // Filtered out: it's filled in when it next shows.
  if (!matches(c, i)) { r.hidden = true; r.dataset.was = ''; return; }
  const rh = r.children[0], nt = r.children[1], tx = r.children[2];
  const n = rh.querySelector('.n'), t = rh.querySelector('.t'), d = rh.querySelector('.d');
  const times = `${tc(c.start)} – ${tc(c.end)}`;
  let dur = `${(c.end - c.start).toFixed(2)} s` + (ttsOn() && c.speed ? ` · TTS ${isSpeed(c.speed) ? '' : 'custom '}${speedLabel(c.speed)}` : '')
    + (ttsOn() && c.voice ? ` · ${blockVoiceName(c.voice)}` : '');
  // Red when the reading is longer than the block, with a sign for anyone who can't tell red.
  const reading = ttsOn() && !!spoken(c.text) ? speechLength(said(c), c.speed, c.voice) : null;
  const ext = isExt(c) && S.mode !== 'transcribe';
  const over = !ext && !!reading && runsPast(reading.secs, c.end - c.start);
  if (over) dur += ' ⚠';
  if (ext) dur += reading ? ` · pauses ${reading.exact ? '' : '~'}${reading.secs.toFixed(1)} s` : ' · extended';
  if (c.pickup) dur += ' · pickup';
  const clash = overDialogue(c) > 0;
  const ready = !!reading?.exact;
  const aiDraft = !!c.ai && writing();
  const heard = heardUnder(c);
  // Unchanged rows are left alone: long jobs refresh the list often, and rewriting every
  // row each time made the browser lay it all out again.
  const was = `${i}|${times}|${dur}|${clash}|${ready}|${aiDraft}|${heard}|${query}|${c.notes}|${c.text}`;
  if (r.dataset.was === was) return;
  r.dataset.was = was;
  n.textContent = i + 1;
  t.textContent = times;
  d.textContent = dur;
  d.classList.toggle('over', over);
  if (clash) d.append(Object.assign(document.createElement('span'), { className: 'clash', textContent: ' · over dialogue' }));
  if (heard) d.append(Object.assign(document.createElement('span'), { className: 'clash', textContent: ' · speech under it?', title: `Speech to text heard: “${heard}”` }));
  if (aiDraft) d.append(Object.assign(document.createElement('span'), { className: 'aidraft', textContent: ' · AI draft' }));
  // A dot when the reading has been made, at this voice and speed. Piper, Kokoro and Google
  // readings are kept in the browser, so they play straight away, even after a reload.
  if (ready) {
    d.append(Object.assign(document.createElement('span'), { className: 'ready', textContent: ' ●',
      title: cloudOf(c.voice) ? `Reading kept: plays straight away, and isn't sent to ${cloudOf(c.voice)} again`
        : usingAudioVoice(c.voice) ? 'Reading kept: its length is exact, and it plays straight away' : 'Reading made: its length is exact' }));
  }
  r.setAttribute('aria-label', blockLabel({ n: i + 1, start: tc(c.start), secs: (c.end - c.start).toFixed(2), text: c.text, tooLong: over, overDialogue: clash, ready, extended: ext }) + (c.notes ? ', has notes' : '') + (c.pickup ? ', pickup' : '') + (heard ? ', speech may be under it' : '') + (aiDraft ? ', AI draft not yet checked' : ''));
  // The block's notes, small and on one line above its text. The editor shows them in full.
  nt.textContent = rowNotes(c.notes);
  nt.hidden = !nt.textContent;
  fillText(tx, c);
  if (unseen(c)) spellSoon();
  tx.classList.toggle('blank', !c.text);
  r.hidden = false;
}

// Refreshes the rows in place when the blocks are the same ones in the same order, as
// when readings arrive; otherwise brings the list up to date.
function refreshList() {
  const same = S.cues.length === rowMap.size && S.cues.every((c, i) => { const r = rowMap.get(c.id); return r && rowOrder.get(r) === i; });
  if (!same) return renderList();
  S.cues.forEach((c, i) => fillRow(rowMap.get(c.id), c, i));
}

function newRow(c) {
  const r = document.createElement('div');
  r.className = 'row';
  r.dataset.id = c.id;
  r.id = `blk-${c.id}`;
  r.setAttribute('role', 'option');
  r.innerHTML = '<div class="rh"><span class="rowtick" aria-hidden="true"></span><span class="n"></span><span class="t"></span><span class="d"></span>' +
    // Only for the mouse: from the keyboard, Delete does it, so screen readers skip it.
    '<span class="rowdel" aria-hidden="true" data-tip="Delete this block (Del). Ctrl/Cmd+Z brings it back">×</span></div>' +
    '<div class="nt" hidden></div><div class="tx"></div>';
  return r;
}

// Brings the rows up to date with the blocks. Rows are kept and only those that changed
// are touched: building thousands again froze the page at every undo or new block.
const rowOrder = new WeakMap(); // row -> its place in the list
function renderList() {
  for (const el of [...list.children]) if (el !== editor && !el.classList.contains('row')) el.remove();
  const wanted = new Set(S.cues.map((c) => c.id));
  for (const [id, r] of rowMap) if (!wanted.has(id)) { r.remove(); rowMap.delete(id); }
  for (const id of ticked) if (!wanted.has(id)) ticked.delete(id);
  list.removeAttribute('aria-activedescendant');
  // A list for screen readers only when there are blocks in it.
  if (S.cues.length) list.setAttribute('role', 'listbox'); else list.removeAttribute('role');
  if (!S.cues.length) {
    const h = document.createElement('div');
    h.className = 'emptyhint';
    h.innerHTML = 'No text blocks yet.<br><kbd>Enter</kbd> create one at the playhead<br>' +
      '<kbd>' + (IS_MAC ? '⌘' : 'Ctrl+') + 'O</kbd> open an SRT / VTT file<br>' +
      'or drag on the timeline lane to draw one.';
    list.append(h);
    placeEditor();
    return;
  }
  // The editor stays where it is, so typing in it isn't interrupted; placeEditor then
  // puts it back between the right rows.
  let at = list.firstElementChild;
  const next = () => { while (at === editor) at = at.nextElementSibling; };
  next();
  S.cues.forEach((c, i) => {
    let r = rowMap.get(c.id);
    if (!r) { r = newRow(c); rowMap.set(c.id, r); }
    fillRow(r, c, i);
    rowOrder.set(r, i);
    r.classList.toggle('sel', c.id === S.sel);
    r.setAttribute('aria-selected', String(c.id === S.sel));
    r.classList.toggle('active', c.id === S.activeId);
    paintTick(r, c.id);
    if (r === at) { at = at.nextElementSibling; next(); }
    else list.insertBefore(r, at);
  });
  if (rowMap.has(S.sel)) list.setAttribute('aria-activedescendant', `blk-${S.sel}`);
  placeEditor();
  if (here.length) showHere(); // new rows show who's in them too
  showFilter();
  showBulkBar();
  tlDirty = true;
}

// The selected block opens in its place, as in Frazier: the rows up to it go above the
// editor and the rest below. The rows move rather than the editor, as moving a text box
// takes the focus out of it.
function openEditor() {
  if (edOpen) return;
  edOpen = true;
  wakeVoice(); // a block opened is often heard next
  showList();
  placeEditor();
  editor.scrollIntoView({ block: 'nearest' });
}
function placeEditor() {
  const i = selIdx();
  // Record mode always shows the selected block open, locked, with its Original | Alt switch.
  editor.hidden = !(edOpen || S.mode === 'record') || i < 0 || !rowMap.has(S.sel);
  if (editor.hidden) return;
  // The rows are in order, so how many are above the editor is found by halving, and only
  // the rows between there and the selected block move.
  const row = (k) => rowMap.get(S.cues[k].id);
  const above = (r) => r.compareDocumentPosition(editor) & Node.DOCUMENT_POSITION_FOLLOWING;
  let lo = 0, hi = S.cues.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (above(row(m))) lo = m + 1; else hi = m; }
  for (let k = lo; k <= i; k++) list.insertBefore(row(k), editor);
  for (let k = lo - 1; k > i; k--) editor.after(row(k));
}

list.addEventListener('click', (e) => {
  const r = e.target.closest('.row');
  if (!r) return;
  if (qcLocked()) { select(+r.dataset.id, { toTop: false }); openEditor(); return; }
  if (S.mode === 'record') { select(+r.dataset.id, { toTop: false }); return; } // the script is locked
  if (e.target.closest('.rowdel')) { e.target.blur(); del(S.cues[idx(+r.dataset.id)]); return; }
  // While ticking, a click ticks the block. Ctrl/Cmd+click and Shift+click start ticking.
  if (canTick() && (ticking || e.shiftKey || e.metaKey || e.ctrlKey)) { clickTick(+r.dataset.id, e.shiftKey); return; }
  // One click opens the block, ready to type, as in Frazier. The playhead stays where it
  // is while typing, and goes to the block when it's closed.
  const id = +r.dataset.id;
  select(id, { seek: false, toTop: false });
  seekOnClose = id;
  editText();
});

// ---------------------------------------------------------------- find and replace

const findDlg = $('findDlg');
const findRe = () => matcher($('frFind').value, { matchCase: $('frCase').checked, wholeWords: $('frWhole').checked });
// Find and replace works in every block, or only in the ticked ones (the selection bar's Replace…).
let findScope = null;
const findCues = () => (findScope ? S.cues.filter((c) => findScope.has(c.id)) : S.cues);
function showFindCount() {
  const { matches, blocks } = countMatches(findCues(), findRe());
  $('frCount').textContent = !$('frFind').value ? 'Type what to find.'
    : matches ? `Found ${matches} time${matches === 1 ? '' : 's'} in ${blocks} block${blocks === 1 ? '' : 's'}.` : 'Not found.';
  $('frAll').disabled = $('frNext').disabled = !matches;
}
function openFind(scope = null) {
  if (edit) closeEditor();
  findScope = scope?.size ? new Set(scope) : null;
  const n = findScope?.size;
  $('findTitle').textContent = n ? `Find and replace in ${n} ticked block${n === 1 ? '' : 's'}` : 'Find and replace';
  // What's selected in the text box, or searched for in the list, is what to find.
  const picked = document.activeElement === edText ? edText.value.slice(edText.selectionStart, edText.selectionEnd).trim() : '';
  if (picked && !picked.includes('\n')) $('frFind').value = picked;
  else if (!$('frFind').value && listSearch.value && !listSearch.value.startsWith('#')) $('frFind').value = listSearch.value;
  if (!findDlg.open) findDlg.showModal();
  showFindCount();
  $('frFind').select();
}
for (const id of ['frFind', 'frCase', 'frWhole']) $(id).addEventListener('input', showFindCount);
$('frFind').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('frNext').click(); } });
$('frWith').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('frAll').click(); } });
$('frNext').addEventListener('click', () => {
  const among = findCues(), k = nextMatch(among, findRe(), among.findIndex((c) => c.id === S.sel));
  if (k < 0) return showFindCount();
  const i = idx(among[k].id);
  select(S.cues[i].id);
  $('frCount').textContent = `Block #${i + 1}: ${plain(S.cues[i].text).slice(0, 80)}`;
});
$('frAll').addEventListener('click', () => {
  if (qc()) return;
  const re = findRe(), { matches, blocks } = countMatches(findCues(), re);
  if (!matches) return showFindCount();
  pushUndo();
  for (const c of findCues()) {
    const text = replaceIn(c.text, re, $('frWith').value);
    if (text === c.text) continue;
    c.text = text;
    adapt(c);
  }
  refit();
  changed();
  showFindCount();
  $('frCount').textContent = `Replaced ${matches} in ${blocks} block${blocks === 1 ? '' : 's'}. ${IS_MAC ? '⌘Z' : 'Ctrl+Z'} undoes it.`;
  toast(`Replaced ${matches} in ${blocks} block${blocks === 1 ? '' : 's'}. ⌘Z undoes it`);
});
$('frClose').addEventListener('click', () => findDlg.close());

// ---------------------------------------------------------------- ticking several blocks

// Select, beside the list's search, turns on a tick box on each row and the bar under the
// search with what to do to the ticked blocks. Not in QC or Record, where the script is fixed.
// renderList calls showBulkBar, and can run before this part of the file has, so it looks
// the button and bar up itself.
const canTick = () => !qc() && S.mode !== 'record';
function paintTick(r, id) {
  const on = ticked.has(id);
  r.classList.toggle('ticked', on);
  if (ticking) r.setAttribute('aria-checked', String(on)); else r.removeAttribute('aria-checked');
}
function paintTicks() {
  list.classList.toggle('ticking', ticking);
  for (const [id, r] of rowMap) paintTick(r, id);
  showBulkBar();
  tlDirty = true; // the timeline shows the ticks too
}
function showBulkBar() {
  $('selectBtn').setAttribute('aria-pressed', String(ticking));
  $('bulkBar').hidden = !ticking;
  if (!ticking) return;
  const n = ticked.size;
  $('bulkCount').textContent = n ? `${n} ticked` : 'None ticked';
  for (const id of ['bulkNone', 'bulkReplace', 'bulkMove', 'bulkBack', 'bulkFwd', 'bulkVoice', 'bulkExt', 'bulkDel']) $(id).disabled = !n;
  $('bulkVoice').hidden = $('bulkExt').hidden = !ttsOn();
  if (S.extendedAll) $('bulkExt').disabled = true;
  $('bulkExt').setAttribute('aria-pressed', String(!!n && tickedCues().every(isExt)));
}
const tickedCues = () => S.cues.filter((c) => ticked.has(c.id));
// Ticking from a Ctrl/Cmd or Shift+click takes the selected block along.
function startTicking(withSel = false) {
  if (!canTick()) return;
  if (edOpen) closeEditor(true);
  if (!ticking) {
    ticking = true;
    if (withSel && S.sel != null) { ticked.add(S.sel); tickAnchor = S.sel; }
  }
  paintTicks();
}
function stopTicking() {
  ticking = false;
  ticked.clear();
  tickAnchor = null;
  paintTicks();
}
function tickOne(id, on = !ticked.has(id)) {
  if (on) ticked.add(id); else ticked.delete(id);
  tickAnchor = id;
  const r = rowMap.get(id);
  if (r) paintTick(r, id);
  showBulkBar();
  tlDirty = true;
}
function clickTick(id, range) {
  const from = tickAnchor ?? S.sel;
  startTicking(true);
  if (range && from != null) {
    for (const k of rangeIds(S.cues, from, id)) ticked.add(k);
    paintTicks();
  } else tickOne(id);
  select(id, { seek: false, toTop: false });
}
// All ticks the blocks the list shows, so a search picks which.
function tickAll() {
  S.cues.forEach((c, i) => { if (!query || matches(c, i)) ticked.add(c.id); });
  paintTicks();
}
$('selectBtn').addEventListener('click', (e) => { e.currentTarget.blur(); ticking ? stopTicking() : startTicking(); });
$('bulkAll').addEventListener('click', tickAll);
$('bulkBack').addEventListener('click', (e) => { e.currentTarget.blur(); frameTicked(-frame()); });
$('bulkFwd').addEventListener('click', (e) => { e.currentTarget.blur(); frameTicked(frame()); });
$('bulkNone').addEventListener('click', () => { ticked.clear(); tickAnchor = null; paintTicks(); });
$('bulkDone').addEventListener('click', stopTicking);
$('bulkReplace').addEventListener('click', () => openFind(ticked));

const plural = (n) => `${n} block${n === 1 ? '' : 's'}`;
const undoHint = () => `${IS_MAC ? '⌘' : 'Ctrl+'}Z to undo`;

// Delete, after asking.
const bulkDelDlg = $('bulkDelDlg');
function askBulkDelete() {
  if (!canTick() || !ticked.size) return;
  $('bulkDelTitle').textContent = `Delete ${plural(ticked.size)}?`;
  $('bulkDelWhat').textContent = `${blockList(S.cues, ticked)}.`;
  bulkDelDlg.showModal();
  $('bulkDelCancel').focus();
}
$('bulkDel').addEventListener('click', askBulkDelete);
$('bulkDelCancel').addEventListener('click', () => bulkDelDlg.close());
$('bulkDelGo').addEventListener('click', () => {
  bulkDelDlg.close();
  const n = ticked.size, first = S.cues.findIndex((c) => ticked.has(c.id)), lostSel = ticked.has(S.sel);
  if (!n) return;
  pushUndo();
  let k = 0;
  for (const c of S.cues) if (!ticked.has(c.id)) S.cues[k++] = c;
  S.cues.length = k;
  stopTicking();
  refit();
  changed();
  if (lostSel) { const c = S.cues[Math.min(first, S.cues.length - 1)]; select(c ? c.id : null, { seek: false }); }
  toast(`Deleted ${plural(n)} — ${undoHint()}`);
});

// Move earlier or later, keeping the gaps between them. They stop short of blocks that
// aren't ticked, as one block does.
const bulkMoveDlg = $('bulkMoveDlg');
$('bulkMove').addEventListener('click', () => {
  $('bulkMoveTitle').textContent = `Move ${plural(ticked.size)}`;
  bulkMoveDlg.showModal();
  $('bulkMoveBy').select();
});
$('bulkMoveCancel').addEventListener('click', () => bulkMoveDlg.close());
function bulkMove(dir) {
  const by = parseAmount($('bulkMoveBy').value, S.fps);
  if (!(by > 0)) { toast('Type how far, such as 1.5 seconds or 00:00:01:12'); $('bulkMoveBy').select(); return; }
  bulkMoveDlg.close();
  if (Math.abs(moveLimit(S.cues, ticked, dir * by, duration(), activeZones())) < 0.0005) return toast(`The ticked blocks can’t move ${dir < 0 ? 'earlier' : 'later'} without running into other blocks`);
  pushUndo();
  const d = moveTicked(S.cues, ticked, dir * by, duration(), activeZones());
  refit();
  changed();
  const short = Math.abs(d) < by - 0.0005 ? ', as far as they go' : '';
  toast(`Moved ${plural(ticked.size)} ${Math.abs(d).toFixed(3)} s ${dir < 0 ? 'earlier' : 'later'}${short} — ${undoHint()}`);
}
$('bulkEarlier').addEventListener('click', () => bulkMove(-1));
$('bulkLater').addEventListener('click', () => bulkMove(1));
$('bulkMoveBy').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); bulkMove(1); } });

// ---------------------------------------------------------------- adding scripts

// File → Add a script…: scripts or Scribecue projects added to this one, each where it
// starts in this video, such as episodes in a version that joins them. The added blocks
// stay ticked, to delete or move what the video leaves out. See addscript.js.
const addDlg = $('addDlg'), fileAdd = $('fileAdd');
let adding = []; // { script, at: the start as typed, keep: indexes of the chosen blocks, or null for all }
// The part of a script that's added: the chosen blocks, with the first at 0. See pickBlocks.
const cut = (a) => a.cut || (a.cut = pickBlocks(a.script, a.keep));
function addScript() {
  if (!canTick()) return toast(qc() ? 'Scripts can’t be added in QC. Switch to Write first' : 'Scripts can’t be added in Record mode. Switch to Write first');
  if (!addDlg.open) adding = [];
  // With Google Drive connected, the window comes first, to add from there or this computer.
  if (canDrive() && driveOn()) {
    fillAdd();
    if (!addDlg.open) addDlg.showModal();
    $('addMore').focus();
    return;
  }
  fileAdd.click();
}
// From Google Drive…: the Drive list, where choosing a project adds it to the window.
async function addFromDrive() {
  if (!canDrive()) return toast('This copy of Scribecue isn’t set up to connect Google Drive');
  await openFromDrive(true);
}
async function addDriveProject(f) {
  try {
    $('driveEmpty').hidden = false;
    $('driveEmpty').textContent = `Reading ${f.name}…`;
    const file = await driveHandle({ id: f.id, name: f.name, revision: f.headRevisionId }).getFile();
    const script = readScript(asProjectName(f.name), await file.text());
    driveDlg.close();
    adding.push({ script, at: fmtTC(afterLast(), S.fps) });
    fillAdd();
    if (!addDlg.open) addDlg.showModal();
    const inputs = $('addList').querySelectorAll('input');
    inputs[inputs.length - 1]?.select();
  } catch (e) {
    $('driveEmpty').textContent = `Couldn’t add ${f.name}: ${e.code === 'gone' ? 'it’s no longer in Google Drive' : e.message}.`;
  }
}
const addStart = (a) => parseTC(a.at, S.fps);
// After the last block: of this project, or of a script above it in the list.
function afterLast(i = adding.length) {
  let end = S.cues.reduce((m, c) => Math.max(m, c.end), 0);
  for (const a of adding.slice(0, i)) { const t = addStart(a); if (t >= 0 && cut(a).blocks.length) end = Math.max(end, endsAt(cut(a), t)); }
  return Math.ceil(end * S.fps - 1e-6) / S.fps; // on a frame, so the time shown isn't before it
}
fileAdd.addEventListener('change', async () => {
  const files = [...fileAdd.files];
  fileAdd.value = '';
  const bad = [];
  for (const f of files) {
    if (!ADDABLE.test(f.name)) { bad.push(`${f.name} isn’t a script or a project`); continue; }
    let text;
    try { text = await f.text(); } catch (e) { bad.push(`couldn’t read ${f.name}${readProblem(e)}`); continue; }
    try { adding.push({ script: readScript(f.name, text), at: fmtTC(afterLast(), S.fps) }); } catch (e) { bad.push(`couldn’t add ${f.name}: ${e.message}`); }
  }
  if (bad.length) toast(bad.join('. ').replace(/^./, (c) => c.toUpperCase()));
  if (!adding.length) return;
  fillAdd();
  if (!addDlg.open) addDlg.showModal();
  const inputs = $('addList').querySelectorAll('input');
  inputs[inputs.length - 1]?.select();
});
// What a script holds, or what's chosen of it, in the script's own times.
function addInfo(a) {
  const { script } = a, kind = /\.scribecue$/i.test(script.name) ? 'Project' : 'Script';
  const missed = skippedNote(script.skipped), more = missed && `. ${missed}`;
  const kept = a.keep ? script.blocks.filter((_, i) => a.keep.has(i)) : script.blocks;
  if (!kept.length) return `${kind}, no blocks chosen of ${script.blocks.length}${more}`;
  const { first, last } = scriptSpan({ blocks: kept });
  const count = kept.length === script.blocks.length ? plural(kept.length) : `${kept.length} of ${plural(script.blocks.length)}`;
  return `${kind}, ${count}, ${fmtTC(first, S.fps)} to ${fmtTC(last, S.fps)}${more}`;
}
// Choose blocks…: a script's blocks, each ticked to be added, as in the list. Built when
// first opened, and kept, so a long script's list is only made once.
function pickList(a) {
  const box = document.createElement('div'), bar = document.createElement('div'), list = document.createElement('div');
  box.className = 'addpick';
  box.id = `addPick${++pickSeq}`;
  bar.className = 'addpickbar';
  list.className = 'picklist';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', `Blocks of ${a.script.name}`);
  let anchor = 0;
  const rows = a.script.blocks.map((b, i) => {
    const r = document.createElement('button');
    r.type = 'button';
    r.className = 'pickrow';
    r.tabIndex = i ? -1 : 0;
    r.innerHTML = '<span class="rowtick" aria-hidden="true"></span><span class="n"></span><span class="t"></span><span class="tx"></span>';
    r.querySelector('.n').textContent = i + 1;
    r.querySelector('.t').textContent = fmtTC(b.start, S.fps);
    r.querySelector('.tx').textContent = String(b.text || '').replace(/\s+/g, ' ').trim();
    return r;
  });
  const on = (i) => !a.keep || a.keep.has(i);
  const paint = (i) => rows[i].setAttribute('aria-pressed', on(i));
  const changedPick = () => {
    if (a.keep && a.keep.size === a.script.blocks.length) a.keep = null;
    a.cut = null;
    a.info.textContent = addInfo(a);
    checkAdd();
  };
  const set = (from, to, value) => {
    if (!a.keep) a.keep = new Set(a.script.blocks.keys());
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) { if (value) a.keep.add(i); else a.keep.delete(i); }
  };
  rows.forEach((r, i) => {
    paint(i);
    r.addEventListener('click', (e) => {
      // Shift+click ticks or unticks a run, from the last one clicked, as in the list.
      const from = e.shiftKey ? anchor : i, value = e.shiftKey ? on(anchor) : !on(i);
      set(from, i, value);
      for (let k = Math.min(from, i); k <= Math.max(from, i); k++) paint(k);
      if (!e.shiftKey) anchor = i;
      changedPick();
    });
  });
  // Up and Down move through the blocks; Space ticks one.
  list.addEventListener('keydown', (e) => {
    const i = rows.indexOf(e.target), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (i < 0 || to == null || !rows[to]) return;
    e.preventDefault();
    e.target.tabIndex = -1;
    rows[to].tabIndex = 0;
    rows[to].focus();
  });
  const button = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', fn); return b; };
  const all = (value) => { set(0, rows.length - 1, value); rows.forEach((_, i) => paint(i)); changedPick(); };
  const tip = document.createElement('span');
  tip.className = 'dim small';
  tip.textContent = 'Shift+click ticks a run. The first ticked block starts at the time above.';
  bar.append(button('All', () => all(true)), button('None', () => all(false)), tip);
  list.append(...rows);
  box.append(bar, list);
  return box;
}
let pickSeq = 0;
function fillAdd() {
  $('addTitle').textContent = adding.length > 1 ? `Add ${adding.length} scripts` : 'Add a script';
  $('addNone').hidden = adding.length > 0;
  $('addDrive').hidden = !canDrive() || !driveOn();
  $('addList').replaceChildren(...adding.map((a, i) => {
    const li = document.createElement('li'), what = document.createElement('span');
    what.className = 'what';
    const name = document.createElement('strong'), info = document.createElement('span');
    name.textContent = a.script.name;
    info.className = 'dim small';
    info.textContent = addInfo(a);
    a.info = info;
    what.append(name, info);
    const row = document.createElement('span'), label = document.createElement('label'), input = document.createElement('input');
    row.className = 'addat';
    label.textContent = 'Starts at';
    label.htmlFor = input.id = `addAt${i}`;
    input.className = 'time';
    Object.assign(input, { type: 'text', spellcheck: false, autocomplete: 'off', value: a.at });
    input.addEventListener('input', () => { a.at = input.value; checkAdd(); });
    const set = (t) => { a.at = input.value = fmtTC(t, S.fps); checkAdd(); };
    const button = (text, tip, fn) => {
      const b = document.createElement('button');
      b.textContent = text;
      if (tip) b.dataset.tip = tip;
      b.addEventListener('click', fn);
      return b;
    };
    const drop = button('Leave out', '', () => {
      adding.splice(i, 1);
      if (adding.length || !$('addDrive').hidden) fillAdd(); else addDlg.close();
    });
    drop.setAttribute('aria-label', `Leave out ${a.script.name}`);
    const choose = button('Choose blocks…', 'Add only some of its blocks, such as the credits', () => {
      a.open = !a.open;
      if (a.open && !a.pick) a.pick = pickList(a);
      if (a.pick) a.pick.hidden = !a.open;
      if (a.open && a.pick && !a.pick.isConnected) li.insertBefore(a.pick, note);
      choose.setAttribute('aria-expanded', !!a.open);
    });
    choose.setAttribute('aria-expanded', !!a.open);
    choose.setAttribute('aria-label', `Choose blocks of ${a.script.name}`);
    row.append(label, input,
      button('Playhead', 'Start it where the playhead is', () => set(now())),
      button('After the last block', i ? 'Start it where the script above ends, or this project’s last block' : 'Start it where this project’s last block ends', () => set(afterLast(i))),
      choose, drop);
    const note = document.createElement('p');
    note.className = 'addnote small';
    note.setAttribute('aria-live', 'polite');
    li.append(what, row);
    if (a.open && a.pick) { a.pick.hidden = false; li.append(a.pick); }
    li.append(note);
    if (a.pick) choose.setAttribute('aria-controls', a.pick.id);
    return li;
  }));
  const left = leftOutNote(adding.map((a) => a.script));
  $('addLeft').textContent = left;
  $('addLeft').hidden = !left;
  checkAdd();
}
// A start that isn't a time, or a script that runs past the end of the video, says so.
function checkAdd() {
  const notes = $('addList').querySelectorAll('.addnote'), end = S.hasVideo && Number.isFinite(video.duration) ? video.duration : 0;
  adding.forEach((a, i) => {
    const t = addStart(a), none = !cut(a).blocks.length, stop = t >= 0 && !none && endsAt(cut(a), t);
    notes[i].textContent = none ? 'No blocks are ticked. Tick some, or click Leave out'
      : !(t >= 0) ? 'Type a time, such as 00:42:10:00 or 2530.5'
      : end && stop > end + 0.5 ? `Its last block ends at ${fmtTC(stop, S.fps)}, after the end of the video` : '';
    notes[i].hidden = !notes[i].textContent;
  });
  $('addGo').disabled = !addReady();
}
const addReady = () => adding.length && adding.every((a) => addStart(a) >= 0 && cut(a).blocks.length);
function addGo() {
  if (!addReady() || !canTick()) return;
  addDlg.close();
  const moved = adding.map((a) => shiftScript(cut(a), addStart(a)));
  const overlaps = countOverlaps([S.cues, ...moved.map((m) => m.blocks)]);
  pushUndo({ ...snapshot(), scenes: S.scenes, words: S.words });
  const added = moved.flatMap((m) => m.blocks.map(revive));
  statsCheck(); // an added script isn't writing
  S.cues.push(...added);
  S.bookmarks = cleanBookmarks([...S.bookmarks, ...moved.flatMap((m) => m.bookmarks)]);
  S.comments = [...S.comments, ...moved.flatMap((m) => m.comments)];
  S.scenes = mergeScenes(S.scenes, moved.map((m) => m.scenes));
  S.words = mergeWords(S.words, adding.map((a) => a.script.words));
  changed();
  statsRebase();
  startTicking();
  ticked.clear();
  for (const c of added) ticked.add(c.id);
  tickAnchor = null;
  paintTicks();
  select(added[0].id);
  const from = adding.length === 1 ? adding[0].script.name : `${adding.length} scripts`;
  adding = [];
  toast(`Added ${plural(added.length)} from ${from}. They’re ticked${overlaps ? `. ${overlaps === 1 ? '1 lands' : `${overlaps} land`} on other blocks` : ''} — ${undoHint()}`);
}
$('addGo').addEventListener('click', addGo);
$('addMore').addEventListener('click', () => fileAdd.click());
$('addDrive').addEventListener('click', addFromDrive);
$('addCancel').addEventListener('click', () => addDlg.close());
// Keys typed in the window stay in it. Enter in a start adds them all.
document.addEventListener('keydown', (e) => {
  if (!addDlg.open) return;
  e.stopPropagation();
  if (e.key === 'Enter' && e.target.matches?.('#addList input')) { e.preventDefault(); addGo(); }
}, true);

// ---------------------------------------------------------------- fit to a new cut

// File → Fit to a new cut…: the video was edited again, so each block moves to where its scene
// is now. Both versions are compared by sound, off the page (see cutmatch.js). Nothing written
// is lost: a block whose scene was cut leaves its words in a bookmark there, and the blocks to
// check and the new scenes get one each too.
const cutDlg = $('cutDlg');
let fitting = null; // { old, next: { file, track, handle }, worker, fit: what Compare found }
const cutFrame = () => (S.fpsKnown ? frame() : 0);
function fitCut() {
  if (!canTick() || sharedLimited()) return toast(qc() || sharedLimited() ? 'Blocks can’t be moved here. Switch to Write first' : 'Blocks can’t be moved in Record mode. Switch to Write first');
  if (!S.cues.length) return toast('There are no blocks to move yet. Open the project or script first');
  if (cutDlg.open) return;
  pause();
  fitting = { old: S.videoFile ? { file: S.videoFile, track: S.track } : null, next: null, worker: null, fit: null };
  showCut();
  cutDlg.showModal();
  (fitting.old ? $('cutNew') : $('cutOld')).focus();
}
function showCut() {
  const { old, next, fit, worker } = fitting;
  $('cutOldName').textContent = old?.file.name || '';
  $('cutNewName').textContent = next?.file.name || '';
  $('cutOld').disabled = $('cutNew').disabled = !!worker;
  $('cutBar').hidden = !worker;
  $('cutIntro').hidden = !!fit;
  $('cutWhat').hidden = !worker && !fit;
  $('cutList').hidden = !fit?.look.length;
  $('cutNote').hidden = !fit?.parts;
  $('cutGo').hidden = !!worker || (!!fit && !fit.parts);
  $('cutGo').disabled = !old || !next;
  $('cutGo').textContent = fit ? 'Fit the script' : 'Compare';
  $('cutCancel').textContent = worker ? 'Stop' : 'Cancel';
}
async function pickCut(which) {
  const use = (file, handle = null) => {
    if (!file || !fitting) return;
    // The video that's open may be the new version already.
    if (which === 'old' && !fitting.next && fitting.old && fitting.old.file === S.videoFile && !sameMedia(file, S.videoFile)) fitting.next = fitting.old;
    fitting[which] = { file, handle, track: file === S.videoFile ? S.track : 0 };
    fitting.fit = null;
    showCut();
    (fitting.old && fitting.next ? $('cutGo') : $(which === 'old' ? 'cutNew' : 'cutOld')).focus();
  };
  if (window.showOpenFilePicker) {
    try { const [h] = await picker('video'); return use(await h.getFile(), h); } catch (e) {
      if (e.name === 'AbortError') return;
      if (!refused(e)) return toast(`Couldn’t open the file: ${e.message}`);
    }
  }
  $('fileCut').onchange = () => { use($('fileCut').files[0]); $('fileCut').value = ''; };
  $('fileCut').click();
}
// One job for the sound reader: resolves with its last message. Stop ends it.
function cutJob(f, message, from, to) {
  return new Promise((resolve, reject) => {
    const w = f.worker = new Worker('js/wave-worker.js');
    f.stopped = () => reject(new Error('stopped'));
    const end = (fn, v) => { w.terminate(); fn(v); };
    w.onmessage = ({ data: m }) => {
      if (m.type === 'progress') $('cutBar').value = from + (to - from) * m.done;
      else if (m.type === 'unsupported' || m.type === 'error') end(reject, new Error(m.message));
      else end(resolve, m);
    };
    w.onerror = (e) => { e.preventDefault(); end(reject, new Error('the sound reader crashed')); };
    w.postMessage(message);
  });
}
async function cutPrints({ file, track }, f, from, to) {
  $('cutWhat').textContent = `Listening to ${file.name}…`;
  try { return await cutJob(f, { cmd: 'prints', file, track }, from, to); } catch (e) {
    throw e.message === 'stopped' ? e : new Error(`Couldn’t read the sound of ${file.name}: ${e.message}`);
  }
}
async function compareCuts() {
  const f = fitting;
  if (!f.old || !f.next || f.worker) return;
  f.worker = true;
  $('cutBar').value = 0;
  $('cutWhat').textContent = '';
  showCut();
  $('cutCancel').focus();
  let error = '';
  try {
    const size = f.old.file.size / (f.old.file.size + f.next.file.size) * 0.95;
    const a = await cutPrints(f.old, f, 0, size), b = await cutPrints(f.next, f, size, 0.95);
    $('cutWhat').textContent = 'Finding each scene…';
    const { runs } = await cutJob(f, { cmd: 'match', old: a.prints, next: b.prints }, 0.95, 1);
    const plan = planCut(runs, a.secs, b.secs, a.fps && Math.abs(a.fps - b.fps) < 0.01 ? 1 / a.fps : 0);
    if (runs.reduce((n, r) => n + r.z - r.a, 0) < Math.min(10, a.secs / 10)) plan.parts = [];
    if (fitting === f) f.fit = plan.parts.length ? cutFound(plan, b.secs) : { look: [], parts: null };
  } catch (e) { error = e.message; }
  f.worker = null;
  if (fitting !== f) return;
  showCut();
  if (error && error !== 'stopped') { $('cutWhat').hidden = false; $('cutWhat').textContent = `${error}.`; }
  if (f.fit) tellCut(f.fit);
}
const CUT_WHY = { cut: 'The cut goes through it', sound: 'The sound under it changed', swapped: 'Its scene changed' };
// What will happen to the script, and what to look at after.
function cutFound(plan, secs) {
  const cues = [...S.cues], at = blocksInCut(plan, cues, secs), tcOf = (t) => fmtTC(t, S.fps);
  const look = [];
  let moved = 0, gone = 0, check = 0;
  at.forEach((b, i) => {
    const n = idx(cues[i].id) + 1;
    if (b.why === 'gone') { gone++; look.push({ t: b.start, name: `Block ${n}`, text: 'Its scene was cut, so it’s taken out', title: `Cut: was block ${n}`, notes: cues[i].text, kind: 'note' }); return; }
    if (Math.abs(b.start - cues[i].start) > 0.0005) moved++;
    if (b.why) { check++; look.push({ t: b.start, name: `Block ${n}`, text: CUT_WHY[b.why], cue: cues[i], notes: CUT_WHY[b.why], kind: 'note' }); }
  });
  const added = [...plan.added, ...plan.swapped.map((s) => s.to)].filter((s) => s.z - s.a >= 1);
  // A scene that changed is told once, with its blocks, if it had any.
  for (const s of added) {
    if (at.some((b) => b.why === 'swapped' && b.start >= s.a - 0.01 && b.start <= s.z)) continue;
    look.push({ t: s.a, name: `New scene at ${tcOf(s.a)}`, text: `${(s.z - s.a).toFixed(1)} s that isn’t in the old version`, title: 'New in this cut', notes: `${(s.z - s.a).toFixed(1)} s, to ${tcOf(s.z)}`, kind: 'scene' });
  }
  look.sort((x, y) => x.t - y.t);
  return { ...plan, cues, at, look, moved, gone, check, fresh: look.filter((l) => l.kind === 'scene').length, gen: S.changeGen };
}
function tellCut(fit) {
  if (!fit.parts) { $('cutWhat').textContent = 'These two don’t sound like the same programme, so nothing was moved. Check that you chose the right files, and that the new one isn’t in another language or at another speed.'; return; }
  const stay = fit.at.length - fit.gone;
  $('cutWhat').textContent = [
    !fit.moved && !fit.look.length ? 'Every block is already in the right place.' : `${fit.moved} of ${plural(fit.at.length)} will move${stay > fit.moved ? `, and ${stay - fit.moved} stay${stay - fit.moved === 1 ? 's' : ''} where ${stay - fit.moved === 1 ? 'it is' : 'they are'}` : ''}.`,
    fit.look.length ? 'To look at after:' : '',
  ].filter(Boolean).join(' ');
  $('cutList').replaceChildren(...fit.look.map((l) => {
    const li = document.createElement('li');
    li.innerHTML = '<span class="what"><strong></strong><span class="dim small"></span></span>';
    li.querySelector('strong').textContent = l.name;
    li.querySelector('.small').textContent = l.text;
    return li;
  }));
  $('cutNote').textContent = `${fit.look.length ? 'Each gets a bookmark. The words of any block taken out are in its bookmark’s notes. ' : ''}Only sound is compared, so a change to the picture alone doesn’t show here.`;
  $('cutGo').focus();
}
async function applyCut() {
  const f = fitting, { fit, next } = f;
  // Subtitles from a file, or heard by speech to text, aren't in the new video, so they move too.
  const d = S.dialogue, key = dialogueKey(next.file), carry = !!d && (d.choice === 'file' || d.choice === 'heard') && !await loadDialogue(key);
  if (fitting !== f) return;
  if (fit.gen !== S.changeGen || fit.cues.some((c, i) => S.cues[i] !== c)) { // someone else changed the script meanwhile
    f.fit = null; showCut();
    return toast('The script changed while this was open. Click Compare again');
  }
  fitting = null;
  cutDlg.close();
  if (carry) {
    const lines = stretchesInCut(fit, d.lines).flatMap((bits, i) => (bits[0] ? [{ ...bits[0], text: d.lines[i].text }] : [])).sort((a, z) => a.start - z.start);
    saveDialogue(key, { choice: d.choice, label: d.label, lines, ...(d.choice === 'heard' ? { heardTo: timeInCut(fit, d.heardTo || 0) } : {}) });
  }
  pushUndo({ ...snapshot(), scenes: S.scenes, words: S.words });
  const sel = S.sel, zones = stretchesInCut(fit, S.zones), scenes = stretchesInCut(fit, S.scenes);
  S.cues = fit.cues.flatMap((c, i) => {
    const b = fit.at[i];
    if (b.why === 'gone') return [];
    if (b.start !== c.start || b.end !== c.end) Object.assign(c, { start: b.start, end: b.end });
    return [c];
  }).sort((a, z) => a.start - z.start);
  S.bookmarks = cleanBookmarks([...S.bookmarks.map((b) => ({ ...b, time: timeInCut(fit, b.time) })),
    // A millisecond apart, so those at one cut keep their order.
    ...fit.look.map((l, i) => ({ id: newBookmarkId(), time: l.t + i / 1000, title: l.title || `Check block ${idx(l.cue.id) + 1}`, notes: l.notes, kind: l.kind }))]);
  S.comments = S.comments.map((c) => ({ ...c, time: timeInCut(fit, c.time) }));
  S.zones = cleanZones(S.zones.flatMap((z, i) => zones[i].map((b, k) => ({ ...z, ...b, ...(k ? { id: undefined } : {}) }))));
  S.scenes = cleanScenes(S.scenes.flatMap((s, i) => scenes[i].map((b) => ({ ...s, ...b }))));
  if (carry) delete S.laneEdits[d.source]; // they're in its lines now
  statsCheck(); // moving isn't writing
  changed();
  statsRebase();
  if (S.videoFile !== next.file) {
    loadVideoFile(next.file);
    if (next.handle) rememberVideo(next.handle, next.file);
  }
  select(idx(sel) >= 0 ? sel : S.cues[0]?.id ?? null);
  refreshBookmarks();
  const n = fit.look.length;
  if (n && !bookmarksOpen()) toggleBookmarks(true);
  toast(`Fitted to ${next.file.name}: ${plural(fit.moved)} moved${fit.gone ? `, ${fit.gone} taken out` : ''}${n ? `. ${n === 1 ? 'A bookmark marks what' : `${n} bookmarks mark what`} to check` : ''} — ${undoHint()}`);
}
$('cutOld').addEventListener('click', () => pickCut('old'));
$('cutNew').addEventListener('click', () => pickCut('next'));
$('cutGo').addEventListener('click', () => (fitting.fit ? applyCut() : track(diagLog, 'Compare two cuts', compareCuts)));
$('cutCancel').addEventListener('click', () => cutDlg.close());
cutDlg.addEventListener('close', () => {
  if (cutDlg.open) return;
  const f = fitting;
  fitting = null;
  if (f?.worker) { f.worker.terminate?.(); f.stopped?.(); }
});
document.addEventListener('keydown', (e) => { if (cutDlg.open) e.stopPropagation(); }, true);

// A voice for all of them, or the voice in Settings.
const bulkVoiceDlg = $('bulkVoiceDlg'), bulkVoicePick = $('bulkVoicePick');
$('bulkVoice').addEventListener('click', () => {
  if (voiceLocked()) return toast(VOICE_LOCKED);
  const voices = new Set(tickedCues().map((c) => c.voice || ''));
  const now = voices.size === 1 ? [...voices][0] : '';
  fillVoiceSelect(bulkVoicePick, now);
  bulkVoicePick.prepend(new Option(`Default (${chosenVoiceName()})`, ''));
  // A voice that isn't here stays chosen and says so, as in the block editor.
  if (now && ![...bulkVoicePick.options].some((o) => o.value === now)) bulkVoicePick.add(new Option(`${voiceLabel(now)}: not available here`, now), 1);
  bulkVoicePick.value = now;
  $('bulkVoiceTitle').textContent = `Voice for ${plural(ticked.size)}`;
  bulkVoiceDlg.showModal();
  bulkVoicePick.focus();
});
$('bulkVoiceCancel').addEventListener('click', () => bulkVoiceDlg.close());
$('bulkVoiceGo').addEventListener('click', () => {
  bulkVoiceDlg.close();
  if (voiceLocked()) return toast(VOICE_LOCKED);
  const uri = bulkVoicePick.value, cues = tickedCues();
  pushUndo();
  for (const c of cues) { if (uri) c.voice = uri; else delete c.voice; adapt(c); fitAuto(c); }
  changed();
  tlDirty = true;
  toast(`${plural(cues.length)} read with ${uri ? blockVoiceName(uri) : 'the voice in Settings'} — ${undoHint()}`);
});

// Extended on for all of them, or off when they all are already.
$('bulkExt').addEventListener('click', () => {
  if (S.extendedAll) return;
  const cues = tickedCues(), on = !cues.every(isExt);
  pushUndo();
  for (const c of cues) {
    if (on === !!c.extended) continue;
    if (on) { holdLength(c); c.extended = true; } else delete c.extended;
    settleExtended(c);
  }
  changed();
  tlDirty = true;
  toast(`${plural(cues.length)} ${on ? 'pause the video while they’re read' : 'read over the video again'} — ${undoHint()}`);
});
document.addEventListener('keydown', (e) => { if (findDlg.open) e.stopPropagation(); }, true);

// ---------------------------------------------------------------- timeline drawing

function fitCanvas(cv) {
  const [w, h] = box(cv), dpr = devicePixelRatio || 1;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return [ctx, w, h];
}

const TICKS = [[0.1, 0.02], [0.2, 0.05], [0.5, 0.1], [1, 0.2], [2, 0.5], [5, 1], [10, 2], [15, 5], [30, 5],
  [60, 10], [120, 30], [300, 60], [600, 120], [900, 300], [1800, 300], [3600, 600]];
const pickTicks = () => TICKS.find(([maj]) => maj * S.pps >= 90) || TICKS[TICKS.length - 1];

function rulerLabel(t, maj) {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const ss = maj < 1 ? s.toFixed(1).padStart(4, '0') : String(Math.round(s)).padStart(2, '0');
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + ':' + ss;
}

// How much of the programme the timeline shows, for the zoom controls: "0.85 s", "12.0 s", "2:30 min".
function spanLabel(secs) {
  if (secs < 10) return `${secs.toFixed(2)} s`;
  if (secs < 60) return `${secs.toFixed(1)} s`;
  const m = Math.floor(secs / 60), s = Math.round(secs % 60);
  return s === 60 ? `${m + 1}:00 min` : `${m}:${String(s).padStart(2, '0')} min`;
}
const zoomEl = { span: $('tlZoomSpan'), in: $('tlZoom').querySelector('[data-zoom=in]'), out: $('tlZoom').querySelector('[data-zoom=out]'), take: $('tlZoom').querySelector('[data-zoom=take]') };
function drawTimeline() {
  tlDirty = false;
  const pps = S.pps, t0 = S.view;
  zoomEl.span.textContent = spanLabel(visSec());
  zoomEl.in.disabled = pps >= MAX_PPS - 1e-6;
  zoomEl.out.disabled = pps <= minPps() + 1e-6;
  zoomEl.take.setAttribute('aria-pressed', String(!!takeZoom));
  const [maj, min] = pickTicks();
  const ratio = Math.round(maj / min);

  // ruler
  const [rc, rw, rh] = fitCanvas(ruler);
  rc.fillStyle = C.panel;
  rc.fillRect(0, 0, rw, rh);
  const sc = selCue();
  if (sc) {
    rc.fillStyle = C.accent;
    rc.globalAlpha = 0.45;
    rc.fillRect((sc.start - t0) * pps, rh - 5, (sc.end - sc.start) * pps, 5);
    rc.globalAlpha = 1;
  }
  rc.strokeStyle = C.faint;
  rc.fillStyle = C.dim;
  rc.font = '11px ui-monospace, Menlo, monospace';
  rc.beginPath();
  const k0 = Math.floor(t0 / min), k1 = Math.ceil((t0 + rw / pps) / min);
  for (let k = k0; k <= k1; k++) {
    const x = Math.round((k * min - t0) * pps) + 0.5;
    const isMaj = k % ratio === 0;
    rc.moveTo(x, rh);
    rc.lineTo(x, rh - (isMaj ? 12 : 5));
    if (isMaj) rc.fillText(rulerLabel(k * min, maj), x + 4, 12);
  }
  rc.stroke();

  // Open comments mark the ruler; nearby comments share a mark.
  rc.fillStyle = C.accent;
  let lastCommentX = -10;
  for (const time of canComment() ? commentTimes : []) {
    if (time < t0) continue;
    const x = Math.round((time - t0) * pps);
    if (x > rw) break;
    if (x - lastCommentX < 6) continue;
    rc.fillRect(x, 1, 4, 4); lastCommentX = x;
  }

  // Bookmarks, in Write and Transcribe: a line down the ruler with a flag in its kind's colour.
  if (bookmarksAllowed(S.mode)) for (const b of S.bookmarks) {
    if (b.time < t0) continue;
    const x = Math.round((b.time - t0) * pps);
    if (x > rw) break;
    rc.fillStyle = BM_COLOR[b.kind] || C.dim;
    rc.fillRect(x, 0, 1, rh);
    rc.beginPath(); rc.moveTo(x + 1, 0); rc.lineTo(x + 8, 3.5); rc.lineTo(x + 1, 7); rc.closePath(); rc.fill();
  }

  // grid + waveform
  const [wc, ww, wh] = fitCanvas(wave);
  wc.fillStyle = C.grid;
  for (let k = Math.floor(t0 / maj); k <= Math.ceil((t0 + ww / pps) / maj); k++) {
    wc.fillRect(Math.round((k * maj - t0) * pps), 0, 1, wh);
  }
  const mid = wh / 2;
  wc.fillStyle = C.line;
  wc.fillRect(0, Math.round(mid), ww, 1);
  if (S.peaks && S.peakMax > 0) {
    const P = S.peaks, len = S.peakLen, amp = wh / 2 - 4, inv = 1 / S.peakMax;
    // Zoomed in past the built waveform, a close-up of the stretch on screen is read in a
    // worker, and drawn where it covers; the built waveform fills in until it's there.
    if (pps > CLOSE_AT) wantCloseUp(t0, t0 + ww / pps);
    const D = pps > CLOSE_AT && closeUp?.file === S.videoFile && closeUp.track === S.track ? closeUp : null;
    wc.fillStyle = C.wave;
    for (let x = 0; x < ww; x++) {
      if (D) {
        const a = Math.floor((t0 + x / pps - D.from) * CLOSE_RATE), b = Math.max(a + 1, Math.floor((t0 + (x + 1) / pps - D.from) * CLOSE_RATE));
        if (a >= 0 && b <= D.data.length) {
          let m = 0;
          for (let i = a; i < b; i++) if (D.data[i] > m) m = D.data[i];
          if (m) { const h = Math.max(0.5, Math.pow(Math.min(1, m * inv), 0.7) * amp); wc.fillRect(x, mid - h, 1, h * 2); }
          continue;
        }
      }
      let i0 = Math.floor((t0 + x / pps) * PEAK_RATE);
      let i1 = Math.max(i0 + 1, Math.floor((t0 + (x + 1) / pps) * PEAK_RATE));
      if (i1 <= 0 || i0 >= len) continue;
      i0 = Math.max(0, i0); i1 = Math.min(len, i1);
      let m = 0;
      for (let i = i0; i < i1; i++) if (P[i] > m) m = P[i];
      if (!m) continue;
      const h = Math.max(0.5, Math.pow(m * inv, 0.7) * amp);
      wc.fillRect(x, mid - h, 1, h * 2);
    }
  }
  if (S.waveStatus) {
    wc.font = '11px ui-monospace, Menlo, monospace';
    wc.textAlign = 'right';
    wc.fillStyle = C.dim;
    wc.fillText(S.waveStatus, ww - 8, 14);
    wc.textAlign = 'left';
  }

  drawZones(ww);
  drawCues(ww);
  drawDialogueLane();
  if (S.mode === 'record' && recorder) recorder.drawTrack(...fitCanvas(takeWave), t0, pps);
  drawOverview();
}

const cueEls = new Map();
let ghostEl = null;
const EXT_MARK = 30; // how wide an extended block's marker is, in pixels: room for its number
function drawCues(W) {
  const t0 = S.view, t1 = t0 + W / S.pps, zs = activeZones();
  const seen = new Set(), ghost = pendingGhost();
  for (let i = 0; i < S.cues.length; i++) {
    const c = S.cues[i];
    if (c.start > t1) break;
    if (c.end < t0) continue;
    let el = cueEls.get(c.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'cue';
      el.dataset.id = c.id;
      el.innerHTML = '<span class="hl"></span><span class="ci"></span><span class="ct"></span><span class="hr"></span>';
      cueEls.set(c.id, el);
      cuesLayer.append(el);
    }
    seen.add(c.id);
    const ext = isExt(c) && (writing() || qc());
    const x = (c.start - t0) * S.pps, w = Math.max(ext ? EXT_MARK : 2, (c.end - c.start) * S.pps);
    el.style.left = x + 'px';
    el.style.width = w + 'px';
    el.classList.toggle('narrow', w < 36);
    el.classList.toggle('locked', following(c));
    el.classList.toggle('extended', ext);
    el.classList.toggle('sel', c.id === S.sel);
    el.classList.toggle('ticked', ticking && ticked.has(c.id));
    el.classList.toggle('active', c.id === S.activeId);
    el.classList.toggle('faded', !matches(c, i));
    el.classList.toggle('changing', !!ghost?.theirs && c.uid === ghost.uid);
    el.classList.toggle('removing', !!ghost?.removed && c.uid === ghost.uid);
    // Too narrow to show, and a long film zoomed out draws thousands of these.
    el.classList.toggle('clash', w >= 8 && (overDialogue(c) > 0 || !!heardUnder(c)));
    el.classList.toggle('aidraft', !!c.ai && writing());
    el.classList.toggle('nogo', zs.length > 0 && inZone(zs, c.start, c.end));
    el.children[1].textContent = w >= EXT_MARK ? '#' + (i + 1) + (c.ai && writing() && w > 50 ? ' · AI' : '') + (ttsOn() && c.speed && w > 70 ? ` · ${speedLabel(c.speed)}` : '') + (canComment() && c.comments?.some((n) => !n.resolved) ? ' · ●' : '') : '';
    if (el._text !== c.text) { el._text = c.text; el.children[2].textContent = c.text; }
  }
  for (const [id, el] of cueEls) if (!seen.has(id)) { el.remove(); cueEls.delete(id); }
  // The reviewer's version of the block chosen in Pending review, where it would go.
  const g = ghost?.theirs;
  if (g && g.end >= t0 && g.start <= t1) {
    if (!ghostEl) {
      ghostEl = document.createElement('div'); ghostEl.className = 'cue ghost';
      ghostEl.innerHTML = '<span class="ci"></span><span class="ct"></span>';
    }
    ghostEl.children[0].textContent = g.lost ? 'Your version' : g.edited?.suggested ? 'Suggested' : 'Returned';
    const w = Math.max(2, (g.end - g.start) * S.pps);
    ghostEl.style.left = (g.start - t0) * S.pps + 'px'; ghostEl.style.width = w + 'px';
    ghostEl.classList.toggle('narrow', w < 36); ghostEl.children[1].textContent = g.text;
    if (!ghostEl.isConnected) cuesLayer.append(ghostEl);
  } else ghostEl?.remove();
}

// ---------------------------------------------------------------- no-go zones

// Stretches where blocks can't go, such as a broadcaster's ad breaks, as hatched bands
// under the blocks. Alt+drag across the empty lane draws one; drag its edges to change it;
// right-click it to rename or delete it. File → Import no-go zones… makes them from a
// segment list. Shown in QC and Record too, without the edges or the menu. See nogo.js.
const zonesLayer = $('zones'), zoneEls = new Map();
function drawZones(W) {
  const t0 = S.view, t1 = t0 + W / S.pps, seen = new Set(), edit = zonesAllowed(S.mode);
  zonesLayer.classList.toggle('readonly', !edit);
  for (const z of activeZones()) {
    if (z.end < t0 || z.start > t1) continue;
    let el = zoneEls.get(z.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'zone';
      el.dataset.id = z.id;
      el.innerHTML = '<span class="zl"></span><span class="zn"></span><span class="zr"></span>';
      zoneEls.set(z.id, el);
      zonesLayer.append(el);
    }
    seen.add(z.id);
    el.classList.toggle('sel', edit && z.id === S.zoneSel);
    el.style.left = (z.start - t0) * S.pps + 'px';
    el.style.width = Math.max(2, (z.end - z.start) * S.pps) + 'px';
    const name = zoneName(z);
    if (el._name !== name) { el._name = name; el.children[1].textContent = name; }
    el.dataset.tip = `${name}: no blocks from ${tc(z.start)} to ${tc(z.end)}${edit ? '. Click it, then A and S set its start and end to the playhead. Drag its edges to change it; right-click to rename or delete it' : ''}`;
  }
  for (const [id, el] of zoneEls) if (!seen.has(id)) { el.remove(); zoneEls.delete(id); }
}
const zoneById = (id) => S.zones.find((z) => z.id === id);
// After zones change: undo, save, and say how many blocks are in them now.
function zonesChanged(snap, said) {
  pushUndo(snap);
  refit();
  changed();
  const n = blocksInZones(S.cues, S.zones);
  toast(`${said}${n ? ` — ${n === 1 ? '1 block is' : `${n} blocks are`} in a no-go zone, marked in red` : ''} — ${undoHint()}`);
}
// Alt+drag on the empty lane, or a zone's edge: where it can go, up to the zones beside it.
function startZoneDrag(e, zEl) {
  const z = zEl && zoneById(zEl.dataset.id), others = S.zones.filter((o) => o !== z);
  if (z) {
    const { lo, hi } = zoneLimits(others, z.start, z.end);
    drag = { mode: e.target.closest('.zl') ? 'zoneStart' : 'zoneEnd', zone: z, x0: e.clientX, s0: z.start, e0: z.end, lo: Math.max(0, lo), hi: Math.min(duration(), hi), snap: snapshot(), moved: false, id: null };
  } else {
    const t = xToT(e.clientX);
    if (zoneAt(S.zones, t)) return false;
    const { lo, hi } = zoneLimits(S.zones, t, t);
    drag = { mode: 'zoneNew', zone: null, x0: e.clientX, t0: t, lo: Math.max(0, lo), hi: Math.min(duration(), hi), snap: snapshot(), moved: false, id: null };
  }
  return true;
}
function dragZone(e, dx) {
  const d = drag;
  if (d.mode === 'zoneNew') {
    const b = clamp(xToT(e.clientX), d.lo, d.hi);
    if (!d.zone) { d.zone = { id: newZoneId(), start: d.t0, end: d.t0, label: '' }; S.zones.push(d.zone); S.zones.sort((a, z) => a.start - z.start); }
    d.zone.start = Math.min(d.t0, b); d.zone.end = Math.max(d.t0, b);
  } else if (d.mode === 'zoneStart') d.zone.start = clamp(d.s0 + dx / S.pps, d.lo, d.zone.end - MIN_ZONE);
  else d.zone.end = clamp(d.e0 + dx / S.pps, d.zone.start + MIN_ZONE, d.hi);
  tlDirty = true;
  showDragTip(e, `${zoneName(d.zone)}  ·  ${tc(d.zone.start)} → ${tc(d.zone.end)}`);
}
function endZoneDrag(d) {
  if (d.mode === 'zoneNew' && !d.moved) { S.playUntil = null; seek(d.t0, false); return; }
  if (!d.moved || !d.zone) return;
  if (d.zone.end - d.zone.start < MIN_ZONE) { S.zones = S.zones.filter((z) => z !== d.zone); tlDirty = true; return; }
  S.zones.sort((a, z) => a.start - z.start);
  zonesChanged(d.snap, d.mode === 'zoneNew' ? `No-go zone from ${tc(d.zone.start)} to ${tc(d.zone.end)}` : `${zoneName(d.zone)} now runs from ${tc(d.zone.start)} to ${tc(d.zone.end)}`);
}

// A and S with a zone selected: its start or end goes to the playhead, up to the zones beside it.
const selZone = () => (zonesAllowed(S.mode) && S.zoneSel && zoneById(S.zoneSel)) || null;
function zoneEdge(which) {
  const z = selZone(), r = zoneEdgeTo(S.zones, z, which, now());
  if (r.error) return toast(r.error);
  const snap = snapshot();
  z.start = r.start; z.end = r.end;
  S.zones.sort((a, b) => a.start - b.start);
  tlDirty = true;
  zonesChanged(snap, `${zoneName(z)} now runs from ${tc(z.start)} to ${tc(z.end)}`);
}

// Alt+Enter starts a zone at the playhead. It follows the playhead as you play or step, and
// the next Alt+Enter ends it there. Esc drops it.
let zoneMark = null; // { zone, t0, lo, hi, snap } while one is being marked
function markZone() {
  if (!zonesAllowed(S.mode)) return;
  if (zoneMark) return endZoneMark();
  const t = now();
  if (zoneAt(S.zones, t)) return toast('The playhead is in a no-go zone');
  const { lo, hi } = zoneLimits(S.zones, t, t), zone = { id: newZoneId(), start: t, end: t, label: '' };
  zoneMark = { zone, t0: t, lo: Math.max(0, lo), hi: Math.min(duration(), hi), snap: snapshot() };
  S.zones.push(zone);
  S.zones.sort((a, b) => a.start - b.start);
  if (S.sel != null) { if (edOpen) closeEditor(true); select(null, { seek: false, reveal: false }); }
  S.laneSel = null; S.zoneSel = zone.id;
  tlDirty = true;
  updateInd();
  toast(`No-go zone from ${tc(t)}. Play or move to where it ends, then press ${keyText('zoneMark')} again. Esc drops it`);
}
// Each frame while marking: the zone runs from where it started to the playhead.
function growZoneMark(t) {
  const m = zoneMark;
  if (!S.zones.includes(m.zone) || !zonesAllowed(S.mode)) return dropZoneMark(); // undone, or another project
  const { start, end } = markedZone(m.t0, t, m.lo, m.hi);
  if (start === m.zone.start && end === m.zone.end) return;
  m.zone.start = start; m.zone.end = end;
  tlDirty = true;
}
function endZoneMark() {
  const m = zoneMark;
  growZoneMark(now());
  if (!zoneMark) return;
  if (m.zone.end - m.zone.start < MIN_ZONE) return toast('Move the playhead to where the no-go zone ends, then press again. Esc drops it');
  zoneMark = null;
  S.zones.sort((a, b) => a.start - b.start);
  updateInd();
  zonesChanged(m.snap, `No-go zone from ${tc(m.zone.start)} to ${tc(m.zone.end)}`);
}
function dropZoneMark() {
  const m = zoneMark;
  zoneMark = null;
  S.zones = S.zones.filter((z) => z !== m.zone);
  if (S.zoneSel === m.zone.id) S.zoneSel = null;
  tlDirty = true;
  updateInd();
}

// Right-click a zone: rename or delete it, or every zone.
const zoneMenu = $('zoneMenu');
let zoneMenuId = null;
function openZoneMenu(e, id) {
  closeMenus();
  zoneMenuId = id;
  zoneMenu.hidden = false;
  // Above the pointer, since the timeline is at the bottom of the window.
  const r = zoneMenu.getBoundingClientRect();
  zoneMenu.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + 'px';
  zoneMenu.style.top = Math.max(8, e.clientY - r.height) + 'px';
  zoneMenu.querySelector('[role=menuitem]').focus();
}
const zoneNameDlg = $('zoneNameDlg');
zoneMenu.addEventListener('click', (e) => {
  const b = e.target.closest('[data-zone]'), z = zoneById(zoneMenuId);
  if (!b) return;
  closeMenus();
  if (b.dataset.zone === 'clear') {
    if (!S.zones.length) return;
    const n = S.zones.length, snap = snapshot();
    S.zones = [];
    return zonesChanged(snap, `Deleted ${n === 1 ? 'the no-go zone' : `all ${n} no-go zones`}`);
  }
  if (!z) return;
  if (b.dataset.zone === 'delete') {
    const snap = snapshot();
    S.zones = S.zones.filter((o) => o !== z);
    return zonesChanged(snap, `Deleted ${zoneName(z)}`);
  }
  $('zoneName').value = z.label;
  zoneNameDlg.showModal();
  $('zoneName').select();
});
function renameZone() {
  const z = zoneById(zoneMenuId);
  zoneNameDlg.close();
  const label = $('zoneName').value.trim().slice(0, LABEL_MAX);
  if (!z || label === z.label) return;
  const snap = snapshot();
  z.label = label;
  zonesChanged(snap, `Renamed to ${zoneName(z)}`);
}
$('zoneNameGo').addEventListener('click', renameZone);
$('zoneNameCancel').addEventListener('click', () => zoneNameDlg.close());
$('zoneName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); renameZone(); } });

// File → Import no-go zones…: a segment list pasted in, read as you type.
const zonesDlg = $('zonesDlg'), zonesText = $('zonesText');
let zonesFound = [];
function openZones() {
  if (!zonesAllowed(S.mode)) return toast('No-go zones work in Write and Transcribe mode');
  zonesText.value = '';
  readZones();
  zonesDlg.showModal();
  zonesText.focus();
}
function readZones() {
  const { segments, skipped } = parseSegments(zonesText.value, S.fps);
  zonesFound = zonesFromSegments(segments, S.hasVideo ? duration() : 0);
  const found = $('zonesFound');
  $('zonesGo').disabled = !zonesFound.length;
  if (!zonesText.value.trim()) { found.textContent = 'Times are read at the project’s frame rate.'; return; }
  if (!zonesFound.length) { found.textContent = 'No segments found yet. Each needs a time it starts and a time it ends.'; return; }
  found.textContent = `${segments.length === 1 ? '1 segment' : `${segments.length} segments`}, so ${zonesFound.length === 1 ? '1 no-go zone' : `${zonesFound.length} no-go zones`}: `
    + zonesFound.map((z) => `${tc(z.start)}–${tc(z.end)}`).join(', ') + '.'
    + (skipped ? ` ${skipped === 1 ? '1 line wasn’t' : `${skipped} lines weren’t`} understood.` : '')
    + (S.zones.length ? ` They replace the ${S.zones.length === 1 ? 'no-go zone' : `${S.zones.length} no-go zones`} there now.` : '')
    + (S.hasVideo ? '' : ' Open the video first to run the last one to its end.');
}
zonesText.addEventListener('input', readZones);
$('zonesCancel').addEventListener('click', () => zonesDlg.close());
$('zonesGo').addEventListener('click', () => {
  if (!zonesFound.length) return;
  zonesDlg.close();
  const snap = snapshot();
  S.zones = zonesFound;
  zonesChanged(snap, `Imported ${zonesFound.length === 1 ? '1 no-go zone' : `${zonesFound.length} no-go zones`}`);
});

function drawOverview() {
  const d = duration(), W = boxW(overview);
  ovWin.style.left = (S.view / d) * W + 'px';
  ovWin.style.width = Math.min(W, (visSec() / d) * W) + 'px';
}

// ---------------------------------------------------------------- scrubber

// A bar under the video for the whole programme: click or drag to move the playhead.
// Blocks show as marks along it, the selected one in the accent colour. It takes no
// keyboard focus, so the editor's keys keep working; ←/→ and the rest still move.
const scrubEl = $('scrub'), scrubMarks = $('scrubMarks'), scrubTime = $('scrubTime');
let scrubDrawn = '', scrubSec = -1;
// Moved only when it moves a pixel: in a long film that's every few seconds, and each
// move costs a layout and a repaint that a slower computer needs for the video.
let scrubPx = -1;
function placeScrub(t) {
  const d = duration(), f = d > 0 ? clamp(t / d, 0, 1) : 0;
  const px = Math.round(f * boxW(scrubMarks) * (devicePixelRatio || 1));
  if (px !== scrubPx) { scrubPx = px; scrubEl.style.setProperty('--at-f', f); }
  const sec = Math.floor(t);
  if (sec !== scrubSec) {
    scrubSec = sec;
    scrubEl.setAttribute('aria-valuemax', String(Math.round(d)));
    scrubEl.setAttribute('aria-valuenow', String(sec));
    scrubEl.setAttribute('aria-valuetext', tc(t).slice(0, 8));
  }
}
// Drawn again only when the marks change: selecting a block or moving the timeline
// leaves all but one of them where they are.
function drawScrub() {
  const w = boxW(scrubMarks), dpr = devicePixelRatio || 1;
  const drawn = `${w}|${S.changeGen}|${S.sel}|${duration()}|${S.cues.length}`;
  if (!w || drawn === scrubDrawn) return;
  scrubDrawn = drawn;
  scrubMarks.width = Math.round(w * dpr);
  scrubMarks.height = Math.round(6 * dpr);
  const g = scrubMarks.getContext('2d'), d = duration(), k = scrubMarks.width / d;
  g.clearRect(0, 0, scrubMarks.width, scrubMarks.height);
  const mark = (c, color) => {
    g.fillStyle = color;
    g.fillRect(c.start * k, 0, Math.max(dpr, (c.end - c.start) * k), scrubMarks.height);
  };
  for (const c of S.cues) mark(c, C.cue);
  const s = selCue();
  if (s) mark(s, C.accent);
}
const scrubAt = (e) => {
  const r = scrubMarks.getBoundingClientRect();
  return clamp((e.clientX - r.left) / r.width, 0, 1) * duration();
};
function showScrubTime(e) {
  const r = scrubEl.getBoundingClientRect(), mr = scrubMarks.getBoundingClientRect();
  scrubTime.hidden = false;
  scrubTime.textContent = tc(scrubAt(e));
  scrubTime.style.left = `${clamp(e.clientX, mr.left, mr.right) - r.left}px`;
}
scrubEl.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  scrubEl.setPointerCapture(e.pointerId);
  scrubEl.classList.add('on');
  S.playUntil = null;
  seek(scrubAt(e));
  showScrubTime(e);
});
scrubEl.addEventListener('pointermove', (e) => {
  showScrubTime(e);
  if (scrubEl.hasPointerCapture(e.pointerId)) scrubTo(scrubAt(e));
});
const scrubDone = (e) => {
  scrub.done();
  scrubEl.classList.remove('on');
  if (e.type !== 'pointerup' || !scrubEl.matches(':hover')) scrubTime.hidden = true;
};
scrubEl.addEventListener('pointerup', scrubDone);
scrubEl.addEventListener('pointercancel', scrubDone);
scrubEl.addEventListener('pointerleave', () => { if (!scrubEl.classList.contains('on')) scrubTime.hidden = true; });

function placePlayhead(t) {
  const x = (t - S.view) * S.pps;
  playheadEl.style.display = x < -2 || x > boxW(tl) + 2 ? 'none' : '';
  playheadEl.style.transform = `translateX(${x}px)`;
}

// ---------------------------------------------------------------- timeline interaction

let drag = null;

lane.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (qcLocked()) { const el = e.target.closest('.cue'); if (el) { select(+el.dataset.id); openEditor(); } else seek(xToT(e.clientX)); return; }
  const el = e.target.closest('.cue'), zEl = e.target.closest('.zone');
  // A no-go zone's edge, or Alt+drag across the empty lane to draw one.
  if (!el && zonesAllowed(S.mode) && (e.altKey || (zEl && e.target.closest('.zl, .zr')))) {
    if (startZoneDrag(e, e.altKey ? null : zEl)) { lane.setPointerCapture(e.pointerId); e.preventDefault(); }
    return;
  }
  // A click on a zone selects it, so A and S can set its edges; anywhere else lets it go.
  const zSel = !el && zEl && zonesAllowed(S.mode) ? zEl.dataset.id : null;
  if (zSel !== S.zoneSel) {
    S.zoneSel = zSel;
    if (zSel && S.sel != null) { if (edOpen) closeEditor(true); select(null, { seek: false, reveal: false }); }
    if (zSel) S.laneSel = null;
    tlDirty = true;
  }
  if (el) {
    const id = +el.dataset.id, i = idx(id), c = S.cues[i];
    if (!c) return;
    // Ctrl/Cmd+click or Shift+click ticks it, as in the list.
    if (canTick() && (e.shiftKey || e.metaKey || e.ctrlKey)) { clickTick(id, e.shiftKey); e.preventDefault(); return; }
    if (S.sel !== id) select(id, { seek: false, reveal: false });
    if (S.mode === 'record') return; // the script is locked
    let mode = following(c) ? 'move' : e.target.closest('.hl') ? 'start' : e.target.closest('.hr') ? 'end' : 'move';
    // Grabbing a ticked block by its middle moves all the ticked ones.
    let from = null;
    if (mode === 'move' && ticking && ticked.has(id) && ticked.size > 1) {
      mode = 'group';
      // Only the rows in view are filled while dragging; dropping them refills the list.
      const box = list.getBoundingClientRect();
      from = [];
      S.cues.forEach((t, k) => {
        if (!ticked.has(t.id)) return;
        const r = t.id === id ? null : rowMap.get(t.id), rr = r?.getBoundingClientRect();
        from.push({ c: t, k, s: t.start, e: t.end, r: rr && rr.bottom > box.top && rr.top < box.bottom ? r : null });
      });
    }
    drag = { mode, id, x0: e.clientX, s0: c.start, e0: c.end, ...bounds(i), from, snap: snapshot(), moved: false };
  } else if (e.shiftKey === (S.laneDrag === 'draw') && canTick()) {
    // A lasso: dragging across the empty lane ticks every block it touches, adding to the ticks.
    // Shift+drag, or a plain drag if Settings → Editing says so.
    drag = { mode: 'lasso', x0: e.clientX, t0: xToT(e.clientX), base: new Set(ticked), shift: e.shiftKey, moved: false, id: null };
  } else {
    const t = xToT(e.clientX);
    S.playUntil = null;
    seek(t, false);
    drag = { mode: 'blank', x0: e.clientX, t0: t, snap: snapshot(), shift: e.shiftKey, moved: false, id: null };
  }
  lane.setPointerCapture(e.pointerId);
  e.preventDefault();
});

lane.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x0;
  if (!drag.moved && Math.abs(dx) < 4) return;
  if (!drag.moved) {
    drag.moved = true;
    if (drag.mode !== 'lasso') document.body.classList.add('dragging'); // a lasso keeps the lane's crosshair
    if (drag.mode !== 'move' && drag.mode !== 'group' && drag.mode !== 'lasso') document.body.classList.add('resize');
  }

  if (drag.mode === 'lasso') return lasso(e);
  if (drag.mode.startsWith('zone')) return dragZone(e, dx);
  if (drag.mode === 'blank') {
    const ni = S.cues.findIndex((c) => c.start > drag.t0);
    const prev = ni < 0 ? S.cues[S.cues.length - 1] : S.cues[ni - 1];
    const next = ni < 0 ? null : S.cues[ni];
    if (prev && prev.end > drag.t0) { drag.mode = 'none'; return; }
    const zs = activeZones(), zl = zoneLimits(zs, drag.t0, drag.t0);
    if (zoneAt(zs, drag.t0)) { drag.mode = 'none'; return; } // no blocks in a no-go zone
    const c = mk(drag.t0, drag.t0 + MIN_DUR);
    S.cues.push(c);
    sortCues();
    renderList();
    Object.assign(drag, { mode: 'create', id: c.id, lo: Math.max(prev ? prev.end : 0, zl.lo), hi: Math.min(next ? next.start : Infinity, zl.hi) });
    select(c.id, { seek: false, reveal: false });
  }
  if (drag.mode === 'none') return;
  const c = S.cues[idx(drag.id)];
  if (!c) return;
  const dt = dx / S.pps, { lo, hi } = drag;

  if (drag.mode === 'group') {
    const d = dragGroup(drag.from, dt);
    showDragTip(e, `${plural(drag.from.length)}  ·  ${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(3)} s`);
    return;
  }

  if (drag.mode === 'move') {
    // From where it started: up to a no-go zone, or past it once its middle passes the zone's.
    c.start = drag.s0; c.end = drag.e0;
    const d = crossLimit(S.cues, drag.one || (drag.one = new Set([c.id])), dt, duration(), activeZones());
    c.start = drag.s0 + d; c.end = drag.e0 + d;
  } else if (drag.mode === 'start') {
    c.start = clamp(drag.s0 + dt, lo, c.end - MIN_DUR);
    resized(c, 'start');
  } else if (drag.mode === 'end') {
    c.end = clamp(drag.e0 + dt, c.start + MIN_DUR, hi);
    resized(c, 'end');
  } else if (drag.mode === 'create') {
    const b = xToT(e.clientX);
    c.start = clamp(Math.min(drag.t0, b), lo, hi);
    c.end = clamp(Math.max(drag.t0, b), lo, hi);
    if (c.end - c.start < MIN_DUR) c.end = Math.min(hi, c.start + MIN_DUR);
  }
  changed(c.id);
  showDragTip(e, `${tc(c.start)} → ${tc(c.end)}  ·  ${(c.end - c.start).toFixed(2)} s`);
});

// Ticks the blocks between where the lasso began and the pointer, and those ticked before it.
// A search leaves out blocks that don't match, as All does. Only rows whose tick changes are
// repainted.
const lassoEl = $('lasso');
function lasso(e) {
  if (!ticking) startTicking();
  const t = xToT(e.clientX), a = Math.min(drag.t0, t), b = Math.max(drag.t0, t);
  const want = new Set(drag.base);
  S.cues.forEach((c, i) => { if (c.end > a && c.start < b && matches(c, i)) want.add(c.id); });
  for (const id of [...ticked]) if (!want.has(id)) { ticked.delete(id); const r = rowMap.get(id); if (r) paintTick(r, id); }
  for (const id of want) if (!ticked.has(id)) { ticked.add(id); const r = rowMap.get(id); if (r) paintTick(r, id); }
  showBulkBar();
  tlDirty = true;
  lassoEl.hidden = false;
  lassoEl.style.left = `${(a - S.view) * S.pps}px`;
  lassoEl.style.width = `${(b - a) * S.pps}px`;
  showDragTip(e, `${ticked.size} ticked`);
}

function showDragTip(e, text) {
  dragtip.hidden = false;
  dragtip.textContent = text;
  const lx = e.clientX - lane.getBoundingClientRect().left;
  dragtip.style.left = clamp(lx + 12, 0, lane.clientWidth - dragtip.offsetWidth - 4) + 'px';
}

// Moves the ticked blocks dt seconds from where they started, or as far as they go before
// running into one that isn't ticked, as Move… does. Their order doesn't change, so only
// the rows in view need filling. from: { c: the block, k: its place, s and e: where it was,
// r: its row if it's in view }. Returns how far they moved.
function dragGroup(from, dt) {
  const d = dragTicked(S.cues, ticked, from, dt, duration(), activeZones());
  changed(drag.id);
  for (const { c, k, r } of from) if (r) fillRow(r, c, k);
  return d;
}

function endDrag() {
  if (!drag) return;
  const d = drag;
  drag = null;
  dragtip.hidden = true;
  lassoEl.hidden = true;
  document.body.classList.remove('dragging', 'resize');
  if (d.mode.startsWith('zone')) return endZoneDrag(d);
  if (d.mode === 'lasso' && !d.moved) { S.playUntil = null; seek(d.t0, false); } // a click seeks, whatever a drag does
  // A click on the empty lane, without Shift, unticks every block. Select stays on, to tick again.
  if ((d.mode === 'blank' || d.mode === 'lasso') && !d.moved && !d.shift && ticked.size) { ticked.clear(); tickAnchor = null; paintTicks(); }
  if (d.moved && d.id != null && d.mode !== 'none') {
    pushUndo(d.snap);
    refit();
    changed();
    if (d.mode === 'create') { select(d.id, { seek: false, reveal: false }); editText(); }
  }
}
lane.addEventListener('pointerup', endDrag);
lane.addEventListener('pointercancel', endDrag);
lane.addEventListener('dblclick', (e) => {
  const el = e.target.closest('.cue');
  if (el) { select(+el.dataset.id, { seek: false, reveal: false }); if (S.mode !== 'record') editText(); }
});

// A bookmark's flag on the ruler shows its title on hover, and goes to it on a click, through
// one element moved under the pointer, so the page's tooltips work for it.
const bmHot = $('bmHot');
let bmHere = null;
function bookmarkAt(clientX) {
  if (!bookmarksAllowed(S.mode) || !S.bookmarks.length) return null;
  const r = ruler.getBoundingClientRect(), t = S.view + (clientX - r.left - 4) / S.pps;
  return bookmarkNear(S.bookmarks, t, 6 / S.pps);
}
ruler.addEventListener('pointermove', (e) => {
  if (scrubbing) return;
  const b = bookmarkAt(e.clientX);
  if (!b) return;
  bmHere = b;
  bmHot.style.left = `${Math.round((b.time - S.view) * S.pps) - 2}px`;
  bmHot.dataset.tip = shownTitle(b) + (b.notes ? ` · ${b.notes.split('\n')[0]}` : '');
  bmHot.hidden = false;
});
bmHot.addEventListener('pointerleave', () => { bmHot.hidden = true; bmHere = null; });
bmHot.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const b = bmHere;
  bmHot.hidden = true;
  if (!b) return;
  S.playUntil = null;
  seek(b.time, false);
  revealBookmark(b.id);
});
bmHot.addEventListener('contextmenu', (e) => { e.preventDefault(); bmHot.hidden = true; });

let scrubbing = false;
ruler.addEventListener('pointerdown', (e) => {
  scrubbing = true;
  ruler.setPointerCapture(e.pointerId);
  S.playUntil = null;
  seek(xToT(e.clientX), false);
});
ruler.addEventListener('pointermove', (e) => { if (scrubbing) scrubTo(xToT(e.clientX), false); });
ruler.addEventListener('pointerup', () => { scrubbing = false; scrub.done(); });

let ovDrag = false;
const ovJump = (e) => {
  const r = overview.getBoundingClientRect();
  setView(((e.clientX - r.left) / r.width) * duration() - visSec() / 2);
};
overview.addEventListener('pointerdown', (e) => { ovDrag = true; overview.setPointerCapture(e.pointerId); ovJump(e); });
overview.addEventListener('pointermove', (e) => { if (ovDrag) ovJump(e); });
overview.addEventListener('pointerup', () => { ovDrag = false; });

tl.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    zoom(Math.exp(-e.deltaY * 0.01), xToT(e.clientX));
  } else {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    setView(S.view + d / S.pps);
  }
}, { passive: false });

new ResizeObserver(() => { tlDirty = true; }).observe(tl);

// ---------------------------------------------------------------- overlay / indicators

const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
// early: faded, for Record's heads-up.
function renderOverlay(c, early = false) {
  overlay.querySelector('.subtext')?.remove();
  if (!c || !c.text) return;
  const line = document.createElement('div'), span = document.createElement('span');
  line.className = early ? 'subtext early' : 'subtext';
  line.append(span);
  // With Alt on in Record mode, the narrator reads the alt's wording.
  const text = (S.mode === 'record' && recorder?.altWording(idx(c.id))) || c.text;
  // allow basic <i>/<b>/<u> markup, strip everything else
  span.innerHTML = esc(text.replace(/\{[^}]*\}/g, '')).replace(/&lt;(\/?)([ibu])&gt;/gi, '<$1$2>');
  overlay.append(line);
}

// Record's heads-up in the top right (see headsUp in recording.js): hidden from screen
// readers, which stay quiet while a take is read.
let headsEl = null, earlyId = null;
function showHeadsUp(label) {
  if (!label) { headsEl?.remove(); headsEl = null; return; }
  if (!headsEl) {
    headsEl = document.createElement('div');
    headsEl.className = 'headsup';
    headsEl.setAttribute('aria-hidden', 'true');
    overlay.append(headsEl);
  }
  if (headsEl.textContent !== label) headsEl.textContent = label;
}
const recLeadingTo = () => (S.mode === 'record' && S.recHeads ? recorder?.leadingTo : null);
const showRecHeads = () => $('recHeads').setAttribute('aria-pressed', String(S.recHeads));
showRecHeads();
function setRecHeads(on) {
  S.recHeads = on;
  try { if (on) localStorage.removeItem('scribecue.rec.heads'); else localStorage.setItem('scribecue.rec.heads', '0'); } catch { /* ignore */ }
  showRecHeads();
}
$('recHeads').addEventListener('click', () => setRecHeads(!S.recHeads));

function updateActive(t) {
  // While you hold H to time your own read, the block you're reading stays up, even
  // past its old end, until you let go.
  const a = (hold?.take != null && S.cues[idx(hold.take)]) || cueAt(t);
  const id = a ? a.id : null;
  const lead = recLeadingTo(), heads = lead && headsUp(t, { ...lead, active: a ? idx(a.id) : -1 });
  showHeadsUp(heads?.label);
  const early = !a && heads?.early ? S.cues[lead.block] : null;
  if (id === S.activeId && (early?.id ?? null) === earlyId) return;
  earlyId = early?.id ?? null;
  rowMap.get(S.activeId)?.classList.remove('active');
  cueEls.get(S.activeId)?.classList.remove('active');
  S.activeId = id;
  rowMap.get(id)?.classList.add('active');
  cueEls.get(id)?.classList.add('active');
  renderOverlay(a || early, !!early);
  // In Record mode the block being recorded stays selected: Follow only keeps the playhead in view.
  if (a && isPlaying() && S.follow && S.mode !== 'record' && !S.loop && !edit && !drag && S.sel !== id && !leadingTo(t)) {
    select(id, { seek: false, reveal: false });
  }
}

const IND_TIPS = {
  speed: 'Playback speed. + and - change it; click or press \\ to reset to 1×',
  follow: 'Follow: keep the playhead in view and select each block as it plays (F)',
  loop: 'Loop: keep replaying the selected block. L loops until you finish editing; O leaves it on',
  returnToStart: 'Return to start is on: stopping puts the playhead back where playback began. Click for its settings',
  replay: 'Replay is on: Esc or ↵ after editing a block puts the playhead back at its start (⇧L). Click for its settings',
  extended: 'Extended AD: the video pauses while a block is read, then carries on. Click for its settings',
  lead: 'Lead-in: hearing a block again starts this long before it. Click for its settings',
  offset: 'Reaction offset: blocks marked, and reads timed, with H move back by this much, since you let go a moment late. ⇧H changes it; click for its settings',
  tts: 'Text to speech for this project: blocks are read aloud (V), and each ends where its reading does. Click to turn it off for this project, so ends can be dragged by hand. Its settings are under ⌥⇧V',
  takes: 'Takes: hear the take chosen for each block as the video plays. Click to turn it off or on',
  cues: 'Sound cues: pips count you in to each take, then a tone a second before the block’s time is up, and a low one when it is. Only you hear them, in your headphones (B)',
  qc: 'QC review: choose original readings, programme sound or an approximate TTS preview, or compare a returned review',
  zoneMark: 'Making a no-go zone: it ends at the playhead. Click or press ⌥↵ to end it there; Esc drops it',
  recNewer: 'A new version of the recording file is ready, with its pickups. Click to update. Takes carry over',
  stt: 'Speech to text is on: it types what the narrator says in each block you mark. Click for its settings, or to transcribe empty blocks (⌥⇧H)',
  sttOnline: 'Speech to text is on, with OpenRouter: the audio of each block you mark is sent there to be typed. Click for its settings, or to transcribe empty blocks (⌥⇧H)',
};
function updateInd() {
  const items = [
    ['speed', `${S.rate.toFixed(2)}×`, S.rate !== 1],
    ['follow', 'FOLLOW', S.follow],
    ['loop', 'LOOP', S.loop],
    ...(!qc() ? [['offset', `H −${Math.round(S.offset * 1000)}ms`, false]] : []),
    ...(qc() ? [['qc', S.qcSource === 'package' ? (S.review?.proposals.length ? 'QC · SAVED READINGS' : 'QC · ORIGINAL READINGS') : S.qcSource === 'preview' ? (sharedQc() ? 'QC · LIVE READINGS' : 'QC · APPROXIMATE TTS') : 'QC · PROGRAMME SOUND', true]] : []),
    // Settings show only while they're on, and open their section of Settings.
    ...(extHold ? [['extended', 'EXTENDED · READING', true]] : S.extendedAll && writing() ? [['extended', 'EXTENDED', true]] : []),
    ...(S.replay ? [['replay', 'REPLAY', true]] : []),
    ...(zoneMark ? [['zoneMark', `NO-GO FROM ${tc(zoneMark.t0)}`, true]] : []),
    ...(S.lead && S.mode !== 'record' ? [['lead', `LEAD ${S.lead} s`, true]] : []),
    ...(returning() ? [['returnToStart', 'RETURN', true]] : []),
    ...(S.mode === 'transcribe' && stt.on && canFill() ? [stt.source === 'online' ? ['sttOnline', 'STT ONLINE', true] : ['stt', 'STT', true]] : []),
    ...(S.mode === 'record' ? [['takes', 'TAKES', !!recorder?.hearing], ['cues', 'CUES', !!recorder?.cues]] : []),
    ...(S.mode === 'record' && recNewer ? [['recNewer', 'NEW VERSION', true]] : []),
    // On in this browser: a toggle for this project, like FOLLOW. Settings turn it on or off
    // for the browser.
    ...(writing() && tts.on ? [['tts', S.ttsOff ? 'TTS OFF' : tts.base !== 1 ? `TTS ${Math.round(tts.base * 100)}%` : 'TTS', !S.ttsOff]] : []),
  ];
  ind.textContent = '';
  showMix();
  duckAudio(); // the mix only applies in Write mode with text to speech on
  for (const [key, label, on] of items) {
    const s = document.createElement('button');
    s.textContent = label;
    s.dataset.key = key;
    const tip = key === 'follow' && S.mode === 'record' ? 'Follow: keep the playhead in view as it plays (F). The selected block stays selected' : IND_TIPS[key];
    s.dataset.tip = pcKeys(tip);
    s.setAttribute('aria-label', speakable(tip, IS_MAC));
    if (['follow', 'loop', 'takes', 'cues', 'tts'].includes(key)) s.setAttribute('aria-pressed', String(!!on));
    else if (key !== 'speed') s.classList.add('setlabel');
    s.className = (on ? 'on ' : '') + (key === 'speed' || key === 'follow' ? '' : 'tip-end');
    ind.append(s);
  }
  const p = isPlaying();
  ctrls.classList.toggle('playing', p);
  const playBtn = ctrls.querySelector('[data-ctl="play"]');
  playBtn.setAttribute('aria-label', speakable(playLabel(playBtn.getAttribute('aria-label'), p), IS_MAC));
  for (const [ctl, on] of [['playBlock', p && S.playUntil != null], ['loop', S.loop]]) {
    const b = ctrls.querySelector(`[data-ctl="${ctl}"]`);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
  showVideoText();
}

// The text over the video, on or off in this browser, from the button after Loop.
function showVideoText() {
  overlay.hidden = !S.videoText;
  const b = ctrls.querySelector('[data-ctl="videoText"]');
  b.classList.toggle('on', S.videoText);
  b.setAttribute('aria-pressed', String(S.videoText));
}
function toggleVideoText() {
  S.videoText = !S.videoText;
  try { localStorage.setItem('scribecue.videoText', S.videoText ? '1' : '0'); } catch { /* ignore */ }
  showVideoText();
  toast(`Text over the video ${S.videoText ? 'on' : 'off'}`);
}

// Player controls under the video: each button does what its key does.
const ctrls = $('ctrls');
const CTL = {
  prevBlock: () => playheadBlock(-1),
  back3: () => seekBy(-3),
  backFrame: () => seekBy(-frame()),
  play: () => (recorder?.active ? recorder.finish() : togglePlay()),
  fwdFrame: () => seekBy(frame()),
  fwd3: () => seekBy(3),
  nextBlock: () => playheadBlock(1),
  playBlock: () => playCue(),
  loop: () => loopBlock(),
  videoText: () => toggleVideoText(),
};
// Don't take focus, so Space and the other keys keep working on the timeline.
ctrls.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
ctrls.addEventListener('click', (e) => CTL[e.target.closest('button')?.dataset.ctl]?.());
// After the clock: the total length, or, clicked, the time remaining. Remembered.
function showDur(t = now()) {
  const d = S.hasVideo ? duration() : NaN, remaining = S.remaining && d > 0;
  durEl.textContent = !(d > 0) ? '--:--:--:--'
    : remaining ? `−${tc(Math.max(0, d - t))}` : tc(d);
  durEl.dataset.tip = remaining ? 'Time remaining. Click to show the total length instead'
    : 'Total length. Click to show the time remaining instead';
  durEl.setAttribute('aria-label', remaining ? 'Time remaining. Show the total length instead' : 'Total length. Show the time remaining instead');
}
durEl.addEventListener('mousedown', (e) => e.preventDefault()); // keys stay on the timeline
durEl.addEventListener('click', () => {
  S.remaining = !S.remaining;
  try { localStorage.setItem('scribecue.remaining', S.remaining ? '1' : '0'); } catch { /* ignore */ }
  showDur();
});
// Swap sides: the video on the left and the editor on the right, or back. Remembered.
function setSwapped(on) {
  document.body.classList.toggle('swapped', on);
  for (const b of document.querySelectorAll('#videoSide button')) b.setAttribute('aria-pressed', String((b.dataset.value === 'left') === on));
  tlDirty = true;
}
setSwapped((() => { try { return localStorage.getItem('scribecue.swapped') === '1'; } catch { return false; } })());
// Settings, Appearance: Video side.
function swapSides(on = !document.body.classList.contains('swapped')) {
  setSwapped(on);
  try { localStorage.setItem('scribecue.swapped', on ? '1' : '0'); } catch { /* ignore */ }
}
// The bar between the list and the video: drag it to resize them, or to an edge to hide the
// list. Double-click or Enter brings back the usual width. Remembered.
const splitter = $('splitter');
let listShare = readShare((() => { try { return localStorage.getItem('scribecue.listWidth'); } catch { return null; } })());
const mainEl = document.querySelector('main');
function setListShare(share, keep = true) {
  listShare = share;
  const hidden = share === 0;
  if (share === null) mainEl.style.removeProperty('--listw');
  else mainEl.style.setProperty('--listw', hidden ? '0px' : `max(${LIST_MIN}px, min(${(share * 100).toFixed(2)}%, calc(100% - ${VIDEO_MIN}px - var(--rail))))`);
  if (hidden && $('listWrap').contains(document.activeElement)) document.activeElement.blur();
  document.body.classList.toggle('listhidden', hidden);
  const total = mainEl.clientWidth;
  splitter.setAttribute('aria-valuenow', String(Math.round(total ? widthOf(share, total) / total * 100 : 0)));
  splitter.setAttribute('aria-valuetext', hidden ? 'List hidden' : share === null ? 'Usual width' : `List ${Math.round(share * 100)}% wide`);
  tlDirty = true;
  if (keep) try { localStorage.setItem('scribecue.listWidth', share === null ? '' : String(share)); } catch { /* ignore */ }
}
// Typing in a block or the search brings a hidden list back first.
function showList() { if (listShare === 0) setListShare(null); }
splitter.setAttribute('aria-valuemin', '0');
splitter.setAttribute('aria-valuemax', '100');
setListShare(listShare, false);
// Where the list's outer edge is, and which way is wider.
function listEdge() {
  const r = mainEl.getBoundingClientRect();
  const swapped = document.body.classList.contains('swapped');
  const rail = $('rail').offsetWidth; // the side panels' icons, at the right edge
  return { total: r.width, width: (x) => swapped ? r.right - rail - x : x - r.left };
}
splitter.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  splitter.setPointerCapture(e.pointerId);
  splitter.classList.add('drag');
  document.body.classList.add('splitting');
  const { total, width } = listEdge();
  let frame = 0;
  let x = e.clientX;
  const move = (ev) => {
    x = ev.clientX;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; setListShare(shareFor(width(x), total), false); });
  };
  const end = () => {
    cancelAnimationFrame(frame);
    splitter.removeEventListener('pointermove', move);
    splitter.removeEventListener('pointerup', end);
    splitter.removeEventListener('pointercancel', end);
    splitter.classList.remove('drag');
    document.body.classList.remove('splitting');
    setListShare(shareFor(width(x), total));
  };
  splitter.addEventListener('pointermove', move);
  splitter.addEventListener('pointerup', end);
  splitter.addEventListener('pointercancel', end);
});
splitter.addEventListener('dblclick', () => { setListShare(null); toast('List back to its usual width'); });
splitter.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const swapped = document.body.classList.contains('swapped');
  const total = mainEl.clientWidth;
  let share;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') share = stepShare(listShare, (e.key === 'ArrowRight') !== swapped ? 1 : -1, total);
  else if (e.key === 'Enter' || e.key === ' ') share = null;
  else if (e.key === 'Home' || e.key === 'End') share = (e.key === 'Home') !== swapped ? 0 : shareFor(total, total);
  else return;
  e.preventDefault();
  e.stopPropagation();
  setListShare(share);
});
// The bar above the timeline: drag it to make the timeline taller or shorter. Double-click
// or Enter brings back the usual height, which shrinks in a short window. Remembered, with
// Record mode's apart, since its timeline has the takes too.
function tlKey() { return S.mode === 'record' ? 'scribecue.recordTimelineHeight' : 'scribecue.timelineHeight'; }
function storedTl() { try { return readHeight(localStorage.getItem(tlKey())); } catch { return null; } }
function setTlHeight(px, keep = true) {
  const bar = $('tlSplit'), rec = S.mode === 'record', h = heightOf(px, innerHeight, rec);
  document.body.style.setProperty('--tlh', `${h}px`);
  bar.setAttribute('aria-valuemin', String(leastHeight(rec)));
  bar.setAttribute('aria-valuemax', String(mostHeight(innerHeight, rec)));
  bar.setAttribute('aria-valuenow', String(h));
  bar.setAttribute('aria-valuetext', px === null ? 'Usual height' : `Timeline ${h} pixels tall`);
  tlDirty = true;
  if (keep) try { localStorage.setItem(tlKey(), px === null ? '' : String(px)); } catch { /* ignore */ }
}
// After the window changes size or the mode changes.
function fitTimeline() { setTlHeight(storedTl(), false); }
fitTimeline();
addEventListener('resize', fitTimeline);
// A window smaller than Scribecue is made for: say so once, after the size settles, and how
// to make room. Zooming out works where the window can't get bigger, as in split screen.
{
  const tooSmallNow = sizeWatcher();
  let wait = 0;
  const check = () => {
    if (tooSmallNow(innerWidth, innerHeight)) toast(`This window is smaller than Scribecue is made for (${MIN_W} × ${MIN_H}). Make it bigger, or zoom out with ${IS_MAC ? '⌘' : 'Ctrl+'}−`);
  };
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(check, 600); });
  // At start, after the other messages there have gone, so it isn't replaced (up to 30 s).
  let tries = 0;
  const atStart = () => { if (!toastEl.classList.contains('fade') && ++tries < 30) setTimeout(atStart, 1000); else check(); };
  setTimeout(atStart, 2500);
}
{
  const bar = $('tlSplit');
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    bar.classList.add('drag');
    document.body.classList.add('tlsizing');
    const bottom = $('tl').getBoundingClientRect().bottom, rec = S.mode === 'record';
    let y = e.clientY, frame = 0;
    const move = (ev) => {
      y = ev.clientY;
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; setTlHeight(heightFor(bottom - y, innerHeight, rec), false); });
    };
    const end = () => {
      cancelAnimationFrame(frame);
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', end);
      bar.removeEventListener('pointercancel', end);
      bar.classList.remove('drag');
      document.body.classList.remove('tlsizing');
      setTlHeight(heightFor(bottom - y, innerHeight, rec));
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  });
  bar.addEventListener('dblclick', () => { setTlHeight(null); toast('Timeline back to its usual height'); });
  bar.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const rec = S.mode === 'record';
    let px;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') px = stepHeight(storedTl(), e.key === 'ArrowUp' ? 1 : -1, innerHeight, rec);
    else if (e.key === 'Enter' || e.key === ' ') px = null;
    else if (e.key === 'Home') px = mostHeight(innerHeight, rec);
    else if (e.key === 'End') px = leastHeight(rec);
    else return;
    e.preventDefault();
    e.stopPropagation();
    setTlHeight(px);
  });
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  // older path for browsers that refuse the async clipboard API
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* ignore */ }
  ta.remove();
  return ok;
}
clockEl.addEventListener('click', async (e) => {
  e.currentTarget.blur(); // so Space still plays
  const code = tc(now());
  const ok = await copyText(code);
  toast(ok ? `Copied ${code}` : 'Couldn’t copy: the browser blocked clipboard access');
});
ind.addEventListener('click', (e) => {
  e.target.blur?.(); // so Space still plays
  const k = e.target.dataset.key;
  if (k === 'speed') setRate(1);
  // The settings' labels open their section of Settings.
  else if (k === 'zoneMark') { if (zoneMark) endZoneMark(); }
  else if (k === 'offset' || k === 'stt' || k === 'sttOnline') showMarking();
  else if (k === 'tts') toggleProjectTts();
  else if (k === 'qc') openQcPlayback();
  else if (k === 'extended') { if (qc()) openQcPlayback(); else openTts(); }
  else if (k === 'replay' || k === 'lead' || k === 'returnToStart') showEditing();
  else if (k === 'takes') {
    recorder.setHearing(!recorder.hearing);
    updateInd();
    toast(recorder.hearing ? 'Takes on: the chosen takes play with the video' : 'Takes off');
  }
  else if (k === 'cues') toggleCues();
  else if (k === 'recNewer') updateRecording();
  else if (k) toggleFlag(k);
});

// Sound cues in Record mode: pips to count in to each take and mark the end of its time.
function toggleCues() {
  recorder.setCues(!recorder.cues);
  updateInd();
  toast(recorder.cues ? 'Sound cues on: pips count you in, then a tone a second before the block’s time is up, and a low one when it is' : 'Sound cues off');
}

function toggleFlag(k) {
  S[k] = !S[k];
  if (k === 'loop') S.loopOnce = false;
  updateInd();
  toast(`${k[0].toUpperCase() + k.slice(1)} ${S[k] ? 'on' : 'off'}`);
}

// L: loop the block under the playhead (or the selected one) until the editor closes.
function loopBlock() {
  if (S.loop) { stopLoop(); return; }
  const c = leadingTo() || cueAt(now()) || selCue();
  if (!c) return toast('No text block here — move the playhead into one or select one');
  const inside = now() >= c.start && now() < c.end, leading = c === leadingTo();
  select(c.id, { seek: false });
  if (!inside && !leading) { S.playUntil = null; leadBefore(c, seek); }
  S.loop = true;
  S.loopOnce = true;
  if (!isPlaying()) play();
  updateInd();
  toast(`Looping #${selIdx() + 1} — ↵ to type, Esc when done`);
}
function stopLoop() {
  S.loop = S.loopOnce = false;
  updateInd();
  toast('Loop off');
}

// ---------------------------------------------------------------- text to speech

// V: read the block under the playhead (or the selected one) from its start, with the
// video playing alongside, and end the block where the reading does. Playback stops there.
// ⇧V does the same to measure it: from the block's start, without the lead-in.
function speakBlock(fit) {
  if (qc()) { const c = selCue() || cueAt(now()); if (!c) return; if (fit) return; if (isExt(c) && S.qcSource !== 'video') return playCue(); leadBefore(c, seek); S.playUntil = S.qcSource === 'preview' || (S.qcSource === 'package' && liveRead(c)) ? null : c.end; play(); if (leadTo != null) leadRead = () => qcRead(c, true); else qcRead(c, true); return; }
  const guide = S.mode === 'record'; // a guide reading of the line, before taking it
  if (!writing() && !guide) return modeOnly('Text to speech', 'write');
  if (!ttsHere() && !guide) { openTts(); return toast('Turn on text to speech to hear blocks read aloud'); }
  const c = leadingTo() || cueAt(now()) || selCue();
  if (!c) return toast('No text block here — move the playhead into one or select one');
  if (!spoken(c.text)) return toast(onlyNotes(c.text) ? 'This block only has notes in [brackets], which aren’t read' : 'This block has no text to read yet');
  const ext = !guide && isExt(c);
  if (fit && ext) return toast(extendedTip);
  select(c.id, { seek: false });
  if (S.loop) { S.loop = S.loopOnce = false; updateInd(); }
  S.playUntil = null;
  const id = c.id;
  const reading = (after) => speak(said(c), {
    id, manual: true, speed: c.speed, voice: c.voice, gain: volGain(c),
    done: (secs) => {
      after?.();
      const cur = S.cues[idx(id)];
      if (secs == null || !cur) return;
      if (fit) { pause(); fitToSpeech(cur, secs); return; }
      // Read on purpose, so the block ends where its reading does from here on, even one still
      // at the timing it was opened with. Playing past such a block leaves it alone.
      if (!guide && !ext) {
        const first = !cur.auto;
        if (first) { pushUndo(); adapt(cur); }
        if (fitAuto(cur) || first) changed(cur.id);
      }
      if (now() >= cur.end) pause(); else S.playUntil = cur.end;
      if (guide) return;
      if (ext) return toast(`Reading takes ${secs.toFixed(1)} s, and the video pauses for it`);
      toast(runsPast(secs, cur.end - cur.start)
        ? `Reading takes ${secs.toFixed(1)} s, but the next block starts first, so the end stops there`
        : `Reading takes ${secs.toFixed(1)} s. The block now ends where the reading finishes`);
    },
  });
  const read = () => (ext ? startHold(c, reading) : reading());
  // ⇧V is measuring, so it starts straight away.
  if (fit) { setTime(c.start); read(); } else {
    leadBefore(c, setTime, read);
    if (leadTo != null) readAhead(said(c), c.speed, c.voice); // so it's ready at the block's start
  }
  play();
  toast(fit ? 'Reading the block to measure it…' : 'Reading the block…');
}

function fitToSpeech(c, secs) {
  if (qc()) return;
  const i = idx(c.id), { hi } = bounds(i);
  const end = clamp(c.start + secs, c.start + MIN_DUR, hi);
  pushUndo();
  c.end = end;
  // The end now follows the reading, not the other way round, including as the text changes.
  delete c.fit;
  c.auto = true;
  select(c.id, { seek: false });
  changed(c.id);
  toast(c.start + secs > hi + 0.001
    ? `Reading takes ${secs.toFixed(1)} s, but the next block starts first, so the end stops there`
    : `Block now ends where the reading finishes (${secs.toFixed(1)} s)`);
}

// Blocks marked auto take their end from how long the reading takes, until the end is
// set by hand. It never runs into the next block.
function fitAuto(c) {
  if (S.loadingProject || S.makingReview || !c || !ttsOn() || !spoken(c.text)) return false;
  // An extended block takes no time of the programme's, so it's as short as a block can be.
  const ext = isExt(c);
  if (!c.auto && !ext) return false;
  const i = idx(c.id);
  if (i < 0) return false;
  const { hi } = bounds(i);
  const end = clamp(c.start + (ext ? MIN_DUR : speechLength(said(c), c.speed, c.voice).secs), c.start + MIN_DUR, Math.max(hi, c.start + MIN_DUR));
  if (Math.abs(end - c.end) < 0.0005) return false;
  c.end = end;
  return true;
}
// With text to speech on, a block with text ends where its reading does, as in Frazier:
// its length changes with its text and speed, not by hand.
const following = (c) => ttsOn() && !!spoken(c.text);
function adapt(c) {
  if (!following(c)) return;
  delete c.fit;
  c.auto = true;
}
const extendedTip = 'An extended block is read while the video is paused, so it’s a short marker on the timeline';
const lockedTipFor = (c) => (isExt(c) ? extendedTip : 'With text to speech on, a block ends where its reading does. Change its speed to make it longer or shorter');
// A block's end about to be set by hand: says why it can't be, with text to speech on.
function endLocked(c) {
  if (!following(c)) return false;
  toast(lockedTipFor(c));
  return true;
}
// A block's length changed by hand: its start or end edge. With text to speech on, the end
// goes back to where the reading finishes, so a new start moves the whole block.
function resized(c, edge) {
  if (following(c)) {
    adapt(c);
    fitAuto(c);
    if (edge === 'end') toast(lockedTipFor(c));
    return;
  }
  if (edge === 'end') delete c.auto;
  else fitAuto(c);
}

// How far over its block a reading can run and still count as fitting: half a 1% step,
// on long blocks.
const fitNear = (secs) => Math.max(0.03, secs * 0.005);
// The slowest speed fitting picks: FIT_MIN, or slower than that if the block's voice won't.
const fitLow = (c) => Math.max(FIT_MIN, lowSpeed(c.voice));
// The readings fitting can choose from, at fitLow or faster, and the next speed to try.
// Only speeds the block's voice reads at, so a fitted speed is never faster than that.
const fitReadings = (c) => {
  const top = topSpeed(c.voice);
  return readingsOf(said(c), false, c.voice).filter((p) => p.speed >= fitLow(c) - 0.005 && p.speed <= top + 0.005);
};
// A speed estimated to fill target, between fitLow and the fastest the block's voice reads.
const estimateFit = (c, target) => Math.min(topSpeed(c.voice), Math.max(fitLow(c), speedToFit(speechLength(said(c), 1, c.voice).secs, 1, target)));
function nextFit(c, target, near) {
  const pts = fitReadings(c);
  const guess = speedFromReadings(pts, target, c.speed ?? 1, fixedShare(c.voice));
  const top = topSpeed(c.voice), low = fitLow(c);
  const s = nextFitSpeed(pts, target, guess == null ? null : Math.min(top, Math.max(low, guess)), near);
  return s == null ? null : Math.min(top, Math.max(low, s));
}
// Blocks marked fit read at whatever speed fills them. Uses the reading at the block's
// current speed when that's been measured, so the speed closes in on an exact fit.
// force: fit even with the resize setting off, as Fit speeds to timings does.
function fitSpeed(c) {
  if (!c?.fit || !ttsOn() || !spoken(c.text) || isExt(c)) return false;
  const at = c.speed ?? 1, target = c.end - c.start;
  let s;
  if (fitReadings(c).length) s = nextFit(c, target, fitNear(target));
  // With Piper or Google, wait for real readings rather than move the speed on an estimate.
  else if (usingAudioVoice(c.voice) && at >= FIT_MIN) { if (c.id === S.sel) schedulePrefetch(c); return false; }
  else s = estimateFit(c, target);
  if (s == null || Math.abs(s - at) < 0.005) return false;
  c.speed = s;
  if (c.id === S.sel) schedulePrefetch(c);
  return true;
}

// Speeds aren't moved here: Fit speeds to timings sets them itself, each to one it has
// read, and moving one as other blocks' readings arrive left it at a speed with no reading.
function fitAllAuto() {
  if (refit()) changed();
}
// Ends stop at the next block or no-go zone. Once one moves or goes, a reading it cut short
// has room again. Call before changed(). Says whether any end moved.
function refit() {
  let any = false;
  for (const c of S.cues) any = fitAuto(c) || any;
  return any;
}

// Update all timings: set every block's end from its reading, optionally reading each
// one silently first so every length is exact. One undo step.
const ttsAll = $('ttsAll'), ttsAllStop = $('ttsAllStop'), ttsAllStatus = $('ttsAllStatus'), ttsAllBar = $('ttsAllBar');
// While a job runs, its button gives way to a progress bar.
function busy(btn, bar, on) {
  btn.hidden = on;
  bar.hidden = !on;
  bar.value = 0;
}
let measuring = false;
// Update all timings and Fit speeds to timings run in the background, one at a time, so
// work can carry on while they do. Their progress shows in a slice under the header, with Stop,
// wherever they were started, and in the text to speech settings too.
const jobBox = $('jobBox'), jobBar = $('jobBar'), jobText = $('jobText');
let jobActive = false;
let exporting = false; // the job is an export with sound: see asExport
let wholeRun = null; // and of transcribing the whole programme
let aiRun = null; // AbortController of the AI drafting the script, while it runs
async function asJob(fn, name = 'A job') {
  if (jobActive) return toast('Another job is running. Wait for it to finish, or press Stop at the top');
  jobActive = true;
  try { return await track(diagLog, name, fn); } finally { jobActive = false; jobBox.hidden = true; }
}
function progress(ui, frac, text) {
  ui.bar.value = jobBar.value = frac;
  ui.status.textContent = text;
  jobText.textContent = `${ui.job}: ${text.replace(/^[^:]*: /, '')}`;
  jobBox.hidden = false;
}
// Stops the job under way, if there is one, and waits for it to finish, as before the
// blocks it's working on are replaced.
async function stopJob() {
  if (!jobActive) return;
  measuring = false;
  videoRun?.abort();
  aiRun?.abort();
  heardRun?.abort();
  wholeRun?.abort();
  if (exporting) stopExports();
  stopSpeech();
  while (jobActive) await new Promise((r) => setTimeout(r, 50));
}
$('jobStop').addEventListener('click', () => {
  measuring = false;
  videoRun?.abort();
  aiRun?.abort();
  heardRun?.abort();
  wholeRun?.abort();
  stopSpeech();
  if (exporting) stopExports();
});
// Measures every block that hasn't been yet, at its current speed, showing progress in
// place of a button. Returns false if Stop was pressed. ui: { btn, bar, stop, status }.
// Shows a job's result in the panel and on screen, so it's seen even if the panel was
// closed while the job ran.
function report(el, msg) {
  el.textContent = msg;
  toast(msg);
}

async function measureAll(blocks, ui) {
  const todo = blocks.filter((c) => !speechLength(said(c), c.speed, c.voice).exact);
  if (!todo.length) return true;
  const audio = todo.every((c) => usingAudioVoice(c.voice));
  pause();
  measuring = true;
  busy(ui.btn, ui.bar, true);
  ui.stop.hidden = false;
  if (audio) {
    // Several readings at once where the web version can (see LANES).
    let next = 0, done = 0;
    progress(ui, 0, `Making readings: 0 of ${todo.length}`);
    await Promise.all(Array.from({ length: LANES }, async () => {
      while (measuring && next < todo.length) {
        const c = todo[next++];
        await measure(said(c), c.speed, { bulk: true, voice: c.voice });
        ++done;
        progress(ui, done / todo.length, `Making readings: ${done} of ${todo.length}`);
      }
    }));
  } else {
    for (let k = 0; k < todo.length && measuring; k++) {
      progress(ui, k / todo.length, `Reading block ${k + 1} of ${todo.length} silently`);
      await measure(said(todo[k]), todo[k].speed, { voice: todo[k].voice });
    }
  }
  ui.bar.value = 1;
  const done = measuring;
  measuring = false;
  busy(ui.btn, ui.bar, false);
  ui.stop.hidden = true;
  return done;
}

// ask: false when the choice was already made, as when opening a script.
// opened: the message from opening a script that reads with its own voices. Its timings are
// good ones, so a block that can't be read now keeps its own rather than getting an estimate.
async function updateAllTimings(ask = true, opened = '') {
  const lead = opened && `${opened}. `;
  if (qc()) return toast('The script and timings are fixed in QC mode');
  const blocks = S.cues.filter((c) => spoken(c.text));
  if (!blocks.length) return (ttsAllStatus.textContent = 'There are no blocks with text yet.');
  // Piper and Google make exact lengths quickly, so it always measures. Browser voices only do
  // when asked, since they have to read each block in real time.
  const audio = blocks.every((c) => usingAudioVoice(c.voice));
  if (audio || $('ttsAllExact').checked) {
    if (!(await measureAll(blocks, { btn: ttsAll, bar: ttsAllBar, stop: ttsAllStop, status: ttsAllStatus, job: 'Updating timings' }))) {
      return report(ttsAllStatus, `${lead}Update all timings stopped. No timings were changed.`);
    }
  }
  if (qc()) return;
  const n = blocks.length;
  if (ask && !confirm(`Update the end of ${n} block${n > 1 ? 's' : ''} from the reading? This also changes blocks marked with H or opened from a file. You can undo it.`)) {
    return (ttsAllStatus.textContent = '');
  }
  pushUndo();
  let moved = 0, short = 0, estimated = 0, unread = 0;
  for (let i = 0; i < S.cues.length; i++) {
    const c = S.cues[i], next = S.cues[i + 1];
    if (!spoken(c.text) || isExt(c)) continue;
    const { secs, exact } = speechLength(said(c), c.speed, c.voice);
    if (opened && !exact) { unread++; continue; }
    const hi = next ? Math.max(next.start, c.start + MIN_DUR) : Math.max(duration(), c.start + secs);
    const end = clamp(c.start + secs, c.start + MIN_DUR, hi);
    if (c.start + secs > hi + 0.0005) short++;
    if (!exact) estimated++;
    // From now on the end follows the reading, as the text changes, as in a new block.
    delete c.fit;
    c.auto = true;
    if (Math.abs(end - c.end) > 0.0005) { c.end = end; moved++; }
  }
  changed();
  const msg = `${lead}${opened ? 'Timed to its readings: updated' : 'Updated'} ${moved} of ${n} block${n > 1 ? 's' : ''}.` +
    (unread ? ` ${unread === 1 ? '1 block' : `${unread} blocks`} couldn’t be read, and kept the script’s timing.` : '') +
    (short ? ` ${short === 1 ? "1 block doesn't" : `${short} blocks don't`} fit before the next one (red in the list).` : '') +
    (estimated && !audio ? ` ${estimated === n ? 'All' : estimated} used estimated lengths: tick the box above for exact ones.` : '');
  report(ttsAllStatus, msg);
}
ttsAll.addEventListener('click', () => asJob(() => updateAllTimings(), 'Update all timings'));

// Make all readings: every block's reading, made now and kept, so each plays straight away.
const ttsMakeAll = $('ttsMakeAll'), ttsMakeStatus = $('ttsMakeStatus');
async function makeAllReadings() {
  const blocks = S.cues.filter((c) => spoken(c.text));
  if (!blocks.length) return (ttsMakeStatus.textContent = 'There are no blocks with text yet.');
  const todo = blocks.filter((c) => !speechLength(said(c), c.speed, c.voice).exact).length;
  if (!todo) return report(ttsMakeStatus, `All ${blocks.length} readings are made already.`);
  if (!(await measureAll(blocks, { btn: ttsMakeAll, bar: $('ttsMakeBar'), stop: $('ttsMakeStop'), status: ttsMakeStatus, job: 'Making readings' }))) {
    return report(ttsMakeStatus, 'Make all readings stopped. The readings made so far are kept.');
  }
  const failed = blocks.filter((c) => !speechLength(said(c), c.speed, c.voice).exact).length;
  report(ttsMakeStatus, failed ? `Made ${todo - failed} of ${todo} readings. ${failed} couldn’t be made: try again in a moment.`
    : `Made ${todo} reading${todo > 1 ? 's' : ''}. All ${blocks.length} are ready.`);
}
ttsMakeAll.addEventListener('click', () => asJob(() => makeAllReadings(), 'Make all readings'));
$('ttsMakeStop').addEventListener('click', () => { measuring = false; stopSpeech(); });

// Fits Piper or Google readings to their blocks one block at a time, so the progress runs once from
// the first block to the last. Each block is read at a speed guessed from its estimate,
// then at better guesses from the readings so far, until the reading is as close to the
// block as the speed's 1% steps allow. Returns false if Stop was pressed.
async function fitEach(blocks, ui) {
  pause();
  measuring = true;
  busy(ui.btn, ui.bar, true);
  ui.stop.hidden = false;
  let next = 0, done = 0;
  progress(ui, 0, `Fitting blocks: 0 of ${blocks.length} done`);
  // Several blocks at once where the web version can run several readings (see LANES).
  await Promise.all(Array.from({ length: LANES }, async () => {
    while (measuring && next < blocks.length) {
      await fitBlock(blocks[next++]);
      ++done;
      progress(ui, done / blocks.length, `Fitting blocks: ${done} of ${blocks.length} done`);
    }
  }));
  ui.bar.value = 1;
  const finished = measuring;
  measuring = false;
  busy(ui.btn, ui.bar, false);
  ui.stop.hidden = true;
  return finished;
}
async function fitBlock(c) {
  const target = c.end - c.start;
  const near = fitNear(target);
  const tried = new Set();
  for (let attempt = 0; attempt < 8 && measuring; attempt++) {
    const s = fitReadings(c).length ? nextFit(c, target, near)
      : estimateFit(c, target);
    if (s != null) c.speed = s;
    const at = c.speed ?? 1;
    if (tried.has(at)) break; // back to a speed already read: it's as close as it gets
    tried.add(at);
    const secs = await measure(said(c), at, { bulk: true, voice: c.voice });
    if (secs == null || Math.abs(secs - target) <= near) break;
    // As slow as it goes and still short, or as fast as it goes and still long.
    if ((at <= fitLow(c) + 1e-9 && secs < target) || (at >= topSpeed(c.voice) - 1e-9 && secs > target)) break;
  }
  // The best of the speeds read, rather than the last one tried.
  const best = measuring ? bestFit(fitReadings(c), target, near) : null;
  if (best != null) c.speed = best;
}

// Fit speeds to timings, the other way round: every block keeps its timing, and its
// reading speed changes so the reading fills it, as when a block is resized. Speeds
// picked by hand are left alone. One undo step.
const ttsFitAll = $('ttsFitAll'), ttsFitStop = $('ttsFitStop'), ttsFitStatus = $('ttsFitStatus'), ttsFitBar = $('ttsFitBar');
async function fitAllSpeeds(ask = true) {
  if (qc()) return toast('The script and timings are fixed in QC mode');
  const blocks = S.cues.filter((c) => spoken(c.text) && !c.pinned && !isExt(c));
  const kept = S.cues.filter((c) => spoken(c.text) && c.pinned).length;
  if (!blocks.length) {
    return (ttsFitStatus.textContent = kept ? 'Every block with text has a speed you picked, so there’s nothing to fit.' : 'There are no blocks with text yet.');
  }
  const n = blocks.length;
  if (ask && !confirm(`Change the reading speed of ${n} block${n > 1 ? 's' : ''} so each reading fills its block? Their timings stay as they are${kept ? `, and ${kept === 1 ? '1 block with a speed you picked keeps it' : `${kept} blocks with a speed you picked keep theirs`}` : ''}. You can undo it.`)) return;
  pushUndo();
  // Marked fit, the speeds follow each block's length from here on, including as
  // readings are measured below.
  for (const c of blocks) { delete c.auto; c.fit = true; }
  const fits = () => { let any = false; for (const c of blocks) any = fitSpeed(c) || any; if (any) changed(); };
  fits();
  const audio = blocks.every((c) => usingAudioVoice(c.voice));
  const ui = { btn: ttsFitAll, bar: ttsFitBar, stop: ttsFitStop, status: ttsFitStatus, job: 'Fitting speeds' };
  let stopped = false;
  // Piper and Google read quickly, so each block is read, its speed moved, and read again until the
  // reading fills it. Browser voices read in real time, so they measure once, and only
  // when asked to.
  if (audio) stopped = !(await fitEach(blocks, ui));
  else if ($('ttsAllExact').checked) { stopped = !(await measureAll(blocks, ui)); fits(); }
  if (qc()) return;
  // Stopped before the voice reached some blocks: leave those exactly as they were, rather
  // than marked to change speed later when they're next selected or edited.
  let left = 0;
  if (stopped && audio) {
    for (const c of blocks) {
      if (!readingsOf(said(c), false, c.voice).length) { delete c.fit; left++; }
    }
  }
  const fitted = n - left;
  // Doesn't fit: a reading that runs over its block even at the fastest speed, or a
  // measured one that does. Shorter is fine: the rest of the block is silence.
  const off = blocks.filter((c) => {
    if (!c.fit) return false;
    const m = speechLength(said(c), c.speed, c.voice);
    return (m.exact || (c.speed ?? 1) >= topSpeed(c.voice) - 1e-9) && runsPast(m.secs, c.end - c.start);
  }).length;
  const estimated = blocks.filter((c) => !speechLength(said(c), c.speed, c.voice).exact).length;
  // Done: the blocks keep their timing and new speeds. Edited later, a block's end follows
  // its reading at that speed, like any other.
  if (qc()) return;
  for (const c of blocks) delete c.fit;
  changed();
  const msg = (stopped
    ? `Fit speeds to timings stopped. Fitted ${fitted} of ${n} block${n > 1 ? 's' : ''}${left ? `; ${left === 1 ? '1 was' : `${left} were`} left as ${left === 1 ? 'it was' : 'they were'}` : ''}.`
    : `Fitted the speed of ${n} block${n > 1 ? 's' : ''} to ${n > 1 ? 'their' : 'its'} timing.`) +
    (off ? ` ${off === 1 ? '1 block' : `${off} blocks`} ${off === 1 ? 'is' : 'are'} too long to fit, even at the fastest speed ${off === 1 ? 'its voice reads' : 'their voices read'}.` : '') +
    (kept ? ` ${kept} kept the speed you picked.` : '') +
    (stopped && !audio ? ' Some speeds are from estimates.' : !stopped && estimated && !audio ? ' Speeds are from estimates: tick "Read each block silently first" for exact ones.' : '');
  report(ttsFitStatus, msg);
}
ttsFitAll.addEventListener('click', () => asJob(() => fitAllSpeeds(), 'Fit all speeds'));

// Opening a script in Write mode with text to speech on: ask what to do with its
// timings, or do what was chosen before. It runs in the background, with its progress
// and Stop under the header, so the script can be worked on meanwhile.
const importDlg = $('importDlg');
function runImportChoice(choice) {
  if (choice === 'off') return projectTtsOff();
  if (choice !== 'fit' && choice !== 'ends') return;
  asJob(() => (choice === 'fit' ? fitAllSpeeds(false) : updateAllTimings(false)), choice === 'fit' ? 'Fit all speeds' : 'Update all timings');
}
// ownVoices, the toast from loading it: the script reads with its own voices, all here, so
// they're what its blocks are timed to, without asking.
// missed: what the file had that couldn't be read, as the window covers the toast saying so.
function afterImport(name, ownVoices = '', missed = '') {
  if (!ttsOn() || !S.cues.some((c) => spoken(c.text))) return;
  if (tts.onImport !== 'ask') return runImportChoice(tts.onImport);
  if (ownVoices) return asJob(() => updateAllTimings(false, ownVoices), 'Update all timings');
  const n = S.cues.length;
  $('impWhat').textContent = `${name} has ${n} block${n > 1 ? 's' : ''} with timings of ${n > 1 ? 'their' : 'its'} own.${missed ? ` ${missed}.` : ''}`;
  $('impAlways').checked = false;
  showCloudCost();
  importDlg.showModal();
  importDlg.querySelector('.wzchoice').focus();
}
// Leave the script's timings, and turn text to speech off for this project only, so block
// ends can be dragged by hand. Other projects keep it. TTS under the video turns it on again.
function projectTtsOff() {
  stopSpeech();
  setTtsOff(true);
  changed();
  toast('Text to speech is off for this project, so block ends can be dragged by hand. Click TTS OFF under the video to turn it on again');
}
// TTS under the video: text to speech off or on for this project. Blocks keep their
// timings either way, until they're next edited.
function toggleProjectTts() {
  if (S.ttsOff) {
    setTtsOff(false);
    changed();
    return toast('Text to speech on for this project');
  }
  projectTtsOff();
}
for (const b of importDlg.querySelectorAll('.wzchoice')) {
  b.addEventListener('click', () => {
    const choice = b.dataset.choice;
    if ($('impAlways').checked) setTtsOption('onImport', choice);
    importDlg.close();
    runImportChoice(choice);
  });
}
importDlg.addEventListener('click', (e) => { if (e.target === importDlg) importDlg.close(); });
document.addEventListener('keydown', (e) => { if (importDlg.open) e.stopPropagation(); }, true);

// The voice, speed or base speed changed in Settings: every reading takes a different
// time now, so ask whether the ends should follow, or do what was chosen before.
const changeDlg = $('changeDlg');
let changedFrom = null; // { what, was }: the voice or base speed before, to go back to
function readingChanged(what, was) {
  const n = S.cues.filter((c) => spoken(c.text)).length;
  if (!writing() || !ttsOn() || !n || tts.onChange === 'leave') return;
  if (tts.onChange === 'ends') return asJob(() => updateAllTimings(false), 'Update all timings');
  const now = { voice: () => `The voice is now ${chosenVoiceName()}`,
    base: () => `The base speed is now ${Math.round(tts.base * 100)}%` }[what]();
  $('chgWhat').textContent = `${now}, so the readings of ${n === 1 ? 'the 1 block' : `all ${n} blocks`} take a different time.`;
  changedFrom = { what, was };
  $('chgBack').textContent = `Go back to ${what === 'voice' ? voiceName(was) : `${Math.round(was * 100)}%`}`;
  $('chgAlways').checked = false;
  showCloudCost();
  changeDlg.showModal();
  changeDlg.querySelector('.wzchoice').focus();
}
for (const b of changeDlg.querySelectorAll('.wzchoice')) {
  b.addEventListener('click', () => {
    const choice = b.dataset.choice;
    changeDlg.close();
    if (choice === 'back') return setTtsOption(changedFrom.what, changedFrom.was);
    if ($('chgAlways').checked) setTtsOption('onChange', choice);
    if (choice === 'ends') asJob(() => updateAllTimings(false), 'Update all timings');
  });
}
changeDlg.addEventListener('click', (e) => { if (e.target === changeDlg) changeDlg.close(); });
document.addEventListener('keydown', (e) => { if (changeDlg.open) e.stopPropagation(); }, true);
ttsFitStop.addEventListener('click', () => { measuring = false; stopSpeech(); });

// Export description track: every block's Piper or Google reading in one WAV or MP3 file, each
// at its block's start, as long as the video (or the last reading, without one), and
// longer by the pauses of any extended blocks.
const ttsExport = $('ttsExport'), ttsExportStatus = $('ttsExportStatus');
const trackUi = { btn: ttsExport, bar: $('ttsExportBar'), stop: $('ttsExportStop'), status: ttsExportStatus, dlg: $('trackDlg'), job: 'Description track' };
const mixUi = { btn: $('ttsMixExport'), bar: $('ttsMixBar'), stop: $('ttsMixStop'), status: $('ttsMixStatus'), dlg: $('mixDlg'), job: 'Full mix' };
const extUi = { btn: $('ttsExtVideoExport'), bar: $('ttsExtBar'), stop: $('ttsExtStop'), status: $('ttsExtStatus'), dlg: $('extDlg'), job: 'Extended video' };
// Runs an export from its window, one at a time, with its progress there and under the
// header, so the window can be closed. fn gets show(how far, what it's doing), which throws
// once Stop is pressed.
function asExport(ui, fn) {
  if (exporting || notesRunning() || !burnStop.hidden) return (ui.status.textContent = 'Wait for the other export to finish first.');
  if (jobActive) return (ui.status.textContent = 'Another job is running. Wait for it to finish, or press Stop at the top.');
  const what = ui.job.toLowerCase(), opts = ui.dlg.querySelector('.expopts');
  const show = (f, text) => {
    if (mixStopped) throw stopped();
    ui.bar.value = jobBar.value = f;
    ui.status.textContent = text;
    jobText.textContent = `${ui.job}: ${text}`;
    jobBox.hidden = false;
  };
  return asJob(async () => {
    exporting = true;
    mixStopped = false;
    pause();
    busy(ui.btn, ui.bar, true);
    ui.stop.hidden = false;
    opts.inert = true;
    try {
      await fn(show);
    } catch (e) {
      if (ffJob) { fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); ffJob = null; }
      report(ui.status, e.stopped || mixStopped ? `Stopped the ${what}.` : `Couldn’t export the ${what}: ${e.message}`); // ffmpeg may answer first
      if (mixStopped && !ui.dlg.open) ui.status.textContent = ''; // stopped from under the header
    } finally {
      exporting = false;
      busy(ui.btn, ui.bar, false);
      ui.stop.hidden = true;
      opts.inert = false;
      ui.btn.disabled = !usingAudioVoice();
    }
  }, `Export ${what}`);
}
for (const ui of [trackUi, mixUi, extUi]) {
  ui.stop.addEventListener('click', stopExports);
  ui.dlg.querySelector('.updbtns > :last-child').addEventListener('click', () => ui.dlg.close());
  ui.dlg.querySelector('.expsettings').addEventListener('click', () => { ui.dlg.close(); openTts(); });
  // What it said is there until it's been seen, even if the window was closed while it ran.
  ui.dlg.addEventListener('close', () => {
    if (!ui.stop.hidden) return;
    ui.status.textContent = '';
    const cmds = ui.dlg.querySelector('.ffcmds');
    if (cmds) cmds.hidden = true;
  });
}
ttsExport.addEventListener('click', () => checkFirst(exportTrack));
async function exportTrack() {
  act('Export description track');
  const pausing = withPauses();
  const blocks = S.cues.filter((c) => spoken(c.text)).map((c) => ({ start: c.start, text: said(c), speed: c.speed, voice: c.voice, gain: volGain(c), extended: pausing && isExt(c) }));
  if (!blocks.length) return (ttsExportStatus.textContent = 'There are no blocks with text yet.');
  return asExport(trackUi, async (show) => {
    const as = trackFormat(tts.trackAs), name = `${baseName()} - audio description.${as.ext}`;
    // With an MP3, making the readings is the first 80% of the bar and encoding the rest.
    const part = as.kbps ? 0.8 : 1;
    const { pcm, rate, overlaps } = await renderTrack(blocks, S.hasVideo ? duration() : 0, (k, n) => show(part * k / n, `Making readings: ${k} of ${n}`));
    if (mixStopped) throw stopped();
    const blob = as.kbps ? await encodeMp3(pcm, rate, as.kbps, (f) => show(part + (1 - part) * f, `Making the MP3: ${Math.round(f * 100)}%`)) : pcmToWav(pcm, rate);
    saveBlob(blob, name);
    report(ttsExportStatus, `Saved ${name}.` + (overlaps
      ? ` ${overlaps === 1 ? '1 reading runs' : `${overlaps} readings run`} into the next block, so they overlap in the file.`
      : ''));
  });
}
// Export full mix: the programme with the readings, mixed in mix-worker.js as playback
// sounds. The readings are made first, at the level the voice gives them, as they play.
const ttsMixExport = $('ttsMixExport'), ttsMixStatus = $('ttsMixStatus');
let mixWorker = null, mixStopped = false;
const stopped = () => Object.assign(new Error('stopped'), { stopped: true });
// With ffmpeg in Docker: the mix, a WAV, goes to it with the video, if it's going in the
// video, and comes back in the format chosen. See ffmpeg/server.py.
const FF_VIDEOS = ['mp4', 'm4v', 'mov', 'mkv', 'webm'];
let ffJob = null, ffXhr = null;
async function ffCall(method, path, body) {
  const r = await fetch(`ffmpeg/${path}`, { method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  const m = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(m.error || `ffmpeg answered ${r.status}`);
  return m;
}
// PUT with XHR, which shows how much has gone.
function ffPut(path, blob, progress) {
  return new Promise((resolve, reject) => {
    const x = ffXhr = new XMLHttpRequest();
    x.open('PUT', `ffmpeg/${path}`);
    x.upload.onprogress = (e) => e.lengthComputable && progress(e.loaded / e.total);
    x.onload = () => { ffXhr = null; x.status < 300 ? resolve() : reject(new Error(JSON.parse(x.responseText || '{}').error || `ffmpeg answered ${x.status}`)); };
    x.onerror = () => { ffXhr = null; reject(new Error('couldn’t reach ffmpeg')); };
    x.onabort = () => { ffXhr = null; reject(stopped()); };
    x.send(blob);
  });
}
// Starts a job whose files have all gone, follows it to the end, and saves what it made.
// Starts a job whose files have all gone, and waits for ffmpeg to finish it.
async function ffRun(id, progress) {
  await ffCall('POST', `jobs/${id}/start`);
  for (;;) {
    const j = await ffCall('GET', `jobs/${id}`);
    if (j.state === 'failed') throw new Error(`ffmpeg: ${j.error}`);
    progress(j.done);
    if (j.state === 'done') break;
    await new Promise((ok) => setTimeout(ok, 500));
  }
}
async function ffResult(id, progress) {
  await ffRun(id, progress);
  // ffmpeg sends the file with its name, and deletes it once it has gone.
  const a = document.createElement('a');
  a.href = `ffmpeg/jobs/${id}/result`;
  a.download = '';
  a.click();
  ffJob = null;
}
// With pauses, it's a new video, which takes far longer: at is how much of the bar comes first.
async function ffmpegMix(mix, video, codec, name, show, pauses = null, at = 0.7) {
  const ext = video && video.name.split('.').pop().toLowerCase();
  const { id } = await ffCall('POST', 'jobs', { codec, video: video ? ext : null, replace: tts.mixInto === 'replace', name,
    ...(pauses ? { pauses: pauses.map((p) => [p.at, p.secs]) } : {}) });
  ffJob = id;
  const total = mix.size + (video?.size || 0);
  const gb = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`);
  const sent = at + (1 - at) * (pauses ? 0.1 : 0.5);
  const sending = (n) => show(at + (sent - at) * n / total, `Sending to ffmpeg: ${gb(n)} of ${gb(total)}`);
  await ffPut(`jobs/${id}/mix`, mix, (f) => sending(f * mix.size));
  if (video) await ffPut(`jobs/${id}/video`, video, (f) => sending(mix.size + f * video.size));
  await ffResult(id, (done) => show(sent + (1 - sent) * done, `${pauses ? 'Making the video' : video ? 'Putting it in the video' : 'Making the file'}: ${Math.round(done * 100)}%`));
  return name + '.' + (video ? ext : mixFormat(tts.mixAs).ext);
}
// Without ffmpeg: the browser puts the mix in a copy of the video, written straight to the
// file chosen (mux-worker.js). If it stops or fails, the half-made file goes.
function browserMix(mix, video, handle, progress) {
  const ext = video.name.split('.').pop().toLowerCase();
  return browserVideo('js/mux-worker.js', { video, mix, handle, ext, replace: tts.mixInto === 'replace' }, progress);
}
function browserVideo(script, job, progress) {
  const { handle } = job;
  return new Promise((resolve, reject) => {
    const w = mixWorker = new Worker(script);
    const end = (f, v) => {
      w.terminate();
      if (mixWorker === w) mixWorker = null;
      if (f === reject) removeHalfMade(handle);
      f(v);
    };
    w.onmessage = ({ data: m }) => {
      if (m.type === 'progress') progress(m.done);
      else if (m.type === 'done') end(resolve, m);
      else end(reject, new Error(m.message));
    };
    w.onerror = (e) => { e.preventDefault(); end(reject, new Error(e.message || 'the video writer didn’t load')); };
    w.stop = () => end(reject, stopped());
    w.postMessage(job);
  });
}
function runMix(job, transfer, progress) {
  return new Promise((resolve, reject) => {
    const w = mixWorker = new Worker('js/mix-worker.js');
    const end = (f, v) => { w.terminate(); if (mixWorker === w) mixWorker = null; f(v); };
    w.onmessage = ({ data: m }) => {
      if (m.type === 'progress') progress(m.done);
      else if (m.type === 'mix') end(resolve, m);
      else end(reject, Object.assign(new Error(m.message), { unsupported: m.type === 'unsupported' }));
    };
    w.onerror = (e) => { e.preventDefault(); end(reject, new Error(e.message || 'the mixer didn’t load')); };
    w.stop = () => end(reject, stopped());
    w.postMessage(job, transfer);
  });
}
// The programme decoded by the browser all at once, for files the mixer can't stream,
// such as an MP3. Only works for files that fit in memory.
async function wholeProgramme(file) {
  const buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await file.arrayBuffer());
  return { planes: Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), rate: buf.sampleRate };
}
// Streams the programme through the mixer, or decodes it here if the mixer can't read it.
async function mixProgramme(job, file, status, mixing) {
  try {
    return await runMix({ ...job, cmd: 'mix', file, track: S.track }, [], mixing);
  } catch (e) {
    if (!e.unsupported || file.size > LEGACY_LIMIT || S.track) throw e;
    status.textContent = 'Reading the programme’s audio…';
    const whole = await wholeProgramme(file);
    if (mixStopped) throw stopped();
    return runMix({ ...job, cmd: 'mixPlanes', ...whole }, [], mixing);
  }
}
// An extended block is read during its pause, so it lowers nothing: the programme comes
// back at its own level.
const mixBlocks = (pausing) => S.cues.filter((c) => spoken(c.text)).map((c) => {
  const extended = pausing && isExt(c);
  return { start: c.start, text: said(c), speed: c.speed, voice: c.voice, dip: extended ? 0 : blockDip(c), gain: volGain(c), extended };
});
const mixing = () => exporting || notesRunning();
ttsMixExport.addEventListener('click', () => checkFirst(exportMix));
async function exportMix() {
  act('Export full mix');
  const file = S.videoFile;
  if (!file) return (ttsMixStatus.textContent = 'Open the programme’s video or audio first.');
  const pausing = withPauses();
  const blocks = mixBlocks(pausing);
  if (!blocks.length) return (ttsMixStatus.textContent = 'There are no blocks with text yet.');
  return asExport(mixUi, async (show) => {
    // ffmpeg's choices only count while it's running, as the settings show them.
    if (!HOSTED && (mixFormat(tts.mixAs).ffmpeg || tts.mixInto)) await checkFfmpeg();
    const as = mixFormat(tts.ffmpeg || !mixFormat(tts.mixAs).ffmpeg ? tts.mixAs : 'wav');
    // In the video, if it's a video ffmpeg can put it in.
    const ext = file.name.split('.').pop().toLowerCase();
    const into = !pausing && tts.ffmpeg && tts.mixInto && FF_VIDEOS.includes(ext);
    if (!pausing && tts.ffmpeg && tts.mixInto && !into) return report(ttsMixStatus, `ffmpeg can put the mix in an MP4, MOV, MKV or WebM video, not a .${ext} file.`);
    const ff = !!(tts.ffmpeg && (as.ffmpeg || into));
    // Without ffmpeg, the browser puts it in the video, where it can save as it goes.
    const inBrowser = !pausing && !tts.ffmpeg && !!tts.mixInto && S.hasVideo && canMux(ext) && !!window.showSaveFilePicker;
    $('ttsMixCmds').hidden = true;
    // With ffmpeg or in the browser, mixing ends at 70%, and making the file takes the rest.
    const share = ff || inBrowser ? 0.7 : 1;
    let outFile = null, notInVideo = '';
    // Asked first, while the click still counts: the mix takes a while.
    if (inBrowser) {
      try {
        outFile = await picker('videoOut', { suggestedName: `${baseName()} - with audio description.${ext}`, types: videoOut(ext) });
      } catch (e) {
        if (e.name === 'AbortError') return (ttsMixStatus.textContent = 'Not saved.');
        throw e;
      }
    }
    // Making the readings is the first 20% of the bar, and mixing the rest. Each reading
    // goes to the mixer as it is, at the level the voice gives it, as it plays.
    const made = await makeReadings(blocks, (k, n) => show(0.2 * k / n, `Making readings: ${k} of ${n}`));
    const { starts, pauses } = extendedTimeline(made.map(({ start, w }, k) => ({ start, secs: w.secs, extended: blocks[k].extended })));
    const readings = made.map(({ w }, k) => ({ start: starts[k], samples: w.samples, rate: w.rate, dip: blocks[k].dip, gain: blocks[k].gain }));
    const levels = mixLevels(tts.mix), loud = LOUDNESS[tts.loudness] || LOUDNESS[''];
    const job = { readings, pauses, fade: tts.dipFade, video: levels.video, reading: levels.reading,
      kbps: as.kbps || 0, wavMix: ff || inBrowser, target: loud.lufs ?? null, ceiling: loud.ceiling, stems: !!tts.stems };
    // Meeting a loudness target mixes twice: measuring, then mixing.
    const progress = (f) => show(0.2 + (share - 0.2) * f, loud.lufs == null || f >= 0.5 ? `Mixing: ${Math.round(f * 100)}%` : `Measuring loudness: ${Math.round(f * 200)}%`);
    progress(0);
    const done = await mixProgramme(job, file, { set textContent(t) { show(0.2, t); } }, progress);
    const names = { mix: 'full mix', programme: 'programme (lowered)', readings: 'readings' };
    const saved = [];
    for (const { part, blob } of done.files) {
      if (part === 'mix' && ff) {
        const name = `${baseName()} - ${into ? 'with audio description' : names.mix}`;
        saved.push(await ffmpegMix(blob, into ? file : null, as.ffmpeg || 'aac', name, show));
        await new Promise((ok) => setTimeout(ok, 300));
        continue;
      }
      if (part === 'mix' && outFile) {
        try {
          await browserMix(blob, file, outFile, (f) => show(0.7 + 0.3 * f, `Putting it in the video: ${Math.round(f * 100)}%`));
          saved.push(outFile.name);
          continue;
        } catch (e) {
          if (e.stopped || mixStopped) throw e;
          // The mix is saved on its own, with the command to put it in the video.
          notInVideo = ` Couldn’t put it in the video here: ${e.message}.`;
        }
      }
      // Stems from an ffmpeg format are WAVs.
      const name = `${baseName()} - ${names[part]}.${as.ffmpeg || (part === 'mix' && outFile) ? 'wav' : as.ext}`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      saved.push(name);
      await new Promise((ok) => setTimeout(ok, 300)); // browsers can drop downloads started together
    }
    // Without ffmpeg here, the commands to put the mix in the video with ffmpeg of one's own.
    const cmds = !into && !pausing && (!outFile || notInVideo) && ffmpegCommands({ video: file.name, mix: saved[0], tracks: S.tracks.length || 1,
      out: `${baseName()} - with audio description.${ext}` });
    if (cmds && S.hasVideo) {
      $('ttsCmdAdd').textContent = cmds.add;
      $('ttsCmdReplace').textContent = cmds.replace;
      $('ttsMixCmds').hidden = false;
    }
    const lufs = (v) => (Number.isFinite(v) ? `${v.toFixed(1)} LUFS` : 'silent');
    report(ttsMixStatus, `Saved ${saved.join(', ')}. Loudness: ${lufs(done.loudness)}` + (done.was != null ? `, from ${lufs(done.was)}.` : '.') + notInVideo);
  });
}
// Export extended video: the mix, with or without the readings, goes to ffmpeg with the video
// and the pauses. Without ffmpeg, the mix and a filter file, for a command to run yourself.
const ttsExtVideoExport = $('ttsExtVideoExport'), ttsExtStatus = $('ttsExtStatus');
const saveBlob = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
ttsExtVideoExport.addEventListener('click', () => checkFirst(exportExtended));
async function exportExtended() {
  act('Export extended video');
  const file = S.videoFile;
  if (!file || !S.hasVideo) return report(ttsExtStatus, 'Open the programme’s video first.');
  const blocks = mixBlocks(true);
  if (!blocks.some((b) => b.extended)) return report(ttsExtStatus, 'No block is extended yet.');
  return asExport(extUi, async (show) => {
    $('ttsExtCmds').hidden = true;
    if (!HOSTED) await checkFfmpeg();
    const ext = file.name.split('.').pop().toLowerCase();
    if (tts.ffmpeg && !FF_VIDEOS.includes(ext)) throw new Error(`ffmpeg can make an MP4, MOV, MKV or WebM video, not a .${ext} file`);
    // With ffmpeg, the video takes the most time, so it gets most of the bar.
    const share = tts.ffmpeg ? 0.3 : 1;
    const narrate = tts.extNarration;
    const made = await makeReadings(blocks, (k, n) => show(0.2 * share * k / n, `Making readings: ${k} of ${n}`));
    const { starts, pauses } = extendedTimeline(made.map(({ start, w }, k) => ({ start, secs: w.secs, extended: blocks[k].extended })));
    const readings = narrate ? made.map(({ w }, k) => ({ start: starts[k], samples: w.samples, rate: w.rate, dip: blocks[k].dip, gain: blocks[k].gain })) : [];
    const levels = mixLevels(tts.mix), loud = LOUDNESS[tts.loudness] || LOUDNESS[''];
    // Without the narration it's the programme as it is, for mixing later.
    const job = { readings, pauses, fade: tts.dipFade, video: narrate ? levels.video : 1, reading: narrate ? levels.reading : 0,
      kbps: 0, wavMix: true, target: narrate ? loud.lufs ?? null : null, ceiling: narrate ? loud.ceiling : 0, stems: false };
    const done = await mixProgramme(job, file, { set textContent(t) { show(0.2 * share, t); } }, (f) => show(share * (0.2 + 0.8 * f), `Mixing: ${Math.round(f * 100)}%`));
    const mix = done.files[0].blob, base = baseName(), plain = narrate ? '' : ', no narration';
    if (tts.ffmpeg) {
      const name = await ffmpegMix(mix, file, 'aac', `${base} - extended${plain}`, show, pauses, share);
      return report(ttsExtStatus, `Saved ${name}.`);
    }
    // Without ffmpeg here, what ffmpeg of one's own needs.
    const names = { mix: `${base} - extended audio${plain}.wav`, filter: `${base} - pauses for ffmpeg.txt`, out: `${base} - extended${plain}.${ext}` };
    saveBlob(mix, names.mix);
    await new Promise((ok) => setTimeout(ok, 300));
    saveBlob(new Blob([holdFilter(pauses)], { type: 'text/plain' }), names.filter);
    $('ttsExtCmd').textContent = extendedCommand({ video: file.name, mix: names.mix, filter: names.filter, out: names.out });
    $('ttsExtCmds').hidden = false;
    report(ttsExtStatus, `Saved ${names.mix} and ${names.filter}.`);
  });
}
// The pause list: exact lengths where the readings can be made, and otherwise estimates.
const ttsPauseList = $('ttsPauseList'), ttsPauseStatus = $('ttsPauseStatus');
ttsPauseList.addEventListener('click', () => checkFirst(exportPauses));
async function exportPauses() {
  act('Export pause list');
  const cues = S.cues.filter((c) => isExt(c) && spoken(c.text));
  if (!cues.length) return report(ttsPauseStatus, 'No block is extended yet.');
  ttsPauseList.disabled = true;
  try {
    const blocks = cues.map((c) => ({ start: c.start, text: said(c), speed: c.speed, voice: c.voice }));
    const audio = blocks.every((b) => usingAudioVoice(b.voice));
    const secs = audio
      ? (await makeReadings(blocks, (k, n) => { ttsPauseStatus.textContent = `Making readings: ${k} of ${n}`; })).map(({ w }) => w.secs)
      : blocks.map((b) => speechLength(b.text, b.speed, b.voice).secs);
    const { starts } = extendedTimeline(blocks.map((b, k) => ({ start: b.start, secs: secs[k], extended: true })));
    const rows = cues.map((c, k) => ({ block: idx(c.id) + 1, programme: fmtTime(c.start, '.'), extended: fmtTime(starts[k], '.'), secs: secs[k], text: c.text }));
    const name = `${baseName()} - pauses.csv`;
    saveBlob(new Blob([pauseList(rows)], { type: 'text/csv;charset=utf-8' }), name);
    report(ttsPauseStatus, `Saved ${name}.` + (audio ? '' : ' Lengths are estimates: use a Piper, Kokoro, Google or Polly voice for exact ones.'));
  } catch (e) {
    report(ttsPauseStatus, `Couldn’t export the pause list: ${e.message}`);
  } finally {
    ttsPauseList.disabled = false;
  }
}
$('ttsExtCmdCopy').addEventListener('click', async () => toast(await copyText($('ttsExtCmd').textContent) ? 'Copied the command' : 'Couldn’t copy: the browser blocked clipboard access'));
for (const [btn, code] of [['ttsCmdAddCopy', 'ttsCmdAdd'], ['ttsCmdReplaceCopy', 'ttsCmdReplace']]) {
  $(btn).addEventListener('click', async () => toast(await copyText($(code).textContent) ? 'Copied the command' : 'Couldn’t copy: the browser blocked clipboard access'));
}
ttsAllStop.addEventListener('click', () => { measuring = false; stopSpeech(); });
// A job carries on when the settings close: it shows under the header.
$('ttsDlg').addEventListener('close', () => { if (!jobActive) { ttsAllStatus.textContent = ''; ttsFitStatus.textContent = ''; ttsMakeStatus.textContent = ''; } });

// A block's own speed. Setting it to normal leaves the block without one.
function setBlockSpeed(c, v) {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  pushUndo(undefined, 'speed-' + c.id);
  if (!isBlockSpeed(v) || v === 1) delete c.speed;
  else c.speed = v;
  // A speed picked by hand stays put when the block is resized. Back to default, and
  // resizing fits the speed again.
  delete c.fit;
  if (c.speed) c.pinned = true; else delete c.pinned;
  // The speed was picked, so the end follows the reading instead.
  if (!qc()) c.auto = true;
  fitAuto(c);
  changed(c.id);
  tlDirty = true;
  toast(c.speed ? `Block #${idx(c.id) + 1} reads at ${speedName(c.speed)}`
    : `Block #${idx(c.id) + 1} reads at normal speed`);
}
// A block's own voice, such as a second voice for translated dialogue. Without one, a block reads
// with the voice chosen in Settings, and follows it when that changes.
const edVoice = $('edVoice'), edVoiceWrap = $('edVoiceWrap');
const blockVoiceName = (uri) => { const n = voiceName(uri); return n === 'the voice before' ? voiceLabel(uri) : n; };
let edVoiceFor = '';
// force: refill even if nothing seems to have changed, as when the list is opened, since
// voices can arrive at any time.
function fillEdVoice(c, force = false) {
  const mainVoice = qc() ? reviewSettings().ttsVoice : chosenVoice();
  const key = `${c.id}|${c.voice || ''}|${mainVoice}`;
  if (!force && key === edVoiceFor) return;
  edVoiceFor = key;
  fillVoiceSelect(edVoice, c.voice || '');
  // Short enough for the editor's row: the voice's name, without its language.
  const main = qc() ? voiceLabel(mainVoice) : chosenVoiceName();
  edVoice.prepend(new Option(`Default (${main.replace(/\s*\(.*\)\s*$/, '') || main})`, ''));
  // A voice that isn't here, such as a Kokoro voice in the web version before it's downloaded, stays chosen and says so.
  if (c.voice && ![...edVoice.options].some((o) => o.value === c.voice)) edVoice.add(new Option(`${voiceLabel(c.voice)}: not available here`, c.voice), 1);
  edVoice.value = c.voice || '';
  edVoice.disabled = false;
}
for (const ev of ['mousedown', 'focus']) edVoice.addEventListener(ev, () => { if (selCue()) fillEdVoice(selCue(), true); });
edVoice.addEventListener('change', () => {
  const c = selCue();
  if (c) setBlockVoice(c, edVoice.value);
  edVoice.blur();
});
function setBlockVoice(c, uri) {
  if (qcLocked()) return;
  if (voiceLocked()) { toast(VOICE_LOCKED); return; }
  pushUndo(undefined, 'voice-' + c.id);
  if (uri) c.voice = uri; else delete c.voice;
  adapt(c);
  fitAuto(c);
  changed(c.id);
  tlDirty = true;
  schedulePrefetch(c);
  toast(c.voice ? `Block #${idx(c.id) + 1} reads with ${blockVoiceName(c.voice)}` : `Block #${idx(c.id) + 1} reads with the voice in Settings`);
}

// A block's own dip: further or less far than the setting, such as further under a loud
// scene, or not at all under music. It follows the setting, so changing that moves every
// block's dip with it.
const edDip = $('edDip'), edDipWrap = $('edDipWrap'), edDipCustom = $('edDipCustom');
const signed = (v) => (v > 0 ? `+${v}` : String(v).replace('-', '−'));
// Custom shows a box beside the menu, to type how many dB more (or less, with a minus).
function fillEdDip(c) {
  const opts = [['', 'Dip as set'], ['none', 'No dip'], ...DIP_BYS.map((d) => [String(d), `${Math.abs(d)} dB ${d > 0 ? 'more' : 'less'}`]), ['custom', 'Custom']];
  if (edDip.options.length !== opts.length || edDip.options[0].text !== opts[0][1]) edDip.replaceChildren(...opts.map(([v, t]) => new Option(t, v)));
  edDip.value = c.dip === 0 ? 'none' : !isDipBy(c.dipBy) ? '' : DIP_BYS.includes(c.dipBy) ? String(c.dipBy) : 'custom';
  edDipCustom.hidden = edDip.value !== 'custom';
  edDipCustom.value = isDipBy(c.dipBy) ? signed(c.dipBy) : '';
}
edDip.addEventListener('change', () => {
  const c = selCue();
  if (!c) return;
  if (edDip.value !== 'custom') {
    setBlockDip(c, edDip.value === 'none' ? { dip: 0 } : edDip.value === '' ? {} : { dipBy: +edDip.value });
    return edDip.blur();
  }
  edDipCustom.value = isDipBy(c.dipBy) ? signed(c.dipBy) : '';
  edDipCustom.hidden = false;
  edDipCustom.focus();
  edDipCustom.select();
});
// Enter, or leaving the box, sets the dip typed in; Escape, or something that isn't a dip,
// puts the menu back as it was.
function setCustomDip(keep) {
  const c = selCue();
  if (!c || edDipCustom.hidden) return;
  const v = keep ? typedDipBy(edDipCustom.value) : null;
  if (v != null && (v !== (c.dipBy || 0) || c.dip === 0)) setBlockDip(c, v ? { dipBy: v } : {});
  else fillEdDip(c);
}
edDipCustom.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  setCustomDip(e.key === 'Enter');
  edDipCustom.blur();
});
edDipCustom.addEventListener('blur', () => setCustomDip(true));
// own: { dip: 0 } for none, { dipBy } for more or less than set, or {} to follow it.
function setBlockDip(c, own) {
  if (qcLocked()) return;
  pushUndo(undefined, 'dip-' + c.id);
  delete c.dip;
  delete c.dipBy;
  Object.assign(c, blockDipOf(own));
  changed(c.id);
  const at = dipFor(c, tts.dipDb), n = `Block #${idx(c.id) + 1}`;
  toast(c.dip === 0 ? `${n}: the programme isn’t lowered`
    : c.dipBy ? `${n}: the programme is lowered ${Math.abs(c.dipBy)} dB ${c.dipBy > 0 ? 'more' : 'less'} than set, ${at} dB for now`
    : `${n}: the programme is lowered as set, ${at} dB`);
}

// A block's reading volume, as a share of the Video / TTS slider's: quieter or louder than
// the rest, moving with the slider. The box takes an exact percentage.
const edVol = $('edVol'), edVolBox = $('edVolBox'), edVolWrap = $('edVolWrap');
function fillEdVol(c) {
  const v = isVol(c.vol) ? c.vol : 100;
  if (document.activeElement !== edVol) edVol.value = v;
  if (document.activeElement !== edVolBox) edVolBox.value = v;
}
function setBlockVol(c, v, { quiet = false } = {}) {
  if (qcLocked()) return;
  if ((isVol(c.vol) ? c.vol : 100) === v) return;
  pushUndo(undefined, 'vol-' + c.id);
  if (isVol(v)) c.vol = v; else delete c.vol;
  changed(c.id);
  if (!quiet) toast(`Block #${idx(c.id) + 1}: reading at ${v}%${v === 100 ? ', as the slider' : ' of the slider’s level'}`);
}
// Dragging shows the value in the box; letting go sets it. Double-click: back to 100%.
edVol.addEventListener('input', () => { edVolBox.value = edVol.value; });
edVol.addEventListener('change', () => { const c = selCue(); if (c) setBlockVol(c, +edVol.value); });
edVol.addEventListener('pointerup', () => edVol.blur());
edVol.addEventListener('dblclick', () => { const c = selCue(); if (c) setBlockVol(c, 100); fillEdVol(c || {}); });
function setTypedVol(keep) {
  const c = selCue();
  if (!c) return;
  const v = keep ? typedVol(edVolBox.value) : null;
  if (v != null) setBlockVol(c, v);
  fillEdVol(c);
}
edVolBox.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  setTypedVol(e.key === 'Enter');
  edVolBox.blur();
});
edVolBox.addEventListener('blur', () => setTypedVol(true));

// Replace all voices: every block reads with the voice chosen in Settings again.
$('ttsReplaceVoices').addEventListener('click', () => {
  const own = S.cues.filter((c) => c.voice);
  if (!own.length || voiceLocked()) return;
  pushUndo();
  for (const c of own) { delete c.voice; fitAuto(c); }
  changed();
  tlDirty = true;
  openTts(); // shows the panel again, without the note
  toast(`${own.length === 1 ? '1 block reads' : `${own.length} blocks read`} with ${chosenVoiceName()} again. ⌘Z undoes it`);
});

// [ and ]: one speed step slower or faster for the selected block. fine: 1%, with Shift.
function stepBlockSpeed(d, fine = false) {
  if (qcLocked()) return toast('This review allows comments only');
  if (!writing() && !qc()) return modeOnly('Text to speech', 'write');
  if (!readingControls()) return toast('Turn on text to speech first (⌥⇧V)');
  const c = needSel(); if (!c) return;
  // From a custom speed, step to the next set speed in that direction.
  // Faster or slower than the block's voice reads, it stops: those speeds are greyed out in the menu.
  const top = topSpeed(c.voice), low = lowSpeed(c.voice), cur = c.speed ?? 1;
  const list = SPEEDS.map(([s]) => s).filter((s) => s <= top + 1e-9 && s >= low - 1e-9);
  let next = d > 0 ? list.find((s) => s > cur + 1e-9) : [...list].reverse().find((s) => s < cur - 1e-9);
  if (fine) {
    next = Math.min(top, Math.max(low, nudgeSpeed(cur, d)));
    if ((next - cur) * d < 1e-9) next = null;
  }
  if (next == null) return toast(d < 0 ? (low > (fine ? MIN_SPEED : SPEEDS[0][0]) ? `Already at the slowest speed this voice reads (${speedLabel(low)})` : 'Already at the slowest speed') : top < MAX_SPEED ? `Already at the fastest speed this voice reads (${speedLabel(top)})` : 'Already at the fastest speed');
  setBlockSpeed(c, next);
}
for (const [v, label] of SPEEDS) edSpeed.add(new Option(label, String(v)));
// A custom speed, typed in the box beside the menu, or set by Shift+[ ] or by fitting the block.
const edSpeedCustom = new Option('custom…', 'custom');
edSpeed.add(edSpeedCustom);
edSpeed.addEventListener('change', () => {
  const c = selCue();
  if (c && edSpeed.value === 'custom') {
    edSpeedBox.value = speedPercent(c.speed || 1);
    edSpeedBoxWrap.hidden = false;
    edSpeedBox.focus();
    edSpeedBox.select();
    return;
  }
  if (c) setBlockSpeed(c, +edSpeed.value);
  edSpeed.blur();
});
// Enter, or leaving the box, sets the speed typed in; Escape, or something that isn't a
// speed, puts the menu back as it was. Past what the voice reads, it goes as far as it can.
let speedBoxFor = null; // the block being typed for, as clicking another selects it first
edSpeedBox.addEventListener('focus', () => { speedBoxFor = selCue()?.id ?? null; });
function setTypedSpeed(keep) {
  const c = S.cues.find((x) => x.id === speedBoxFor), v = keep ? typedSpeed(edSpeedBox.value) : null;
  speedBoxFor = null;
  if (!c || v == null || speedPercent(v) === speedPercent(c.speed || 1)) return;
  const to = Math.min(topSpeed(c.voice), Math.max(lowSpeed(c.voice), v));
  setBlockSpeed(c, to);
  if (to !== v) toast(`Block #${idx(c.id) + 1} reads at ${speedLabel(to)}, the ${v > to ? 'fastest' : 'slowest'} this voice reads`);
}
edSpeedBox.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  setTypedSpeed(e.key === 'Enter');
  edSpeedBox.blur();
});
edSpeedBox.addEventListener('blur', () => { setTypedSpeed(true); updateEditor(); });

// ---------------------------------------------------------------- sounds like

// Each block can say how text to speech should pronounce words in it, as pairs of
// [written, said] in c.say. The text itself never changes (see said()).
const sayDlg = $('sayDlg'), sayRows = $('sayRows');
let sayFor = null, rows = [], sayShown = [];
// every: one of the words for every project. Only this browser's own list can be changed, so
// in QC and in someone else's shared project such a word is changed for the block instead.
const canEvery = () => !qc() && !voiceLocked();
function addSayRow(word = '', as = '', every = false) {
  const w = document.createElement('input'), s = document.createElement('input');
  const arrow = document.createElement('span'), del = document.createElement('button'), miss = document.createElement('div'), all = document.createElement('button');
  w.value = word; w.placeholder = 'As written'; w.spellcheck = false; w.setAttribute('aria-label', 'Word or phrase, as written');
  s.value = as; s.placeholder = 'Say it like'; s.spellcheck = false; s.setAttribute('aria-label', 'How to say it');
  arrow.className = 'arrow'; arrow.textContent = '→';
  del.textContent = '×'; del.setAttribute('aria-label', 'Remove this word');
  miss.className = 'missing'; miss.textContent = 'This isn’t in the block’s text, so it won’t change anything.';
  all.textContent = 'Every project'; all.className = 'every';
  all.hidden = !canEvery();
  const row = { w, s, every, was: every ? [word, as] : null, els: [w, arrow, s, all, del, miss] };
  const showAll = () => {
    all.setAttribute('aria-pressed', String(row.every));
    all.dataset.tip = row.every ? 'Said this way in every project. Click to keep it to this block' : 'Say it this way in every project, now and later';
  };
  showAll();
  all.addEventListener('click', () => { row.every = !row.every; showAll(); showSayAll(); });
  del.hidden = every && !canEvery();
  const check = () => { miss.hidden = !w.value.trim() || hasWord(sayFor?.text || '', w.value); };
  w.addEventListener('input', check);
  check();
  w.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); s.focus(); } });
  s.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sayDlg.close(); } });
  del.addEventListener('click', () => {
    row.els.forEach((el) => el.remove());
    rows = rows.filter((r) => r !== row);
    if (!rows.length) addSayRow().w.focus();
  });
  sayRows.append(...row.els);
  rows.push(row);
  return row;
}
const pairsOf = (list) => list.map((r) => [r.w.value.trim(), r.s.value.trim()]).filter(([w, s]) => w && s);
const sayPairs = () => pairsOf(rows);
const everyRow = (r) => r.every && (canEvery() || (r.w.value.trim() === r.was[0] && r.s.value.trim() === r.was[1]));
const ownPairs = () => pairsOf(rows.filter((r) => !everyRow(r)));
// The other blocks that have any of these words, for "Use them in every block".
const sayOthers = (c, pairs) => S.cues.filter((o) => o !== c && pairs.some(([w]) => hasWord(o.text, w)));
function showSayAll() {
  if (!sayFor) return;
  const n = sayOthers(sayFor, rows.filter((r) => !everyRow(r)).map((r) => [r.w.value.trim()]).filter(([w]) => w)).length;
  $('sayAllCount').textContent = n ? `(${n} other block${n === 1 ? '' : 's'})` : rows.every(everyRow) ? '' : '(no other blocks have them)';
  $('sayAll').disabled = !n;
  if (!n) $('sayAll').checked = false;
}
sayRows.addEventListener('input', showSayAll);

function openSay() {
  if (qcLocked()) return;
  if (!writing() && !qc()) return modeOnly('Sounds like', 'write');
  if (!readingControls()) { openTts(); return toast('Turn on text to speech to set how words sound'); }
  const c = needSel(); if (!c) return;
  // A word selected in the text box is the one to add.
  const picked = document.activeElement === edText || edit?.id === c.id
    ? edText.value.slice(edText.selectionStart, edText.selectionEnd).trim() : '';
  sayFor = c;
  rows = [];
  sayRows.textContent = '';
  $('sayBlock').textContent = `block #${selIdx() + 1}`;
  sayRows.classList.toggle('noevery', !canEvery());
  $('sayEveryNote').hidden = !canEvery();
  for (const [w, as] of c.say || []) addSayRow(w, as);
  const own = new Set(rows.map((r) => r.w.value.toLocaleLowerCase()));
  for (const [w, as] of everyIn(c.text, everySay())) if (!own.has(w.toLocaleLowerCase())) addSayRow(w, as, true);
  sayShown = rows.filter((r) => r.every).map((r) => r.was);
  let focus = null;
  if (picked && !picked.includes('\n') && picked.length <= 60) {
    focus = rows.find((r) => r.w.value.toLocaleLowerCase() === picked.toLocaleLowerCase())?.s || addSayRow(picked).s;
  } else if (!rows.length) focus = addSayRow().w;
  $('sayAll').checked = false;
  showSayAll();
  sayDlg.showModal();
  (focus || rows[0].s).focus();
}

// Closing keeps what's there, however the dialog is closed; Ctrl/Cmd+Z undoes it.
sayDlg.addEventListener('close', () => {
  stopSpeech();
  const c = sayFor;
  sayFor = null;
  if (!c || !S.cues.includes(c)) return;
  const pairs = ownPairs(), every = canEvery() ? cleanEvery(pairsOf(rows.filter((r) => r.every))) : [];
  const listed = canEvery() && changeEvery((list) => editEvery(list, sayShown, every));
  if (listed === null) toast('Couldn’t keep the word for every project: this browser’s storage is full or blocked');
  const others = $('sayAll').checked && pairs.length ? sayOthers(c, pairs) : [];
  const same = JSON.stringify(pairs) === JSON.stringify(c.say || []);
  // Blocks with a word of their own that's now said that way everywhere follow the list from
  // here on, so changing it there changes them too.
  const alike = ([w, s]) => every.some(([ew, es]) => ew.toLocaleLowerCase() === w.toLocaleLowerCase() && es === s);
  const follow = listed ? S.cues.filter((o) => o !== c && o.say?.some(alike)) : [];
  if (same && !others.length && !follow.length) {
    if (listed) { everyChanged(); toastEvery(every); }
    return;
  }
  pushUndo(); // one step, for this block and every other one
  if (!same) { if (pairs.length) c.say = pairs; else delete c.say; }
  for (const o of follow) { o.say = o.say.filter((p) => !alike(p)); if (!o.say.length) delete o.say; }
  for (const o of others) o.say = mergeSay(o.say, pairs.filter(([w]) => hasWord(o.text, w)));
  for (const o of new Set([...(same ? [] : [c]), ...follow, ...others])) adapt(o);
  refit();
  changed();
  if (listed) { everyWas = everyWords(); readingsChanged(); return toastEvery(every); }
  const words = pairs.length === 1 ? '1 word sounds' : `${pairs.length} words sound`;
  toast(others.length ? `${words} different when read aloud, in this block and ${others.length} other${others.length === 1 ? '' : 's'}. ⌘Z undoes it`
    : pairs.length ? `${words} different in this block when read aloud` : 'This block is read as written again');
});
function toastEvery(every) {
  const now = new Set(every.map(([w]) => w.toLocaleLowerCase())), gone = sayShown.filter(([w]) => !now.has(w.toLocaleLowerCase()));
  toast(gone.length ? `${gone.map(([w]) => `“${w}”`).join(', ')} no longer sound${gone.length === 1 ? 's' : ''} different in every project`
    : `${every.map(([w]) => `“${w}”`).join(', ')} ${every.length === 1 ? 'sounds' : 'sound'} different in every project. The list is in Settings, Text to speech`);
}
// This browser's words for every project changed, here or in another tab.
function everyChanged() {
  if (qc()) return; // QC keeps the words it opened with
  const gen = S.changeGen;
  readingsChanged();
  // The project keeps the ones it uses, so it has something to save when those change.
  const used = (list) => JSON.stringify(usedSay(list, S.cues)), was = everyWas;
  everyWas = everyWords();
  if (S.changeGen === gen && used(was) !== used(everyWas)) changed(); // unless new block ends saved it already
}
let everyWas = everyWords();
$('sayAdd').addEventListener('click', () => addSayRow().w.focus());
$('sayTry').addEventListener('click', () => {
  if (qc()) {
    if (S.qcSource !== 'preview') return toast('Choose Approximate TTS preview in QC playback to hear pronunciation changes');
    if (!sayFor) return;
    const requested = sayFor.voice || reviewSettings().ttsVoice;
    const voice = reviewVoices().some((v) => v.id === requested) ? requested : S.qcPreviewVoice;
    if (!voice) return toast('Choose a preview voice in QC playback');
    return speak(soundsLike(sayFor.text, sayPairs()), { speed: sayFor.speed, voice });
  }
  if (sayFor) speak(soundsLike(sayFor.text, sayPairs()), { speed: sayFor.speed, voice: sayFor.voice });
});
$('sayDone').addEventListener('click', () => sayDlg.close());
sayDlg.addEventListener('click', (e) => { if (e.target === sayDlg) sayDlg.close(); });
document.addEventListener('keydown', (e) => { if (sayDlg.open) e.stopPropagation(); }, true);

// Select a word in the block text and a "sounds like" button pops up under it: one click
// opens Sounds like with the word filled in, so only how it sounds is left to type.
const selSay = $('selSay');
// What's selected, if it's something Sounds like can take: one line, and not too long.
const sayable = () => {
  if (!readingControls() || document.activeElement !== edText) return '';
  const t = edText.value.slice(edText.selectionStart, edText.selectionEnd);
  return t.trim() && !t.includes('\n') && t.trim().length <= 60 ? t.trim() : '';
};
// Where a place in the text box is on screen, from a copy of it laid out the same way.
function caretXY(pos) {
  const st = getComputedStyle(edText), m = document.createElement('div');
  for (const p of ['font', 'letterSpacing', 'lineHeight', 'padding', 'border', 'boxSizing', 'whiteSpace', 'wordWrap', 'overflowWrap', 'tabSize']) m.style[p] = st[p];
  Object.assign(m.style, { position: 'fixed', visibility: 'hidden', top: '0', left: '0', width: `${edText.clientWidth}px`, whiteSpace: 'pre-wrap' });
  m.textContent = edText.value.slice(0, pos);
  const mark = document.createElement('span');
  mark.textContent = '\u200b';
  m.append(mark);
  document.body.append(m);
  const r = edText.getBoundingClientRect();
  const x = r.left + mark.offsetLeft - edText.scrollLeft, y = r.top + mark.offsetTop + mark.offsetHeight - edText.scrollTop;
  m.remove();
  return [x, y];
}
function showSelSay(x, y) {
  if (qcLocked()) return;
  const word = sayable();
  if (!word) { selSay.hidden = true; return; }
  const said = [...(selCue()?.say || []), ...everySay()].some(([w]) => w.toLocaleLowerCase() === word.toLocaleLowerCase());
  selSay.textContent = said ? 'Sounds Like ✓' : 'Sounds Like';
  selSay.dataset.tip = pcKeys(`How text to speech says “${word}”, without changing the text (⌥⇧P)`);
  selSay.setAttribute('aria-label', speakable(selSay.dataset.tip, IS_MAC));
  selSay.hidden = false;
  const w = selSay.offsetWidth;
  selSay.style.left = `${Math.max(4, Math.min(innerWidth - w - 4, x - w / 2))}px`;
  selSay.style.top = `${Math.min(innerHeight - selSay.offsetHeight - 4, y + 6)}px`;
}
// Under the pointer for a mouse selection; under the selection's end for a keyboard one.
edText.addEventListener('mouseup', (e) => setTimeout(() => showSelSay(e.clientX, e.clientY + 12)));
edText.addEventListener('keyup', (e) => {
  if (e.key === 'Escape') { selSay.hidden = true; return; }
  if (!e.shiftKey && !['Shift', 'Meta', 'Control', 'Alt'].includes(e.key) && edText.selectionStart === edText.selectionEnd) { selSay.hidden = true; return; }
  const [x, y] = caretXY(edText.selectionEnd);
  showSelSay(x, y);
});
for (const ev of ['input', 'scroll', 'blur']) edText.addEventListener(ev, () => { selSay.hidden = true; });
// Keep the text box's focus and selection, so Sounds like picks the word up.
selSay.addEventListener('mousedown', (e) => e.preventDefault());
selSay.addEventListener('click', () => { selSay.hidden = true; openSay(); });

// While playing, read each block as the playhead reaches its start. Played from partway
// through a block, or jumped into one, its reading picks up from there.
function liveSpeech(prevT, t, started) {
  readAheadAt(t);
  if (extHold) return;
  if (heard && !stillHeard(heard.start, t)) heard = null;
  const jumped = jumpedHere || started || t < prevT || t - prevT >= 2;
  jumpedHere = false;
  if (qc()) return qcSpeech(prevT, t, started, jumped);
  if (!ttsOn() || !tts.live || tts.speaking?.manual || hold) return; // not over someone reading
  const a = cueAt(t);
  const e = S.mode !== 'record' && blockToHold(S.cues, prevT, t, jumped, (c) => isExt(c) && c.id !== heard?.id && !!spoken(said(c)));
  if (e) return startHold(e, (done) => speak(said(e), { id: e.id, speed: e.speed, voice: e.voice, gain: volGain(e), done }));
  if (!a || isExt(a) || tts.speaking?.id === a.id) return;
  const gap = started || t < prevT || t - prevT >= 0.5;
  if (!gap && prevT <= a.start && t > a.start) speak(said(a), { id: a.id, speed: a.speed, voice: a.voice, gain: volGain(a) });
  else if (gap && t > a.start && t - a.start < speechLength(said(a), a.speed, a.voice).secs - 0.1) {
    speak(said(a), { id: a.id, speed: a.speed, voice: a.voice, gain: volGain(a), from: () => now() - a.start });
  }
}

// Making a reading takes a moment, a second or more with Kokoro, so the block at the
// playhead and the next ones are read ahead: while playing, and once the playhead rests
// while paused. Otherwise a reading would start late and run past its block.
const AHEAD_SECS = 15, AHEAD_BLOCKS = 2;
let aheadOf = '';
function readAheadAt(t) {
  if (!qc()) return readAheadOf(t);
  const how = qcReadsAhead(S.qcSource, { live: !!S.review?.live, shared: sharedQc() });
  if (how === 'package') readAheadOf(t, liveRead, liveVoiceOf);
  else if (how === 'shared') readAheadOf(t, () => true, liveVoiceOf);
  else if (how === 'preview' && S.qcPreviewVoice) readAheadOf(t, () => true, () => S.qcPreviewVoice);
}
// Paused, only once the playhead has stayed put for a moment, so dragging it doesn't
// queue readings for every place it passes.
const AHEAD_REST_MS = 300;
let restAt = -1, restTimer = 0;
function readAheadPaused(t) {
  if (t === restAt) return;
  restAt = t;
  clearTimeout(restTimer);
  restTimer = setTimeout(() => { if (!isPlaying() && now() === t) readAheadAt(t); }, AHEAD_REST_MS);
}
// only: in QC, just the blocks this computer reads, each with the voice QC reads it with (voiceIn).
function readAheadOf(t, only = null, voiceIn = null) {
  if (!only && (!ttsOn() || !tts.live)) return;
  const voiceOf = (c) => (voiceIn ? voiceIn(c) : c.voice);
  const next = blocksToReadAhead(S.cues, t, { secs: AHEAD_SECS, count: AHEAD_BLOCKS,
    wanted: (c) => spoken(c.text) && usingAudioVoice(voiceOf(c)) && (!only || only(c)) });
  // Only when the blocks ahead, or what they say, change: this runs on every frame.
  const key = `${chosenVoice()}|${tts.base}|` + next.map((c) => `${c.id}|${c.speed}|${voiceOf(c)}|${said(c)}`).join('\n');
  if (key === aheadOf) return;
  aheadOf = key;
  for (const c of next) readAhead(said(c), c.speed, voiceOf(c));
}

// Lower the original audio while a block is read, as far and as quickly as the text to
// speech settings say, just as the full mix does, and as the mix slider says. tick()
// moves it along.
let ducked = false, dip = 0, dipTo = 0, dipFrom = 0, volumeWas = -1;
// How far the programme goes down under a block's reading, in dB: the setting, or more or
// less with the block's own, or not at all.
const blockDip = (c) => (!tts.duck ? 0 : dipFor(c, tts.dipDb));
let recVol = 1; // the video's level while recording, lowered so the narrator can follow the scene
let recorder = null;
function duckAudio(on = ducked) {
  ducked = on;
  applyDuck(0);
}
function applyDuck(dt) {
  const c = tts.speaking && S.cues.find((x) => x.id === tts.speaking.id);
  const target = !ducked ? 0 : qc() && S.qcSource === 'package'
    ? Math.max(0, ...qcPlayer.activeReadings().map(blockDip), ...(c ? [blockDip(c)] : [])) : blockDip(c);
  if (target !== dipTo) { dipTo = target; dipFrom = dip; }
  dip = stepDip(dip, target, dt, tts.dipFade, dipFrom);
  const v = dipLevel(dip) * ((writing() && ttsHere()) || (qc() && S.qcSource !== 'video') ? mixLevels(tts.mix).video : 1) * recVol;
  if (v === volumeWas) return;
  volumeWas = v;
  video.volume = v;
  altAudio.volume = v;
}

// The mix slider under the video, in Write mode with text to speech on: the video's sound
// against the readings. Double-click puts it back in the middle.
function mixText(m) {
  const pct = Math.round(Math.abs(m) * 100);
  return !pct ? 'Even: both at full volume' : m > 0 ? `Readings louder: the video at ${100 - pct}%` : `Video louder: readings at ${100 - pct}%`;
}
function showMix() {
  const mixEl = $('mix'), mixBox = $('mixBox');
  mixBox.hidden = !((writing() && ttsHere()) || (qc() && S.qcSource !== 'video'));
  mixEl.value = String(Math.round(tts.mix * 100));
  mixEl.setAttribute('aria-valuetext', mixText(tts.mix));
  mixBox.dataset.tip = `Mix: ${mixText(tts.mix)}. Double-click for even`;
}
const mixEl = $('mix');
mixEl.addEventListener('input', () => { setMix(+mixEl.value / 100, false); duckAudio(); showMix(); });
mixEl.addEventListener('change', () => setMix(+mixEl.value / 100));
// After dragging it, keys go back to the timeline; from the keyboard, it keeps them.
mixEl.addEventListener('pointerup', () => mixEl.blur());
mixEl.addEventListener('dblclick', () => { setMix(0); duckAudio(); showMix(); });

// ---------------------------------------------------------------- modes

// Package permissions are read from the source file, including after browser recovery.
function syncQcPermission() {
  const lockedPackage = (!!S.reviewId && !qcEditable()) || sharedLimited();
  document.body.classList.toggle('qc-editing', qc() && qcEditable());
  document.body.classList.toggle('qc-package', !!S.reviewId);
  document.body.classList.toggle('no-files', !canMakeFiles());
  const authoring = !S.reviewId && !!S.reviewAudio;
  $('qcPermission').textContent = myShare?.role === 'review' ? 'Suggestions' : authoring ? 'Authoring project' : qcEditable() ? 'Edits allowed' : 'Comments only';
  $('qcPermission').dataset.tip = myShare?.role === 'review' ? 'Your block changes go to the owner as suggestions, in Pending review' : myShare?.role === 'comment' ? 'Your link allows comments only' : authoring ? 'Your authoring project: edit in QC or Write, with the original readings kept for reference' : S.reviewId ? 'Chosen when the QC package was created' : 'Use Write or Transcribe to edit a plain project';
  $('qcPermissionInfo').textContent = myShare?.role === 'review' ? 'You’re reviewing a shared project. Your block changes go to its owner as suggestions; your comments reach everyone at once.'
    : myShare?.role === 'comment' ? 'You can comment on this shared project. The script and timings stay fixed.' : authoring ? 'This is your authoring project. You can edit in QC or Write. Changed readings stay available as previous readings.' : qcEditable()
    ? (packageRereads() ? 'The package creator allows block edits. A changed Google or Amazon Polly block gets a new reading, and its end moves to fit.'
      : 'The package creator allows block edits. Timings change only when you edit them. Changed readings are marked out of date.')
    : S.reviewId ? 'The package creator allows comments only. The script and timings stay fixed.'
      : 'This project is read-only in QC. Use Write or Transcribe to edit, or ask for a QC package that allows edits.';
  for (const b of document.querySelectorAll('#modeSw button')) b.disabled = lockedPackage && b.dataset.mode !== 'qc';
  document.body.classList.toggle('no-own-rec', !canRecordOwn());
  for (const b of document.querySelectorAll('input[name=wzMode]')) b.disabled = lockedPackage && b.value !== 'qc';
}

const MODE_NAMES = { transcribe: 'Transcribe', write: 'Write', qc: 'QC', record: 'Record' };
function modeOnly(feature, mode) {
  toast(`${feature} is part of ${MODE_NAMES[mode]} mode. Switch modes at the top`);
}
function setMode(m, quiet = false) {
  if (!MODE_NAMES[m]) return;
  queueMicrotask(notePresence);
  if (m !== 'qc' && S.reviewId && !qcEditable()) return toast('This QC package allows comments only. Open the writer’s project to edit');
  if (m !== 'qc' && sharedLimited()) return toast(myShare.role === 'review' ? 'Your link is for reviewing: suggest changes in QC' : 'Your link is for comments: add them in QC');
  document.activeElement?.blur();
  extHold = null;
  heard = null;
  stopSpeech();
  S.playUntil = null;
  if (m === 'qc') measuring = false;
  if (ticking && (m === 'qc' || m === 'record')) stopTicking();
  if (m === 'qc' && S.mode !== 'qc') S.qcSettings = readingSettings();
  if (!commentsAllowed(m) && !$('commentsDrawer').hidden) toggleComments(false);
  if (!bookmarksAllowed(m) && bookmarksOpen()) toggleBookmarks(false);
  if (m === 'qc' && !$('aiDrawer').hidden) toggleAi(false);
  stopPreviousReading();
  qcPlayer.stop();
  // A mode used for the first time gets its part of the setup, however it was reached:
  // the mode switch, or a file that opens in it. Read before the mode changes.
  // Record mode's comes with the recording file, even on a first visit.
  const fresh = m !== S.mode && (welcomed() || m === 'record') && !modeSetUp(m);
  // A project being opened passes through QC; openProject logs only the mode it ends in.
  if (S.mode !== m && !S.loadingProject) act(`${MODE_NAMES[m]} mode`);
  S.mode = m;
  if (qc() && !S.qcSettings) S.qcSettings = readingSettings();
  $('edText').readOnly = $('edStart').readOnly = $('edEnd').readOnly = qcLocked();
  document.body.classList.toggle('mode-qc', qc());
  syncQcPermission();
  // Record mode belongs to an open recording file, so it isn't what the next visit starts in.
  if (m !== 'record') try { localStorage.setItem('scribecue.mode', m); } catch { /* ignore */ }
  document.body.classList.toggle('mode-record', m === 'record');
  fitTimeline();
  document.body.classList.toggle('mode-write', m === 'write');
  document.body.classList.toggle('mode-transcribe', m === 'transcribe');
  for (const b of document.querySelectorAll('#modeSw button')) {
    const on = b.dataset.mode === m;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on);
    b.tabIndex = on ? 0 : -1; // one stop for the modes; the arrow keys move between them
  }
  holdEnd();
  if (m === 'write') fitAllAuto();
  else if (qc()) fitQcAll();
  else if (m === 'transcribe' && stt.on) warmStt();
  if (qc()) S.qcLast = null;
  renderList();
  spellSoon(); // none in Record mode
  updateEditor();
  updateInd();
  tlDirty = true;
  // Once the file has finished opening and nothing else is on screen; a project that
  // passes through QC on its way to another mode doesn't count.
  if (fresh) setTimeout(() => whenClear(() => { if (S.mode === m) openModeSetup(m); }), 400);
  if (!quiet) {
    toast(m === 'qc' ? (qcEditable() ? (S.reviewId ? `QC mode: the package allows block edits. ${packageRereads() ? 'Changed Google and Amazon Polly blocks get a new reading' : 'Timings change only when you edit them'}` : 'QC mode: your authoring project is editable. Timings change only when you edit them') : 'QC mode: comments only. Click a block’s Comment button to add a note') : m === 'write'
      ? `Write mode: text to speech${ttsHere() ? '' : S.ttsOff ? ' (off for this project: click TTS OFF under the video)' : ' (turn it on in Settings, or with ⌥⇧V)'}, reading times and block speeds`
      : 'Transcribe mode: hold H while the narrator speaks to mark each line');
  }
}
// Each mode is a complete workspace; clicking the selected mode keeps it selected.
// The arrow keys move between the modes, as in any group of choices. Space or Enter picks one.
document.getElementById('modeSw').addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (!step || e.altKey || e.shiftKey || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); e.stopPropagation();
  const all = [...e.currentTarget.querySelectorAll('button')].filter((b) => b.checkVisibility() && !b.disabled);
  const i = all.indexOf(document.activeElement);
  all[(i + step + all.length) % all.length]?.focus();
});
document.getElementById('modeSw').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  b.blur();
  // A mode used for the first time opens its setup instead of a toast, then its loop card.
  const m = b.dataset.mode, first = m !== S.mode && !modeSetUp(m);
  if (m === 'record') { recordOwn(); return; }
  if (recOwn) { switchFromOwn(m, first); return; }
  setMode(m, first);
  if (S.mode !== m) return;
  if (first) openModeSetup(m);
  else if (!qc()) maybeShowLoop(m);
});

// ---------------------------------------------------------------- hold-to-mark

// Hold H while the narrator speaks: press marks the start, release marks the end.
// Both edges move back by the reaction offset, since key presses lag what you hear.
// Releasing pauses and opens the new block for typing.
let hold = null; // { t0, el }
const markEl = document.createElement('div');
markEl.className = 'cue marking';
markEl.hidden = true;

function holdStart() {
  if (hold) return;
  if (writing()) return takeStart();
  const wasPlaying = isPlaying();
  if (!wasPlaying) play();
  hold = { t0: now() - (wasPlaying ? S.offset * S.rate : 0) };
  cuesLayer.append(markEl);
  markEl.hidden = false;
  updateMark();
}

function updateMark() {
  if (!hold) return;
  const a = Math.max(0, hold.t0), b = Math.max(a, now() - S.offset * S.rate);
  markEl.style.left = (a - S.view) * S.pps + 'px';
  markEl.style.width = Math.max(2, (b - a) * S.pps) + 'px';
}

// Write mode, reading it yourself, like punching in on a recording: hold H and the
// selected block plays from the playhead while you read; letting go sets its end there,
// moved back by the same reaction offset, and leaves the playhead at that end. So after a
// breath, holding H again carries on from where you stopped; stepping back first redoes
// the rest from there; and from the block's start (G), or outside it, it starts over.
// Ctrl/Cmd+Z undoes one part at a time. Where it starts: takeFrom, in nav.js.

function takeStart() {
  const c = selCue();
  if (!c) return toast('Select a block, then hold H while you read it aloud to set its end');
  // Say so before playing, not after a whole read: with text to speech on, its end can't move.
  if (following(c)) return toast(isExt(c) ? extendedTip : 'With text to speech on, a block ends where its reading does. To time your own read with H, click TTS under the video to turn it off for this project');
  stopSpeech();
  const from = takeFrom(now(), c.start, c.end);
  if (from > c.start) toast(`Carrying on from ${(from - c.start).toFixed(2)} s into block #${selIdx() + 1}`);
  seek(from);
  play();
  hold = { take: c.id, t0: c.start, from };
  cuesLayer.append(markEl);
  markEl.hidden = false;
  updateMark();
}

function takeEnd() {
  const { take: id, from } = hold;
  hold = null;
  markEl.hidden = true;
  pause();
  const i = idx(id), c = S.cues[i];
  if (!c) return;
  if (endLocked(c)) return;
  const end = Math.min(bounds(i).hi, now() - S.offset * S.rate);
  if (end < c.start + MIN_DUR || end <= from) { seek(from); return toast('Hold H for as long as you read the line'); }
  pushUndo();
  c.end = end;
  resized(c, 'end');
  changed(c.id);
  seek(end); // where the next part carries on from
  toast(`Block #${i + 1} now ends at ${tc(end)} (${(end - c.start).toFixed(2)} s). Hold H to carry on, or G then H to start again`);
}

function holdEnd() {
  if (!hold) return;
  if (qc()) { hold = null; markEl.hidden = true; return; }
  if (hold.take != null) return takeEnd();
  const tUp = now();
  let a = Math.max(0, hold.t0), b = tUp - S.offset * S.rate;
  hold = null;
  markEl.hidden = true;
  pause();
  if (b - a < 0.25) return toast('Hold H for as long as the narrator speaks');
  // keep inside the gap the mark started in
  const prev = S.cues.findLast((c) => c.start <= a);
  if (prev && prev.end > a) a = prev.end;
  const next = S.cues.find((c) => c.start > a);
  if (next) b = Math.min(b, next.start);
  const room = roomOutsideZones(a, b);
  if (room == null) return;
  b = room;
  if (b - a < MIN_DUR) return toast('No room for a block here');
  pushUndo();
  const c = mk(a, b);
  S.cues.push(c);
  changed();
  select(c.id, { seek: false });
  S.resumeAfterEdit = true;
  editText();
  if (stt.on && canFill()) liveTranscribe(c);
  else if (stt.on && stt.source === 'online') toast(`Block #${idx(c.id) + 1} marked — type it. Speech to text needs your OpenRouter key, in Settings (⌥⇧H)`);
  else toast(`Block #${idx(c.id) + 1} marked — type it, then ↵ or Esc to carry on`);
}

function setOffset(v) {
  if (!OFFSETS.includes(v)) return;
  S.offset = v;
  try { localStorage.setItem('scribecue.offset', S.offset); } catch { /* ignore */ }
  updateInd();
}

function cycleOffset() {
  S.offset = OFFSETS[(OFFSETS.indexOf(S.offset) + 1) % OFFSETS.length];
  try { localStorage.setItem('scribecue.offset', S.offset); } catch { /* ignore */ }
  updateInd();
  toast(`Hold-to-mark reaction offset ${Math.round(S.offset * 1000)} ms`);
}

// ---------------------------------------------------------------- speech to text

// The audio between two times on the chosen track, as 16 kHz mono for Whisper.
function clipAudio(from, to, track = S.track, fold = false) {
  const file = S.videoFile;
  if (!file) return Promise.reject(new Error('open the video or audio first'));
  return new Promise((resolve, reject) => {
    let w;
    try { w = new Worker('js/wave-worker.js'); } catch { return reject(new Error('workers are unavailable')); }
    w.onmessage = ({ data: m }) => {
      if (m.type === 'peaks' || m.type === 'progress') return;
      w.terminate();
      if (m.type === 'clip') resolve(m.audio);
      else if (m.type === 'unsupported' && file.size <= LEGACY_LIMIT && !track) wholeFileClip(file, from, to).then(resolve, reject);
      else reject(new Error(m.message || 'the audio couldn’t be read'));
    };
    w.onerror = (e) => { e.preventDefault(); w.terminate(); reject(new Error('the audio reader crashed')); };
    w.postMessage({ cmd: 'clip', file, track, from, to, fold });
  });
}

// Files the worker can't read, such as MP3s, are decoded whole, once.
let decoded = null; // { file, audio }
async function wholeFileClip(file, from, to) {
  if (decoded?.file !== file) {
    decoded = null;
    const buf = await new OfflineAudioContext(1, 1, STT_RATE).decodeAudioData(await file.arrayBuffer());
    const mono = new Float32Array(buf.length);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) mono[i] += d[i] / buf.numberOfChannels;
    }
    decoded = { file, audio: mono };
  }
  return decoded.audio.slice(Math.round(from * STT_RATE), Math.round(to * STT_RATE));
}

// A block's audio, with a little either side (Whisper misses words cut off at the edges),
// but not into the blocks next to it.
const CLIP_PAD = 0.2;
function blockAudio(c, track = S.track) {
  const i = idx(c.id), prev = S.cues[i - 1], next = S.cues[i + 1];
  const from = Math.max(0, c.start - CLIP_PAD, prev ? Math.min(c.start, prev.end) : 0);
  const to = Math.min(c.end + CLIP_PAD, next ? Math.max(c.end, next.start) : Infinity);
  return clipAudio(from, to, track);
}

// Transcribes a block and fills in its text. Unless `replace`, a block that has been given
// text meanwhile is left alone. `undo`: make it an undo step of its own.
async function transcribeBlock(c, { replace = false, undo = true, signal, track } = {}) {
  if (qc()) return toast('The script and timings are fixed in QC mode');
  const text = await transcribeMarked(await blockAudio(c, track), { names: namesFor(S.characters, S.words), signal });
  const cur = S.cues[idx(c.id)];
  if (qc() || !text || !cur || (!replace && plain(cur.text).trim())) return false;
  if (edit?.id === cur.id && document.activeElement === edText) {
    // In the editor, as if typed, so its own undo works and typing carries on from it.
    edText.select();
    if (!document.execCommand('insertText', false, text)) { edText.value = text; edText.dispatchEvent(new Event('input')); }
  } else {
    if (undo) pushUndo();
    cur.text = text;
    changed(cur.id);
  }
  return true;
}

// After a block is marked with H: its text arrives while the editor is open for it.
let transcribing = 0;
const editorHint = edText.placeholder;
function liveTranscribe(c) {
  const n = idx(c.id) + 1;
  transcribing++;
  edText.placeholder = 'Transcribing… or type it yourself';
  toast(`Block #${n} marked — transcribing it`);
  transcribeBlock(c).then(
    (ok) => toast(ok ? `Block #${n} transcribed — check it, then ↵ or Esc to carry on` : `Block #${n}: no words heard`),
    (e) => toast(`Couldn’t transcribe block #${n}: ${e.message}`),
  ).finally(() => { if (!--transcribing) edText.placeholder = editorHint; });
}

// Alt+Shift+T: transcribe the selected block again, such as after changing its timing.
async function transcribeSelected() {
  if (writing()) return modeOnly('Speech to text', 'transcribe');
  const c = needSel(); if (!c) return;
  if (!canFill()) { openStt(); return toast('Set up speech to text first'); }
  const n = selIdx() + 1;
  toast(`Transcribing block #${n}…`);
  try {
    toast(await transcribeBlock(c, { replace: true }) ? `Block #${n} transcribed` : `Block #${n}: no words heard`);
  } catch (e) { toast(`Couldn’t transcribe block #${n}: ${e.message}`); }
}

initStt({
  language: spellingLanguage,
  toast: (m) => toast(m),
  cues: () => S.cues,
  changed: () => updateInd(),
  transcribing: () => S.mode === 'transcribe',
  recording: () => S.mode === 'record',
  beforeBatch: () => pushUndo(),
  busy: () => jobActive,
  cantWhole: () => cantWhole(),
  whole: () => openWhole(),
  key: () => storedKey('openrouter'),
  setKey: (k) => storeKey('openrouter', k),
  keyUrl: PROVIDERS.openrouter.keyUrl,
  fill: (c, signal) => {
    if (!S.videoFile) throw new Error('open the video or audio first');
    return transcribeBlock(c, { undo: false, signal });
  },
});

// ---------------------------------------------------------------- the whole programme
//
// For a file with a described mix and the original sound: the two are compared, on this
// computer, to find the narrator (trackdiff.js). Each line becomes a block, typed as a marked
// one is. A few stretches are tried first, so tracks that don't match add nothing.

const cantWhole = () => (!S.videoFile ? 'Open the video first' : S.tracks.length < 2 ? 'This file has only one audio track' : '');
let wholeAt = 0, wholeFrom = false; // the playhead as the window opened, and whether to begin there
let wholeLoose = null; // { file, mix, orig }: tracks that match loosely, which can be tried anyway

function openWhole(warn = '', pick = null) {
  if (qc()) return toast('The script and timings are fixed in QC mode');
  if (cantWhole()) return toast(cantWhole());
  if (jobActive || stt.batch) return toast('Another job is running. Wait for it to finish, or press Stop at the top');
  if (!canFill()) { openStt(); return toast('Set up speech to text first'); }
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  // The described mix: as the file says, or as chosen under the video, or the second.
  const ad = S.tracks.findIndex((t) => t.ad || /descri|narrat|\bAD\b|\bDVS?\b/i.test(t.name || ''));
  const mix = pick ? pick.mix : ad >= 0 ? ad : S.track || 1;
  const orig = pick ? pick.orig : mix === 0 ? 1 : 0;
  for (const [id, at] of [['wholeMix', mix], ['wholeOrig', orig]]) {
    $(id).replaceChildren(...S.tracks.map((t, i) => new Option(trackLabel(i), i)));
    $(id).value = at;
  }
  if (!warn) { wholeLoose = null; wholeFrom = false; wholeAt = now(); }
  renderWhole(warn);
  $('wholeDlg').showModal();
  $('wholeGo').focus();
}
function renderWhole(warn = '') {
  const mix = +$('wholeMix').value, orig = +$('wholeOrig').value;
  if (mix === orig) warn = 'Choose two different tracks.';
  $('wholeWarn').hidden = !warn;
  $('wholeWarn').textContent = warn;
  $('wholeNote').textContent = stt.source === 'online'
    ? 'The tracks are compared on this computer. Then the audio of each block goes to OpenRouter to be typed, and on to OpenAI, with the project’s names. An hour of narration costs about 27 cents.'
    : 'It all happens on this computer. It keeps going while you work.';
  const can = wholeAt > 0.5 && wholeAt < duration() - 1;
  $('wholeAll').setAttribute('aria-pressed', String(!wholeFrom));
  $('wholeFrom').setAttribute('aria-pressed', String(wholeFrom));
  $('wholeFrom').disabled = !can;
  $('wholeFrom').textContent = `From the playhead${can ? `, ${tc(wholeAt)}` : ''}`;
  $('wholeGo').disabled = mix === orig;
  $('wholeGo').textContent = wholeLoose?.mix === mix && wholeLoose.orig === orig ? 'Try anyway' : 'Transcribe';
}
for (const id of ['wholeMix', 'wholeOrig']) $(id).addEventListener('change', () => { wholeLoose = null; renderWhole(); });
$('wholeSwap').addEventListener('click', () => {
  [$('wholeMix').value, $('wholeOrig').value] = [$('wholeOrig').value, $('wholeMix').value];
  wholeLoose = null;
  renderWhole();
});
for (const id of ['wholeAll', 'wholeFrom']) $(id).addEventListener('click', () => { wholeFrom = id === 'wholeFrom'; renderWhole($('wholeWarn').textContent); });
$('wholeCancel').addEventListener('click', () => $('wholeDlg').close());
$('wholeDlg').addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
$('wholeGo').addEventListener('click', async () => {
  const pick = { mix: +$('wholeMix').value, orig: +$('wholeOrig').value }, anyway = wholeLoose?.file === S.videoFile;
  $('wholeDlg').close();
  // What's wrong with the tracks is said in the window, where they can be changed.
  const warn = await transcribeWhole(pick, anyway, wholeFrom ? wholeAt : 0);
  if (warn && !document.querySelector('dialog[open]') && !qc()) openWhole(warn, pick);
  else if (warn) toast(warn);
});

function transcribeWhole({ mix, orig }, anyway, from = 0) {
  const file = S.videoFile, dur = duration();
  if (!file || !(dur > 0)) return;
  return asJob(async () => {
    wholeRun = new AbortController();
    const { signal } = wholeRun, gone = () => signal.aborted || S.videoFile !== file;
    const worker = new Worker(new URL('./trackdiff-worker.js', import.meta.url), { type: 'module' }), asks = new Map();
    let ask = 0, added = [], typed = 0, stage = 'compare';
    const fail = (e) => { for (const a of asks.values()) a.reject(e); asks.clear(); };
    worker.onmessage = ({ data: m }) => { const a = asks.get(m.id); asks.delete(m.id); if (m.error) a?.reject(new Error(m.error)); else a?.resolve(m); };
    worker.onerror = (e) => { e.preventDefault(); fail(new Error('the comparison didn’t start')); };
    signal.addEventListener('abort', () => fail(new DOMException('Stopped', 'AbortError')));
    const both = async (cmd, { from, to }, more = {}) => {
      const read = (i) => clipAudio(from, to, i, true).catch(() => { throw Object.assign(new Error(`track ${i + 1}’s ${S.tracks[i]?.codec || ''} sound can’t be read here`), { unread: true }); });
      const [a, b] = await Promise.all([read(mix), read(orig)]);
      if (gone()) throw new DOMException('Stopped', 'AbortError');
      const id = ++ask;
      return new Promise((resolve, reject) => { asks.set(id, { resolve, reject }); worker.postMessage({ id, cmd, mix: a, original: b, ...more }, [a.buffer, b.buffer]); });
    };
    const show = (frac, text) => { jobBar.value = frac; jobText.textContent = text; jobBox.hidden = false; };
    try {
      show(0, 'Checking the tracks match');
      const tries = [];
      for (const t of triesOf(dur)) tries.push(await both('try', t));
      const v = verdict(tries);
      if (!v.ok && !(v.why === 'loose' && anyway)) {
        if (v.why === 'loose') wholeLoose = { file, mix, orig };
        return {
          silent: 'One of these tracks has no sound in the places checked. Choose others.',
          different: 'These tracks don’t match. They need the same cut of the programme, so nothing was added.',
          swapped: 'These tracks look the wrong way round. Swap them and try again.',
          loose: 'These tracks were mixed differently, so some blocks may be wrong or missing. You can try anyway: one undo takes them all out.',
        }[v.why];
      }
      const parts = comparedParts(dur, from), left = [], kept = [], t0 = performance.now();
      for (const [i, part] of parts.entries()) {
        show(i / parts.length, `Finding the narrator: ${span(part.start)} of ${span(dur)}${i ? `, ${timeLeft((performance.now() - t0) / 1000, i, parts.length - i)}` : ''}`);
        const got = await both('compare', part, { lag: v.lag, part });
        left.push(got.left); kept.push(got.kept);
      }
      const join = (list) => { const out = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of list) { out.set(a, o); o += a.length; } return out; };
      const spots = blocksFor(comparedLines(linesOf({ left: join(left), kept: join(kept) }), parts[0].start, from), S.cues, dur);
      if (gone() || qc()) return;
      if (!spots.length) return void toast(from ? 'No more narration was found after the playhead' : S.cues.length ? 'No narration was found outside the blocks you have' : 'No narrator was found: these two tracks sound the same');
      closeEditor();
      pushUndo();
      added = spots.map((s) => mk(s.start, s.end));
      S.cues.push(...added);
      changed();
      // So playing it back, and transcribing a block again, use the track with the narrator.
      if (S.track !== mix) selectTrack(mix, true);
      stage = 'type';
      const t1 = performance.now();
      let empty = 0, done = 0;
      for (const c of added) {
        show(done / added.length, `Typing block ${done + 1} of ${added.length}${done ? `, ${timeLeft((performance.now() - t1) / 1000, done, added.length - done)}` : ''}`);
        if (idx(c.id) >= 0 && !plain(c.text).trim()) {
          if (await transcribeBlock(c, { undo: false, signal, track: mix })) typed++;
          else if (!gone() && !qc() && idx(c.id) >= 0 && edit?.id !== c.id && !plain(S.cues[idx(c.id)].text).trim()) {
            // Something was there, but no words: a sound, not the narrator.
            if (S.sel === c.id) select(null, { seek: false });
            S.cues.splice(idx(c.id), 1);
            changed();
            empty++;
          }
        }
        done++;
        if (gone()) throw new DOMException('Stopped', 'AbortError');
      }
      const n = added.length - empty;
      toast(n ? `Added ${n.toLocaleString('en')} block${n === 1 ? '' : 's'}. Check them as you play; ⌘Z takes them all out` : 'Sounds were found, but no words, so nothing was added');
    } catch (e) {
      if (S.videoFile !== file) return;
      if (e.unread && !added.length && !signal.aborted) return `${e.message[0].toUpperCase()}${e.message.slice(1)}, so nothing was added. Choose another, or convert it to AAC or AC-3.`;
      const kept = stage === 'type' ? ` ${typed} of ${added.length} blocks are typed. Transcribe empty blocks does the rest` : ' Nothing was added';
      if (e.name === 'AbortError') toast(`Stopped.${kept}`);
      else toast(`Couldn’t transcribe the programme: ${e.message}.${kept}`);
    } finally { wholeRun = null; worker.terminate(); }
  }, 'Transcribe the programme');
}

let holdKey = 'KeyH';
document.addEventListener('keyup', (e) => {
  if (e.code === holdKey) holdEnd();
});
window.addEventListener('blur', () => holdEnd());

let toastTimer = 0, toastLeft = 0, toastEnds = 0;
const hideToast = () => { clearTimeout(toastTimer); toastEl.classList.add('fade'); };
// onClick: something a click on the message does, such as bringing back a deleted take.
// Any other message closes when clicked. Pointing at it keeps it up.
function toast(msg, onClick = null) {
  noteNames(...openNames());
  diagLog.add('message', msg);
  toastEl.textContent = pcKeys(msg);
  toastEl.onclick = () => { hideToast(); if (onClick) { toastEl.classList.remove('act'); onClick(); } };
  toastEl.classList.toggle('act', !!onClick);
  toastEl.title = onClick ? '' : 'Click to close';
  announce(msg, IS_MAC);
  toastEl.classList.remove('fade');
  clearTimeout(toastTimer);
  toastEnds = performance.now() + toastMs(msg);
  toastTimer = setTimeout(hideToast, toastMs(msg));
}
toastEl.addEventListener('pointerenter', () => {
  if (toastEl.classList.contains('fade')) return;
  clearTimeout(toastTimer);
  toastLeft = Math.max(toastEnds - performance.now(), 1500);
});
toastEl.addEventListener('pointerleave', () => {
  if (toastEl.classList.contains('fade') || !toastLeft) return;
  toastEnds = performance.now() + toastLeft;
  toastTimer = setTimeout(hideToast, toastLeft);
  toastLeft = 0;
});

// A message that needs reading before carrying on, such as a shared project closing: a
// dialog with OK, rather than a toast that goes by itself.
const noticeDlg = $('noticeDlg');
function notice(title, text) {
  noteNames(...openNames());
  diagLog.add('message', `${title}: ${text}`);
  hideToast();
  $('noticeTitle').textContent = title;
  $('noticeText').textContent = pcKeys(text);
  if (!noticeDlg.open) noticeDlg.showModal();
  $('noticeOk').focus();
}
$('noticeOk').addEventListener('click', () => noticeDlg.close());
document.addEventListener('keydown', (e) => { if (noticeDlg.open) e.stopPropagation(); }, true);

function toggleHelp(show = helpEl.hidden) {
  helpEl.hidden = !show;
  // Screen readers start at its title. Esc puts the keys back on the timeline.
  if (show) helpEl.querySelector('.helpbox').focus();
}
// Tab stays in the overlay while it's open.
helpEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const all = [...helpEl.querySelectorAll('button, a[href], input, select, textarea')].filter((el) => el.checkVisibility() && !el.disabled);
  if (!all.length) return;
  const first = all[0], last = all.at(-1), at = document.activeElement;
  if (e.shiftKey && (at === first || !all.includes(at))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (at === last || !all.includes(at))) { e.preventDefault(); first.focus(); }
});
helpEl.addEventListener('click', (e) => { if (e.target === helpEl) toggleHelp(false); });

// ---------------------------------------------------------------- files

function baseName() {
  return projectTitle() || 'script';
}

// The names of the files open now, for the report to leave out.
function openNames() {
  return [S.videoFile?.name, S.projectMedia?.name, S.handle?.name, S.subName, projectTitle()];
}

// The project or script name in the header, with a dot while there are unsaved changes.
function showDocName() {
  const name = shownName(S.subName, sharedTitle());
  const el = $('subName');
  el.textContent = name + (S.dirty ? ' •' : '');
  el.title = S.dirty ? 'Unsaved changes: save the project with ' + (IS_MAC ? '⌘S' : 'Ctrl+S') : 'Project or script file';
  document.title = `${name}${S.dirty ? ' •' : ''} · Scribecue`;
  shareName();
}

// ---- project files

// The last project saved or opened in place, kept between reloads (IndexedDB, since
// file handles can't go in localStorage).
const handleStore = {
  db: () => new Promise((ok, fail) => {
    const r = indexedDB.open('scribecue', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }),
  // key: 'project', or a video's mediaKey.
  async get(key = 'project') {
    try {
      const db = await this.db();
      const v = await new Promise((ok) => { const q = db.transaction('files').objectStore('files').get(key); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); });
      return isDriveRef(v) ? driveHandle(v) : v;
    } catch { return null; }
  },
  async set(h, key = 'project') {
    try {
      const db = await this.db();
      const st = db.transaction('files', 'readwrite').objectStore('files');
      if (h?.kind === 'drive') h = h.ref(); // a project in Google Drive is kept as where it is
      h ? st.put(h, key) : st.delete(key);
    } catch { /* ignore */ }
  },
};

// ---- remembering videos
//
// Browsers don't let a page keep a file's path, but Chrome and Edge let it keep a link to
// a file you opened. So each video opened is remembered by its name and size, which is
// how projects name their video, and opening the project, or Scribecue again, reopens it.
// After a reload the browser asks first, which needs a click: the empty video area offers
// it then.
const mediaKey = (m) => `video:${m.name}:${m.size}`;
function rememberVideo(h, file) {
  if (h?.kind === 'file') handleStore.set(h, mediaKey(file));
}
// Opens the remembered video for this media, if there is one and the browser allows it.
// ask: whether this follows a click, so the browser may be asked. Returns whether it did.
// One at a time: after a reload, the autosave and a shared project may both reopen it.
let reopenRun = Promise.resolve();
function reopenVideo(media, opts) {
  const run = reopenRun.then(() => reopenOnce(media, opts));
  reopenRun = run.catch(() => {});
  return run;
}
async function reopenOnce(media, { ask = false } = {}) {
  if (!media?.name || S.videoFile) return false;
  const h = await handleStore.get(mediaKey(media));
  if (!h) return false;
  let p = await h.queryPermission?.({ mode: 'read' }).catch(() => 'prompt');
  if (p !== 'granted' && ask) p = await h.requestPermission({ mode: 'read' }).catch(() => 'denied');
  if (p !== 'granted') { offerReopen(media); return false; }
  try {
    const file = await h.getFile();
    if (!sameMedia(media, file)) throw new Error('it has changed');
    loadVideoFile(file);
    return true;
  } catch (e) {
    handleStore.set(null, mediaKey(media));
    toast(`Couldn’t reopen ${media.name}${e.name === 'NotFoundError' ? ': it has been moved or deleted' : ''}. Open it with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}`);
    offerReopen(null);
    return false;
  }
}
// The button in the empty video area that reopens the project's video with one click.
function offerReopen(media) {
  const b = $('reopenVideo');
  if (!media && (b.dataset.shared || b.dataset.rec || b.dataset.own) && !S.videoFile) return; // offering the shared video instead
  delete b.dataset.own;
  delete b.dataset.shared;
  delete b.dataset.rec;
  b.hidden = !media || !!S.videoFile;
  if (media) { b.textContent = `Reopen ${media.name}`; b.dataset.media = JSON.stringify(media); }
}
$('reopenVideo').addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (e.currentTarget.dataset.rec) { getSharedVideo(JSON.parse(e.currentTarget.dataset.rec), recWatch); return; }
  if (e.currentTarget.dataset.own) { getProjectVideo(); return; }
  if (e.currentTarget.dataset.shared) { const v = sharedVideo(); if (v && S.driveVideo?.id === v.id) getProjectVideo(); else getSharedVideo(v); return; }
  reopenVideo(JSON.parse(e.currentTarget.dataset.media || 'null'), { ask: true });
});
// The video-only open (Ctrl/Cmd+Shift+O), through the browser's own picker where there is
// one, so the video can be remembered.
async function openVideoPicker() {
  if (!window.showOpenFilePicker) return fileVideo.click();
  try {
    const [h] = await picker('video');
    const file = await h.getFile();
    loadVideoFile(file);
    rememberVideo(h, file);
  } catch (e) {
    if (refused(e)) fileVideo.click();
    else if (e.name !== 'AbortError') toast(`Couldn’t open the file: ${e.message}`);
  }
}

// ---- a shared project's video (sharedvideo.js)
//
// The owner can send the video with a shared project: it's encrypted here and kept in their
// Google Drive. The people it's shared with download it once, with a click, into this
// browser's own storage, and it opens from there after that.
let videoRun = null; // { abort } while the video is being sent or downloaded
let sendingVideo = false;
let openKeptId = null; // the Drive id of the shared video open now, if it's a copy kept here
const sharedVideo = () => (shared ? sv.readVideoInfo(shared.video()) : null);
const VIDEOS = 'scribecue.sharedVideos'; // Drive id → project id, for each copy kept here
function keptVideos() { try { return JSON.parse(localStorage.getItem(VIDEOS)) || {}; } catch { return {}; } }
function noteKept(driveId, project) {
  const k = keptVideos();
  if (project) k[driveId] = project; else delete k[driveId];
  try { localStorage.setItem(VIDEOS, JSON.stringify(k)); } catch { /* blocked */ }
}
async function videoFolder() {
  try { return await (await navigator.storage.getDirectory()).getDirectoryHandle(sv.DIR, { create: true }); } catch { return null; }
}
// The copy kept here, once all of it is in.
async function keptVideo(info) {
  try {
    const dir = await (await videoFolder()).getDirectoryHandle(info.id);
    await dir.getFileHandle(sv.DONE);
    const h = await dir.getFileHandle(info.name);
    return (await h.getFile()).size === info.size ? h : null;
  } catch { return null; }
}
async function dropKeptVideo(driveId) {
  noteKept(driveId, null);
  await (await videoFolder())?.removeEntry(driveId, { recursive: true }).catch(() => {});
}
// Copies kept for projects no longer shared with this browser go, and those the owner has
// replaced or taken out, unless one is open.
async function tidyKeptVideos() {
  const now = sharedVideo();
  for (const [driveId, project] of Object.entries(keptVideos())) {
    if (driveId === openKeptId || ownVideos()[driveId]) continue;
    const gone = !sharedLib?.getShare(project);
    const replaced = project === S.projectId && !!shared && now?.id !== driveId;
    if (gone || replaced) await dropKeptVideo(driveId);
  }
}
async function openKept(info, h) {
  const f = await h.getFile();
  loadVideoFile(new File([f], info.name, { type: info.type || f.type }));
  openKeptId = info.id;
  rememberVideo(h, f);
}
// The button in the empty video area that downloads the video the owner sent.
function showSharedOffer(info, owner = false) {
  const b = $('reopenVideo');
  if (info) delete b.dataset.own;
  if (!info) { if (b.dataset.shared) { delete b.dataset.shared; b.hidden = true; } return; }
  b.dataset.shared = '1';
  b.textContent = `Download the video, ${info.name} (${sv.sizeText(info.size)})`;
  b.dataset.tip = owner ? 'The video you sent with the project, from your Google Drive. It downloads once, into this browser'
    : 'The owner sent the video with the project. It downloads once, into this browser';
  b.hidden = !!S.videoFile;
}
// Offers or opens the video sent with the shared project. The owner gets their own file
// back if this browser remembers it, and the download otherwise, like everyone else.
// `changed`: a different video has just been sent.
async function noteSharedVideo(changed = false) {
  const copy = shared, info = sharedVideo(), owner = myShare?.link === 'owner';
  if (!copy || !myShare) { showSharedOffer(null); return; }
  if (changed) tidyKeptVideos();
  // The full video counts as the one sent when its smaller copy in Drive was.
  const own = owner && info && S.driveVideo?.id === info.id;
  const open = own && inDriveAlready(S.driveVideo, S.videoFile) ? info : S.videoFile;
  const step = sv.videoStep({ info, owner, open, changed });
  if (step === 'clear') {
    showSharedOffer(null);
    // Not sent to others, but the owner can still have their own from Google Drive.
    if (owner && S.driveVideo && !S.videoFile && !await reopenVideo(S.driveVideo.source || S.driveVideo) && shared === copy) noteProjectVideo();
    return;
  }
  if (step === 'have' || step === 'leave') return;
  if (step === 'find') {
    if (owner) {
      const media = (own && S.driveVideo.source) || { name: info.name, size: info.size };
      if (await reopenVideo(media)) return;
      if (shared !== copy || S.videoFile) return;
      if (await handleStore.get(mediaKey(media))) return; // the browser asks first: offered to reopen it
    }
    const h = await keptVideo(info);
    if (shared !== copy || S.videoFile) return;
    if (h) { await openKept(info, h); return; }
    showSharedOffer(info, owner);
    return;
  }
  const h = await keptVideo(info);
  if (shared !== copy || S.videoFile && sv.isShared(info, S.videoFile)) return;
  toast(`The owner sent a new video, ${info.name}. Click to ${h ? 'open' : 'download'} it`, () => (h ? openKept(info, h) : getSharedVideo(info)));
}
// ---- a recording file sent through Google Drive: the narrator's side (recdrive.js)
//
// The recording file says where its latest version and its video are, in the writer's Drive.
// The video downloads once, as a shared project's does. New versions are fetched now and
// then, and offered, never while a take is being recorded.
// Drive id → { project, recording, key, name, size, opened, gone }, for each copy kept here,
// with the recording file's Drive id and key, to ask Drive whether it's still sent. A video
// removed because the writer stopped sending it leaves { removed, project, name } for a while,
// so opening its recording can say so.
const REC_VIDEOS = 'scribecue.recVideos';
const REC_TIDIED = 'scribecue.recVideosChecked';
const REMOVED_FOR = 90; // days a note of a removed video is kept
function recVideos() { try { return JSON.parse(localStorage.getItem(REC_VIDEOS)) || {}; } catch { return {}; } }
function saveRecVideos(k) { try { localStorage.setItem(REC_VIDEOS, JSON.stringify(k)); } catch { /* blocked */ } }
function noteRecVideo(info, rec) {
  const k = recVideos(), was = k[info.id]?.removed ? {} : k[info.id] || {};
  k[info.id] = { gone: null, ...was, project: rec.project, recording: rec.drive.id, key: rec.drive.key, name: info.name, size: info.size, opened: Date.now() };
  saveRecVideos(k);
}
// A recording's video is open now, or its recording is.
const recVideoOpen = (id, e) => openKeptId === id || (S.mode === 'record' && (S.recVideo?.id === id || recWatch?.project === e.project));
async function removeRecVideo(id, why = null) {
  if (openKeptId === id) return false;
  const k = recVideos(), e = k[id];
  await (await videoFolder())?.removeEntry(id, { recursive: true }).catch(() => {});
  if (why && e) k[id] = { removed: Date.now(), project: e.project, name: e.name }; else delete k[id];
  saveRecVideos(k);
  return true;
}
// Every video downloaded into this browser, for Settings → Storage: { id, name, size, use,
// opened, open }. use: 'recording', 'project', 'shared', or null for one nothing uses.
async function downloadedVideos() {
  const dir = await videoFolder(), rec = recVideos(), shared = keptVideos(), own = ownVideos(), list = [];
  if (!dir) return list;
  try {
    for await (const [id, h] of dir.entries()) {
      if (h.kind !== 'directory') continue;
      let name = '', size = 0;
      for await (const [n, f] of h.entries()) if (f.kind === 'file' && n !== sv.DONE) { name = n; size += (await f.getFile()).size; }
      const e = rec[id] && !rec[id].removed ? rec[id] : own[id] || null;
      list.push({ id, name: e?.name || name || 'Unfinished download', size, use: own[id] ? 'project' : e ? 'recording' : shared[id] ? 'shared' : null, opened: e?.opened || 0, open: openKeptId === id || (!!e && !own[id] && recVideoOpen(id, e)) });
    }
  } catch { /* storage blocked */ }
  return list.sort((a, b) => b.size - a.size);
}
async function deleteVideos(ids) {
  for (const id of ids) {
    if (openKeptId === id) continue;
    noteKept(id, null);
    noteOwnVideo(id, null);
    await removeRecVideo(id);
  }
}
// Once the writer sends another video and it's downloaded, the old one goes.
async function dropReplaced(project, keep) {
  for (const [id, e] of Object.entries(recVideos())) if (id !== keep && !e.removed && e.project === project) await removeRecVideo(id);
}
// Once a day: asks Drive about each recording's video kept here, and removes those the writer
// stopped sending, once the recording hasn't been opened for 14 days. One small fetch each.
let tidying = false;
async function tidyRecVideos() {
  const now = Date.now();
  if (tidying || !navigator.onLine) return;
  let last = 0;
  try { last = Number(localStorage.getItem(REC_TIDIED)) || 0; } catch { /* blocked */ }
  if (!tidyDue(last, now)) return;
  tidying = true;
  try {
    for (const [id, e] of Object.entries(recVideos())) {
      if (e.removed) {
        if (now - e.removed > REMOVED_FOR * DAY) { const k = recVideos(); delete k[id]; saveRecVideos(k); }
        continue;
      }
      if (!e.recording || !e.key || recorder.active) continue;
      const res = await fetch(videoUrl(e.recording), { cache: 'no-store' }).catch(() => null);
      let json = null;
      if (res?.ok) json = await res.arrayBuffer().then((b) => openSealedRecording(e.key, e.project, b)).catch(() => null);
      const answer = driveAnswer({ status: res ? res.status : 0, json, video: id });
      const k = recVideos();
      if (!k[id] || k[id].removed) continue;
      const step = tidyStep(k[id], answer, { now, open: recVideoOpen(id, k[id]) });
      k[id] = step.entry;
      saveRecVideos(k);
      if (step.remove && await removeRecVideo(id, 'gone')) {
        toast(`Removed the video ${e.name}, ${sv.sizeText(e.size)}, from this browser. The writer stopped sending it`);
      }
    }
    try { localStorage.setItem(REC_TIDIED, String(now)); } catch { /* blocked */ }
  } finally { tidying = false; }
}
// Soon after the page opens, once it's quiet; and daily while it stays open.
setTimeout(() => (window.requestIdleCallback || setTimeout)(() => tidyRecVideos()), 20e3);
setInterval(() => { if (document.visibilityState === 'visible') tidyRecVideos(); }, 3600e3);
window.scribecueTidyVideos = tidyRecVideos; // for the developer tests
let recChecked = 0, recChecking = false, recDamaged = false;
let recUpdatedAt = 0; // when a newer version was last applied on opening, so its toast isn't hidden
// The video sent with a recording file, in the shape a shared project's has.
const recVideoInfo = (v) => (v ? sv.videoInfo({ ...v, type: 'video/mp4' }) : null);
function showRecOffer(info) {
  const b = $('reopenVideo');
  if (!info) { if (b.dataset.rec) { delete b.dataset.rec; b.hidden = true; } return; }
  delete b.dataset.shared;
  delete b.dataset.own;
  b.dataset.rec = JSON.stringify(info);
  b.textContent = `Download the video, ${info.name} (${sv.sizeText(info.size)})`;
  b.dataset.tip = 'The writer sent the video with the recording file. It downloads once, into this browser';
  b.hidden = !!S.videoFile;
}
// Opens the video kept here for a recording, or offers to download it. Resolves to whether
// it opened.
async function noteRecordingVideo(r) {
  const info = recVideoInfo(r.video);
  const ready = S.videoFile && sameVideo(r.media, { name: S.videoFile.name, duration: S.hasVideo ? video.duration : null }, r.video);
  if (!info || !r.drive || ready) { showRecOffer(null); return !!ready; }
  if (recVideos()[info.id]?.removed) {
    toast(`The writer stopped sending ${info.name}, so it was removed from this browser. Open your own copy with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}. Your takes are kept`);
    if (r.media) offerReopen(r.media);
    return false;
  }
  const h = await keptVideo(info);
  if (S.mode !== 'record') return false;
  // Another video is open, such as the one an earlier version sent: offered, not swapped.
  if (S.videoFile) {
    toast(`The writer sent a new video, ${info.name}. Click to ${h ? 'open' : 'download'} it`, () => (h ? openKept(info, h).then(() => noteRecVideo(info, r)) : getSharedVideo(info, r)));
    return false;
  }
  if (h) { await openKept(info, h); noteRecVideo(info, r); return true; }
  showRecOffer(info);
  return false;
}
// Starts watching the recording just opened for new versions, if it was sent through Drive.
function watchRecording(r, name) {
  recWatch = r.drive && r.project ? { project: r.project, version: r.version || 1, drive: r.drive, name } : null;
  const k = recVideos();
  if (r.video && k[r.video.id] && !k[r.video.id].removed) { k[r.video.id].opened = Date.now(); saveRecVideos(k); }
  recNewer = null; recDamaged = false; recChecked = 0;
  updateInd();
  if (recWatch) checkRecording(true);
}
// opening: the recording has just opened, so a newer version is applied straight away rather
// than offered. Once it's open, the narrator chooses when.
// For the toasts when the writer stops: what happens to the video kept here.
function keptNote(at) {
  const mine = Object.values(recVideos()).filter((e) => e.project === at.project);
  if (mine.some((e) => !e.removed)) return ` The video will be removed from this browser after ${KEEP_DAYS} days without being opened`;
  return mine.length ? ` Its video was removed from this browser, so open your own copy with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}` : '';
}
async function checkRecording(opening = false) {
  const at = recWatch;
  if (!at || recChecking || S.mode !== 'record' || !navigator.onLine) return;
  if (recorder.active || recorder.checking) return; // never mid-take: the next check catches up
  recChecking = true;
  recChecked = Date.now();
  try {
    // Gone, refused or offline: carry on with what's here, and try again later.
    const res = await fetch(videoUrl(at.drive.id), { cache: 'no-store' }).catch(() => null);
    if (res?.status === 404 && opening && recWatch === at) {
      recWatch = null;
      toast(`The writer has stopped sending updates to this recording file.${keptNote(at)}`);
    }
    if (!res?.ok || recWatch !== at) return;
    let json;
    try { json = await openSealedRecording(at.drive.key, at.project, await res.arrayBuffer()); } catch {
      if (!recDamaged) toast('The latest version in the writer’s Google Drive couldn’t be read. Carry on with this one, and tell the writer');
      recDamaged = true;
      return;
    }
    if (recWatch !== at) return;
    const step = versionStep(at, json);
    if (step === 'ended') {
      recWatch = null;
      toast(`The writer started a new recording file, so this one won’t get new versions. Ask them for the new one.${keptNote(at)}`);
    } else if (step === 'newer') {
      let r;
      try { r = fromRecordingFile(json); } catch { return; }
      if (recNewer?.r.version === r.version) return;
      recNewer = { r, raw: json };
      // Applied at once on opening, unless something's in the way, such as a dialog.
      if (opening && !recorder.active && !document.querySelector('dialog[open]')) { recChecking = false; updateRecording(true); return; }
      updateInd();
      const n = r.blocks.filter((b) => b.pickup).length;
      toast(`Version ${r.version} of the recording file is ready${n ? `, with ${n} pickup${n === 1 ? '' : 's'}` : ''}. Click to update. Takes carry over`, updateRecording);
    }
  } finally { recChecking = false; }
}
// Updates to the newer version waiting, as opening its recording file would.
async function updateRecording(opening = false) {
  if (opening) recUpdatedAt = Date.now();
  const n = recNewer, at = recWatch;
  if (!n || !at || S.mode !== 'record') return;
  if (recorder.active) { toast('Finish the take first, then update'); return; }
  act('Update the recording file');
  await stopJob();
  await recorder.close();
  pushUndo();
  await enterRecording(n.r, at.name, n.raw);
  const k = n.r.blocks.filter((b) => b.pickup).length;
  toast(`${opening ? `Updated to version ${n.r.version}, the latest in the writer’s Google Drive` : `Updated to version ${n.r.version}`}${k ? `. ${k} pickup${k === 1 ? '' : 's'} to record: press P to go to the next` : ''}`);
  setTimeout(() => noteRecordingVideo(n.r), 2500);
}
setInterval(() => { if (recWatch && document.visibilityState === 'visible' && Date.now() - recChecked >= CHECK_EVERY) checkRecording(); }, 30e3);
window.addEventListener('focus', () => { if (recWatch && Date.now() - recChecked > 30e3) checkRecording(); });

const FETCH_FAILED = {
  gone: 'The video is no longer in the owner’s Google Drive. Ask them to send it again',
  unsupported: 'This browser can’t keep the video. Update it, or use Chrome, Edge, Firefox or Safari',
  refused: 'Google Drive didn’t let the video download. Try again later. If it keeps happening, ask the owner to send it again',
  damaged: 'The video that downloaded doesn’t match the project. Ask the owner to send it again',
};
const OWN_FAILED = {
  gone: 'The video is no longer in your Google Drive. Open your own copy',
  refused: 'Google Drive didn’t let the video download. Try again later',
  damaged: 'The video that downloaded doesn’t match the project. Add it to Google Drive again from a computer that has it',
};
// rec: a recording file's video, sent through Drive (see recVideos), rather than a shared
// project's. own: the project's own, in this Google account (projectvideo.js).
async function getSharedVideo(info, rec = null, own = false) {
  if (!info) return;
  if (!navigator.storage?.getDirectory) {
    toast('This browser can’t keep the video. Update it, or use Chrome, Edge, Firefox or Safari');
    return;
  }
  if (!sv.roomFor(info.size, 0, await navigator.storage.estimate?.().catch(() => null))) {
    toast(`There isn’t room for the video in this browser. It needs ${sv.sizeText(info.size)}. Free up some disk space, then try again`);
    return;
  }
  navigator.storage.persist?.().catch(() => {});
  const copy = shared, project = S.projectId;
  if (own) noteOwnVideo(info.id, { project, name: info.name, size: info.size, opened: Date.now() });
  else if (rec) noteRecVideo(info, rec); else noteKept(info.id, S.projectId);
  const ok = await asJob(() => new Promise((resolve) => {
    const w = new Worker(new URL('./sharedvideo-worker.js', import.meta.url), { type: 'module' });
    const total = sv.sizeText(info.size);
    const show = (done) => { jobBar.value = done / info.size; jobText.textContent = `Downloading the video: ${Math.floor((100 * done) / info.size)}% of ${total}`; jobBox.hidden = false; };
    const end = (v, msg) => { w.terminate(); videoRun = null; if (msg) toast(msg); resolve(v); };
    videoRun = { abort: () => w.postMessage({ op: 'stop' }) };
    show(0);
    w.onmessage = ({ data: m }) => {
      if (m.op === 'progress') show(m.done);
      else if (m.op === 'token') videoToken(m.fresh).then((token) => w.postMessage({ op: 'token', token }));
      else if (m.op === 'fetched') end(true);
      else if (m.op === 'stopped') end(false, 'Download stopped. It carries on from there next time');
      else {
        if (m.code === 'damaged') dropKeptVideo(info.id);
        const why = (own && OWN_FAILED[m.code]) || FETCH_FAILED[m.code];
        end(false, why && rec ? why.replace(/the owner/g, 'the writer').replace(/the project/g, 'the recording file') : why || 'Couldn’t download the video: the connection dropped. Click Download to carry on');
      }
    };
    w.onerror = () => end(false, 'Couldn’t download the video. Try again');
    w.postMessage({ op: 'fetch', url: own ? ownVideoUrl(info.id) : videoUrl(info.id), key: info.key, info, signed: own });
  }), own ? 'Download the project’s video' : rec ? 'Download the recording’s video' : 'Download the shared video');
  if (!ok || shared !== copy || own && (S.projectId !== project || S.driveVideo?.id !== info.id) || rec && (S.mode !== 'record' || recWatch && recWatch.project !== rec.project)) return;
  const h = await keptVideo(info);
  if (!h) return toast('Couldn’t download the video. Try again');
  if (!S.videoFile || !sv.isShared(info, S.videoFile)) await openKept(info, h);
  if (rec) await dropReplaced(rec.project, info.id);
  if (own) for (const [id, e] of Object.entries(ownVideos())) if (id !== info.id && e.project === project) await deleteVideos([id]);
  toast(`Downloaded ${info.name}. It stays in this browser for next time`);
}

// For the Share window: what can be done with the video now.
function videoState() {
  const owner = !!shared && myShare?.link === 'owner', info = sharedVideo(), ready = readyVideo();
  const open = S.videoFile ? { name: S.videoFile.name, size: S.videoFile.size } : null;
  return {
    owner, available: canShareVideo(), drive: driveOn() && canProjects(), sending: sendingVideo,
    // With the full video open and its smaller copy sent, others have the right one.
    open: open && ready && info?.id === ready.id ? { name: info.name, size: info.size } : open,
    shared: info, ready, kept: isOwnVideo(info),
  };
}
// The project's own video in Drive, when it's what sending would send: the one open, or none is.
const readyVideo = () => (S.driveVideo && (!S.videoFile || inDriveAlready(S.driveVideo, S.videoFile)) ? S.driveVideo : null);
// Whether a shared video is the owner's own copy, which is never deleted by stopping. Checked
// against the project too, not only the shared note, which anyone who can edit can write.
const isOwnVideo = (info) => !!info && (info.kept === true || S.driveVideo?.id === info.id);
// Others can't have it any more: made private again, or deleted if it was only for them.
const releaseVideo = (info) => (isOwnVideo(info) ? makePrivate(info.id) : deleteVideo(info.id));
const ownToShare = (v) => JSON.stringify({ ...sv.videoInfo(v), kept: true });
// Where the owner's own video is goes with the shared project's keys, which Google Drive
// keeps the same in their browsers (drivesync.js), so each of them can offer it.
function noteShareVideo() {
  const id = S.projectId;
  if (sharedLib?.getShare(id)?.link !== 'owner') return;
  const driveVideo = S.driveVideo ? JSON.stringify(S.driveVideo) : '';
  if (sharedLib.getShare(id).driveVideo !== driveVideo) sharedLib.noteShare(id, { driveVideo, driveVideoAt: Date.now() });
}
function takeShareVideo(record) {
  if (typeof record.driveVideo !== 'string') { if (S.driveVideo) noteShareVideo(); return; }
  let v = null;
  try { v = cleanProjectVideo(JSON.parse(record.driveVideo || 'null')); } catch { /* damaged */ }
  S.driveVideo = v;
  if (v && !S.videoFile) S.projectMedia = v.source ? { ...v.source } : { name: v.name, size: v.size, duration: v.duration };
}
// Sends the owner's own video, in their Drive already: it's opened to people with a link.
async function sendOwnVideo(copy, v, old) {
  if (old?.id === v.id) { toast('Others already get this video'); return; }
  sendingVideo = true; shareUi?.update();
  try {
    await openToAnyone(v.id);
    if (shared !== copy) { makePrivate(v.id).catch(() => {}); return; }
    copy.setVideo(ownToShare(v));
    if (old) releaseVideo(old).catch(() => {});
    toast(`Sent ${v.name}. Others can download it when they open the project`);
  } catch (e) {
    toast(e.code === 'gone' ? 'The video is no longer in your Google Drive. Add it again with File → Video in Google Drive' : `Couldn’t send the video: ${e.message}`);
  } finally { sendingVideo = false; shareUi?.update(); }
}
// The owner sends the video open now, in place of any sent before.
async function sendSharedVideo() {
  const copy = shared, file = S.videoFile, old = sharedVideo();
  if (!copy || myShare?.link !== 'owner') return;
  const ready = readyVideo();
  if (!file && !ready) { toast(`Open the video first, with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}`); return; }
  if (!driveOn() || !canProjects()) { toast('Connect Google Drive first. The video is kept there'); return; }
  if (ready) return sendOwnVideo(copy, ready, old);
  if (old && sv.isShared(old, file)) { toast('Others already get this video'); return; }
  sendingVideo = true; shareUi?.update();
  const sent = await asJob(() => sealAndSend(file), 'Send the shared video');
  sendingVideo = false;
  let driveId = sent?.id || '';
  const key = sent?.key;
  if (driveId && shared !== copy) { deleteVideo(driveId).catch(() => {}); driveId = ''; }
  if (driveId) {
    copy.setVideo(JSON.stringify(sv.videoInfo({ id: driveId, key, name: file.name, size: file.size, type: file.type, duration: S.videoFile === file && S.hasVideo ? duration() : null })));
    if (old) releaseVideo(old).catch(() => {});
    toast(`Sent ${file.name}. Others can download it when they open the project`);
  }
  shareUi?.update();
}
// Seals a video and sends it to the Scribecue folder in Google Drive, with progress and Stop
// in the job box. Run inside asJob. Resolves to { id, key }, or null after saying why not.
// own: the project's own video, which stays private to this account.
async function sealAndSend(file, own = false) {
  const key = sv.newKey(), size = file.size, sealedSize = sv.sealedSize(size), count = sv.uploadCount(size);
  // Room in the owner's Drive, before uploading anything. Not known: try, and Drive says.
  const room = sv.driveRoom(sealedSize, await driveSpace().catch(() => null));
  if (!room.ok) { toast(sv.fullText(sealedSize, room.free)); return null; }
  const w = new Worker(new URL('./sharedvideo-worker.js', import.meta.url), { type: 'module' });
  const waiting = new Map();
  w.onmessage = ({ data: m }) => { waiting.get(m.n)?.(m); waiting.delete(m.n); };
  const send = (n, to) => new Promise((ok) => { waiting.set(n, ok); w.postMessage({ op: 'put', file, key, n, ...to }); });
  const ctl = new AbortController();
  videoRun = { abort: () => { ctl.abort(); w.terminate(); for (const ok of waiting.values()) ok({ status: 0 }); waiting.clear(); } };
  const total = sv.sizeText(size);
  const show = (sent) => { jobBar.value = sent / sealedSize; jobText.textContent = `Sending the video: ${Math.floor((100 * sent) / sealedSize)}% of ${total}`; jobBox.hidden = false; };
  show(0);
  try {
    return { id: await uploadVideo({ name: sv.cleanName(file.name) + sv.EXT, sealedSize, count, send, sizes: (n) => sv.uploadPieces(n, size), progress: show, signal: ctl.signal, own }), key };
  } catch (e) {
    toast(e.name === 'AbortError' ? 'Stopped sending the video'
      : e.code === 'unreadable' ? `Couldn’t read ${file.name}. Open it again, then try again`
        : e.code === 'full' ? sv.fullText(sealedSize, null)
        : `Couldn’t send the video: ${e.message}`);
    return null;
  } finally { videoRun = null; w.terminate(); for (const ok of waiting.values()) ok({ status: 0 }); }
}
async function takeOutSharedVideo() {
  const info = sharedVideo();
  if (!info || myShare?.link !== 'owner') return;
  if (isOwnVideo(info)) {
    const copy = shared;
    try { await makePrivate(info.id); } catch (e) { toast(`Couldn’t take the video out: ${e.message}. Others can still download it. Try again`); return; }
    copy.setVideo('');
    shareUi?.update();
    toast('Video taken out. It’s still in your Google Drive, for you only');
    return;
  }
  shared.setVideo('');
  shareUi?.update();
  try { await deleteVideo(info.id); toast('Video taken out, and deleted from your Google Drive. Others open their own copy again'); }
  catch { toast('Video taken out. Delete it from the Scribecue folder in your Google Drive too'); }
}
// The owner opened another video than the one sent: others still get the old one.
function ownerVideoChanged(file) {
  shareUi?.update();
  const info = sharedVideo();
  if (!info || myShare?.link !== 'owner' || sv.isShared(info, file) || S.driveVideo?.id === info.id && inDriveAlready(S.driveVideo, file)) return;
  toast(`Others still get ${info.name}. Click to send them this video instead`, () => shareUi?.open());
}

// ---- the project's own video in Google Drive (projectvideo.js)
//
// The writer can keep the video beside a project saved to Drive. It's encrypted here, and
// stays private to their Google account. On another computer it downloads once, with a click,
// into the browser's own storage, and opens with the project from then on.
const OWN_VIDEOS = 'scribecue.projectVideos'; // Drive id → { project, name, size, opened }, for each copy kept here
function ownVideos() { try { return JSON.parse(localStorage.getItem(OWN_VIDEOS)) || {}; } catch { return {}; } }
function noteOwnVideo(id, entry) {
  const k = ownVideos();
  if (entry) k[id] = entry; else if (id in k) delete k[id]; else return;
  try { localStorage.setItem(OWN_VIDEOS, JSON.stringify(k)); } catch { /* blocked */ }
}
// The button in the empty video area that downloads the project's video.
function showOwnOffer(info) {
  const b = $('reopenVideo');
  if (!info) { if (b.dataset.own) { delete b.dataset.own; b.hidden = true; } return; }
  delete b.dataset.shared;
  delete b.dataset.rec;
  b.dataset.own = '1';
  b.textContent = `Download the video, ${info.name} (${sv.sizeText(info.size)})`;
  b.dataset.tip = 'The project’s video, from your Google Drive. It downloads once, into this browser';
  b.hidden = !!S.videoFile;
}
const getProjectVideo = () => (S.driveVideo ? getSharedVideo(S.driveVideo, null, true) : undefined);
// Opens the copy of the project's video kept here, or offers to download it. Not when this
// browser knows the writer's own file, which it offers to reopen instead. said: how the toast
// starts, such as what was just opened; without it, only the button shows.
async function noteProjectVideo(said = '') {
  const info = S.driveVideo, id = S.projectId, media = S.projectMedia;
  const still = () => S.driveVideo === info && S.projectId === id && (!myShare || myShare.link === 'owner') && S.mode !== 'record' && !(S.videoFile && isProjectVideo(media, S.videoFile));
  if (!info || !still()) return;
  const sent = sharedVideo();
  if (sent && sent.id !== info.id) return; // the shared project has another, which is offered instead
  if (media && await handleStore.get(mediaKey(media))) return;
  const h = await keptVideo(info);
  if (!still()) return;
  if (h && !S.videoFile) {
    await openKept(info, h);
    noteOwnVideo(info.id, { project: id, name: info.name, size: info.size, opened: Date.now() });
    if (said) toast(`${said} and its video, ${info.name}`);
    return;
  }
  if (!canProjects()) return;
  // Only offered when this Google account has it: a project or QC package from someone else
  // may name a video that only they can reach. Offline, it's offered anyway.
  const there = await projectInfo(info).catch(() => undefined);
  if (!still()) return;
  if (there === null || there?.trashed) {
    if (said && media) toast(`${said}. Its video isn’t in the Google Drive connected here. Open your own copy with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}`);
    return;
  }
  if (S.videoFile) { toast(`${said || 'This project’s video'}${said ? '. Its video, ' : ', '}${info.name}, is in your Google Drive. Click to ${h ? 'open' : 'download'} it`, () => (h ? openKept(info, h) : getProjectVideo())); return; }
  showOwnOffer(info);
  if (said) toast(`${said}. Download its video, ${info.name}, from the video area`);
}

const driveVideoDlg = $('driveVideoDlg');
// File → Video in Google Drive…: add the project's video, swap it, or delete it.
async function openDriveVideo() {
  act('Video in Google Drive');
  closeMenus();
  const no = driveNotReady();
  if (no) return toast(no);
  if (S.reviewId) return toast('A QC package’s video stays with the writer’s project');
  if (S.mode === 'record') return toast('Pick Write first. The video is kept with the project');
  if (myShare && !S.driveVideo) return toast('This project is shared, so send its video from Share. Click to open it', () => shareUi?.open());
  if (!inDrive() && !S.driveVideo) return toast('Save the project to Google Drive first. Click to save it there', () => saveToDrive());
  if (!(await driveForProjects())) return;
  setSmall(false, 'driveVid');
  chosenCopy = null;
  recFfmpeg = undefined;
  ffmpegNarrator().then((can) => { recFfmpeg = can; if (driveVideoDlg.open) showDriveVideo(); });
  showDriveVideo();
  if (!driveVideoDlg.open) driveVideoDlg.showModal();
}
function showDriveVideo() {
  const t = windowText({ video: S.driveVideo, open: S.videoFile, openKeys: IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O' });
  $('driveVidNow').textContent = t.now;
  $('driveVidGo').hidden = !t.go;
  $('driveVidGo').textContent = t.go;
  $('driveVidDelete').hidden = !t.remove;
  paintSmall('driveVid', t.go ? offerFor() : null, (n) => smallName(n, SMALL_HEIGHT));
}
$('driveVidSmall').addEventListener('click', () => { setSmall(true, 'driveVid'); showDriveVideo(); });
$('driveVidAsIs').addEventListener('click', () => { setSmall(false, 'driveVid'); showDriveVideo(); });
$('driveVidClose').addEventListener('click', () => driveVideoDlg.close());
driveVideoDlg.addEventListener('click', (e) => { if (e.target === driveVideoDlg) driveVideoDlg.close(); });
$('driveVidGo').addEventListener('click', async () => {
  const file = S.videoFile, id = S.projectId, old = S.driveVideo;
  if (!file) return showDriveVideo();
  const secs = S.hasVideo ? duration() : null, small = !!offerFor() && pressed('driveVidSmall');
  if (small && recFfmpeg === undefined) recFfmpeg = await ffmpegNarrator();
  const chosen = chosenCopy;
  if (small && recFfmpeg !== true && !chosen) return toast('Make the smaller copy with the command, then choose it. Or choose As it is');
  driveVideoDlg.close();
  const made = await asJob(async () => {
    const copy = !small ? null : recFfmpeg === true ? await makeNarratorCopy(file, true) : chosen;
    if (small && !copy) return null;
    const out = copy?.file || file;
    try {
      const up = await sealAndSend(out, true);
      return up && projectVideo({ ...up, file: out, duration: copy ? copy.duration : secs, source: copy ? { name: file.name, size: file.size, duration: secs } : null });
    } finally { copy?.remove?.(); }
  }, 'Add the project’s video to Google Drive');
  if (!made) return;
  // Another project opened meanwhile: it belongs to neither now.
  if (S.projectId !== id) {
    deleteVideo(made.id).catch(() => {});
    toast('Another project was opened while the video was being added, so it wasn’t kept. Open the project again, then try again');
    return;
  }
  const sent = sharedVideo(), swap = !!old && sent?.id === old.id && myShare?.link === 'owner';
  S.driveVideo = made;
  noteShareVideo();
  changed();
  // Others had the old one: they get this one instead.
  let told = '';
  if (swap) {
    const copy = shared;
    try { await openToAnyone(made.id); copy.setVideo(ownToShare(made)); } catch { copy.setVideo(''); told = '. Others can’t download it yet: send it from Share'; }
    shareUi?.update();
  }
  if (old) deleteVideo(old.id).catch(() => {});
  toast(`Added ${made.name} to your Google Drive. It opens with the project on any computer you connect${told}`);
});
// Deletes only the video. The project says so straight away, so nothing offers it again.
$('driveVidDelete').addEventListener('click', async () => {
  const info = S.driveVideo, id = S.projectId;
  if (!info) return;
  const others = () => sharedVideo()?.id === info.id && myShare?.link === 'owner';
  if (!confirm(`Delete ${info.name} from your Google Drive? This can’t be undone. The project and its script stay. Other computers${others() ? ', and the people you share the project with,' : ''} will need their own copy of the video.`)) return;
  $('driveVidDelete').disabled = true;
  try { await deleteVideo(info.id); } catch (e) {
    toast(`Couldn’t delete the video: ${e.message}. It’s still in your Google Drive`);
    return;
  } finally { $('driveVidDelete').disabled = false; }
  if (S.projectId === id && S.driveVideo?.id === info.id) {
    const media = mediaNow();
    if (others()) shared.setVideo('');
    S.driveVideo = null;
    noteShareVideo();
    shareUi?.update();
    S.projectMedia = media;
    showOwnOffer(null);
    changed();
  }
  driveVideoDlg.close();
  toast(`Deleted ${info.name} from your Google Drive. The project is still there`);
});

// ---- projects in Google Drive (googledrive.js)
//
// Save to Google Drive makes the project's home a file in the Scribecue folder in Drive:
// saving and autosave go there from then on. Open from Google Drive lists the projects
// Scribecue saved there, from any computer.

function driveNotReady() {
  if (!canDrive()) return 'This copy of Scribecue isn’t set up to connect Google Drive';
  if (!canMakeFiles()) return 'Your changes reach the shared project as you make them. Its owner saves the file';
  return '';
}
// Connects first if needed, with access to projects. Must be called straight from a click.
async function driveForProjects() {
  if (canProjects()) return true;
  if (!(await connectDrive())) return false;
  if (canProjects()) return true;
  toast('Google Drive didn’t let Scribecue keep projects there. Connect again, and allow it');
  return false;
}

async function saveToDrive(typed = '') {
  act('Save to Google Drive');
  closeMenus();
  const no = driveNotReady();
  if (no) return toast(no);
  if (S.reviewId) return toast('QC packages stay as files. Save it with ⌘S');
  if (S.mode === 'record') return toast('Takes are kept as you record them. Export the narration when you’re done');
  if (inDrive()) return saveProject();
  if (!S.cues.length && !S.comments.length && !S.bookmarks.length && !S.dirty) return toast('Nothing to save yet');
  // A project that's never been saved gets a name first.
  if (!typed && neverSaved()) {
    const pick = await askFirstSave({ driveOnly: true });
    if (!pick) return;
    typed = pick.name;
  }
  if (!(await driveForProjects())) return;
  toast('Saving to Google Drive…');
  try {
    const data = projectFileData();
    const h = await createProject(`${typed || baseName()}${PROJECT_EXT}`, data instanceof Blob ? data : new Blob([data], { type: 'application/json' }));
    S.handle = h;
    handleStore.set(h);
    noteRecent(h);
    Object.assign(AUTO, { permission: 'granted', error: '' });
    projectSaved(h.name);
    showAutosave();
    // Its video can go there too, to open on another computer: offered, never sent unasked.
    if (S.videoFile && !myShare && !inDriveAlready(S.driveVideo, S.videoFile)) toast(`Saved ${h.name} to Google Drive. Changes save there as you work. Click to add its video too`, () => openDriveVideo());
    else toast(`Saved ${h.name} to Google Drive. Changes save there as you work`);
  } catch (e) {
    notice('Project not saved', `Couldn’t save the project to Google Drive: ${e.message}.`);
  }
}

// Not yet saved as a project anywhere: no file to save to, and not opened from or downloaded
// as one (browsers without file access download, so have no file to save to either).
const neverSaved = () => !S.handle && !S.subName.toLowerCase().endsWith(PROJECT_EXT);

// The first save of a new project, when Google Drive is connected: a name, and where it goes.
// Resolves to { where: 'drive' | 'local', name } or null if cancelled. driveOnly: from
// File → Save to Google Drive, which only needs the name. In browsers that can't save to a
// file here, Google Drive comes first, since only it saves as you work.
const firstSaveDlg = $('firstSaveDlg'), firstSaveName = $('firstSaveName'), firstSaveAlways = $('firstSaveAlways');
let firstSaveDone = null;
function askFirstSave({ driveOnly = false } = {}) {
  firstSaveDone?.(null);
  const files = !!window.showSaveFilePicker;
  firstSaveName.value = baseName();
  firstSaveAlways.setAttribute('aria-pressed', 'false');
  $('firstSaveLocal').hidden = driveOnly;
  $('firstSaveLocal').textContent = files ? 'Save on this computer' : 'Download a copy';
  $('firstSaveAlwaysRow').hidden = $('firstSaveAlwaysNote').hidden = driveOnly;
  const driveFirst = driveOnly || !files;
  $('firstSaveDrive').classList.toggle('hl', driveFirst);
  $('firstSaveLocal').classList.toggle('hl', !driveFirst);
  // The highlighted button comes first, and is what Enter does.
  const btns = firstSaveDlg.querySelector('.updbtns');
  btns.prepend(driveFirst ? $('firstSaveDrive') : $('firstSaveLocal'));
  firstSaveDlg.showModal();
  firstSaveName.select();
  return new Promise((done) => { firstSaveDone = done; });
}
function finishFirstSave(where) {
  const done = firstSaveDone;
  firstSaveDone = null;
  if (where && firstSaveAlways.getAttribute('aria-pressed') === 'true') {
    setSaveNew(where);
    toast(where === 'drive' ? 'New projects save to Google Drive. Change this in Settings, under Google Drive' : 'New projects save on this computer. Change this in Settings, under Google Drive');
  }
  const name = projectName(firstSaveName.value, baseName());
  if (firstSaveDlg.open) firstSaveDlg.close();
  done?.(where ? { where, name } : null);
}
firstSaveAlways.addEventListener('click', () => firstSaveAlways.setAttribute('aria-pressed', String(firstSaveAlways.getAttribute('aria-pressed') !== 'true')));
$('firstSaveDrive').addEventListener('click', () => finishFirstSave('drive'));
$('firstSaveLocal').addEventListener('click', () => finishFirstSave('local'));
$('firstSaveCancel').addEventListener('click', () => finishFirstSave(null));
firstSaveDlg.addEventListener('close', () => finishFirstSave(null));
firstSaveDlg.addEventListener('click', (e) => { if (e.target === firstSaveDlg) finishFirstSave(null); });
firstSaveName.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  firstSaveDlg.querySelector('.updbtns .hl').click();
});
firstSaveDlg.addEventListener('keydown', (e) => e.stopPropagation());

const driveDlg = $('driveDlg'), driveFind = $('driveFind');
let driveFiles = [], driveAdding = false;
let driveVideos = null; // { known, there } once it's known which projects have their video in Drive
let driveTab = 'all'; // which of videoTabs shows
let driveCheck = null; // stops the check for that, while it runs
const DRIVE_VIDEOS = 'scribecue.driveVideos'; // see isKnown in driveprojects.js
// The Drive list opens a project, or, from the Add window, adds one to it.
const DRIVE_TEXT = {
  open: ['Open from Google Drive', $('driveIntro').textContent],
  add: ['Add from Google Drive', 'Projects you saved to the Scribecue folder in your Google Drive. Choose one to add its blocks to this project.'],
};
async function openFromDrive(add = false) {
  closeMenus();
  if (!canDrive()) return toast('This copy of Scribecue isn’t set up to connect Google Drive');
  if (!(await driveForProjects())) return;
  driveAdding = add;
  [$('driveTitle').textContent, $('driveIntro').textContent] = DRIVE_TEXT[add ? 'add' : 'open'];
  driveCheck?.abort();
  driveCheck = driveVideos = null;
  driveTab = 'all';
  $('driveTabs').hidden = true;
  driveFiles = [];
  driveFind.value = '';
  $('driveList').replaceChildren();
  $('driveEmpty').hidden = false;
  $('driveEmpty').textContent = 'Looking in Google Drive…';
  if (!driveDlg.open) driveDlg.showModal();
  driveFind.focus();
  try {
    const files = await listProjects();
    if (!driveDlg.open || driveAdding !== add) return;
    driveFiles = files;
    // Adding only takes a project's blocks, so its video doesn't matter there.
    if (!add && files.length) await checkDriveVideos();
    else renderDrive();
  } catch (e) {
    $('driveEmpty').textContent = `Couldn’t list your projects: ${e.message}.`;
  }
}
// Finds which projects have their video in Drive, then adds the tabs. Every project shows
// meanwhile. Only projects that changed since the last time are read, a few at once.
async function checkDriveVideos() {
  const stop = driveCheck = new AbortController(), files = driveFiles;
  renderDrive();
  let known = {};
  try { known = stillThere(JSON.parse(localStorage.getItem(DRIVE_VIDEOS)) || {}, files); } catch { /* damaged or blocked */ }
  const todo = files.filter((f) => !isKnown(known, f));
  const next = async () => {
    for (let f; !stop.signal.aborted && (f = todo.shift());) {
      try {
        const video = cleanProjectVideo(JSON.parse(await readProject(f.id, stop.signal)).driveVideo)?.id || '';
        known[f.id] = { rev: f.headRevisionId, video };
      } catch { /* listed as not checked */ }
    }
  };
  const [there] = await Promise.all([listProjectVideos(stop.signal).catch(() => null), ...Array.from({ length: 4 }, next)]);
  try { localStorage.setItem(DRIVE_VIDEOS, JSON.stringify(known)); } catch { /* blocked */ }
  if (driveCheck !== stop) return;
  driveCheck = null;
  if (there) driveVideos = { known, there };
  renderDrive();
}
function stopDriveCheck() { driveCheck?.abort(); driveCheck = null; }
const driveTabsFor = (files) => videoTabs(files, driveVideos.known, driveVideos.there);
const pickDriveTab = () => { if (driveVideos) driveTab = tabToShow(driveTabsFor(filterProjects(driveFiles, driveFind.value)), driveTab); };
function renderDrive() {
  const found = filterProjects(driveFiles, driveFind.value), list = $('driveList');
  const row = (f) => {
    const b = document.createElement('button');
    b.className = 'wzcard wzchoice sharedrow';
    b.dataset.id = f.id;
    const body = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = f.name;
    const facts = document.createElement('span');
    facts.className = 'dim small sharedfacts';
    facts.textContent = `Saved ${whenText(Date.parse(f.modifiedTime))}`;
    body.append(name, facts);
    b.append(body);
    b.setAttribute('aria-label', `${f.name}. ${facts.textContent}`);
    b.addEventListener('click', () => (driveAdding ? addDriveProject(f) : openDriveProject(f)));
    return b;
  };
  const on = list.contains(document.activeElement) ? document.activeElement.dataset.id : '';
  const tabs = driveVideos ? driveTabsFor(found) : [];
  const shown = driveVideos ? tabs.find((t) => t.key === driveTab)?.files || [] : found;
  const bar = $('driveTabs'), onTab = bar.contains(document.activeElement);
  bar.hidden = !tabs.length;
  bar.replaceChildren(...tabs.map(({ key, title, files }) => {
    const b = document.createElement('button'), n = document.createElement('span');
    n.className = 'tabcount';
    n.textContent = files.length;
    b.append(`${title} `, n);
    b.setAttribute('aria-pressed', String(key === driveTab));
    b.addEventListener('click', () => { driveTab = key; renderDrive(); });
    return b;
  }));
  if (onTab) (bar.querySelector('[aria-pressed="true"]') || driveFind).focus();
  // As tall as All needs, so the tabs stay put when another is chosen.
  list.style.setProperty('--rows', Math.max(0, ...tabs.map((t) => t.files.length)));
  list.replaceChildren(...shown.map(row));
  if (on) ([...list.querySelectorAll('.sharedrow')].find((b) => b.dataset.id === on) || driveFind).focus();
  const empty = $('driveEmpty');
  empty.hidden = shown.length > 0 && !driveCheck;
  empty.textContent = shown.length ? 'Checking which have their video in Google Drive…' : driveVideos && driveFiles.length && !driveFind.value.trim() ? (driveTab === 'with' ? 'No projects have their video in Google Drive yet. File → Video in Google Drive… adds the open project’s.' : 'Every project here has its video in Google Drive.') : driveFiles.length ? 'Nothing here matches.' : 'No projects in Google Drive yet. File → Save to Google Drive puts the open one there.';
}
async function openDriveProject(f) {
  act('Open a project from Google Drive');
  stopDriveCheck();
  const h = driveHandle({ id: f.id, name: f.name, revision: f.headRevisionId });
  try {
    $('driveEmpty').hidden = false;
    $('driveEmpty').textContent = `Opening ${f.name}…`;
    const file = await h.getFile();
    driveDlg.close();
    openProject(file, h);
  } catch (e) {
    $('driveEmpty').textContent = `Couldn’t open ${f.name}: ${e.code === 'gone' ? 'it’s no longer in Google Drive' : e.message}.`;
  }
}
driveFind.addEventListener('input', () => { pickDriveTab(); renderDrive(); });
$('driveClose').addEventListener('click', () => driveDlg.close());
driveDlg.addEventListener('close', stopDriveCheck);
driveDlg.addEventListener('click', (e) => { if (e.target === driveDlg) driveDlg.close(); });
document.addEventListener('keydown', (e) => {
  if (!driveDlg.open) return;
  e.stopPropagation();
  if (e.key === 'Enter' && e.target === driveFind) { e.preventDefault(); $('driveList').querySelector('.sharedrow')?.click(); }
}, true);

// ---- Recents
//
// Project files opened or saved lately, newest first, with the browser's link to each, so a
// click opens one again (Chrome and Edge only; elsewhere the File menu has no Recents).
// Taking one off the list leaves the file alone.
const RECENTS_OK = typeof window.showOpenFilePicker === 'function' && 'FileSystemFileHandle' in window;
$('recentsItem').hidden = !RECENTS_OK;
$('openDriveItem').hidden = $('saveDriveItem').hidden = $('driveVideoItem').hidden = !canDrive();
let recentsQueue = Promise.resolve();
const recentsList = async () => (await handleStore.get('recents')) || [];
const changeRecents = (fn) => (recentsQueue = recentsQueue.then(async () => {
  await handleStore.set(await fn(await recentsList()), 'recents');
}).catch(() => {}));
function noteRecent(h, name = h?.name) {
  if (!RECENTS_OK || !['file', 'drive'].includes(h?.kind) || !name) return;
  const kept = h.kind === 'drive' ? h.ref() : h;
  changeRecents(async (list) => {
    const same = async (e) => (isDriveRef(e.handle) ? h.kind === 'drive' && e.handle.id === h.id : h.kind === 'file' && (await e.handle?.isSameEntry?.(h).catch(() => false)));
    const dup = new Set(await Promise.all(list.map(async (e) => ((await same(e)) ? e : null))));
    return addRecent(list, { handle: kept, name, kind: kindOf(name), at: Date.now() }, (e) => dup.has(e));
  });
}

const recentsDlg = $('recentsDlg'), recentsFind = $('recentsFind');
let recents = [], recentsKind = 'all';
async function openRecents() {
  if (!RECENTS_OK) return toast('Recents needs Chrome or Edge. Open… opens any file');
  closeMenus();
  await recentsQueue;
  recents = await recentsList();
  recentsFind.value = '';
  recentsKind = 'all';
  renderRecents();
  recentsDlg.showModal();
  recentsFind.focus();
}
function renderRecents() {
  // A button for each kind in the list, after All, once there's more than one kind.
  const kinds = KINDS.filter(([k]) => recents.some((e) => e.kind === k));
  if (!kinds.some(([k]) => k === recentsKind)) recentsKind = 'all';
  const group = $('recentsKinds');
  group.hidden = kinds.length < 2;
  group.replaceChildren(...[['all', 'All', 'All'], ...kinds].map(([k, , many]) => {
    const b = document.createElement('button');
    b.textContent = many;
    b.setAttribute('aria-pressed', String(k === recentsKind));
    b.addEventListener('click', () => { recentsKind = k; renderRecents(); });
    return b;
  }));
  const shown = filterRecents(recents, { text: recentsFind.value, kind: recentsKind });
  $('recentsList').replaceChildren(...shown.map((e) => {
    const row = document.createElement('div');
    row.className = 'recentrow';
    const b = document.createElement('button');
    b.className = 'wzcard wzchoice sharedrow';
    const body = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = e.name;
    const facts = document.createElement('span');
    facts.className = 'dim small sharedfacts';
    facts.textContent = `${kindLabel(e.kind)}${isDriveRef(e.handle) ? ' in Google Drive' : ''} · ${whenText(e.at)}`;
    body.append(name, facts);
    b.append(body);
    b.setAttribute('aria-label', `${e.name}. ${facts.textContent}`);
    b.addEventListener('click', () => openRecent(e));
    const del = document.createElement('button');
    del.className = 'recentdel';
    del.textContent = '×';
    del.setAttribute('aria-label', `Remove ${e.name} from Recents`);
    del.dataset.tip = 'Remove from Recents. The file stays where it is';
    del.addEventListener('click', () => removeRecents([e]));
    row.append(b, del);
    return row;
  }));
  const empty = $('recentsEmpty');
  empty.hidden = shown.length > 0;
  empty.textContent = recents.length ? 'Nothing here matches.' : 'Nothing yet. Projects, QC packages, recording files and session packages you open or save show here.';
  $('recentsClear').hidden = !recents.length;
}
async function removeRecents(gone) {
  const focusFind = gone.length > 1 || !recentsDlg.contains(document.activeElement) || document.activeElement.classList.contains('recentdel');
  recents = recents.filter((e) => !gone.includes(e));
  renderRecents();
  if (focusFind) recentsFind.focus();
  await changeRecents((list) => list.filter((e) => !gone.some((g) => g.at === e.at && g.name === e.name)));
}
async function openRecent(e) {
  const h = isDriveRef(e.handle) ? driveHandle(e.handle) : e.handle;
  if (h.kind === 'drive' && !canProjects()) return toast(`${e.name} is in Google Drive. Connect Google Drive in Settings to open it`);
  try {
    let p = await h.queryPermission({ mode: 'read' }).catch(() => 'prompt');
    if (p !== 'granted') p = await h.requestPermission({ mode: 'read' }).catch(() => 'denied');
    if (p !== 'granted') return toast(`Scribecue can’t open ${e.name} without your permission`);
    const file = await h.getFile();
    recentsDlg.close();
    openProject(file, h);
  } catch (err) {
    toast(`Couldn’t open ${e.name}${err.name === 'NotFoundError' || err.code === 'gone' ? ': it has been moved or deleted. × takes it off Recents' : `: ${err.message}`}`);
  }
}
recentsFind.addEventListener('input', renderRecents);
$('recentsClear').addEventListener('click', () => {
  if (confirm('Clear every file from Recents? The files themselves stay where they are.')) removeRecents([...recents]);
});
$('recentsClose').addEventListener('click', () => recentsDlg.close());
recentsDlg.addEventListener('click', (e) => { if (e.target === recentsDlg) recentsDlg.close(); });
// The app's own keys stay off while it's open. Enter in the search opens the first file shown.
document.addEventListener('keydown', (e) => {
  if (!recentsDlg.open) return;
  e.stopPropagation();
  if (e.key === 'Enter' && e.target === recentsFind) { e.preventDefault(); $('recentsList').querySelector('.sharedrow')?.click(); }
}, true);

const isDoc = (name) => isReview(name) || name.toLowerCase().endsWith(PROJECT_EXT) || isRecordingFile(name) || isSessionPackage(name);

function readingSettings() {
  return { ttsVoice: tts.voice || chosenVoice(), ttsBase: tts.base, ttsSkipNotes: tts.skipNotes, ttsSay: voiceLocked() ? ownerSay : everyWords() };
}
function reviewSettings() { return qc() && S.qcSettings ? S.qcSettings : readingSettings(); }
function projectFileData() { const p = projectData(); return S.reviewId ? resaveReview(S.review, p, { includeReviewKey: true }) : JSON.stringify(p, null, 1); }
function clearReview() { endPending(); stopPreviousReading(); S.review = null; S.reviewId = ''; S.reviewAudio = null; S.qcSource = 'video'; storedReview(null); syncQcPermission(); }
// The video the project is saved with: the one open, or the full one when that's its smaller
// copy from Google Drive, or else the one it was saved with before.
function mediaNow() {
  if (isMediaCopy(S.projectMedia, S.videoFile)) return S.projectMedia;
  return S.videoFile ? mediaFor(S.driveVideo, S.videoFile, S.hasVideo ? duration() : null) : S.projectMedia;
}
// Whether this file is the project's video: the one it was saved with, or its copy in Drive.
const isProjectVideo = (media, file) => sameMedia(media, file) || isMediaCopy(media, file) || (isCopy(S.driveVideo, file) && sameMedia(media, S.driveVideo.source));
// The words for every project that the script uses, for its file, or undefined for none.
const saysUsed = () => { const list = usedSay(everySay(), S.cues); return list.length ? list : undefined; };
function projectData() {
  return toProject({
    app: VERSION,
    projectId: S.projectId, reviewHistory: S.reviewHistory, reviewAudio: S.reviewId ? null : S.reviewAudio,
    blocks: S.cues,
    notes: S.notes,
    characters: S.characters,
    scenes: S.scenes,
    words: S.words,
    comments: S.comments,
    bookmarks: S.bookmarks,
    zones: S.zones,
    dialogueEdits: S.laneEdits,
    recording: S.recording,
    ownRecording: S.ownRec,
    driveVideo: S.driveVideo,
    media: mediaNow(),
    settings: { mode: S.mode, offset: S.offset, ...reviewSettings(), ttsSay: saysUsed(),
      ttsDuck: tts.duck, ttsDipDb: tts.dipDb, ttsDipFade: tts.dipFade, ttsMix: tts.mix, extendedAll: S.extendedAll, ttsOff: S.ttsOff },
    view: { playhead: now(), ...(selIdx() >= 0 ? { selected: selIdx() } : {}) },
  });
}

async function restoreAuthorAudio(file = null) {
  const reference = S.reviewAudio, projectId = S.projectId;
  if (!reference || S.reviewId) return false;
  const stillCurrent = () => !S.reviewId && S.projectId === projectId && S.reviewAudio === reference;
  try {
    const saved = file ? null : await storedReview(undefined, reviewAudioKey(projectId, reference.baselineId));
    if (!stillCurrent() || (!file && !saved?.file)) return false;
    const result = await collaborationJob({ task: 'reviewAudio', project: projectData(), file: file || saved.file });
    if (!stillCurrent()) return false;
    S.review = result.review; S.qcSource = 'package';
    syncQcPermission(); configureQcAudio(); updateEditor(); updateInd(); refreshQc();
    return true;
  } catch (error) {
    if (file && stillCurrent()) throw error;
    return false;
  }
}
async function attachAuthorAudio(file) {
  if (S.reviewId || !S.reviewAudio || !qc()) throw new Error('Open the authoring project in QC to locate its original readings');
  const projectId = S.projectId, reference = S.reviewAudio;
  if (!await restoreAuthorAudio(file)) throw new Error('The open project changed. Choose its original readings again');
  const kept = await storedReview({ id: reference.baselineId, file: S.review.file }, reviewAudioKey(projectId, reference.baselineId));
  if (!kept) toast('Original readings opened. Keep the QC package to reopen them next time');
}

function projectSaved(name) {
  S.subName = name;
  S.dirty = false;
  showDocName();
  save();
}

// Ctrl/Cmd+S saves in place once the project has a file; Ctrl/Cmd+Shift+S always asks.
// Browsers that can't save in place download a copy instead.
async function saveProject(as = false) {
  act(as ? 'Save as' : 'Save');
  if (!canMakeFiles()) return toast('Your changes reach the shared project as you make them. Its owner saves the file');
  if (S.reviewId && !S.review) return toast('Reopen the QC package to restore its audio before saving');
  if (S.mode === 'record') return toast('Takes are kept as you record them. Export the narration when you’re done');
  if (!S.cues.length && !S.comments.length && !S.bookmarks.length && !S.dirty) return toast('Nothing to save yet');
  // A new project, with Drive connected: ask where it goes, or go where Settings says.
  let typed = '';
  if (!as && !S.reviewId && neverSaved()) {
    const goes = firstSave();
    if (goes === 'drive') return saveToDrive(baseName());
    if (goes === 'ask') {
      const pick = await askFirstSave();
      if (!pick) return;
      if (pick.where === 'drive') return saveToDrive(pick.name);
      typed = pick.name;
    }
  }
  const text = projectFileData();
  const name = `${typed || baseName()}${S.reviewId ? REVIEW_EXT : PROJECT_EXT}`;
  if (!window.showSaveFilePicker && !(inDrive() && !as)) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    projectSaved(name);
    return toast(`Saved ${name} to your downloads`);
  }
  try {
    let h = as ? null : S.handle;
    if (h && (await h.queryPermission({ mode: 'readwrite' })) !== 'granted' &&
      (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') h = null;
    if (!h) h = await picker('project', { suggestedName: name });
    const was = h.id;
    await writeFile(h, text);
    const copied = h.kind === 'drive' && h.id !== was ? h.id : '';
    S.handle = h;
    handleStore.set(h);
    noteRecent(h);
    Object.assign(AUTO, { permission: 'granted', error: '' });
    projectSaved(h.name);
    if (h.kind !== 'drive') toast(`Saved ${h.name}`);
    else if (copied !== h.id) toast(`Saved ${h.name} to Google Drive`);
  } catch (e) {
    if (e.name !== 'AbortError') notice('Project not saved', `Couldn’t save the project${inDrive() ? ' to Google Drive' : ''}: ${e.message}.`);
  }
}

async function writeFile(h, text) {
  const w = await h.createWritable();
  await w.write(text);
  await w.close();
}

// ---- autosave (see autosave.js)

const AUTO = { can: canAutosave(window), permission: 'prompt', saving: false, error: '', timer: 0, first: 0, held: false };
// A project in Google Drive autosaves in any browser.
const inDrive = () => S.handle?.kind === 'drive';
const canAuto = () => AUTO.can || inDrive();
const DRIVE_LABEL = { saving: 'saving to Drive…', saved: 'saved to Drive' };
// Back online: try a Drive save that couldn't reach Google again.
addEventListener('online', () => { if (inDrive() && AUTO.error) { AUTO.error = ''; scheduleAutosave(); } });

function showAutosave() {
  const st = autosaveState({
    can: canAuto() && canMakeFiles(), file: !!S.handle, permission: AUTO.permission,
    saving: AUTO.saving, dirty: S.dirty, error: AUTO.error, waiting: AUTO.held && $('newerDlg').open,
  });
  const b = $('autosaveBtn');
  b.hidden = !st;
  if (!st) return;
  b.textContent = inDrive() && (st === 'saved' || st === 'saving') ? DRIVE_LABEL[st] : AUTOSAVE_LABEL[st];
  b.dataset.state = st;
  const tip = AUTOSAVE_TIP[st].replace('{mod}', '⌘').replace('{error}', AUTO.error);
  b.dataset.tip = pcKeys(inDrive() ? tip.replace('the project file', 'Google Drive') : tip);
}

// Whether Scribecue may write to the project file now, which the browser asks again
// after a reload.
async function checkWrite() {
  if (!canAuto()) return showAutosave();
  AUTO.permission = S.handle ? await S.handle.queryPermission({ mode: 'readwrite' }).catch(() => 'prompt') : 'prompt';
  showAutosave();
  if (AUTO.permission === 'granted' && S.dirty) scheduleAutosave();
}

function scheduleAutosave() {
  clearTimeout(AUTO.timer);
  if ((S.reviewId && !S.review) || !canAuto() || !canMakeFiles() || !S.handle || AUTO.permission !== 'granted' || AUTO.error) return showAutosave();
  const t = Date.now();
  AUTO.first ||= t;
  AUTO.timer = setTimeout(autosave, nextSave(t, S.lastChange || t, AUTO.first));
  showAutosave();
}

async function autosave() {
  const h = S.handle;
  if (AUTO.saving) return; // the save running now looks again when it's done
  AUTO.first = 0;
  if (!canAuto() || !h || !S.dirty || (S.reviewId && !S.review)) return showAutosave();
  if (AUTO.held) return; // looking at Drive's copy first; it saves after
  // What to write, taken now: another project opened while this waits must never go into this file.
  const gen = S.changeGen, data = projectFileData();
  AUTO.saving = true;
  showAutosave();
  try {
    if ((await h.queryPermission({ mode: 'readwrite' })) !== 'granted') { AUTO.permission = 'prompt'; return; }
    if (h !== S.handle) return;
    await writeFile(h, data);
    AUTO.error = '';
    // Only if nothing changed while it was written; otherwise it goes round again.
    if (h === S.handle && gen === S.changeGen) projectSaved(h.name);
  } catch (e) {
    const first = !AUTO.error;
    AUTO.error = e.name === 'NotFoundError' ? 'the file has been moved or deleted' : e.message || String(e);
    if (e.code === 'offline') { AUTO.error = 'you’re offline. It saves to Google Drive when you’re back'; toast(`Couldn’t save ${h.name} to Google Drive: ${AUTO.error}`); return; }
    const msg = `Couldn’t autosave ${h.name}: ${AUTO.error}. Save with ${IS_MAC ? '⌘S' : 'Ctrl+S'}`;
    if (first) notice('Autosave stopped', msg + '.'); else toast(msg);
  } finally {
    AUTO.saving = false;
    if (S.dirty) scheduleAutosave(); else showAutosave();
  }
}

// A project in Google Drive may have been changed on another computer, or in another
// window, since this one last read or wrote it. Scribecue looks as it opens with the project
// and when you come back to it: with nothing unsaved here, the newer version opens; with
// changes here, it asks. Saving waits while it looks, so it can't save over it as a copy first.
const LOOK_AGAIN = 30000;
let lookedAt = 0;
const newerDlg = $('newerDlg');
async function lookForNewer(now = false) {
  const h = S.handle;
  if (h?.kind !== 'drive' || !driveOn() || !navigator.onLine || AUTO.held || AUTO.saving) return;
  if (shared || S.reviewId || S.mode === 'record' || !canMakeFiles()) return;
  if (!now && (Date.now() - lookedAt < LOOK_AGAIN || document.querySelector('dialog[open]'))) return;
  lookedAt = Date.now();
  AUTO.held = true;
  let asking = false;
  try {
    const meta = await projectInfo(h);
    if (h !== S.handle) return;
    const what = newerInDrive(h.revision, meta, S.dirty);
    if (what === 'open') await openNewer(h, `Opened the newer version of ${meta.name} from Google Drive`);
    else if (what === 'ask') { asking = true; askNewer(h, meta); }
  } catch { /* offline or signed out: it looks again next time */ } finally {
    if (!asking) releaseSaving();
  }
}
function releaseSaving() {
  AUTO.held = false;
  if (S.dirty) scheduleAutosave(); else showAutosave();
}
async function openNewer(h, said) {
  const file = await h.getFile();
  await openProject(file, h, true);
  toast(said);
}
function askNewer(h, meta) {
  $('newerTitle').textContent = `${meta.name} changed on another computer`;
  newerDlg.showModal();
  showAutosave();
  $('newerOpen').focus();
  const choose = async (open) => {
    newerChoose = null;
    if (newerDlg.open) newerDlg.close();
    try {
      if (open && h === S.handle) {
        // This window's changes go into a copy beside it first, so nothing is lost.
        const copy = await createProject(h.name, new Blob([projectFileData()], { type: 'application/json' }));
        noteRecent(copy);
        await openNewer(h, `Opened the newer version of ${meta.name}. Your changes from this window are in ${copy.name}, beside it in Google Drive`);
      }
    } catch (e) {
      toast(`Couldn’t open the newer version of ${meta.name}: ${e.message}. Your changes here are kept`);
    } finally {
      releaseSaving();
      // Keep mine: saving now finds it changed, and saves beside it, as before.
      if (!open && S.dirty) autosave();
    }
  };
  newerChoose = choose;
}
let newerChoose = null;
$('newerOpen').addEventListener('click', () => newerChoose?.(true));
$('newerKeep').addEventListener('click', () => newerChoose?.(false));
// Esc doesn't close it: one of the two has to be chosen. If the browser closes it anyway,
// that's Keep mine, which loses nothing.
newerDlg.addEventListener('cancel', (e) => e.preventDefault());
newerDlg.addEventListener('close', () => newerChoose?.(false));
newerDlg.addEventListener('keydown', (e) => e.stopPropagation());
document.addEventListener('visibilitychange', () => { if (!document.hidden) lookForNewer(); });
addEventListener('focus', () => lookForNewer());

// The status next to the project name: clicking it resumes a paused or failed autosave.
// Autosave is always on, so there's nothing to do otherwise.
try { localStorage.removeItem('scribecue.autosave'); } catch { /* ignore */ } // its old off switch
$('autosaveBtn').addEventListener('click', async (e) => {
  const st = e.currentTarget.dataset.state;
  e.currentTarget.blur();
  if (st !== 'paused' && st !== 'error') return;
  AUTO.error = '';
  try { AUTO.permission = await S.handle.requestPermission({ mode: 'readwrite' }); } catch { AUTO.permission = 'denied'; }
  if (AUTO.permission === 'granted') { toast(`Autosaving to ${S.handle.name}`); autosave(); }
  else { toast(`Scribecue can’t save to ${S.handle.name} without your permission. ⌘S saves it`); showAutosave(); }
});

// Asks before replacing work that isn't saved in a project. It can still be undone.
function okToReplace(what) {
  // A shared project keeps its changes, and stays here to come back to.
  if (myShare) return confirm(`${what}? You’ll leave this shared project. It stays in this browser: open it again from Shared projects.${relay?.unsent() ? ' Your last changes haven’t reached it yet. They’re kept here, and sent when you open it again.' : ''}`);
  if (!S.dirty) return true;
  return confirm(`Your changes to ${S.subName === 'untitled.srt' ? 'this project' : S.subName} aren't saved in a project file. ${what} anyway? You can undo it with ${IS_MAC ? '⌘Z' : 'Ctrl+Z'}.`);
}

async function openProject(file, handle = null, confirmed = false, expectedGeneration = null, attachedAudio = null) {
  noteNames(file.name);
  if (isRecordingFile(file.name) || isSessionPackage(file.name)) noteRecent(handle, file.name);
  if (isRecordingFile(file.name)) return openRecording(file);
  if (isSessionPackage(file.name)) return openSessionPackage(file);
  act(isReview(file.name) ? 'Open a QC package' : 'Open a project');
  let p, review = null;
  if (isReview(file.name)) toast('Opening QC package…');
  try { if (isReview(file.name)) { review = await openReview(file); p = review.parsed; } else p = fromProject(JSON.parse(await file.text())); }
  catch (e) { return toast(`Couldn’t open ${file.name}: ${e instanceof SyntaxError ? 'the file is damaged' : e.message}`); }
  noteRecent(handle, file.name);
  // A saved copy of a shared project kept here: its script may be older than the shared
  // one, and would replace everyone's changes. The shared project opens as it is now, or
  // the file opens on its own, as a project that isn't shared.
  const sharedHere = !review && p.projectId && sharedLib?.getShare(p.projectId);
  if (sharedHere) {
    if (confirm(`${file.name} is a saved copy of a shared project in this browser. Open the shared project as it is now, with everyone’s changes? Cancel opens the file as a separate project that isn’t shared.`)) {
      if (myShare && S.projectId === p.projectId) { toast('That’s the shared project open now. It stays as it is'); return; }
      if (!(await sharingTools.reopen({ record: sharedHere, project: p.projectId }))) return;
      // The owner's file keeps up with the shared project, as autosave writes to it.
      if (sharedHere.link === 'owner') {
        if (sharedHere.driveVideo === undefined && p.driveVideo) { S.driveVideo = p.driveVideo; noteShareVideo(); }
        save();
      }
      if (sharedHere.link === 'owner' && handle) { S.handle = handle; handleStore.set(handle); if (canAuto()) handle.requestPermission({ mode: 'readwrite' }).catch(() => 'prompt').then(checkWrite); }
      toast(`Opened the shared project as it is now, not the copy in ${file.name}`);
      return;
    }
    p.projectId = null; // a project of its own
  }
  // A QC package of a shared project kept here opens on its own too: it's a review of a copy,
  // and its script would otherwise replace everyone's changes.
  const apart = !!review && !!p.projectId && !!sharedLib?.getShare(p.projectId);
  if (apart) p.projectId = null;
  // A Write project checks its voices are here, so wait for the ones that come in as the
  // page opens: Drive may open its newer version before they have.
  if (!review && p.settings.mode === 'write') await voicesSettled();
  if (!confirmed && !okToReplace(`Open ${file.name}`)) return;
  await stopJob();
  await endRecording();
  if (expectedGeneration != null && expectedGeneration !== S.changeGen) return false;
  pushUndo();
  endPending();
  // The project's dip and Video / TTS slider first, as its blocks' dips and volumes build
  // on them, and exact dips from older projects become the difference from its dip.
  const modeBefore = S.mode;
  S.loadingProject = true;
  projectSound(p.settings);
  S.extendedAll = p.settings.extendedAll === true;
  setTtsOff(p.settings.ttsOff === true);
  statsCheck(); // a project opened isn't writing, even one with the same id, such as a QC package back from review
  S.projectId = p.projectId || newIdentity();
  S.reviewHistory = p.reviewHistory || null;
  S.cues = p.blocks.map(revive);
  statsRebase();
  S.handle = handle;
  handleStore.set(handle);
  AUTO.error = '';
  // Opening it is the moment to ask whether autosave may write to it; if the browser won't
  // ask now, autosave waits, paused, for a click.
  if (handle && (AUTO.can || handle.kind === 'drive')) handle.requestPermission({ mode: 'readwrite' }).catch(() => 'prompt').then(checkWrite);
  else showAutosave();
  S.projectMedia = p.media && p.videoCopy ? { ...p.media, copy: p.videoCopy } : p.media;
  S.driveVideo = p.driveVideo;
  showOwnOffer(null);
  S.comments = p.comments;
  S.bookmarks = p.bookmarks;
  S.zones = p.zones || [];
  S.laneEdits = p.dialogueEdits || {};
  applyLaneEdits();
  S.notes = p.notes;
  S.characters = p.characters || [];
  S.scenes = p.scenes || [];
  S.words = p.words;
  S.recording = p.recording;
  S.ownRec = p.ownRecording;
  aiNotesChanged();
  const { mode, offset, ttsSpeed, ttsBase, ttsVoice } = p.settings;
  // Stay out of Write while applying incoming voices: no intermediate fallback may retime blocks.
  setMode('qc', true);
  if (offset != null) setOffset(offset);
  // Projects saved before there was a base speed were read at 100%, with an overall
  // speed for blocks without their own, which becomes the base speed.
  const base = isSpeed(ttsSpeed) ? baseFromSpeed(ttsSpeed, toBase(ttsBase)) : toBase(ttsBase);
  if (base !== tts.base) setTtsOption('base', base);
  if (ttsVoice) setTtsOption('voice', ttsVoice);
  if (typeof p.settings.ttsSkipNotes === 'boolean') setTtsOption('skipNotes', p.settings.ttsSkipNotes);
  // A package reads with its own words. A project does too, and with this browser's others.
  S.qcSettings = { ...readingSettings(), ttsSay: review ? p.settings.ttsSay || [] : mergeSay(everyWords(), p.settings.ttsSay) };
  if (review) for (const c of S.cues) { const r = reviewReading(review, c, S.qcSettings); if (r && c.qcReading == null) c.qcReading = r.offset; }
  S.review = review; S.reviewId = review ? crypto.randomUUID() : ''; S.reviewAudio = review ? null : p.reviewAudio || null; S.qcSource = review ? 'package' : 'video';
  syncQcPermission();
  if (review) { const wanted = S.reviewId; storedReview({ id: wanted, file }).then((saved) => { if (!saved && S.reviewId === wanted) toast('The QC audio could not be kept for recovery. Reopen the package after reloading'); }); } else storedReview(null);
  const missing = voiceReport(S.cues, p.settings, reviewVoices()).some((v) => v.id && !v.available);
  const opening = openingMode(mode, { review: !!review, missingVoice: missing });
  if (opening !== 'qc') setMode(opening, true);
  S.loadingProject = false;
  if (S.mode !== modeBefore) act(`${MODE_NAMES[S.mode]} mode`);
  fitQcAll();
  changed();
  select(S.cues[p.view.selected]?.id ?? S.cues[0]?.id ?? null, { seek: false });
  S.pendingPlayhead = p.view.playhead ?? null;
  const ready = S.videoFile && isProjectVideo(S.projectMedia, S.videoFile);
  if (ready && S.pendingPlayhead != null) { seek(S.pendingPlayhead); S.pendingPlayhead = null; }
  projectSaved(file.name);
  if (review?.live) offerLiveVoices();
  if (!review && S.reviewAudio) {
    const restoring = restoreAuthorAudio(attachedAudio);
    if (attachedAudio) await restoring;
  }
  if (opening === 'qc' && missing && !review && !S.reviewAudio) openQcPlayback();
  toast(`Opened ${file.name} (${plural(S.cues.length)})` + (apart ? ', on its own: it doesn’t change the shared project' : '') + (p.media && !ready && !(p.driveVideo && canProjects())
    ? `. Now open its video, ${p.media.name}, with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}` : ''));
  // A different video is open: this project's one replaces it, if it's remembered.
  if (p.media && !ready && S.videoFile && (await handleStore.get(mediaKey(p.media)) || p.driveVideo && await keptVideo(p.driveVideo))) closeVideo();
  const id = S.projectId;
  if (p.media && !ready) reopenVideo(p.media, { ask: true }).then((ok) => {
    if (ok) toast(`Opened ${file.name} and its video, ${p.media.name}`);
    else if (S.projectId === id) noteProjectVideo(`Opened ${file.name}`);
  });
  return true;
}

// ---- recording files (see record.js and Guides/RECORDING.md)

const recFileDlg = $('recFileDlg');
// 1, 2 and 3, for block numbers in sentences.
const listNums = (n) => (n.length < 2 ? String(n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`);
function askRecordingFile() {
  if (!S.cues.some((c) => c.text.trim())) return toast('Write some blocks first: the recording file holds the script');
  let last = '00:00:00:00';
  try { last = localStorage.getItem('scribecue.recStart') || last; } catch { /* ignore */ }
  $('recFileStart').value = last;
  // The grace this script's last recording file had, or the last one picked.
  let grace = S.recording?.grace;
  if (grace == null) try { grace = readGrace(Number(localStorage.getItem('scribecue.recGrace') ?? GRACE)); } catch { grace = GRACE; }
  $('recFileGrace').value = String(grace);
  $('recFileFps').textContent = String(S.fps);
  $('recFileFresh').setAttribute('aria-pressed', 'false');
  $('recFileFreshRow').hidden = !S.recording?.id;
  // Sending through Google Drive: offered wherever the video could be shared, and on again
  // for a project already sent that way.
  $('recFileDriveRow').hidden = !canShareVideo() || !canDrive();
  $('recFileDrive').setAttribute('aria-pressed', String(!!S.recording?.drive && driveOn() && canProjects()));
  $('recFileDriveStop').hidden = !S.recording?.drive;
  setSmall(true);
  chosenCopy = null;
  recFfmpeg = undefined;
  ffmpegNarrator().then((can) => { recFfmpeg = can; if (recFileDlg.open) showDriveNote(); });
  showRecordingVersion();
  recFileDlg.showModal();
  $('recFileStart').select();
}
// Which version the file will be, and the lines it asks the narrator for again.
function showRecordingVersion() {
  const fresh = $('recFileFresh').getAttribute('aria-pressed') === 'true';
  const next = nextRecording(S.recording, fresh), v = next.version;
  const lines = narratorBlocks().filter((c) => c.text.trim()), picks = pickupsFor(lines, next.sent);
  const nums = picks.flatMap((p, i) => (p ? [idx(lines[i].id) + 1] : []));
  const fixNums = lines.flatMap((c) => (askedAnyway(c, next.sent) === 'fixed' ? [idx(c.id) + 1] : []));
  const fixes = fixNums.length ? ` Script fix${fixNums.length === 1 ? '' : 'es'}, not asked for: block${fixNums.length === 1 ? '' : 's'} ${listNums(fixNums)}.` : '';
  const asks = nums.length ? `It asks for ${nums.length === 1 ? 'a pickup' : `${nums.length} pickups`}: block${nums.length === 1 ? '' : 's'} ${listNums(nums)}.` : '';
  $('recFileVersion').textContent = fresh
    ? `Version 1 of a new recording file. ${asks ? `${asks} ` : ''}Takes of the earlier versions don’t carry over: the narrator starts a new session. It can’t be undone.`
    : v > 1 ? `Version ${v}. ` + (asks ? `${asks} Takes of the other blocks carry over.` : 'It asks for no pickups. Takes carry over.') + fixes : asks;
  $('recFileVersion').hidden = !$('recFileVersion').textContent;
  showDriveNote();
}
const pressed = (id) => $(id).getAttribute('aria-pressed') === 'true';
// The video open, as its recording files know it: the full one, when its smaller copy from Drive is open.
const openVideo = () => { if (!S.videoFile) return null; const { name, size } = mediaFor(S.driveVideo, S.videoFile); return { name, size }; };
// What sending through Drive will do this time, under its button.
function showDriveNote() {
  const note = $('recFileDriveNote'), last = S.recording;
  let text = '';
  if (pressed('recFileDrive')) {
    const plan = sendPlan({ last, fresh: pressed('recFileFresh'), open: openVideo() });
    if (plan.error) text = `Open the video first, with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}. It’s sent with the recording file.`;
    else if (plan.video === 'send' && plan.drops) text = `Sends ${S.videoFile.name} in place of ${plan.drops.name}. Narrators are asked to download it.`;
    else if (plan.video === 'send') text = 'Sends the video first. Send the narrator the recording file once: later versions reach them by themselves.';
    else if (plan.drive.id) text = 'Narrators with the recording file get this version by themselves.';
    else text = 'A new recording file: send it to the narrator. Narrators of the old one are told it’s ended.';
  } else if (last?.drive) text = 'Narrators with the recording file won’t get this version by themselves. Send it to them.';
  note.textContent = text;
  note.hidden = !text || $('recFileDriveRow').hidden;
  showSmall();
}
// ---- the video for the narrator: as it is, or a smaller copy (recdrive.js, smallerOffer)
// Whether ffmpeg in Docker can make the copy: undefined until it says, then true, false, or
// 'old' for one too old to make it, which gets the command as if there were none.
let recFfmpeg;
let chosenCopy = null; // { file, duration }: a copy made with ffmpeg of the writer's own, checked
const offerFor = () => (S.videoFile && S.hasVideo ? smallerOffer({ height: video.videoHeight, size: S.videoFile.size, duration: duration() }) : null);
// p: the window's ids start with it: recFile, or driveVid for the project's own video in Drive.
function setSmall(on, p = 'recFile') {
  $(`${p}Small`).setAttribute('aria-pressed', String(on));
  $(`${p}AsIs`).setAttribute('aria-pressed', String(!on));
}
// What will be sent, when a video is: the smaller copy is offered only when it's worth it.
// Returns null (as it is), 'docker' (ffmpeg in Docker makes it) or 'chosen' (made by hand).
function smallWanted() {
  const plan = sendPlan({ last: S.recording, fresh: pressed('recFileFresh'), open: openVideo() });
  if (!pressed('recFileDrive') || $('recFileDriveRow').hidden || plan.error || plan.video !== 'send' || !offerFor() || !pressed('recFileSmall')) return null;
  return recFfmpeg === true ? 'docker' : 'chosen';
}
function showSmall() {
  const plan = sendPlan({ last: S.recording, fresh: pressed('recFileFresh'), open: openVideo() });
  const offer = !plan.error && plan.video === 'send' && pressed('recFileDrive') && !$('recFileDriveRow').hidden ? offerFor() : null;
  paintSmall('recFile', offer, copyName);
}
// nameFor: what the copy is called, from the video's name.
function paintSmall(p, offer, nameFor) {
  $(`${p}SmallRow`).hidden = !offer;
  if (!offer) return;
  const size = sv.sizeText(S.videoFile.size), small = pressed(`${p}Small`);
  const about = offer.estimate ? `About ${sv.sizeText(offer.estimate)} instead of ${size}.` : `Smaller than ${size}.`;
  const how = recFfmpeg === true ? ' ffmpeg in Docker makes it first, which can take a while for a long film.' : '';
  $(`${p}SmallNote`).textContent = !small ? `${size}.`
    : chosenCopy ? `Sends ${chosenCopy.file.name}, ${sv.sizeText(chosenCopy.file.size)}. It’s as long as the video.` : about + how;
  const cmds = small && (recFfmpeg === false || recFfmpeg === 'old');
  $(`${p}SmallCmds`).hidden = !cmds;
  $(`${p}NoFf`).textContent = recFfmpeg === 'old' ? 'The ffmpeg in Docker is too old to make it. Update Scribecue’s Docker containers, or run this'
    : 'This copy of Scribecue has no ffmpeg to make it. Run this';
  if (cmds) $(`${p}Cmd`).textContent = burnCommand({ video: S.videoFile.name, out: nameFor(S.videoFile.name), opts: narratorJob(SMALL_HEIGHT), rate: ffRate(S.fps), track: S.track || 0 });
}
$('recFileSmall').addEventListener('click', () => { setSmall(true); showSmall(); });
$('recFileAsIs').addEventListener('click', () => { setSmall(false); showSmall(); });
for (const [p, paint] of [['recFile', showSmall], ['driveVid', () => showDriveVideo()]]) {
  $(`${p}CmdCopy`).addEventListener('click', async () => toast(await copyText($(`${p}Cmd`).textContent) ? 'Copied the command' : 'Couldn’t copy: the browser blocked clipboard access'));
  $(`${p}Choose`).addEventListener('click', () => {
    const pick = document.createElement('input');
    pick.type = 'file';
    pick.accept = 'video/*,.mp4,.mov,.mkv,.webm,.m4v';
    pick.addEventListener('change', async () => {
      const f = pick.files?.[0];
      if (!f) return;
      const d = await fileDuration(f);
      if (!sameLength(d, duration())) return toast(`${f.name} is a different length from the video, so ${p === 'recFile' ? 'the narration' : 'the blocks'} would be out of sync. Make the copy again, or send the video as it is`);
      chosenCopy = { file: f, duration: d };
      paint();
    });
    pick.click();
  });
}
// How long a video file is, from its details, without opening it in the player. NaN if the
// browser can't tell.
function fileDuration(f) {
  return new Promise((ok) => {
    const v = document.createElement('video'), url = URL.createObjectURL(f);
    let done = false;
    const end = (d) => { if (done) return; done = true; URL.revokeObjectURL(url); v.removeAttribute('src'); v.load(); ok(d); };
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => end(v.duration);
    v.onerror = () => end(NaN);
    setTimeout(() => end(NaN), 15000);
    v.src = url;
  });
}
// ffmpeg in Docker makes the narrator's copy, which is kept in the browser's own storage until
// it's sent. Run inside a job. Resolves to { file, duration, remove }, or null after saying why.
const COPIES = 'narrator-copies';
// own: for the project's own video in Drive, with the wording and name to match.
async function makeNarratorCopy(file, own = false) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!FF_VIDEOS.includes(ext)) { toast(`ffmpeg can make a smaller copy of an MP4, MOV, MKV or WebM video, not a .${ext} file. Choose As it is`); return null; }
  let stopped = false, dir = null;
  const name = own ? smallName(file.name, SMALL_HEIGHT) : copyName(file.name), gb = sv.sizeText;
  const show = (f, text) => { if (stopped) throw stopped$(); jobBar.value = f; jobText.textContent = text; jobBox.hidden = false; };
  const stopped$ = () => Object.assign(new Error('stopped'), { stopped: true });
  videoRun = { abort: () => { stopped = true; ffXhr?.abort(); if (ffJob) fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); } };
  try {
    if (ffJob) throw new Error('ffmpeg is still making another file. Wait for it, then try again');
    // Copies left from a send that stopped part way go first.
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(COPIES, { recursive: true }).catch(() => {});
    dir = await root.getDirectoryHandle(COPIES, { create: true });
    const { id } = await ffCall('POST', 'jobs', { burn: narratorJob(SMALL_HEIGHT), video: ext, track: S.track || 0, name: name.replace(/\.mp4$/, '') });
    ffJob = id;
    await ffPut(`jobs/${id}/video`, file, (f) => show(0.2 * f, `Sending the video to ffmpeg: ${gb(f * file.size)} of ${gb(file.size)}`));
    await ffRun(id, (f) => show(0.2 + 0.7 * f, `Making the smaller copy: ${Math.round(f * 100)}%`));
    const r = await fetch(`ffmpeg/jobs/${id}/result`);
    if (!r.ok || !r.body) throw new Error(`ffmpeg answered ${r.status}`);
    const total = Number(r.headers.get('content-length')) || 0;
    let got = 0, shown = 0;
    // Progress a few times a second, not for every piece: a long film comes in thousands.
    const count = new TransformStream({ transform(chunk, c) {
      got += chunk.length;
      if (stopped) throw stopped$();
      const now = performance.now();
      if (total && now - shown > 250) { shown = now; show(0.9 + 0.1 * (got / total), `Fetching the smaller copy: ${gb(got)} of ${gb(total)}`); }
      c.enqueue(chunk);
    } });
    const fh = await dir.getFileHandle(name, { create: true });
    await r.body.pipeThrough(count).pipeTo(await fh.createWritable());
    ffJob = null;
    const copy = await fh.getFile(), d = await fileDuration(copy);
    const remove = () => root.removeEntry(COPIES, { recursive: true }).catch(() => {});
    if (!sameLength(d, duration())) {
      await remove();
      toast(`The smaller copy came out a different length from the video, so the ${own ? 'blocks' : 'narration'} would be out of sync. Nothing was sent. Choose As it is`);
      return null;
    }
    return { file: copy, duration: d, remove };
  } catch (e) {
    if (ffJob) { fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); ffJob = null; }
    if (dir) navigator.storage.getDirectory().then((root) => root.removeEntry(COPIES, { recursive: true })).catch(() => {});
    toast(e.stopped || stopped ? 'Stopped making the smaller copy. Nothing was sent'
      : /^unknown burn/.test(e.message) ? 'The ffmpeg in Docker is too old to make the smaller copy. Nothing was sent. Update Scribecue’s Docker containers, or choose As it is'
        : `Couldn’t make the smaller copy: ${e.message}. Nothing was sent`);
    return null;
  } finally { videoRun = null; }
}
$('recFileDrive').addEventListener('click', (e) => {
  if (!pressed('recFileDrive') && (!driveOn() || !canProjects())) {
    toast('Connect Google Drive first, in Settings → Google Drive. The video and the recording file are kept there');
    return;
  }
  e.currentTarget.setAttribute('aria-pressed', String(!pressed('recFileDrive')));
  showDriveNote();
});
$('recFileDriveStop').addEventListener('click', async () => {
  const r = S.recording;
  if (!r?.drive) return;
  if (!confirm('Stop sending this recording file through Google Drive? The video and the recording file are deleted from your Drive. Narrators keep what they have, but get no more versions.')) return;
  const { drive, video, ...kept } = r;
  S.recording = kept;
  changed();
  $('recFileDrive').setAttribute('aria-pressed', 'false');
  $('recFileDriveStop').hidden = true;
  showDriveNote();
  const gone = await Promise.allSettled([deleteVideo(drive.id), ...(video ? [deleteVideo(video.id)] : [])]);
  toast(gone.every((g) => g.status === 'fulfilled') ? 'Stopped sending. The video and the recording file are deleted from your Google Drive'
    : 'Stopped sending. Delete the video and the recording file from the Scribecue folder in your Google Drive too');
});
// Sends a version through Google Drive, with progress in the job box: the video first, if it
// isn't there yet, then the recording file. make(fields) is the recording file with the
// Drive fields given. Resolves to { file, drive, video, moved }, or null after saying why
// not, with nothing left behind in Drive. moved: the file in Drive was gone, so this is a new
// one, which the narrator needs by hand.
let sendingRecording = false;
async function sendRecordingVersion({ project, fresh, make, small = null, chosen = null }) {
  const file = S.videoFile, last = S.recording;
  const plan = sendPlan({ last, fresh, open: openVideo() });
  if (plan.error) { toast(`Open the video first, with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}. It’s sent with the recording file`); return null; }
  if (!driveOn() || !canProjects()) { toast('Connect Google Drive first, in Settings → Google Drive'); return null; }
  if (sendingRecording) { toast('A recording file is still being sent. Wait for it to finish'); return null; }
  sendingRecording = true;
  try {
    return (await asJob(async () => {
      let video = last?.video || null, source = plan.video === 'keep' ? last?.source || null : null;
      const made = [];
      if (plan.video === 'send') {
        // A smaller copy, made now or by hand, in place of the video.
        const copy = small === 'docker' ? await makeNarratorCopy(file) : small === 'chosen' ? chosen : null;
        if (small && !copy) return null;
        const out = copy?.file || file;
        let up;
        try { up = await sealAndSend(out); } finally { copy?.remove?.(); }
        if (!up) return null;
        video = sentVideo({ ...up, file: out, duration: copy ? copy.duration : S.videoFile === file && S.hasVideo ? duration() : null });
        if (copy) source = { name: file.name, size: file.size };
        else if (isCopy(S.driveVideo, file)) source = { name: S.driveVideo.source.name, size: S.driveVideo.source.size };
        made.push(video.id);
      }
      jobText.textContent = 'Sending the recording file'; jobBar.value = 1; jobBox.hidden = false;
      const name = `${baseName()}${REC_DRIVE_EXT}`;
      let drive = plan.drive, moved = false, json;
      const create = async (key) => { const id = await newRecordingFile(name); made.push(id); return { id, key }; };
      try {
        if (!drive.id) drive = await create(drive.key);
        json = make({ drive, video });
        try { await writeRecordingFile(drive.id, await sealRecording(drive.key, project, json)); } catch (e) {
          // Deleted from Drive, or made by another Google account: a new one, sent by hand.
          if (e.code !== 'gone' || made.includes(drive.id)) throw e;
          drive = await create(sv.newKey()); moved = true;
          json = make({ drive, video });
          await writeRecordingFile(drive.id, await sealRecording(drive.key, project, json));
        }
      } catch (e) {
        for (const id of made) deleteVideo(id).catch(() => {});
        toast(`Couldn’t send the recording file: ${e.message}. Nothing was saved`);
        return null;
      }
      if (plan.drops) deleteVideo(plan.drops.id).catch(() => {});
      if (plan.ends && last?.id) sealRecording(plan.ends.key, last.id, endedNote(last.id)).then((b) => writeRecordingFile(plan.ends.id, b)).catch(() => {});
      return { file: json, drive, video, moved, source };
    }, 'Send a recording file through Google Drive')) || null;
  } finally { sendingRecording = false; }
}
$('recFileFresh').addEventListener('click', (e) => {
  e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true'));
  showRecordingVersion();
});
// The script as a narrator gets it: an extended block's marker is too short to record in,
// so its slot runs as long as its reading, up to the next block.
function narratorBlocks() {
  return S.cues.map((c) => (isExt(c) && spoken(c.text) ? { ...c, extended: true } : c));
}
async function saveRecordingFile(sure = false) {
  const start = readTime($('recFileStart').value.trim());
  if (start == null || !(start >= 0)) return toast('That isn’t a timecode. Type it like 00:00:00:00');
  // Starting over can't be undone for the narrator, so it's spelled out first.
  if ($('recFileFresh').getAttribute('aria-pressed') === 'true' && !sure) {
    const v = S.recording?.version || 1;
    $('recFreshWas').textContent = v === 1 ? 'version 1' : `versions 1 to ${v}`;
    $('recFreshNext').textContent = `version ${v + 1}`;
    $('recFreshType').value = '';
    $('recFreshGo').disabled = true;
    return $('recFreshDlg').showModal();
  }
  try { localStorage.setItem('scribecue.recStart', $('recFileStart').value.trim()); } catch { /* ignore */ }
  const grace = readGrace(Number($('recFileGrace').value));
  try { localStorage.setItem('scribecue.recGrace', String(grace)); } catch { /* ignore */ }
  const m = mediaNow();
  const fresh = pressed('recFileFresh'), last = S.recording, pid = S.projectId, blocks = narratorBlocks();
  const sentIds = blocks.filter((b) => b.text.trim()).map((b) => b.uid); // in the file's order: see toRecordingFile
  const { id: rid, version, sent } = nextRecording(last, fresh);
  const make = (fields = {}) => toRecordingFile({ app: VERSION, blocks, media: m, start, fps: S.fps, grace, project: rid, version, sent, zones: S.zones, ...fields });
  // Through Google Drive: nothing is saved, and the version isn't used, unless it's sent.
  let file, via = null;
  if (pressed('recFileDrive') && !$('recFileDriveRow').hidden) {
    if (recFfmpeg === undefined) recFfmpeg = await ffmpegNarrator();
    const small = smallWanted();
    if (small === 'chosen' && !chosenCopy) return toast('Make the smaller copy with the command, then choose it. Or choose As it is');
    recFileDlg.close();
    via = await sendRecordingVersion({ project: rid, fresh, make, small, chosen: chosenCopy });
    if (!via) return;
    // Another project opened while it was sending: what was made for this one goes.
    if (S.projectId !== pid) {
      if (via.drive.id !== last?.drive?.id) deleteVideo(via.drive.id).catch(() => {});
      if (via.video && via.video.id !== last?.video?.id) deleteVideo(via.video.id).catch(() => {});
      toast('Another project was opened while the recording file was being sent, so it wasn’t saved. Open the project again, then try again');
      return;
    }
    file = via.file;
  } else {
    // Sent through Drive before, but not this time: the next version can be, to the same place.
    const before = !fresh && last?.drive ? { drive: last.drive, ...(last.video ? { video: last.video } : {}) } : {};
    file = make(before);
  }
  S.recording = {
    // Each line sent, with its block's id, so a block added later counts as new, not reworded.
    id: rid, version, grace, sent: file.blocks.map(({ start: s, end, text }, i) => ({ start: s, end, text, ...(sentIds[i] ? { uid: sentIds[i] } : {}) })),
    ...(file.drive ? { drive: file.drive } : {}), ...(file.video ? { video: file.video } : {}),
    ...(via ? (via.source ? { source: via.source } : {}) : file.video && last?.source ? { source: last.source } : {}),
  };
  changed();
  const name = `${baseName()}${RECORDING_EXT}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  recFileDlg.close();
  const asked = file.blocks.filter((b) => b.pickup).length, picks = asked ? `, ${asked} pickup${asked === 1 ? '' : 's'}` : '';
  if (via?.moved) toast(`Sent version ${version} through Google Drive, as a new recording file: the one there was gone. Send ${name} to the narrator`);
  else if (via && (!last?.drive || fresh)) toast(`Sent version ${version} through Google Drive${picks}, and saved ${name}. Send it to the narrator: later versions reach them by themselves`);
  else if (via) toast(`Sent version ${version} through Google Drive${picks}. Narrators get it next time Scribecue checks. ${name} is saved too, as a spare`);
  else toast(`Saved ${name}: version ${version}, ${file.blocks.length} blocks${picks}` + (m ? '' : '. Open the video first next time, so it can check the narrator has the right copy'));
}
$('recFileGo').addEventListener('click', () => saveRecordingFile());
$('recFileCancel').addEventListener('click', () => recFileDlg.close());
$('recFreshCancel').addEventListener('click', () => $('recFreshDlg').close());
$('recFreshType').addEventListener('input', (e) => { $('recFreshGo').disabled = !typedStartOver(e.target.value); });
$('recFreshGo').addEventListener('click', () => {
  if (!typedStartOver($('recFreshType').value)) return;
  $('recFreshDlg').close();
  saveRecordingFile(true);
});
// Keys stay in these windows, away from the app's shortcuts. Stopped here, before they reach
// a field, so a field's own keys are handled here too: Enter in the timecode saves.
document.addEventListener('keydown', (e) => {
  if (!(recFileDlg.open || $('recFreshDlg').open || $('recExportDlg').open || $('narrDlg').open || $('recSessionDlg').open || $('recPackDlg').open || $('recPackFolderDlg').open || $('cleanDlg').open || $('takesFromDlg').open || $('wavInDlg').open || $('wordsDlg').open || $('driveVideoDlg').open)) return;
  e.stopPropagation();
  if (e.key === 'Enter' && !e.isComposing && e.target === $('recFileStart')) { e.preventDefault(); saveRecordingFile(); }
}, true);

// A QC package's zip opens what's in it: the package with its video, or a spreadsheet that has
// come back. A narration zip (from Record mode) is checked by the narration WAV inside it.
async function openPackage(f) {
  act('Open a zip');
  const found = qcIn(await zipFiles(f));
  if (found?.review) return openFiles([found.review, found.video].filter(Boolean));
  if (found?.sheets.length > 1) return toast(`${f.name} has more than one spreadsheet. Unzip it, then open them one at a time`);
  if (found) return openQcSheet(found.sheets[0]);
  const files = (await readZip(f)) || [];
  const wavs = files.filter((x) => /\.wav$/i.test(x.name));
  const notes = await Promise.all(wavs.map((x) => readNote(x.blob)));
  let k = notes.findIndex((n) => n && !n.altOnly);
  if (k < 0) k = notes.findIndex(Boolean);
  if (k < 0) return toast(`${f.name} isn’t a QC package or narration zip from Scribecue`);
  checkNarration(notes[k], f.name, wavs[k].blob);
}

// A narration WAV opened here is checked against the script that's open, rather than
// opened as audio: it says whether the narrator recorded the lines as they were sent.
function checkNarration(note, name, wav = null) {
  if (!S.cues.some((c) => c.text.trim())) return toast(`${name} is a narration. Open the script it was recorded from to check it against`);
  showNarrationVideo(note, name, wav);
  const r = compareScript(note, narratorBlocks());
  $('narrWords').hidden = !wav;
  $('narrWords').onclick = () => checkNarrationWords({ note, name, wav, same: r.same });
  const out = [];
  if (r.edited) out.push('The recording file was changed outside Scribecue before this was recorded.');
  out.push(r.same ? `All ${note.blocks.length} blocks match this script.`
    : 'These blocks differ from the script open now. If you haven’t changed them since you sent the recording file, the narrator’s copy was changed.');
  const list = r.lines.map((x) => `Block ${x.line} ${x.why}`).concat(r.more ? [`and ${r.more} more`] : []);
  // Pickups: which were asked for, and which this WAV brings back.
  const asked = note.blocks.flatMap((b, i) => (b.pickup ? [i + 1] : [])), got = (note.picked || []).filter((n) => asked.includes(n));
  const left = asked.filter((n) => !got.includes(n));
  const pick = [];
  if (note.only) pick.push(`This WAV holds only pickups${note.version ? `, for version ${note.version} of the recording file` : ''}.`);
  else if (note.altOnly) pick.push('This WAV holds only the narrator’s alts.');
  else if (note.version) pick.push(`Recorded against version ${note.version} of the recording file.`);
  if (got.length) pick.push(`Pickups recorded: block${got.length === 1 ? '' : 's'} ${listNums(got)}.`);
  if (left.length) pick.push(`Still to record: block${left.length === 1 ? '' : 's'} ${listNums(left)}.`);
  $('narrPickups').textContent = pick.join(' ');
  $('narrPickups').hidden = !pick.length;
  // With the script unchanged, the blocks recorded can be unmarked here.
  const clear = r.same ? got.map((n) => S.cues.filter((c) => c.text.trim())[n - 1]).filter((c) => c?.pickup) : [];
  $('narrClear').hidden = !clear.length;
  $('narrClear').textContent = `Clear ${clear.length === 1 ? 'its pickup mark' : `their ${clear.length} pickup marks`}`;
  $('narrClear').onclick = () => {
    pushUndo();
    for (const c of clear) delete c.pickup;
    changed();
    updateEditor();
    $('narrDlg').close();
    toast(`Cleared ${clear.length} pickup mark${clear.length === 1 ? '' : 's'}. Undo brings ${clear.length === 1 ? 'it' : 'them'} back`);
  };
  showAlts(note, r.same);
  $('narrTitle').textContent = r.same && !r.edited ? 'The narration matches' : 'The narration doesn’t match';
  $('narrWhat').textContent = out.join(' ');
  $('narrList').textContent = list.join('\n');
  $('narrList').hidden = !list.length;
  $('narrDlg').showModal();
}
$('narrClose').addEventListener('click', () => $('narrDlg').close());

// Whether the words were read: Whisper listens to each block's part of the WAV, found as takes
// from another DAW are (see takeimport.js). With the script as sent, a block with words missing
// can be asked for as a pickup in Write mode, or given a comment in QC.
const narrHeard = new Map(); // what was heard, by file and block, until the page closes
async function checkNarrationWords({ note, name, wav, same }) {
  if (!stt.ready && !await checkStt()) { $('narrDlg').close(); openStt(); return toast('Set up speech to text first'); }
  $('narrDlg').close();
  pause();
  // The blocks this WAV should have, where its pauses put them.
  const { blocks, pauses = [] } = note;
  let added = 0, p = 0;
  const all = blocks.map((b, i) => {
    while (pauses[p] && pauses[p].at < b.start - 0.0005) added += pauses[p++].secs;
    const own = b.extended && pauses[p] && Math.abs(pauses[p].at - b.start) < 0.0005 ? pauses[p].secs : 0;
    const line = note.altOnly ? b.alt || '' : b.text;
    return { n: i + 1, line, at: b.start, start: b.start + added, end: b.end + added + own, text: line };
  });
  const due = all.filter((b) => b.line.trim() && (!note.only || (note.picked || []).includes(b.n)));
  if (!due.length) return toast(`${name} doesn’t say which blocks it holds`);
  const w = new Worker(new URL('./takeimport-worker.js', import.meta.url), { type: 'module' }), asks = new Map();
  let nextAsk = 0, sound = null; // sound: { item, audio } playing
  const stopSound = () => { const s = sound; sound = null; if (s?.audio) { s.audio.pause(); URL.revokeObjectURL(s.audio.src); } syncWords(); };
  const stop = () => { stopSound(); w.terminate(); for (const a of asks.values()) a.reject(new Error('stopped')); asks.clear(); };
  const part = (t) => new Promise((resolve, reject) => { const id = nextAsk++; asks.set(id, { resolve, reject }); w.postMessage({ type: 'take', id, a: t.a, z: t.z }); });
  const prepare = (progress) => new Promise((resolve, reject) => {
    w.onerror = (e) => { e.preventDefault(); reject(new Error(e.message || 'the reader didn’t load')); };
    w.onmessage = ({ data: m }) => {
      if (m.type === 'progress') return progress(m.done);
      const a = asks.get(m.id);
      if (a) { asks.delete(m.id); return m.type === 'take' ? a.resolve(m) : a.reject(new Error(m.message)); }
      if (m.type === 'error') return reject(new Error(m.message));
      const { takes } = matchTakes({ runs: m.runs, levels: m.levels, blocks: due }), byBlock = new Map();
      for (const t of takes) { const o = byBlock.get(t.block); byBlock.set(t.block, o ? { a: Math.min(o.a, t.a), z: Math.max(o.z, t.z) } : { a: t.a, z: t.z }); }
      const none = due.filter((_, i) => !byBlock.has(i)).map((b) => b.n);
      const key = (x) => `${name}|${wav.size}|${wav.lastModified || 0}|${x.n}`;
      resolve({
        noun: 'block', toast, listen: transcribe, done: stop,
        also: none.length ? `No narration for block${none.length === 1 ? '' : 's'} ${listNums(none)}.` : '',
        heard: (x) => narrHeard.get(key(x)) ?? null, keep: (x, text) => narrHeard.set(key(x), text),
        items: [...byBlock].sort((x, y) => x[0] - y[0]).map(([i, t]) => {
          const b = due[i], item = { n: b.n, name: `Block ${b.n}${note.altOnly ? ', alt' : ''}`, line: b.line };
          const cue = () => (same ? S.cues.filter((c) => c.text.trim())[b.n - 1] : null);
          return Object.assign(item, {
            sound: async () => forWhisper(from24((await part(t)).pcm)),
            playing: () => sound?.item === item, stop: stopSound,
            play: async () => {
              stopSound();
              const s = sound = { item };
              syncWords();
              try {
                const got = await part(t);
                if (sound !== s) return;
                s.audio = new Audio(URL.createObjectURL(wav24(got.pcm)));
                s.audio.onended = () => { if (sound === s) stopSound(); };
                await s.audio.play();
              } catch (e) { if (sound === s) { stopSound(); toast(`Couldn’t play it: ${e.message}`); } }
            },
            go: () => { const c = cue(); if (c) select(c.id); seek(b.at); },
            act: cue() ? wordsAsk(cue, b.n) : null,
          });
        }),
      });
    };
    w.postMessage({ type: 'scan', file: wav });
  });
  try { await prepareWords(`Reading ${name}…`, prepare, stop); } catch (e) { stop(); toast(`Couldn’t check ${name}: ${e.message}`); }
}
// What to do about a block with words missing: ask for a pickup, or leave a comment.
function wordsAsk(cue, n) {
  const said = (r) => (r.kind === 'silent' ? 'No words heard' : r.kind === 'other' ? 'It sounds like another line' : `Not heard: ${r.missing.map((m) => `“${m}”`).join(', ')}`);
  if (S.mode === 'write' && !sharedLimited()) {
    return { text: 'Pickup', label: `Ask for block ${n} as a pickup`, tip: 'Ask for this block again in the next recording file, with a note of what’s missing', on: () => !!cue()?.pickup,
      press: (r) => { const c = cue(); pushUndo(); if (c.pickup) delete c.pickup; else c.pickup = { note: said(r).slice(0, 200) }; changed(c.id); updateEditor(); } };
  }
  if (!canComment()) return null;
  const words = (r) => `Narration: ${said(r)}`, left = (r) => (cue()?.comments || []).find((x) => x.text === words(r) && !x.resolved);
  return { text: 'Comment', label: `Comment on block ${n}`, tip: 'Leave a comment on this block saying what wasn’t heard', on: (r) => !!left(r),
    press: (r) => {
      const c = cue(), was = left(r);
      pushUndo();
      if (was) c.comments = c.comments.filter((x) => x !== was);
      else (c.comments ||= []).push({ id: newCommentId(), text: words(r), author: savedName(), created: new Date().toISOString(), resolved: false });
      changed(); refreshComments();
    } };
}

// An extended video from a narration WAV: the picture stops for the narrator's own pauses,
// which the WAV keeps, rather than for the text to speech readings. So the WAV lines up with
// it, however long each extended block took to read.
let narr = null; // { note, name, wav } for the narration open in the window
function showNarrationVideo(note, name, wav) {
  const full = !note.only && !note.altOnly && note.blocks.some((b) => b.extended);
  narr = full && wav ? { note, name, wav } : null;
  $('narrExt').hidden = !full;
  if (!full) return;
  const n = note.pauses?.length || 0;
  $('narrExtBtns').hidden = !narr || !n;
  $('narrExtNarr').setAttribute('aria-pressed', String(tts.extNarration));
  $('narrExtWhat').textContent = !n
    ? 'This narration has extended blocks, but no pause times: an older Scribecue exported it. Export it again from Record mode to make an extended video from it.'
    : `The narrator’s reads stop the picture ${n === 1 ? 'once' : `${n} times`}, adding ${addedTime(note.pauses.reduce((a, p) => a + p.secs, 0))}. Export an extended video that stops for them, and this narration lines up with it.`;
}
$('narrExtNarr').addEventListener('click', () => {
  setTtsOption('extNarration', !tts.extNarration);
  $('narrExtNarr').setAttribute('aria-pressed', String(tts.extNarration));
});
// The block each pause is for, by its start, numbered as in the narration.
const pauseRows = (note) => {
  let added = 0;
  return note.pauses.map(({ at, secs }) => {
    const i = note.blocks.findIndex((b) => b.extended && Math.abs(b.start - at) < 0.0005);
    const row = { block: i + 1 || '', programme: fmtTime(at, '.'), extended: fmtTime(at + added, '.'), secs, text: note.blocks[i]?.text || '' };
    added += secs;
    return row;
  });
};
$('narrPauses').addEventListener('click', () => {
  if (!narr) return;
  const name = `${narr.name.replace(/\.[^.]+$/, '')} - pauses.csv`;
  saveBlob(new Blob([pauseList(pauseRows(narr.note))], { type: 'text/csv;charset=utf-8' }), name);
  $('narrDlg').close();
  toast(`Saved ${name}`);
});
$('narrExtVideo').addEventListener('click', () => { if (narr) exportNarrationVideo(narr); });
// The takes in the WAV, read in a worker a slice at a time: only they are kept, so a long
// programme's narration needn't fit in memory.
let narrWorker = null;
async function narrationReadings(wav, progress) {
  const { at, len, rate } = await narrationSound(wav);
  return new Promise((resolve, reject) => {
    const w = narrWorker = new Worker(new URL('./narration-worker.js', import.meta.url), { type: 'module' });
    const end = (f, v) => { w.terminate(); if (narrWorker === w) narrWorker = null; f(v); };
    w.onmessage = ({ data: m }) => {
      if (m.type === 'progress') progress(m.done);
      else if (m.type === 'done') end(resolve, m.runs.map((r) => ({ ...r, rate })));
      else end(reject, new Error(m.message));
    };
    w.onerror = (e) => { e.preventDefault(); end(reject, new Error(e.message || 'the reader didn’t load')); };
    w.stop = () => end(reject, stopped());
    w.postMessage({ file: wav, at, len, rate });
  });
}
function exportNarrationVideo({ note, name, wav }) {
  const file = S.videoFile;
  if (!file || !S.hasVideo) return toast('Open the programme’s video first, then the narration again');
  if (mixing()) return toast('Wait for the full mix or extended video to finish first');
  $('narrDlg').close();
  pause();
  return asJob(async () => {
    mixStopped = false;
    exporting = true;
    const show = (f, text) => { if (mixStopped) throw stopped(); jobBar.value = f; jobText.textContent = `Extended video: ${text}`; jobBox.hidden = false; };
    try {
      show(0, 'Starting');
      if (!HOSTED) await checkFfmpeg();
      const ext = file.name.split('.').pop().toLowerCase();
      if (tts.ffmpeg && !FF_VIDEOS.includes(ext)) throw new Error(`ffmpeg can make an MP4, MOV, MKV or WebM video, not a .${ext} file`);
      const share = tts.ffmpeg ? 0.3 : 1, narrate = tts.extNarration, pauses = note.pauses;
      // The narration's takes go in as readings, lowering the programme as readings do,
      // apart from those read while it's stopped.
      const dip = tts.duck ? dipFor(null, tts.dipDb) : 0;
      const readings = narrate
        ? (await narrationReadings(wav, (f) => show(0.2 * share * f, `Reading the narration: ${Math.round(f * 100)}%`)))
          .map((r) => ({ start: r.start, samples: r.samples, rate: r.rate, dip: inPause(pauses, r.start) ? 0 : dip, gain: 1 }))
        : [];
      const levels = mixLevels(tts.mix), loud = LOUDNESS[tts.loudness] || LOUDNESS[''];
      const job = { readings, pauses, fade: tts.dipFade, video: narrate ? levels.video : 1, reading: narrate ? levels.reading : 0,
        kbps: 0, wavMix: true, target: narrate ? loud.lufs ?? null : null, ceiling: narrate ? loud.ceiling : 0, stems: false };
      const status = { set textContent(t) { show(jobBar.value, t); } };
      const done = await mixProgramme(job, file, status, (f) => show(share * (0.2 + 0.8 * f), `Mixing: ${Math.round(f * 100)}%`));
      const mix = done.files[0].blob, out = `${baseName()} - extended ${narrate ? 'with' : 'for'} the narration`;
      if (tts.ffmpeg) {
        const saved = await ffmpegMix(mix, file, 'aac', out, show, pauses, share);
        return toast(`Saved ${saved}`);
      }
      const names = { mix: `${out} - audio.wav`, filter: `${baseName()} - narrator pauses for ffmpeg.txt`, out: `${out}.${ext}` };
      saveBlob(mix, names.mix);
      await new Promise((ok) => setTimeout(ok, 300));
      saveBlob(new Blob([holdFilter(pauses)], { type: 'text/plain' }), names.filter);
      notice('Extended video: run ffmpeg', `Saved ${names.mix} and ${names.filter}. ffmpeg isn’t running here, so make the video yourself: put those two files in a folder with ${file.name}, and run this there: ${extendedCommand({ video: file.name, mix: names.mix, filter: names.filter, out: names.out })} ${installSentence(navigator.userAgentData?.platform || navigator.platform)}`);
    } catch (e) {
      if (ffJob) { fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); ffJob = null; }
      toast(e.stopped || mixStopped ? 'Stopped the extended video' : `Couldn’t make the extended video: ${e.message}`);
    } finally { exporting = false; }
  }, 'Export narrated video');
}
// Alts: wording the narrator recorded as well as the block's own. With the script as sent,
// each can become the block's text. Its timing stays, since the alt was read in its slot.
function showAlts(note, same) {
  const alts = note.blocks.flatMap((b, i) => (typeof b.alt === 'string' ? [{ n: i + 1, was: b.text, alt: b.alt }] : []));
  $('narrAlts').hidden = !alts.length;
  if (!alts.length) return;
  const lines = S.cues.filter((c) => c.text.trim()), can = same && S.mode === 'write';
  $('narrAltsWhat').textContent = `The narrator recorded ${alts.length === 1 ? 'an alt' : `${alts.length} alts`}: wording of their own, as well as the script’s.`
    + (can ? ' Use one to make it the block’s text.' : same ? ' Switch to Write mode to use one.' : ' Open the script as it was sent to use them.');
  $('narrAltList').replaceChildren(...alts.map(({ n, was, alt }) => {
    const li = document.createElement('li');
    const text = document.createElement('span');
    text.append(Object.assign(document.createElement('span'), { className: 'num', textContent: `Block ${n}` }), ` “${alt}”`,
      Object.assign(document.createElement('span'), { className: 'dim', textContent: ` was “${was}”` }));
    li.append(text);
    if (can) {
      const use = Object.assign(document.createElement('button'), { textContent: 'Use' });
      use.setAttribute('aria-label', `Use the alt for block ${n}`);
      use.addEventListener('click', () => {
        const c = lines[n - 1];
        if (!c || c.text !== was) return toast(`Block ${n} has changed since. Edit it yourself`);
        pushUndo();
        c.text = alt;
        delete c.auto; // the alt was read in the block's slot, so the block keeps its timing
        changed(c.id);
        updateEditor();
        use.replaceWith(Object.assign(document.createElement('span'), { className: 'dim', textContent: 'Used' }));
        toast(`Block ${n} now reads as the alt. Undo brings back the old wording`);
      });
      li.append(use);
    }
    return li;
  }));
}

recorder = initRecord({
  // Whisper, for checking the words in takes: whether it's ready, its setup, and what it hears.
  canListen: async () => stt.ready || checkStt(),
  setUpListening: () => openStt(),
  listen: (samples) => transcribe(samples),
  own: () => recOwn, // a writer recording their own script, without a recording file
  ownFrom: () => ownFrom, // the takes key of the recording file their project sent, if any
  ownInDrive: () => ownInDrive, // their project is saved in Google Drive
  ownVideoInDrive: () => ownVideoInDrive, // and its video
  driveReady: () => driveForProjects(), // connects Google Drive first, if it isn't
  projectUnsaved: () => recOwn && S.dirty, // the project's own changes: see enterRecording
  video, toast, notice,
  announce: (text) => announce(text, IS_MAC),
  blocks: () => S.cues,
  selIdx, hasVideo: () => S.hasVideo,
  select: (i) => { if (S.cues[i] && S.cues[i].id !== S.sel) select(S.cues[i].id, { seek: false }); },
  redraw: () => { tlDirty = true; },
  retext: () => { S.activeId = undefined; updateActive(now()); },
  // The Alt switch moved: the block's text box shows the alt's wording, ready to type.
  altChanged: (focus) => {
    updateEditor();
    if (focus && selCue()) { edText.focus(); edText.setSelectionRange(edText.value.length, edText.value.length); }
    else if (document.activeElement === edText) edText.blur();
  },
  duration: () => (S.hasVideo ? duration() : 0),
  seek: (t) => seek(t),
  baseName: () => baseName().replace(/\.[^.]+$/, ''),
  volume: (on, db = 0) => { recVol = on ? 10 ** (db / 20) : 1; applyDuck(0); },
  app: VERSION,
});

// Opens a recording file in Record mode: the script, locked, ready to record against.
async function openRecording(file) {
  act('Open a recording file');
  let r, raw;
  try { raw = JSON.parse(await file.text()); r = fromRecordingFile(raw); }
  catch (e) { return toast(`Couldn’t open ${file.name}: ${e instanceof SyntaxError ? 'the file is damaged' : e.message}`); }
  if (!okToReplace(`Open ${file.name}`)) return;
  await stopJob();
  await recorder.close();
  pushUndo();
  await enterRecording(r, file.name, raw);
  const ready = S.videoFile && sameVideo(r.media, { name: S.videoFile.name, duration: S.hasVideo ? video.duration : null }, r.video);
  if (r.edited) toast(`${file.name} was changed outside Scribecue. Whoever sent it will see that when they check the narration`);
  else toast(`Record mode: ${file.name} (${plural(S.cues.length)}). ` + (ready || !r.media ? 'Select a block and press Enter to record it'
    : r.video && r.drive ? 'Download the video first, then select a block and press Enter to record it'
      : `Now open the video, ${r.media.name}, with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}`));
  if (r.video && r.drive && !ready) noteRecordingVideo(r);
  else if (r.media && !ready) reopenVideo(r.media, { ask: true });
}
// The recording that's open is remembered, so a reload comes back to it, still locked.
const REC_OPEN = 'scribecue.recOpen';
// raw: the recording file as opened, for its session (see session.js).
// own: the writer recording their own project (see recordOwn). The project's file, autosave
// and QC audio stay as they are, for Leave to bring back.
async function enterRecording(r, name, raw = null, own = false) {
  recOwn = own;
  ownFrom = own ? r.from || null : null;
  ownInDrive = own && r.inDrive === true;
  ownVideoInDrive = ownInDrive && r.videoInDrive === true;
  document.body.classList.toggle('rec-own', own);
  try { localStorage.setItem(REC_OPEN, JSON.stringify({ ...r, name, raw, ...(own ? { own: true } : {}) })); } catch { /* storage full or blocked */ }
  const dirty = S.dirty;
  // Pickups as the recording file asks for them: { note?, was?, added? }.
  S.projectId = newIdentity();
  S.reviewHistory = null;
  // fixed: the wordings a script fix replaced, so takes of them stay with the block (see relink).
  S.cues = r.blocks.map((b) => Object.assign(revive(b), b.pickup ? { pickup: b.pickup } : {}, b.fixed ? { fixed: b.fixed } : {}));
  S.extendedAll = false; // each block says, in a recording file
  S.handle = null;
  if (!own) { handleStore.set(null); S.driveVideo = null; }
  showOwnOffer(null);
  showAutosave();
  S.projectMedia = r.media;
  S.recVideo = r.video || null; // the copy sent through Drive, which matches too
  if (own) { endPending(); stopPreviousReading(); } else clearReview();
  S.comments = [];
  S.bookmarks = []; S.zones = r.zones || []; // shown, where takes can't go
  S.laneEdits = {};
  applyLaneEdits();
  S.notes = '';
  S.characters = [];
  S.scenes = [];
  S.words = [];
  aiNotesChanged();
  setFps(r.fps);
  setMode('record', true);
  changed();
  select(S.cues[0]?.id ?? null, { seek: false });
  if (own) { S.dirty = dirty; showDocName(); } else projectSaved(name);
  await recorder.open(r, raw);
  $('exportPickups').hidden = !recorder.pickups;
  watchRecording(r, name);
  // Takes may be in the browser's storage, so ask it not to clear them to free up space.
  keepStorage();
}

// Opens a session package (a zip of a recording's session folder, from Record mode on any
// computer): its takes go in a folder the narrator chooses, or in the browser, and the
// recording opens in Record mode with them.
async function openSessionPackage(file) {
  act('Open a recording session');
  let s, r;
  const files = await readZip(file);
  const index = files?.find((f) => f.name === SESSION_FILE);
  try {
    if (!index) throw new Error('it isn’t a Scribecue recording session');
    s = fromSession(JSON.parse(await index.blob.text()));
    r = fromRecordingFile(s.recording);
    if (takesKey(r) !== s.key) throw new Error('the session is damaged');
  } catch (e) { return toast(`Couldn’t open ${file.name}: ${e instanceof SyntaxError ? 'the file is damaged' : e.message}`); }
  if (!canUseFolders() && !canKeepInBrowser()) return toast(`This browser can’t open ${file.name}. Open it in Chrome, Edge or Firefox`);
  // A writer's own recording (see recordOwn): its takes go where they're asked to, and Record
  // mode opens from its project, so nothing open here is replaced.
  const own = r.own === true;
  if (!own) {
    if (!okToReplace(`Open ${file.name}`)) return;
    await stopJob();
    await recorder.close();
  }
  const n = s.takes.length, takes = `${n} take${n === 1 ? '' : 's'}`;
  const got = canUseFolders()
    ? await recorder.chooseWhere({ own, intro: `Choose a folder for the ${takes} in ${file.name}. They’re copied there, and new takes are saved there too.`,
      sub: file.name.replace(/\.[^.]+$/, '') })
    : 'browser';
  if (!got) return;
  const dir = got === 'browser' ? await browserFolder(s.key) : got;
  let unpacked = false;
  await asJob(async () => {
    jobText.textContent = `Opening ${file.name}`; jobBar.value = 0; jobBox.hidden = false;
    try {
      await unpackSession(dir, files, (done, total) => { jobBar.value = done / total; jobText.textContent = `Opening ${file.name}: ${Math.round((done / total) * 100)}%`; });
    } catch (e) { toast(`Couldn’t open ${file.name}: ${e.message}`); return; }
    await rememberSession(s.key, got === 'browser' ? 'browser' : dir);
    unpacked = true;
    if (own) return;
    pushUndo();
    await enterRecording(r, file.name, s.recording);
    toast(`Record mode: ${file.name}, with ${takes}` + (got === 'browser' ? '' : `, kept in ${dir.name}`));
    const ready = S.videoFile && sameVideo(r.media, { name: S.videoFile.name, duration: S.hasVideo ? video.duration : null }, r.video);
    // A video sent through Drive is offered, as when opening the recording file itself.
    if (r.video && r.drive && !ready) noteRecordingVideo(r);
    else if (r.media && !ready) reopenVideo(r.media, { ask: true });
  }, 'Open a recording session');
  if (!own || !unpacked) return;
  // Its project open: on into Record mode with the takes. Else they wait for it, found again
  // where they were put once it's open and Record is picked.
  const where = got === 'browser' ? 'kept in this browser' : `in ${dir.name}`;
  if (S.ownRec?.id === r.project) {
    if (recOwn) await endOwn('write');
    await recordOwn();
    toast(`Record mode: your own script, with the ${takes} from ${file.name}, ${where}`);
  } else toast(`The ${takes} of your own script are ${where}. Open its project, then pick Record to carry on`);
}
// The script stays locked: it closes with the recording, and neither undo nor a reload
// brings it back to edit. The video stays open.
// Recording your own script, it's the project that comes back instead, in Write mode.
async function endRecording() {
  if (S.mode !== 'record') return;
  if (recOwn) return endOwn('write');
  act('Close the recording');
  try { localStorage.removeItem(REC_OPEN); } catch { /* ignore */ }
  recWatch = null; recNewer = null;
  showRecOffer(null);
  await recorder.close();
  undoStack.length = 0;
  redoStack.length = 0;
  S.projectId = newIdentity();
  S.reviewHistory = null;
  S.cues = [];
  S.extendedAll = false;
  S.subName = 'untitled.srt';
  S.projectMedia = null;
  S.driveVideo = null;
  S.recVideo = null;
  setMode('write', true);
  changed();
  select(null);
  S.dirty = false;
  showDocName();
  save();
}
async function leaveRecord() {
  await endRecording();
  toast('Left Record mode. Your takes are kept: open the recording file again to carry on');
}

// ---- recording your own script
// A writer who narrates their own script picks Record on the mode switch. It records the open
// project as a recording file would, without making one: narrators get the recording file, so
// they can't change the script. The takes and versions are the project's own (S.ownRec), apart
// from its recording files, so a narrator's pickups never miss a change.
// Not in a QC package or a shared project, where the script isn't only yours to record.
function canRecordOwn() { return !S.reviewId && !myShare && !sharedLimited(); }
// What Undo held in Write mode, given back on leaving. Gone after a reload, like the rest of it.
let ownUndo = null;
async function recordOwn() {
  if (S.mode === 'record') return;
  if (!canRecordOwn()) return toast(S.reviewId ? 'Record mode isn’t part of a QC package. Open the writer’s project to record it' : 'Record mode isn’t part of a shared project. Export a recording file for the narrator');
  const blocks = narratorBlocks();
  if (!blocks.some((b) => b.text.trim())) return toast('Write a block first, then record it in Record mode');
  act('Record your own script');
  if (edit) edText.blur();
  let own = nextOwn(S.ownRec, blocks);
  // The first time for this project, its start timecode and grace, which it keeps.
  if (own.start == null || own.grace == null) {
    const timing = await askOwnTiming(ownTimingNow(own), true);
    if (!timing) return;
    own = { ...own, ...timing };
  }
  await stopJob();
  if (S.mode === 'record') return; // something else opened Record mode meanwhile
  if (own !== S.ownRec) { S.ownRec = own; S.dirty = true; scheduleAutosave(); }
  save(); // the project as it is now, for Leave to bring back
  saveForRecording();
  const { start, grace } = own;
  const m = S.videoFile ? { name: S.videoFile.name, size: S.videoFile.size, duration: S.hasVideo ? duration() : null } : S.projectMedia;
  const raw = toRecordingFile({ app: VERSION, blocks, media: m, start, fps: S.fps, grace, project: own.id, version: own.version, sent: own.before, zones: S.zones, own: true });
  ownUndo = { undo: undoStack.slice(), redo: redoStack.slice() };
  const first = !modeSetUp('record');
  // The recording file this project sent, if any: its takes can be brought in (see record.js).
  const r = fromRecordingFile(raw);
  if (S.recording?.id) r.from = takesKey({ project: S.recording.id });
  if (S.handle?.kind === 'drive') { r.inDrive = true; r.videoInDrive = !!S.driveVideo; } // for how to carry on on another computer
  await enterRecording(r, S.subName, raw, true);
  const n = recorder.pickups, picks = n ? `, with ${n} pickup${n === 1 ? '' : 's'}` : '';
  if (!first) toast(`Record mode: you’re recording your own script${picks}. For another narrator, export a recording file instead`);
}
// A project in Google Drive is saved there on the way into Record mode, as saving waits until
// you leave it. Its takes may go to Drive as they're recorded, and another computer finds them
// by what the project says. Not if it changed there meanwhile: that's asked about on leaving.
let recSave = null; // while it's being written, which leaving waits for
function saveForRecording() {
  const h = S.handle;
  if (!inDrive() || !S.dirty || !canProjects() || !canMakeFiles() || AUTO.held) return;
  const data = projectFileData(), kept = localStorage.getItem(STORE_KEY);
  clearTimeout(AUTO.timer);
  recSave = (async () => {
    const meta = await projectInfo(h);
    if (newerInDrive(h.revision, meta, true) !== 'same' || meta.name !== h.name) return;
    await writeFile(h, data);
    await handleStore.set(h); // with the revision just written
    // Nothing changed since: it's saved, so it isn't written again on leaving.
    if (!recOwn || localStorage.getItem(STORE_KEY) !== kept) return;
    localStorage.setItem(STORE_KEY, JSON.stringify({ ...JSON.parse(kept), dirty: false }));
    S.dirty = false;
    showDocName();
  })().catch(() => {}); // offline: it saves on leaving
}
// The start timecode and grace to offer: the project's own, or else the last ones used in the
// Recording file window.
function ownTimingNow(own = S.ownRec) {
  let start = own?.start, grace = own?.grace ?? S.recording?.grace;
  if (start == null) {
    try { start = readTime(localStorage.getItem('scribecue.recStart') || '00:00:00:00'); } catch { /* ignore */ }
    if (!(start >= 0)) start = 0; // nothing typed before, or something that isn't a timecode
  }
  if (grace == null) try { grace = readGrace(Number(localStorage.getItem('scribecue.recGrace') ?? GRACE)); } catch { grace = GRACE; }
  return { start, grace };
}
// Asks for the start timecode and grace. first: on the way into Record mode, which it says
// what it's for. Resolves to { start, grace }, or null if cancelled.
const ownRecDlg = $('ownRecDlg');
let ownRecAnswer = null;
function askOwnTiming({ start, grace }, first = false) {
  ownRecAnswer?.(null);
  $('ownRecTitle').textContent = first ? 'Record your own script' : 'Start timecode and grace';
  $('ownRecIntro').hidden = !first;
  $('ownRecGo').textContent = first ? 'Record' : 'Save';
  $('ownRecStart').value = tc(start);
  $('ownRecGrace').value = String(readGrace(grace));
  $('ownRecFps').textContent = String(S.fps);
  ownRecDlg.showModal();
  $('ownRecStart').focus(); $('ownRecStart').select();
  return new Promise((done) => { ownRecAnswer = done; });
}
function answerOwnTiming(ok) {
  if (ok) {
    const start = readTime($('ownRecStart').value.trim());
    if (start == null || !(start >= 0)) { $('ownRecStart').focus(); return toast('That isn’t a timecode. Type it like 00:00:00:00'); }
    const grace = readGrace(Number($('ownRecGrace').value));
    try { localStorage.setItem('scribecue.recStart', $('ownRecStart').value.trim()); localStorage.setItem('scribecue.recGrace', String(grace)); } catch { /* ignore */ }
    const done = ownRecAnswer; ownRecAnswer = null; ownRecDlg.close(); done?.({ start, grace });
    return;
  }
  ownRecDlg.close();
}
$('ownRecGo').addEventListener('click', () => answerOwnTiming(true));
$('ownRecCancel').addEventListener('click', () => answerOwnTiming(false));
// Someone else narrating: no Record mode, but the recording file they get instead.
$('ownRecFile').addEventListener('click', () => { answerOwnTiming(false); checkFirst(askRecordingFile); });
$('ownRecStart').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); answerOwnTiming(true); } });
ownRecDlg.addEventListener('close', () => { const done = ownRecAnswer; ownRecAnswer = null; done?.(null); });
// Changed while recording: the project's autosave is left alone then (see save), so the new
// values go straight into it, and into the recording open now.
async function changeOwnTiming() {
  if (!recOwn) return toast('The recording file sets its start timecode and grace');
  if (recorder.active) return;
  const timing = await askOwnTiming(ownTimingNow());
  if (!timing || !recOwn) return;
  const same = timing.start === S.ownRec?.start && timing.grace === S.ownRec?.grace;
  if (same) return;
  S.ownRec = { ...S.ownRec, ...timing };
  try {
    const o = JSON.parse(localStorage.getItem(STORE_KEY));
    if (o) localStorage.setItem(STORE_KEY, JSON.stringify({ ...o, ownRecording: S.ownRec, dirty: true }));
    const r = JSON.parse(localStorage.getItem(REC_OPEN));
    if (r) localStorage.setItem(REC_OPEN, JSON.stringify({ ...r, ...timing, raw: r.raw && { ...r.raw, ...timing } }));
  } catch { /* storage full or blocked */ }
  await recorder.setTiming(timing);
  toast(`The narration starts at ${tc(timing.start)}, with ${timing.grace ? `${timing.grace} s` : 'no'} grace after each block`);
}
// Back to the project, in mode `to`, as it was before Record mode. quiet: no toast for the mode.
async function endOwn(to = 'write', quiet = true) {
  act('Leave Record mode');
  try { localStorage.removeItem(REC_OPEN); } catch { /* ignore */ }
  recWatch = null; recNewer = null;
  showRecOffer(null);
  await recorder.close();
  recOwn = false;
  document.body.classList.remove('rec-own');
  S.recVideo = null;
  undoStack.length = 0; redoStack.length = 0;
  if (ownUndo) { undoStack.push(...ownUndo.undo); redoStack.push(...ownUndo.redo); ownUndo = null; }
  loadSaved();
  S.cues = S.cues || [];
  setMode(to, quiet);
  changed();
  S.dirty = S.savedDirty;
  showDocName();
  select(S.cues[0]?.id ?? null, { seek: false });
  if (recSave) { await Promise.race([recSave, new Promise((ok) => setTimeout(ok, 5000))]); recSave = null; }
  const h = await handleStore.get().catch(() => null);
  if (h && h.name === S.subName && !recOwn) { S.handle = h; if (h.kind === 'drive') await lookForNewer(true); checkWrite(); }
  showAutosave();
  if (S.dirty) scheduleAutosave();
}
async function switchFromOwn(m, first) {
  await endOwn(m, first);
  if (S.mode !== m) return;
  if (first) openModeSetup(m);
  else if (!qc()) maybeShowLoop(m);
}

// Projects saved before 0.62 have none of these, and leave the settings as they are.
function projectSound({ ttsDuck, ttsDipDb, ttsDipFade, ttsMix }) {
  if (typeof ttsDuck === 'boolean' && ttsDuck !== tts.duck) setTtsOption('duck', ttsDuck);
  if (isDip(ttsDipDb) && ttsDipDb >= 1 && ttsDipDb !== tts.dipDb) setTtsOption('dipDb', ttsDipDb);
  if (FADES.includes(ttsDipFade) && ttsDipFade !== tts.dipFade) setTtsOption('dipFade', ttsDipFade);
  if (ttsMix != null && ttsMix !== tts.mix) { setMix(ttsMix); showMix(); duckAudio(); }
}

// Ctrl/Cmd+O: a project, or a script saved as SRT, VTT or .adc.
// Open: a project, a script, a video or audio file, or several at once, each opened as
// what it is. A project opened this way can be saved back to its own file.
async function openAny() {
  if (!window.showOpenFilePicker) return fileSubs.click();
  try {
    const handles = await picker('open');
    // Videos first, so a project picked with its video finds it already open.
    const files = await Promise.all(handles.map(async (h) => [h, await h.getFile()]));
    const isProject = ([, f]) => isDoc(f.name);
    for (const [h, file] of files.filter((x) => !isProject(x))) {
      openFiles([file]);
      if (!SCRIPT.test(file.name)) rememberVideo(h, file);
    }
    for (const [h, file] of files.filter(isProject)) openProject(file, h);
  } catch (e) {
    if (refused(e)) fileSubs.click();
    else if (e.name !== 'AbortError') toast(`Couldn’t open the file: ${e.message}`);
  }
}

// New: clear the blocks and keep the video, or start the next episode. Close starts
// different work.
const newDlg = $('newDlg');
function startAgain() {
  const blocks = S.cues.length, media = S.videoFile?.name;
  const n = blocks === 1 ? '1 block' : `${blocks} blocks`;
  const file = S.handle ? S.subName : '';
  const canFresh = !qc() && !!(blocks || media || S.handle || myShare || S.notes.trim() || S.words.length || S.comments.length || S.bookmarks.length);
  const canEpisode = !qc() && !S.reviewId && S.mode !== 'record';
  if (!canFresh && !canEpisode) { toast('Nothing to start again here. File → Close starts different work'); return; }
  $('newWhat').textContent = blocks ? `This project has ${n}${media ? `, with ${media} open` : ''}.` : media ? `${media} is open, with no blocks yet.` : 'This project has no blocks yet.';
  newDlg.querySelector('[data-choice="blocks"]').hidden = !canFresh;
  newDlg.querySelector('[data-choice="episode"]').hidden = !canEpisode;
  const unsaved = S.dirty && !myShare; // a shared project keeps its changes
  $('newBlocksNote').textContent = `An empty, untitled project: no blocks, video, notes or spelling words.${
    myShare ? ' You’ll leave this shared project; it isn’t changed.' : file ? ` ${file} isn’t changed.` : ''}${unsaved ? ' Asks to save this one first.' : ''}`;
  const told = cleanScenes(S.scenes).some((s) => s.text.trim());
  $('newEpisodeNote').textContent = `A new project for the next episode of a series. Keeps your notes and spelling words${
    told ? `, and adds the story so far to the notes${aiConnected() ? ', written by AI help from the scene summaries' : ', from the scene summaries'}` : ''}.${unsaved ? ' Saves this episode first.' : ''}`;
  newDlg.showModal();
  newDlg.querySelector(`[data-choice="${canFresh ? 'blocks' : 'episode'}"]`).focus();
}
for (const b of newDlg.querySelectorAll('.wzchoice')) {
  b.addEventListener('click', () => {
    newDlg.close();
    if (b.dataset.choice === 'blocks') askToSave('fresh');
    else if (S.dirty && !myShare) startNewProject({ saveFirst: true, save: () => saveProject(), isDirty: () => S.dirty, start: nextEpisode });
    else nextEpisode();
  });
}
$('newCancel').addEventListener('click', () => newDlg.close());
newDlg.addEventListener('click', (e) => { if (e.target === newDlg) newDlg.close(); });
document.addEventListener('keydown', (e) => { if (newDlg.open || closeDlg.open) e.stopPropagation(); }, true);

// Close: the project and the video, for different work. New project (in New…) asks the
// same way. Each asks first only when something would be lost or left:
// changes not saved, or, for Close, a shared project.
const closeDlg = $('closeDlg');
const ASK = {
  close: { title: 'Close the project?', save: 'Save and close', go: 'Close without saving', plain: 'Close' },
  fresh: { title: 'Start a new project?', save: 'Save and start', go: 'Start without saving', plain: 'Start' },
};
let asking = 'close';
const closeProject = () => askToSave('close');
function askToSave(what) {
  const empty = !S.cues.length && !S.videoFile && !S.comments.length && !S.bookmarks.length && !S.notes.trim() && !S.reviewId;
  const unsaved = S.dirty && !myShare && !empty, leaving = !!myShare;
  if (!unsaved && !leaving) return doAsked(what);
  asking = what;
  const words = ASK[what];
  $('closeTitle').textContent = words.title;
  $('closeWhat').textContent = leaving
    ? `You’ll leave this shared project. It stays in this browser: open it again from Shared projects.${relay?.unsent() ? ' Your last changes haven’t reached it yet. They’re kept here, and sent when you open it again.' : ''}`
    : `Your changes to ${S.subName === 'untitled.srt' ? 'this project' : S.subName} aren’t saved in a project file.`;
  $('closeSave').hidden = !unsaved;
  $('closeSave').textContent = words.save;
  $('closeGo').textContent = unsaved ? words.go : words.plain;
  closeDlg.showModal();
  (unsaved ? $('closeSave') : $('closeGo')).focus();
}
function doAsked(what) {
  if (what === 'fresh') return freshProject();
  const blocks = S.cues.length, review = qc();
  newProject(false);
  toast(review ? 'Closed the review' : blocks ? `Closed the project. ${IS_MAC ? '⌘Z' : 'Ctrl+Z'} brings the blocks back` : 'Closed the project');
}
$('closeGo').addEventListener('click', () => { closeDlg.close(); doAsked(asking); });
$('closeSave').addEventListener('click', async () => {
  const b = $('closeSave');
  if (b.disabled) return;
  b.disabled = $('closeGo').disabled = true;
  try {
    await startNewProject({ saveFirst: true, save: () => saveProject(), isDirty: () => S.dirty, start: () => { if (closeDlg.open) { closeDlg.close(); doAsked(asking); } } });
  } finally { b.disabled = $('closeGo').disabled = false; }
});
$('closeCancel').addEventListener('click', () => closeDlg.close());
closeDlg.addEventListener('click', (e) => { if (e.target === closeDlg) closeDlg.close(); });

// Next episode: a new project with this one's notes, characters and spelling words. The story so far
// goes at the top of the notes: the one before, with this episode's scene summaries added,
// by AI help when it's connected. Stop leaves everything as it was.
async function nextEpisode() {
  const episode = baseName(), id = S.projectId, words = S.words, scenes = S.scenes, characters = S.characters;
  const { recap: previous, notes } = splitRecap(S.notes);
  let recap = previous, said = '';
  if (cleanScenes(scenes).some((s) => s.text.trim())) {
    let out = { text: null };
    if (aiConnected()) {
      out = await asJob(async () => {
        aiRun = new AbortController();
        jobBar.removeAttribute('value');
        jobText.textContent = 'Story so far: AI help is writing it';
        jobBox.hidden = false;
        try { return { text: await writeRecap(previous, scenes, episode, aiRun.signal) }; }
        catch (e) { return e.name === 'AbortError' ? { stopped: true } : { text: null, error: e.message }; }
        finally { aiRun = null; jobBar.value = 0; }
      }, 'AI: story so far');
      if (!out) return; // another job is running, and asJob said so
      if (out.stopped) return toast('Stopped. Nothing changed');
    }
    if (S.projectId !== id) return toast('Another project was opened, so the next episode wasn’t started');
    recap = out.text || plainRecap(previous, scenes);
    if (aiConnected() && !out.text) said = ` AI help couldn’t write the story so far${out.error ? ` (${out.error})` : ''}, so it’s the scene summaries, shortened.`;
  }
  newProject(false, true); // the next episode reads as this one
  S.notes = withRecap(notes, recap, episode);
  S.characters = characters;
  S.words = words;
  aiNotesChanged();
  changed();
  toast(`Next episode: notes${recap ? ' with the story so far' : ''}, ${characters.length ? 'characters ' : ''}and spelling words kept. Open its video with ${IS_MAC ? '⌘⇧O' : 'Ctrl+Shift+O'}.${said}`);
}

// New project: a clean, untitled project, as after Close. The old project file is let
// go, so nothing is saved over it.
function freshProject() {
  const blocks = S.cues.length;
  newProject(false);
  if (blocks) toast(`New project. ${IS_MAC ? '⌘Z' : 'Ctrl+Z'} brings the blocks back`);
}

// ask: false when the choice was already made in the New dialog.
// keepReading: keep this project's voice and base speed, as for its next episode. Otherwise
// the new project starts with the ones kept by Use for new projects, if any.
function newProject(ask = true, keepReading = false) {
  const leavingQc = qc(), leavingPackage = !!S.reviewId;
  const blocks = S.cues.length, media = S.videoFile?.name;
  if (ask && (blocks || media)) {
    const what = [blocks && `removes ${blocks === 1 ? 'the 1 block' : `all ${blocks} blocks`}`, media && `closes ${media}`].filter(Boolean).join(' and ');
    const unsaved = blocks && S.dirty ? ' Your changes aren’t saved in a project file.' : '';
    const undo = blocks ? ` Undo (${IS_MAC ? '⌘Z' : 'Ctrl+Z'}) brings the blocks back${media ? `, but you’d need to open ${media} again` : ''}.` : '';
    if (!confirm(`Start a new project? This ${what}.${unsaved}${undo}`)) return;
  }
  stopJob();
  closeVideo();
  pushUndo();
  S.projectId = newIdentity();
  S.reviewHistory = null;
  S.cues = [];
  S.handle = null;
  handleStore.set(null);
  showAutosave();
  S.projectMedia = null;
  S.driveVideo = null;
  showOwnOffer(null);
  S.pendingPlayhead = null;
  clearReview();
  S.qcSettings = null;
  S.qcPreviewVoice = '';
  S.comments = [];
  S.bookmarks = []; S.zones = [];
  S.laneEdits = {};
  applyLaneEdits();
  if (!$('commentsDrawer').hidden) toggleComments(false);
  S.notes = '';
  S.characters = [];
  S.scenes = [];
  S.words = [];
  S.recording = null;
  S.ownRec = null;
  setTtsOff(false);
  if (leavingPackage) { undoStack.length = 0; redoStack.length = 0; }
  if (leavingQc) setMode('write', true);
  if (!keepReading) startFresh();
  aiNotesChanged();
  changed();
  select(null);
  projectSaved('untitled.srt');
  toast('New project');
}

// File keys, wherever focus is: save, export, open. Matched by the letter on the key.
function fileKeys(e) {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return false;
  const k = e.key.toLowerCase();
  if (k === 's') { e.preventDefault(); saveProject(e.shiftKey); return true; }
  if (k === 'e') { e.preventDefault(); if (!canMakeFiles()) toast('Only the owner exports a shared project'); else exportSubs(e.shiftKey ? 'vtt' : 'srt'); return true; }
  if (k === 'o') { e.preventDefault(); e.shiftKey ? openVideoPicker() : openAny(); return true; }
  return false;
}

function exportSubs(fmt) {
  if (S.mode === 'record') return toast('The script is locked in Record mode');
  if (qc() && S.reviewId) return toast('To send your review back, save the QC package and send that file');
  if (!S.cues.length) return toast('Nothing to export yet');
  act(`Export ${fmt}`);
  checkFirst(() => writeSubs(fmt));
}
// Blocks marked extended are short on the timeline, but not in another tool. pauses: timed
// to the extended video, rather than the programme.
const readLength = (c) => (spoken(c.text) ? speechLength(said(c), c.speed, c.voice) : { secs: 0, exact: true });
const scriptCues = (pauses = withPauses()) => (hasExtended() ? timedScript(S.cues, S.extendedAll, (c) => readLength(c).secs, pauses) : S.cues);
async function writeSubs(fmt) {
  const ext = hasExtended(), length = readLength;
  const cues = scriptCues();
  const blob = fmt === 'xlsx'
    ? await toXlsx(cues, { fps: S.fps, lang: scriptLanguage(chosenVoiceInfo(), chosenVoice()),
      text: S.mode === 'transcribe' ? 'Transcript' : 'Description' })
    : new Blob([fmt === 'vtt' ? toVTT(cues) : toSRT(cues)], { type: 'text/plain;charset=utf-8' });
  const name = `${baseName()}.${fmt}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  const speeds = fmt === 'srt' && S.cues.some((c) => c.speed);
  const about = ext && S.cues.some((c) => isExt(c) && !length(c).exact);
  toast(`Exported ${name} (${S.cues.length} blocks)` + (withPauses() ? ', timed to the extended video' : '') + (speeds ? '. SRT can’t store block speeds: export VTT to keep them' : '') +
    (about ? '. Some reading lengths are estimates' : ''));
}

// DAW markers: a WAV with a tone while each block lasts, named by its text, to record and
// place lines in another program. Markers suit Logic Pro, regions Reaper. Times are the
// programme's, as in the SRT.
const DAW_INFO = {
  markers: 'Each block is a marker at its start. Logic Pro reads these.',
  regions: 'Each block is a region from its start to its end. Reaper reads these.',
};
let dawKind = (() => { try { const k = localStorage.getItem('scribecue.dawKind'); return DAW_KINDS.includes(k) ? k : 'markers'; } catch { return 'markers'; } })();
function showDawKind() {
  for (const b of document.querySelectorAll('#dawKind button')) b.setAttribute('aria-pressed', String(b.dataset.value === dawKind));
  $('dawKindInfo').textContent = DAW_INFO[dawKind];
}
for (const b of document.querySelectorAll('#dawKind button')) {
  b.addEventListener('click', () => {
    dawKind = b.dataset.value;
    try { localStorage.setItem('scribecue.dawKind', dawKind); } catch {}
    showDawKind();
  });
}
const dawBlocks = () => scriptCues(false).filter((c) => c.text.trim());
function openDaw() {
  if (!dawBlocks().length) return toast('Nothing to export yet');
  showDawKind();
  $('dawDlg').showModal();
}
$('dawClose').addEventListener('click', () => $('dawDlg').close());
$('dawGo').addEventListener('click', () => {
  const blocks = dawBlocks();
  const secs = S.videoFile && Number.isFinite(video.duration) ? video.duration : 0;
  try {
    const blob = buildDawMarkers({ blocks: blocks.map((c) => ({ start: c.start, end: c.end, text: c.text })), secs, kind: dawKind });
    const name = `${baseName()} - ${dawKind}.wav`;
    saveBlob(blob, name);
    $('dawDlg').close();
    toast(`Exported ${name} (${blocks.length} ${blocks.length === 1 ? dawKind.slice(0, -1) : dawKind})`);
  } catch (e) {
    toast(`Couldn’t export DAW markers: ${e.message}`);
  }
});

// Video with subtitles: the script and the timecode burnt into a copy of the video, by
// ffmpeg in Docker (see ffmpeg/server.py). Without it, the script and a command to run.
// heads: the heads-up, the script early and the next block (see LEAD in ffcmd.js); ahead:
// its countdown's seconds.
const BURN_DEFAULTS = { subs: true, timecode: true, height: 720, heads: false, ahead: 3 };
let burnOpts = (() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('scribecue.burn') || '{}') || {}; } catch {}
  const o = { ...BURN_DEFAULTS };
  for (const k of ['subs', 'timecode', 'heads']) if (typeof saved[k] === 'boolean') o[k] = saved[k];
  if (BURN_HEIGHTS.includes(saved.height)) o.height = saved.height;
  if (AHEADS.includes(saved.ahead)) o.ahead = saved.ahead;
  return o;
})();
let burnStopped = false;
const burnBar = $('burnBar'), burnStatus = $('burnStatus'), burnGo = $('burnGo'), burnStop = $('burnStop');
function showBurn() {
  $('burnSubs').setAttribute('aria-pressed', String(!!burnOpts.subs));
  $('burnTc').setAttribute('aria-pressed', String(!!burnOpts.timecode));
  $('burnHeads').setAttribute('aria-pressed', String(!!burnOpts.heads));
  $('burnAhead').hidden = !burnOpts.heads;
  for (const b of $('burnAhead').querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.ahead === burnOpts.ahead));
  // Only resolutions that make this video smaller. The choice is kept for the next video.
  const fits = burnHeights(video.videoHeight), height = burnHeight(burnOpts.height, video.videoHeight);
  for (const b of $('burnHeight').querySelectorAll('button')) {
    b.hidden = !fits.includes(+b.dataset.height);
    b.setAttribute('aria-pressed', String(+b.dataset.height === height));
  }
  $('burnRes').hidden = fits.length < 2;
  // The script looks as it does over the video.
  const shown = shownAppearance(look);
  const name = (k) => CHOICES[k][0].find(([v]) => v === shown[k])?.[1].toLowerCase();
  $('burnLook').textContent = burnOpts.subs ? `${look.subStyle === 'classic' ? 'The script is burnt in with' : 'The script looks as it does over the video:'} ${name('subSize')} text, ${shown.subBg === 'none'
    ? 'outlined' : `on a ${name('subBg')} background`}, at the ${look.subPos}. Change it in Settings, under Appearance.` : '';
}
const burnLook = () => { const s = shownAppearance(look); return { size: s.subSize, bg: s.subBg, pos: s.subPos }; };
// What the server is sent: lead and ahead only when on, so an older one still takes the rest.
function burnJob() {
  const { subs, timecode, heads, ahead } = burnOpts;
  return { subs, timecode, height: burnHeight(burnOpts.height, video.videoHeight), ...burnLook(),
    ...(heads ? { ahead, ...(subs ? { lead: true } : {}) } : {}) };
}
function setBurn(k, v) {
  burnOpts = { ...burnOpts, [k]: v };
  try { localStorage.setItem('scribecue.burn', JSON.stringify(burnOpts)); } catch {}
  showBurn();
}
$('burnSubs').addEventListener('click', () => setBurn('subs', !burnOpts.subs));
$('burnTc').addEventListener('click', () => setBurn('timecode', !burnOpts.timecode));
$('burnHeads').addEventListener('click', () => setBurn('heads', !burnOpts.heads));
$('burnAhead').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setBurn('ahead', +b.dataset.ahead); });
$('burnHeight').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setBurn('height', +b.dataset.height); });
// Whether ffmpeg in Docker can burn in: an older image has no fonts for it. 'old' when it
// can, but not the heads-up that's chosen.
async function ffmpegBurns(job) {
  if (HOSTED) return null;
  try {
    const r = await fetch('ffmpeg/status', { cache: 'no-store' });
    if (!r.ok) return null;
    const status = await r.json();
    return !status.burn ? false : job && needsASS(job) && !status.ahead ? 'old' : true;
  } catch { return null; }
}
// Whether ffmpeg in Docker makes a narrator's smaller copy: true, false (none), or 'old',
// for one built before it could.
async function ffmpegNarrator() {
  if (HOSTED) return false;
  try {
    const r = await fetch('ffmpeg/status', { cache: 'no-store' });
    if (!r.ok) return false;
    return narratorCopyFrom(await r.json());
  } catch { return false; }
}
async function openBurn() {
  if (!S.videoFile || !S.hasVideo) return toast('Open the programme’s video first');
  if (!dawBlocks().length) return toast('Nothing to export yet');
  showBurn();
  if (burnStop.hidden) { burnStatus.textContent = ''; $('burnCmds').hidden = true; }
  $('burnWhere').textContent = '';
  $('burnDlg').showModal();
  const can = await ffmpegBurns();
  $('burnWhere').textContent = can ? 'ffmpeg in Docker makes it, which can take a while for a long film.'
    : can === false ? 'ffmpeg in Docker needs updating to make it: run docker compose up -d --build. Until then, you get the script and a command for ffmpeg of your own.'
      : 'This needs ffmpeg in Docker. Without it, you get the script and a command for ffmpeg of your own.';
}
$('burnClose').addEventListener('click', () => $('burnDlg').close());
$('burnCmdCopy').addEventListener('click', async () => toast(await copyText($('burnCmd').textContent) ? 'Copied the command' : 'Couldn’t copy: the browser blocked clipboard access'));
burnStop.addEventListener('click', () => {
  burnStopped = true;
  ffXhr?.abort();
  if (ffJob) { fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); ffJob = null; }
});
burnGo.addEventListener('click', () => { act('Make video with burned-in text'); checkFirst(makeBurn); });
async function makeBurn() {
  const file = S.videoFile;
  if (!file || !S.hasVideo) return report(burnStatus, 'Open the programme’s video first.');
  if (!burnOpts.subs && !burnOpts.timecode && !burnOpts.heads) return report(burnStatus, 'Choose the script, the timecode or the heads-up.');
  if (ffJob || mixing()) return report(burnStatus, 'Wait for ffmpeg to finish the other file first.');
  const job = burnJob(), ass = needsASS(job), base = baseName(), name = `${base} - subtitles`;
  const srt = ass ? burnASS(dawBlocks(), job, S.fps) : toSRT(dawBlocks());
  const ext = file.name.split('.').pop().toLowerCase();
  burnStopped = false;
  busy(burnGo, burnBar, true);
  burnStop.hidden = false;
  $('burnCmds').hidden = true;
  const show = (f, text) => { if (burnStopped) throw stopped(); burnBar.value = f; burnStatus.textContent = text; };
  try {
    const can = await ffmpegBurns(job);
    if (can === 'old') throw new Error('ffmpeg in Docker needs updating for the heads-up: run docker compose up -d --build');
    if (!can) {
      const srtName = `${plainName(base)} - script.${ass ? 'ass' : 'srt'}`;
      saveBlob(new Blob([srt], { type: 'text/plain;charset=utf-8' }), srtName);
      $('burnCmd').textContent = burnCommand({ video: file.name, srt: srtName, out: `${name}.mp4`, opts: job, rate: ffRate(S.fps), track: S.track });
      $('burnCmds').hidden = false;
      return report(burnStatus, `Saved ${srtName}.`);
    }
    if (!FF_VIDEOS.includes(ext)) throw new Error(`ffmpeg can make it from an MP4, MOV, MKV or WebM video, not a .${ext} file`);
    const { id } = await ffCall('POST', 'jobs', { burn: job, video: ext, track: S.track || 0, name });
    ffJob = id;
    if (needsSubs(job)) await ffPut(`jobs/${id}/subs`, new Blob([srt], { type: 'text/plain' }), () => {});
    const gb = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`);
    await ffPut(`jobs/${id}/video`, file, (f) => show(0.2 * f, `Sending to ffmpeg: ${gb(f * file.size)} of ${gb(file.size)}`));
    await ffResult(id, (f) => show(0.2 + 0.8 * f, `Making the video: ${Math.round(f * 100)}%`));
    report(burnStatus, `Saved ${name}.mp4.`);
  } catch (e) {
    if (ffJob) { fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); ffJob = null; }
    if (e.stopped || burnStopped) burnStatus.textContent = 'Stopped.';
    else report(burnStatus, `Couldn’t make the video: ${e.message}`);
  } finally {
    busy(burnGo, burnBar, false);
    burnStop.hidden = true;
  }
}

// For a reviewer without Scribecue: a spreadsheet for their notes and, if wanted, a video with
// the readings in it and the timecode on the picture (see qcnotes.js). The spreadsheet's times
// are the video's, stops for extended blocks included, so it's made once the readings are.
// It's saved even if the video then fails. Resolves to an ffmpeg command, with none in Docker.
const qcVoice = (c) => c.voice || reviewSettings().ttsVoice;
const qcVoicesExport = () => {
  const p = projectData(), report = voiceReport(p.blocks, p.settings, reviewVoices());
  return !!report.length && report.every((v) => v.available && v.exportable);
};
// Whether this browser can make a reviewer's video of the one that's open, and if that has
// sound (review-worker.js). Only where it has been tried: Chrome and Edge, which have the save picker.
let reviewLook = null; // { file, answer }
let ffFetch = null; // stops a video coming back from ffmpeg
function browserReview() {
  const file = S.videoFile;
  if (!file || !S.hasVideo || !window.showSaveFilePicker || !window.VideoEncoder) return Promise.resolve({ can: false });
  if (reviewLook?.file !== file) {
    reviewLook = { file, answer: new Promise((resolve) => {
      const w = new Worker('js/review-worker.js'), end = (v) => { w.terminate(); resolve(v); };
      w.onmessage = ({ data: m }) => end(m.type === 'done' ? m : { can: false });
      w.onerror = (e) => { e.preventDefault(); end({ can: false }); };
      w.postMessage({ cmd: 'look', video: file });
    }) };
  }
  return reviewLook.answer;
}
async function makeQcNotes({ video: withVideo, readings, height, ffmpeg, browser }, show) {
  const status = $('qcExportStatus');
  if (!S.cues.length) return void report(status, 'Nothing to export yet.');
  act('Export QC notes');
  // As it is now: work can carry on while the video is made.
  const cues = S.cues.map((c) => ({ ...c })), file = S.videoFile, fps = S.fps, track = S.track || 0, all = S.extendedAll;
  const base = baseName(), sheet = `${base} QC notes.xlsx`, out = `${base} QC video`, zip = zipName(base);
  // Each row also keeps the block's own times, to find its place when the sheet comes back.
  let handle = null, writing = false;
  // The zip: the spreadsheet, how to fill it in, and the video if there's one.
  // timecode: the video they watch has the time on it. original: and the programme's own sound.
  const save = async (rows, stops, { video = null, timecode = !!video, original = false, progress = () => {} } = {}) => {
    const sent = rows.map((r, i) => ({ ...r, sent: { start: cues[i].start, end: cues[i].end, held: stops && isExtended(cues[i], all) && !!spoken(cues[i].text) } }));
    const how = howTo({ kind: 'notes', main: sheet, video: video ? `${out}.mp4` : '', timecode, original });
    writing = true;
    return saveZip([{ name: HOW_TO, blob: new Blob([how]) }, { name: sheet, blob: await toQcXlsx(sent, { fps }) }, ...(video ? [{ name: `${out}.mp4`, blob: video }] : [])], { name: zip, handle, progress });
  };
  // Where to save it, or false if it was cancelled.
  const ask = async () => {
    try { handle = await askZip(zip); return true; } catch { status.textContent = 'Not saved.'; return false; }
  };
  if (!withVideo || !file) {
    if (!(await ask())) return;
    try { report(status, `Saved ${await save(scriptCues(), withPauses())}. Send it with the video.`); } catch (e) {
      await removeHalfMade(handle);
      report(status, `Couldn’t save the QC package: ${e.message}`);
    }
    return;
  }
  const pausing = withPauses() && readings, longer = hasExtended(), plainRows = scriptCues(pausing);
  // One mix or ffmpeg job at a time. mixing() counts this one, so ask the others.
  if (ffJob || exporting || !burnStop.hidden) return void report(status, 'Wait for the other export to finish first.');
  mixStopped = false;
  const step = (f, text) => { if (mixStopped) throw stopped(); show(f, text); };
  let temp = null;
  if (!(await ask())) return;
  try {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ffmpeg && !FF_VIDEOS.includes(ext)) throw new Error(`ffmpeg can make it from an MP4, MOV, MKV or WebM video, not a .${ext} file`);
    let rows = plainRows, pauses = [], mix = null, original = null;
    const job = reviewJob({ height, mix: readings, original: readings, fps });
    if (readings) {
      const reads = mixBlocks(pausing).map((b) => ({ ...b, voice: b.voice || qcVoice(b) }));
      const ids = cues.filter((c) => spoken(c.text)).map((c) => c.id);
      pause();
      const made = await makeReadings(reads, (k, n) => step(0.1 * k / n, `Making readings: ${k} of ${n}`));
      const line = extendedTimeline(made.map(({ start, w }, k) => ({ start, secs: w.secs, extended: reads[k].extended })));
      pauses = line.pauses;
      const secs = new Map(ids.map((id, k) => [id, made[k].w.secs]));
      if (longer) rows = timedScript(cues, all, (c) => secs.get(c.id) ?? 0, pausing);
      const levels = mixLevels(tts.mix), loud = LOUDNESS[tts.loudness] || LOUDNESS[''];
      const done = await mixProgramme({
        readings: made.map(({ w }, k) => ({ start: line.starts[k], samples: w.samples, rate: w.rate, dip: reads[k].dip, gain: reads[k].gain })),
        pauses, fade: tts.dipFade, video: levels.video, reading: levels.reading, kbps: 0, wavMix: true,
        target: loud.lufs ?? null, ceiling: loud.ceiling, stems: false, original: true,
      }, file, status, (f) => step(0.1 + 0.2 * f, `Mixing: ${Math.round(f * 100)}%`));
      mix = done.files[0].blob;
      original = done.files.find((f) => f.part === 'original').blob;
    } else if (browser && (await browserReview()).sound) {
      // The programme's own sound, in stereo.
      const done = await mixProgramme({ readings: [], pauses: [], fade: 0, video: 1, reading: 1, kbps: 0, wavMix: true, target: null, ceiling: LOUDNESS[''].ceiling, stems: false },
        file, status, (f) => step(0.3 * f, `Reading the sound: ${Math.round(f * 100)}%`));
      mix = done.files[0].blob;
    }
    // The video is made first, then goes in the zip: the last tenth of the bar.
    const pack = async () => {
      const name = await save(rows, pausing, { video: await temp.file(), original: !!original, progress: (f) => step(0.9 + 0.1 * f, `Packing: ${Math.round(f * 100)}%`) });
      report(status, `Saved ${name}. Send it to the reviewer.`);
    };
    if (browser || ffmpeg) temp = await tempFile();
    if (browser) {
      const from = mix ? 0.3 : 0;
      step(from, 'Making the video: 0%');
      await browserVideo('js/review-worker.js', { cmd: 'make', video: file, mixes: original ? [mix, original].map((blob, i) => ({ blob, name: REVIEW_TRACKS[i] })) : mix ? [{ blob: mix }] : [], handle: temp.handle, fps: ffExact(fps), height, pauses }, (f) => step(from + (0.9 - from) * f, `Making the video: ${Math.round(f * 100)}%`));
      return void await pack();
    }
    if (!ffmpeg) {
      // What ffmpeg of one's own needs. A filter can't have just any letter in a file's name.
      const names = { mix: `${base} QC mix.wav`, original: `${base} QC original sound.wav`, filter: `${base} QC filter.txt` };
      const { command, filter } = reviewCommand({ video: file.name, mix: mix && names.mix, original: original && names.original, filter: names.filter, out: `${out}.mp4`, opts: job, pauses, track });
      const parts = [[mix, names.mix], [original, names.original], [filter && new Blob([filter], { type: 'text/plain' }), names.filter]].filter(([b]) => b);
      const name = await save(rows, pausing, { timecode: true, original: !!original });
      for (const [b, name] of parts) { saveBlob(b, name); await new Promise((ok) => setTimeout(ok, 300)); }
      report(status, `Saved ${andList([name, ...parts.map(([, n]) => n)])}. Once you’ve made the video, send it with the zip.`);
      return command;
    }
    if (ffJob) throw new Error('ffmpeg is making another file. Wait for it, then try again');
    const { id } = await ffCall('POST', 'jobs', { burn: job, video: ext, track, name: out, ...(pauses.length ? { pauses: pauses.map((p) => [p.at, p.secs]) } : {}) });
    ffJob = id;
    const wavs = (mix?.size || 0) + (original?.size || 0), total = file.size + wavs, from = mix ? 0.3 : 0;
    const sending = (n) => step(from + 0.1 * n / total, `Sending to ffmpeg: ${sv.sizeText(n)} of ${sv.sizeText(total)}`);
    if (mix) await ffPut(`jobs/${id}/mix`, mix, (f) => sending(f * mix.size));
    if (original) await ffPut(`jobs/${id}/original`, original, (f) => sending(mix.size + f * original.size));
    await ffPut(`jobs/${id}/video`, file, (f) => sending(wavs + f * file.size));
    await ffRun(id, (f) => step(from + 0.1 + (0.75 - from) * f, `Making the video: ${Math.round(f * 100)}%`));
    // ffmpeg deletes it once it has gone.
    ffFetch = new AbortController();
    const got = await fetch(`ffmpeg/jobs/${id}/result`, { signal: ffFetch.signal });
    if (!got.ok) throw new Error('ffmpeg didn’t send the video');
    step(0.85, 'Getting the video from ffmpeg…');
    await got.body.pipeTo(await temp.handle.createWritable(), { signal: ffFetch.signal });
    ffJob = null;
    await pack();
  } catch (e) {
    if (ffJob) { fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); ffJob = null; }
    const why = e.name === 'QuotaExceededError' ? 'there isn’t enough free space on this computer' : e.message;
    if (e.stopped || mixStopped) { await removeHalfMade(handle); status.textContent = 'Stopped. Nothing was saved.'; }
    else if (writing) { await removeHalfMade(handle); report(status, `Couldn’t save the QC package: ${why}`); }
    else {
      // The spreadsheet doesn't need the video.
      try { report(status, `Saved ${await save(plainRows, pausing)}, but couldn’t make the video: ${why}`); } catch (e2) {
        await removeHalfMade(handle);
        report(status, `Couldn’t save the QC package: ${e2.message}`);
      }
    }
  } finally {
    ffFetch = null;
    // A download may still be reading it.
    if (temp) { if (handle || mixStopped) await temp.clean(); else setTimeout(temp.clean, DOWNLOAD_TIME); }
  }
}
function stopExports() {
  mixStopped = true;
  narrWorker?.stop();
  mixWorker?.stop();
  ffXhr?.abort();
  ffFetch?.abort();
  if (ffJob) { fetch(`ffmpeg/jobs/${ffJob}`, { method: 'DELETE' }).catch(() => {}); ffJob = null; }
}

// Scripts Scribecue opens: SRT, VTT, plain text, and Frazier's .adc files.
const SCRIPT = /\.(srt|vtt|txt|adc)$/i;
async function loadSubsFile(file) {
  act('Open a script');
  let text;
  try { text = await file.text(); } catch (e) { return toast(`Couldn’t read ${file.name}${readProblem(e)}`); }
  const adc = /\.adc$/i.test(file.name) ? parseAdc(text) : null;
  const { cues: parsed, skipped } = adc || readSubs(text);
  if (!parsed.length) return toast(`No cues found in ${file.name}`);
  if (!okToReplace(`Open ${file.name}`)) return;
  await stopJob();
  await endRecording();
  pushUndo();
  clearReview();
  S.comments = [];
  // A Frazier script's markers become bookmarks.
  S.bookmarks = adc ? adcBookmarks(text) : [];
  S.zones = [];
  S.projectId = newIdentity();
  S.reviewHistory = null;
  S.cues = parsed.map((c) => Object.assign(mk(c.start, c.end, c.text, c.speed), c.voice ? { voice: c.voice } : {}, blockDipOf(c), isVol(c.vol) ? { vol: c.vol } : {}, c.say ? { say: c.say } : {}));
  S.subName = file.name;
  S.recording = null; // a different script: recording files from it start again
  S.ownRec = null;
  setTtsOff(false);
  S.handle = null; // saving makes a project next to it, rather than overwriting the script
  handleStore.set(null);
  showAutosave();
  S.projectMedia = null;
  S.driveVideo = null;
  showOwnOffer(null);
  changed();
  S.dirty = true;
  showDocName();
  select(S.cues[0].id);
  // A Frazier script's base speed comes with it.
  const base = adc && adc.base !== tts.base ? adc.base : null;
  if (base) setTtsOption('base', base);
  const marks = S.bookmarks.length ? `, with ${S.bookmarks.length} bookmark${S.bookmarks.length === 1 ? '' : 's'}` : '';
  const missed = skippedNote(skipped);
  const loaded = `Loaded ${blocksOf(parsed.length)} from ${file.name}${marks}${base ? `, at a base speed of ${Math.round(base * 100)}%` : ''}`;
  const lost = missed && `. ${missed}`;
  toast(`${loaded}${undoStack.length > 1 ? ' — undo restores previous' : ''}${lost}`);
  afterImport(file.name, await askVoices(adc, file.name) && loaded + lost, missed);
}

// A Frazier script names a Google voice for itself, and maybe others for some blocks: ask
// whether to read with them, or with others. Closing the question, or with text to speech
// off, keeps the voice in Settings, and blocks keep their own. Gives true when the script
// reads with its own voices, all of them here, so its blocks can be timed to them.
const voiceDlg = $('voiceDlg');
let voiceList = [], voiceDone = null, voiceAdc = null, voiceKept = false;
const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]);
const blocksOf = (n) => `${n} block${n === 1 ? '' : 's'}`;
function askVoices(adc, name) {
  voiceList = adc ? scriptVoices({ cues: S.cues, voice: adc.voice }) : [];
  voiceAdc = adc && { cues: S.cues, voice: adc.voice };
  voiceKept = false;
  if (!ttsOn() || voiceLocked() || !voiceList.length) return Promise.resolve(false);
  if (voiceList.length === 1 && voiceList[0].main && [tts.voice, chosenVoice()].includes(voiceList[0].uri)) return Promise.resolve(scriptHere());
  const main = voiceList.find((v) => v.main), own = voiceList.filter((v) => !v.main);
  $('voiceWhat').textContent = main
    ? `${name} reads with ${voiceLabel(main.uri)}${own.length ? `, and ${andList(own.map((v) => `${blocksOf(v.blocks)} with ${voiceLabel(v.uri)}`))}` : ''}.`
    : `In ${name}, ${andList(own.map((v) => `${blocksOf(v.blocks)} ${v.blocks === 1 ? 'reads' : 'read'} with ${voiceLabel(v.uri)}`))}.`;
  const one = voiceList.length === 1;
  $('voiceTitle').textContent = one ? 'Use the script’s voice?' : 'Use the script’s voices?';
  $('voiceScript').textContent = one ? 'Use the script’s voice' : 'Use the script’s voices';
  $('voiceOther').textContent = one ? 'Choose another voice' : 'Choose other voices';
  const here = reviewVoices().map((v) => v.id);
  const away = voiceList.filter((v) => !here.includes(v.uri));
  $('voiceScriptNote').textContent = away.length
    ? `${andList(away.map((v) => voiceLabel(v.uri)))} ${away.length === 1 ? 'isn’t' : 'aren’t'} available here. ${missingVoiceAdvice(away[0].uri, { googleKey: hasGoogleKey() || usingProjectGoogleKey(), pollyKey: hasPollyKey(), hosted: HOSTED }).replace(/\bit\b/, away.length === 1 ? 'it' : 'them')} Until then, blocks are read with ${chosenVoiceName()}.`
    : (main ? `The project reads with ${voiceLabel(main.uri)}${own.length ? ', and blocks keep their own voices' : ''}.` : 'Blocks keep their own voices.')
      + (voiceList.some((v) => cloudOf(v.uri) === 'Google') ? ' Each reading sends the block’s text to Google.' : '');
  $('voiceAsk').hidden = false;
  $('voicePick').hidden = true;
  voiceDlg.showModal();
  voiceDlg.querySelector('.wzchoice').focus();
  return new Promise((resolve) => { voiceDone = resolve; });
}
const scriptHere = () => !!voiceAdc && scriptVoicesHere(voiceAdc, reviewVoices().map((v) => v.id));
// One menu for each of the script's voices: the project's voice starts at the one in
// Settings, and a block voice at itself, or the project's voice.
function fillVoiceRows() {
  $('voiceRows').replaceChildren(...voiceList.map((v) => {
    const label = document.createElement('label'), sel = document.createElement('select');
    label.className = 'recfield';
    label.textContent = v.main ? `The project’s voice, instead of ${voiceLabel(v.uri)}` : `${blocksOf(v.blocks)}, instead of ${voiceLabel(v.uri)}`;
    fillVoiceSelect(sel, v.main ? chosenVoice() : v.uri);
    if (!v.main) sel.prepend(new Option('Same as the project’s voice', ''));
    if (![...sel.options].some((o) => o.value === v.uri)) sel.add(new Option(`${voiceLabel(v.uri)}: not available here`, v.uri), v.main ? 0 : 1);
    sel.value = v.main ? chosenVoice() : v.uri;
    sel.dataset.uri = v.uri;
    sel.dataset.main = v.main ? '1' : '';
    label.append(sel);
    return label;
  }));
}
function useVoices(picks) {
  const main = picks.find((p) => p.main);
  if (main && main.to && main.to !== tts.voice) setTtsOption('voice', main.to);
  const swaps = Object.fromEntries(picks.filter((p) => !p.main).map((p) => [p.uri, p.to]));
  swapVoices(S.cues, swaps, main?.to || chosenVoice());
  changed();
  voiceDlg.close();
}
for (const b of voiceDlg.querySelectorAll('.wzchoice')) {
  b.addEventListener('click', () => {
    if (b.dataset.choice === 'script') {
      voiceKept = scriptHere();
      return useVoices(voiceList.map((v) => ({ ...v, to: v.uri })));
    }
    fillVoiceRows();
    $('voiceAsk').hidden = true;
    $('voicePick').hidden = false;
    $('voiceRows').querySelector('select')?.focus();
  });
}
$('voiceBack').addEventListener('click', () => {
  $('voicePick').hidden = true;
  $('voiceAsk').hidden = false;
  voiceDlg.querySelector('[data-choice="other"]').focus();
});
$('voiceUse').addEventListener('click', () => {
  useVoices([...$('voiceRows').querySelectorAll('select')].map((sel) => ({ uri: sel.dataset.uri, main: !!sel.dataset.main, to: sel.value })));
});
voiceDlg.addEventListener('close', () => { voiceDone?.(voiceKept); voiceDone = null; });
voiceDlg.addEventListener('click', (e) => { if (e.target === voiceDlg) voiceDlg.close(); });
document.addEventListener('keydown', (e) => { if (voiceDlg.open) e.stopPropagation(); }, true);

let videoURL = null;
function loadVideoFile(file) {
  act('Open a video');
  openKeptId = null;
  if (videoURL) URL.revokeObjectURL(videoURL);
  videoURL = URL.createObjectURL(file);
  S.videoFile = file;
  S.hasVideo = true;
  S.fpsKnown = false;
  video.src = videoURL;
  measureFps();
  video.playbackRate = S.rate;
  document.body.classList.add('has-video');
  offerReopen(null);
  const v = $('videoName');
  v.textContent = file.name;
  v.classList.remove('dim');
  shareName();
  noteNames(file.name);
  toast(`Loading ${file.name}…`);
  loadTracks(file);
  ownerVideoChanged(file);
}

// ---------------------------------------------------------------- audio tracks
//
// Files often carry several audio tracks (e.g. the original mix and an audio
// description mix). Most browsers only ever play the default one, so for a
// multi-track file the chosen track is copied out into an audio-only file by
// the worker and played in step with the muted video. Each track's waveform
// and copy are cached, so switching back and forth is instant.

// Playing without a video, there's no sound to keep time by. Firefox only turns the sound
// output on when a reading starts, which takes up to half a second, and a reading can
// take a moment to make, so readings started and ended late. So while playing with text
// to speech on, silence plays, and the clock waits for it to start, as a video's does,
// and for each reading to start, for up to a second and a half.
const silence = new Audio();
silence.loop = true;
let silenceAt = 0, silenceOn = false, silenceFailed = false, waitingSince = 0;
function soundStarted(ts) {
  if (!ttsOn()) return true;
  if (!silenceOn && !silenceFailed) {
    if (silence.paused) {
      silence.src ||= URL.createObjectURL(writeWav(new Int16Array(8000), 8000));
      silenceAt = ts;
      silence.play().catch(() => { silenceFailed = true; });
      return false;
    }
    silenceOn = silence.currentTime > 0 || ts - silenceAt > 1000;
    if (!silenceOn) return false;
  }
  if (!readingStarting()) { waitingSince = 0; return true; }
  waitingSince ||= ts;
  return ts - waitingSince > 1500;
}
function stopSilence() {
  waitingSince = 0;
  if (silence.paused) return;
  silence.pause();
  silence.currentTime = 0;
  silenceOn = false;
}

const altAudio = new Audio();
altAudio.preload = 'auto';
altAudio.hidden = true;
document.body.append(altAudio);
let alt = null; // { url, start } of the copied track now playing, if any
const trackCache = new Map(); // track index -> { peaks, peakLen, peakMax, audio, reason }
const langNames = (() => { try { return new Intl.DisplayNames(['en'], { type: 'language' }); } catch { return null; } })();

function trackLabel(i) {
  const t = S.tracks[i];
  if (!t) return `Track ${i + 1}`;
  let lang = t.lang;
  try { if (lang && langNames) lang = langNames.of(lang); } catch { /* unknown code */ }
  const ch = { 1: 'mono', 2: 'stereo', 6: '5.1', 8: '7.1' }[t.channels] || `${t.channels} ch`;
  return [`${i + 1}`, lang, `${t.codec} ${ch}`, t.name && `“${t.name}”`, t.ad && 'AD'].filter(Boolean).join(' · ');
}

// Closes the video or audio file: playback, its tracks and its waveform.
function closeVideo() {
  if (!S.videoFile) return;
  pause();
  resetTracks();
  resetWaveform();
  floater.dock();
  S.videoFile = null;
  openKeptId = null;
  S.hasVideo = false;
  S.vt = 0;
  video.removeAttribute('src');
  video.load();
  if (videoURL) { URL.revokeObjectURL(videoURL); videoURL = null; }
  document.body.classList.remove('has-video');
  const v = $('videoName');
  v.textContent = 'no media';
  v.classList.add('dim');
  showDur();
  renderOverlay(null);
  tlDirty = true;
}

function resetTracks() {
  useNativeAudio();
  for (const c of trackCache.values()) if (c.audio) URL.revokeObjectURL(c.audio.url);
  trackCache.clear();
  S.tracks = [];
  S.track = 0;
  renderTrackPicker();
  resetDialogue();
}

function probeTracks(file) {
  return new Promise((done) => {
    let w;
    try { w = new Worker('js/wave-worker.js'); } catch { return done({ tracks: [] }); }
    w.onmessage = ({ data: m }) => { w.terminate(); done(m.type === 'tracks' ? m : { tracks: [] }); };
    w.onerror = (e) => { e.preventDefault(); w.terminate(); done({ tracks: [] }); };
    w.postMessage({ cmd: 'probe', file });
  });
}

async function loadTracks(file) {
  resetTracks();
  resetWaveform();
  S.waveStatus = 'Reading audio tracks…';
  const { tracks, fps, video: codec, subs = [] } = await probeTracks(file);
  if (S.videoFile !== file) return;
  if (fps) setFps(fps);
  startDialogue(file, subs);
  S.videoCodec = videoName(codec);
  const canPlay = (t) => video.canPlayType(t);
  const gone = [...missing([S.videoCodec, ...tracks.map((t) => t.codec)], canPlay), ...silentSound(tracks.map((t) => t.codec), canPlay)];
  if (gone.length) showCodecAlert(file, gone);
  S.tracks = tracks;
  renderTrackPicker();
  if (tracks.length < 2) return buildWaveform(file, 0, needsCopy(0));
  // start on the file's own default track; people switch to description themselves
  const pick = Math.max(0, tracks.findIndex((t) => t.default));
  const ad = tracks.findIndex((t, i) => t.ad && i !== pick);
  toast(ad >= 0
    ? `This file has an audio description track (${trackLabel(ad)}). Press T to switch tracks`
    : `This file has ${tracks.length} audio tracks. Press T to switch`);
  selectTrack(pick);
}

// When the browser can't play a file, as with Chromium builds without H.264 or AAC: say
// what's missing and, with ffmpeg in Docker, offer to make a copy that plays.
let codecFor = null, codecGone = [], codecJob = false;
function showCodecAlert(file, gone) {
  if (codecJob) return;
  codecFor = file;
  codecGone = gone.length ? gone : codecGone;
  const box = $('codecAlert');
  const fresh = box.hidden;
  $('codecAlertText').textContent = advice(codecGone, { file: file.name, ffmpeg: !!tts.ffmpeg });
  box.classList.toggle('nocopy', noBrowserOpens(file.name)); // ffmpeg's copy doesn't take these
  if (fresh) $('codecStatus').textContent = '';
  box.hidden = false;
  if (fresh) announce(box.querySelector('h2').textContent + '. ' + $('codecAlertText').textContent, IS_MAC);
  if (!HOSTED && !tts.ffmpeg) checkFfmpeg().then((v) => v && !box.hidden && ($('codecAlertText').textContent = advice(codecGone, { file: file.name, ffmpeg: true })));
}
$('codecOk').addEventListener('click', () => {
  if (codecJob) $('codecStop').click();
  $('codecAlert').hidden = true;
  codecGone = [];
});
$('codecStop').addEventListener('click', () => {
  mixStopped = true;
  ffXhr?.abort();
  if (ffJob) ffCall('DELETE', `jobs/${ffJob}`).catch(() => {});
});
$('codecCopy').addEventListener('click', async () => {
  const file = codecFor, ext = file?.name.split('.').pop().toLowerCase();
  const status = $('codecStatus'), bar = $('codecBar');
  if (!file || !FF_VIDEOS.includes(ext)) return (status.textContent = `ffmpeg can copy an MP4, MOV, MKV or WebM video, not a .${ext} file.`);
  const copy = copyKind(S.videoCodec, codecGone);
  const name = file.name.replace(/\.[^.]+$/, '') + ' (copy)';
  const show = (f, msg) => { bar.value = f; status.textContent = msg; };
  codecJob = true;
  mixStopped = false;
  busy($('codecCopy'), bar, true);
  $('codecStop').hidden = false;
  try {
    const { id } = await ffCall('POST', 'jobs', { copy, video: ext, name });
    ffJob = id;
    const gb = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`);
    await ffPut(`jobs/${id}/video`, file, (f) => show(0.1 * f, `Sending to ffmpeg: ${gb(f * file.size)} of ${gb(file.size)}`));
    if (mixStopped) throw stopped();
    await ffCall('POST', `jobs/${id}/start`);
    for (;;) {
      if (mixStopped) throw stopped();
      const j = await ffCall('GET', `jobs/${id}`);
      if (j.state === 'failed') throw new Error(`ffmpeg: ${j.error}`);
      show(0.1 + 0.85 * j.done, `Making the copy: ${Math.round(j.done * 100)}%`);
      if (j.state === 'done') break;
      await new Promise((ok) => setTimeout(ok, 1000));
    }
    show(0.95, 'Opening the copy…');
    // ffmpeg deletes the copy once it has sent it, so it's kept here, opened, and downloaded.
    const r = await fetch(`ffmpeg/jobs/${id}/result`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`ffmpeg answered ${r.status}`);
    ffJob = null;
    const out = new File([await r.blob()], `${name}.${copy}`, { type: `video/${copy}` });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(out), download: out.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    // The project carries on with the copy, once saved.
    if (S.projectMedia && sameMedia(S.projectMedia, file)) {
      S.projectMedia = { ...S.projectMedia, name: out.name, size: out.size };
      S.dirty = true;
    }
    $('codecAlert').hidden = true;
    codecGone = [];
    loadVideoFile(out);
    toast(`Opened ${out.name}, and downloaded it so you keep it`);
  } catch (e) {
    if (ffJob) ffCall('DELETE', `jobs/${ffJob}`).catch(() => {});
    ffJob = null;
    status.textContent = e.stopped ? 'Stopped.' : `Couldn’t make the copy: ${e.message}`;
  } finally {
    codecJob = false;
    busy($('codecCopy'), bar, false);
    $('codecCopy').hidden = !tts.ffmpeg;
    $('codecStop').hidden = true;
  }
});

// A track the video can't play at all, as AC-3 is in most browsers.
const needsCopy = (i) => copiesSound(S.tracks[i]?.codec, (t) => video.canPlayType(t));

// Safari can switch tracks itself; everywhere else we copy the track out.
const nativeSwitching = () => video.audioTracks && video.audioTracks.length === S.tracks.length;

// quiet: for a job that has its own news, which this would cover.
function selectTrack(i, quiet = false) {
  const file = S.videoFile;
  if (!file || !S.tracks[i]) return;
  S.track = i;
  renderTrackPicker();
  const multi = S.tracks.length > 1, native = multi && nativeSwitching(), copied = needsCopy(i) || (multi && !native);
  if (native) {
    for (let k = 0; k < video.audioTracks.length; k++) video.audioTracks[k].enabled = k === i;
    useNativeAudio();
  }
  const cached = trackCache.get(i);
  if (cached) {
    resetWaveform();
    Object.assign(S, { peaks: cached.peaks, peakLen: cached.peakLen, peakMax: cached.peakMax });
    if (copied) {
      if (cached.audio) useAltAudio(cached.audio);
      else {
        useNativeAudio();
        toast(`Can't play track ${i + 1} on its own: ${cached.reason}`);
      }
    }
    if (multi && !quiet) toast(`Audio: ${trackLabel(i)}`);
    return;
  }
  buildWaveform(file, i, copied, quiet);
}

function stepTrack(d) {
  if (S.tracks.length < 2) return toast(S.hasVideo ? 'This file has only one audio track' : 'No media loaded');
  selectTrack((S.track + d + S.tracks.length) % S.tracks.length);
}

function renderTrackPicker() {
  const pick = $('trackPick'), sel = $('trackSel');
  pick.hidden = S.tracks.length < 2;
  sel.textContent = '';
  S.tracks.forEach((t, i) => {
    const o = document.createElement('option');
    o.value = i;
    o.textContent = trackLabel(i);
    sel.append(o);
  });
  sel.value = S.track;
}
$('trackSel').addEventListener('change', (e) => { selectTrack(+e.target.value); e.target.blur(); });

// ---------------------------------------------------------------- the dialogue lane
//
// A video's subtitles, on a strip of their own under the blocks, so the gaps can be seen
// (see dialogue.js). They come from a track in the file, read in a worker while the video
// stays usable, or from a subtitle file. They stay in this browser, with the video's name:
// they aren't part of the script or the project.

let dialWorker = null, dialGen = 0;
// Going through a whole file takes the CPU from a video that's playing, and the lane can
// wait, so that kind of read rests until the video stops. See paceWave.
let dialScans = false, dialWaiting = false;
let dialDrawn = '', dialGaps = [], dialGapsFor = '';
let dialEditing = null; // the line whose words are open to correct, on the lane
const dialColors = () => ({ bar: C.line, text: C.text, dim: C.dim, panel: C.panel, accent: C.accent });

function resetDialogue() {
  dialGen++;
  dialWorker?.terminate();
  dialWorker = null;
  S.subTracks = [];
  S.heardKept = null;
  S.dialogue = null;
  S.laneSel = null;
  S.dialStatus = '';
  delete $('dialSel').dataset.reading;
  renderDialPick();
  showClashes();
}

// A subtitle track's name in the picker.
function dialLabel(t) {
  let lang = t.lang;
  try { if (lang && langNames) lang = langNames.of(lang); } catch { /* unknown code */ }
  return [lang || 'Unknown language', t.forced && 'forced', t.hearing && 'SDH', t.name && `“${t.name}”`, !t.text && `${t.codec}: pictures, can’t be read`].filter(Boolean).join(' · ');
}

function renderDialPick() {
  const sel = $('dialSel'), d = S.dialogue;
  $('dialPick').hidden = !S.videoFile;
  sel.textContent = '';
  const add = (value, text, disabled = false) => {
    const o = document.createElement('option');
    Object.assign(o, { value, textContent: text, disabled });
    sel.append(o);
  };
  add('off', 'Off');
  S.subTracks.forEach((t, i) => add(`t${i}`, dialLabel(t), !t.text));
  if (d?.choice === 'file') add('file', d.label);
  const heard = d?.choice === 'heard' ? d : S.heardKept;
  if (heard) add('heard', heardLabel(heard));
  const edits = d && Object.keys(S.laneEdits[d.source] || {}).length;
  if (edits) add('original', `Put back the original lines (${edits.toLocaleString('en')} changed)`);
  add('load', 'Load a subtitle file…');
  add('opensubs', 'Search OpenSubtitles…');
  if (!S.subTracks.some((t) => t.text)) add('find', 'Find dialogue with speech to text…');
  sel.value = sel.dataset.reading || d?.choice || 'off';
  dialTrack.hidden = !d && !S.dialStatus;
  dialDrawn = '';
  tlDirty = true;
}

// Where a lane's lines came from, to keep the writer's edits to them apart: a track of
// the video, a subtitle file by name, or speech to text.
function dialSource(choice, label) {
  if (choice === 'heard') return 'heard';
  if (choice === 'file') return `file|${label}`;
  const i = +choice.slice(1), t = S.subTracks[i];
  return `track|${i}|${t?.lang || ''}|${t?.name || ''}`;
}

// The lines as they came, kept in the browser; the edits are made on top, from the project.
function useDialogue(file, entry, { keep = true } = {}) {
  const heardTo = entry.choice === 'heard' ? { heardTo: entry.heardTo ?? 0 } : {};
  const { lines } = buildDialogue(entry.lines);
  if (S.dialogue?.choice !== entry.choice || S.dialogue?.label !== entry.label) S.laneSel = null;
  S.dialogue = { base: lines, lines, spans: [], choice: entry.choice, label: entry.label, source: dialSource(entry.choice, entry.label), ...heardTo };
  if (entry.choice === 'heard') S.heardKept = { choice: 'heard', label: HEARD, lines, ...heardTo };
  S.dialStatus = '';
  delete $('dialSel').dataset.reading;
  applyLaneEdits();
  renderDialPick();
  if (keep) {
    saveDialogue(dialogueKey(file), { choice: entry.choice, label: entry.label, lines, ...heardTo });
    if (entry.choice === 'heard') saveDialogue(`${dialogueKey(file)}|heard`, S.heardKept);
  }
  return S.dialogue.lines.length;
}

// The lane's lines again, after its edits change. live: while dragging, which leaves the
// warnings on blocks until the drag ends.
function applyLaneEdits({ live = false } = {}) {
  S.laneGen++;
  if (dialEditing && !live) closeLineText(false);
  const d = S.dialogue;
  if (!d) { S.laneSel = null; return; }
  d.lines = editLines(d.base, S.laneEdits[d.source]);
  d.spans = spansOf(d.lines);
  if (S.laneSel && !d.lines.some((l) => l.k === S.laneSel)) S.laneSel = null;
  dialGapsFor = '';
  tlDirty = true;
  if (!live) showClashes();
}

// After an edit to the lane: it's part of the project, so it needs saving.
function laneChanged() {
  applyLaneEdits();
  S.lastChange = Date.now();
  S.changeGen = (S.changeGen || 0) + 1;
  if (!S.dirty) { S.dirty = true; showDocName(); }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 400);
  scheduleAutosave();
  renderDialPick();
}

function offDialogue(file) {
  dialGen++;
  dialWorker?.terminate();
  dialWorker = null;
  S.dialogue = null;
  S.laneSel = null;
  S.dialStatus = '';
  delete $('dialSel').dataset.reading;
  renderDialPick();
  showClashes();
  saveDialogue(dialogueKey(file), { choice: 'off', label: '', lines: [] });
}

// What a video shows when it opens: what it showed last time, or its best subtitle track.
async function startDialogue(file, subs) {
  S.subTracks = subs;
  renderDialPick();
  const gen = dialGen, kept = await loadDialogue(dialogueKey(file)), heard = await loadDialogue(`${dialogueKey(file)}|heard`);
  if (gen !== dialGen || S.videoFile !== file) return;
  if (heard?.lines) { S.heardKept = heard; renderDialPick(); }
  if (kept?.choice === 'off') return;
  if (kept) { useDialogue(file, kept, { keep: false }); return; }
  const best = bestTrack(subs);
  if (best >= 0) readSubTrack(file, best);
  else if (subs.length && subs.every((t) => !t.text)) toast('This video’s subtitles are pictures, so there’s no dialogue lane. Load a subtitle file to add one');
}

function readSubTrack(file, i) {
  dialWorker?.terminate();
  const gen = ++dialGen, t = S.subTracks[i], sel = $('dialSel');
  dialScans = t.scan;
  S.dialogue = null;
  S.laneSel = null;
  S.dialStatus = 'Reading subtitles 0%';
  sel.dataset.reading = `t${i}`;
  renderDialPick();
  let w;
  const stop = (why) => {
    w?.terminate();
    if (gen !== dialGen) return;
    dialWorker = null;
    S.dialStatus = '';
    delete sel.dataset.reading;
    renderDialPick();
    toast(`Couldn’t read the subtitles: ${why}`);
  };
  try { w = dialWorker = new Worker('js/wave-worker.js'); } catch { return stop('workers are unavailable'); }
  w.onmessage = ({ data: m }) => {
    if (gen !== dialGen) return;
    if (m.type === 'progress') { S.dialStatus = `Reading subtitles ${Math.round(m.done * 100)}%`; dialDrawn = ''; tlDirty = true; }
    else if (m.type === 'subs') {
      w.terminate();
      dialWorker = null;
      const n = useDialogue(file, { choice: `t${i}`, label: dialLabel(t), lines: m.cues });
      toast(n ? `Dialogue lane: ${n.toLocaleString('en')} subtitles. D and Shift+D jump between free gaps` : 'No dialogue found in those subtitles');
    } else if (m.type === 'unsupported' || m.type === 'error') stop(m.message);
  };
  w.onerror = (e) => { e.preventDefault(); stop('the worker crashed'); };
  w.postMessage({ cmd: 'subs', file, track: i });
  wavePace = null;
  paceWave();
}

// Subtitles for this video from a file or OpenSubtitles, in place of what the lane showed.
function useSubtitleLines(file, label, lines) {
  if (S.videoFile !== file) return 0;
  dialGen++;
  dialWorker?.terminate();
  dialWorker = null;
  return useDialogue(file, { choice: 'file', label, lines });
}

// A subtitle file for this video, for one with no track that can be read.
async function loadDialogueFile() {
  const file = S.videoFile;
  let sub;
  if (window.showOpenFilePicker) {
    try { sub = await (await picker('subtitles'))[0].getFile(); } catch (e) {
      if (!refused(e)) { if (e.name !== 'AbortError') toast(`Couldn’t open the file: ${e.message}`); return; }
    }
  }
  sub ||= await new Promise((ok) => {
    const input = $('fileDialogue');
    input.value = '';
    input.onchange = () => ok(input.files[0]);
    input.oncancel = () => ok(null);
    input.click();
  });
  if (!sub || S.videoFile !== file) return;
  let text;
  try { text = await sub.text(); } catch (e) { return toast(`Couldn’t read ${sub.name}${readProblem(e)}`); }
  const { cues: lines, skipped } = readSubs(text);
  if (!lines.length) return toast(`No subtitles found in ${sub.name}`);
  const missed = skippedNote(skipped, 'subtitle');
  const n = useSubtitleLines(file, sub.name, lines);
  toast(`Dialogue lane: ${n.toLocaleString('en')} subtitles from ${sub.name}.${missed ? ` ${missed}.` : ''} D and Shift+D jump between free gaps`);
}

$('dialSel').addEventListener('change', (e) => {
  const v = e.target.value, file = S.videoFile;
  e.target.blur();
  if (!file) return;
  if (v === 'off') offDialogue(file);
  else if (v === 'load') { renderDialPick(); loadDialogueFile(); }
  else if (v === 'find') { renderDialPick(); openFindDialogue(); }
  else if (v === 'opensubs') { renderDialPick(); openOpenSubs(); }
  else if (v === 'original') { renderDialPick(); putBackLines(); }
  else if (v === 'heard' && S.heardKept) {
    dialGen++;
    dialWorker?.terminate();
    dialWorker = null;
    useDialogue(file, S.heardKept);
  }
  else if (v[0] === 't') readSubTrack(file, +v.slice(1));
});

const currentGaps = () => {
  const d = S.dialogue, dur = duration(), end = d?.heardTo != null ? Math.min(dur, d.heardTo) : dur, key = `${dur}|${end}`;
  if (!d) return [];
  // Speech to text that hasn't got to the end yet: past where it got to, nothing is known.
  if (key !== dialGapsFor) { dialGaps = gapsOf(d.spans, end); dialGapsFor = key; }
  return dialGaps;
};

function drawDialogueLane() {
  if (dialTrack.hidden) return;
  const [w, h] = box(dialWave), drawn = `${S.view}|${S.pps}|${w}|${h}|${S.dialStatus}|${dialWaiting}|${duration()}|${S.laneGen}|${S.laneSel}`;
  if (drawn === dialDrawn) return;
  dialDrawn = drawn;
  const [g, W, H] = fitCanvas(dialWave);
  drawDialogue(g, W, H, S.view, S.pps, S.dialogue, currentGaps(), dialColors(), laneLine());
  if (S.dialStatus) {
    g.fillStyle = C.dim;
    g.font = '11px ui-monospace, Menlo, monospace';
    g.textBaseline = 'middle';
    g.fillText(S.dialStatus + (dialWaiting ? ', waiting while the video plays' : ''), 8, H / 2);
  }
}

// ---------------------------------------------------------------- editing the lane
//
// A line clicked on the lane is selected in place of a block: the timing keys and Delete
// work on it, and its ends can be dragged. Edits are kept in the project (see dialogue.js).

const laneEditable = () => !!S.dialogue && S.mode !== 'record' && !qcLocked();
const laneLine = () => (S.laneSel && S.dialogue?.lines.find((l) => l.k === S.laneSel)) || null;

function selectLine(l) {
  if (l && S.sel != null) {
    if (edOpen) closeEditor(true);
    select(null, { seek: false, reveal: false });
  }
  S.laneSel = l?.k || null;
  if (l) S.zoneSel = null;
  tlDirty = true;
}

// One edit to a line: its times, its words or both, kept with what was changed before.
// tag: as for pushUndo, so a held key is one step.
function editLine(l, change, tag = null) {
  pushUndo(undefined, tag);
  setLineEdit(l, change);
  laneChanged();
}
function setLineEdit(l, change) {
  const edits = S.laneEdits[S.dialogue.source] ||= {};
  edits[l.k] = change.cut ? change : { start: l.start, end: l.end, ...(edits[l.k]?.cut ? {} : edits[l.k]), ...change };
}

function lineEdge(which) {
  const l = laneLine(), t = now();
  if (which === 'start' && t > l.end - MIN_LINE) return toast('The playhead is after this dialogue line’s end');
  if (which === 'end' && t < l.start + MIN_LINE) return toast('The playhead is before this dialogue line’s start');
  editLine(l, retimeLine(l, which, t, duration()));
}

function nudgeLine(which, d) {
  const l = laneLine();
  editLine(l, retimeLine(l, which, (which === 'end' ? l.end : l.start) + d, duration()), `lane-${which}-${l.k}`);
  const m = laneLine();
  if (m) revealRange(m.start, m.end);
}

// Takes the selected line out, and selects the next, so a run of lyrics goes quickly.
function cutLine() {
  const l = laneLine(), lines = S.dialogue.lines, next = lines[lines.indexOf(l) + 1] || null;
  editLine(l, { cut: true });
  S.laneSel = next?.k || null;
  tlDirty = true;
  toast('Dialogue line removed. Ctrl/Cmd+Z brings it back');
}

function putBackLines() {
  const d = S.dialogue, n = Object.keys(S.laneEdits[d?.source] || {}).length;
  if (!n) return;
  pushUndo();
  delete S.laneEdits[d.source];
  laneChanged();
  toast(`${n.toLocaleString('en')} dialogue line${n === 1 ? '' : 's'} put back as ${n === 1 ? 'it was' : 'they were'}. Ctrl/Cmd+Z undoes it`);
}

// With a dialogue line selected, the keys for a block's timing work on the line.
const orLine = (block, line) => () => (laneEditable() && laneLine() ? line() : block());
// With a no-go zone selected, A and S set its edges.
const orZone = (fn, which) => () => (selZone() ? zoneEdge(which) : fn());

// The end of a line within reach of the pointer, to drag: the selected line's at any zoom,
// any line's once lines are drawn apart. { l, which } or null.
const GRIP = 6;
function lineEdgeAt(x) {
  if (!laneEditable()) return null;
  const t = xToT(x), reach = GRIP / S.pps, d = S.dialogue;
  const near = [laneLine(), ...(S.pps >= 12 ? [lineAt(d.lines, t), lineAt(d.lines, t - reach), lineAt(d.lines, t + reach)] : [])];
  let best = null;
  for (const l of near) {
    if (!l) continue;
    for (const which of ['start', 'end']) {
      const off = Math.abs(t - l[which]);
      if (off <= reach && (!best || off < best.off)) best = { l, which, off };
    }
  }
  return best;
}

let laneDrag = null;
dialTrack.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  S.playUntil = null;
  const hit = lineEdgeAt(e.clientX);
  if (hit) {
    selectLine(hit.l);
    laneDrag = { l: hit.l, which: hit.which, x0: e.clientX, from: hit.l[hit.which], snap: snapshot(), moved: false };
    dialTrack.setPointerCapture(e.pointerId);
    e.preventDefault();
    return;
  }
  const t = xToT(e.clientX);
  if (laneEditable()) selectLine(lineAt(S.dialogue.lines, t));
  seek(t);
});
dialTrack.addEventListener('pointermove', (e) => {
  if (!laneDrag) { dialTrack.classList.toggle('grip', !!lineEdgeAt(e.clientX)); return; }
  const dx = e.clientX - laneDrag.x0;
  if (!laneDrag.moved && Math.abs(dx) < 3) return;
  if (!laneDrag.moved) { laneDrag.moved = true; document.body.classList.add('dragging', 'resize'); }
  const { l, which } = laneDrag, times = retimeLine(l, which, laneDrag.from + dx / S.pps, duration());
  setLineEdit(l, times);
  applyLaneEdits({ live: true });
  dragtip.hidden = false;
  dragtip.textContent = `${tc(times.start)} → ${tc(times.end)}  ·  ${(times.end - times.start).toFixed(2)} s`;
  dragtip.style.left = clamp(e.clientX - lane.getBoundingClientRect().left + 12, 0, lane.clientWidth - dragtip.offsetWidth - 4) + 'px';
});
function endLaneDrag() {
  const d = laneDrag;
  if (!d) return;
  laneDrag = null;
  dragtip.hidden = true;
  document.body.classList.remove('dragging', 'resize');
  if (!d.moved) { seek(d.from); return; }
  pushUndo(d.snap);
  laneChanged();
}
dialTrack.addEventListener('pointerup', endLaneDrag);
dialTrack.addEventListener('pointercancel', endLaneDrag);
dialTrack.addEventListener('pointerleave', () => { if (!laneDrag) dialTrack.classList.remove('grip'); });
dialTrack.addEventListener('dblclick', (e) => {
  if (S.mode === 'record' || e.target === dialEdit) return;
  const l = laneEditable() && lineAt(S.dialogue.lines, xToT(e.clientX));
  if (l) { selectLine(l); editLineText(); } else gapBlock(xToT(e.clientX), true);
});

// The selected line's words, in a field over it on the lane. Enter or clicking away keeps
// them, Esc doesn't. Emptied, the line is taken out.
const dialEdit = $('dialEdit');
function editLineText() {
  const l = laneLine();
  if (!l) return;
  revealRange(l.start, l.end);
  dialEditing = l;
  const W = dialTrack.clientWidth, x = (l.start - S.view) * S.pps, w = Math.max(240, (l.end - l.start) * S.pps);
  dialEdit.style.width = Math.min(w, W) + 'px';
  dialEdit.style.left = clamp(x, 0, Math.max(0, W - Math.min(w, W))) + 'px';
  dialEdit.value = l.text;
  dialEdit.hidden = false;
  dialEdit.focus();
  dialEdit.select();
}
function closeLineText(keep) {
  const l = dialEditing;
  if (!l) return;
  dialEditing = null;
  dialEdit.hidden = true;
  if (document.activeElement === dialEdit) dialEdit.blur();
  const text = dialEdit.value.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
  if (!keep || !S.dialogue || text === l.text) return;
  S.laneSel = l.k;
  if (!text) return cutLine();
  editLine(l, { text });
}
dialEdit.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); closeLineText(true); }
  else if (e.key === 'Escape') { e.preventDefault(); closeLineText(false); }
});
dialEdit.addEventListener('blur', () => closeLineText(true));
dialEdit.addEventListener('pointerdown', (e) => e.stopPropagation());

// ---------------------------------------------------------------- dialogue from speech to text
//
// For a video with no subtitles: speech to text listens to the programme a part at a time,
// on this computer or on OpenRouter, and what it hears becomes the dialogue lane (heardlane.js).
// Each part is saved as it's done, so Stop keeps them, and running it again carries on.

let heardRun = null;
const HEARD_KEY = 'scribecue.heard';
let heardEngine = (() => { try { return (JSON.parse(localStorage.getItem(HEARD_KEY))?.engine || 'local') === 'local' ? 'local' : 'online'; } catch { return 'local'; } })();
const heardFull = (d) => d.heardTo >= duration() - 0.5;
const heardLabel = (d) => (heardFull(d) ? HEARD : `${HEARD}, first ${span(d.heardTo)}`);
const heardDlg = () => $('heardDlg');

async function openFindDialogue() {
  if (!S.videoFile) return toast('Open the video first');
  if (S.subTracks.some((t) => t.text)) return toast('This video has subtitles. Pick them next to Dialogue, under the video');
  if (jobActive) return toast('Another job is running. Wait for it to finish, or press Stop at the top');
  if (!stt.ready) await checkStt();
  $('heardKey').value = heardKey();
  renderHeardDlg();
  heardDlg().showModal();
  (heardEngine === 'online' && !heardKey() ? $('heardKey') : $('heardGo').hidden ? $('heardAgain') : $('heardGo')).focus();
}

const heardKey = () => storedKey('openrouter');
function renderHeardDlg() {
  const dur = duration(), kept = S.heardKept, from = kept ? Math.min(dur, kept.heardTo) : 0, left = dur - from;
  const local = heardEngine === 'local', key = heardKey();
  $('heardLocal').setAttribute('aria-pressed', String(local));
  $('heardOnline').setAttribute('aria-pressed', String(!local));
  $('heardNote').textContent = local
    ? (stt.ready ? `Whisper listens on this computer, so nothing leaves it. A film can take from a few minutes to over an hour, depending on the computer. It keeps going while you work.`
      : 'Speech to text isn’t set up on this computer yet.')
    : `The programme’s audio goes to OpenRouter, and the company it picks to run Whisper, ${span(PART_ONLINE)} at a time. For the ${span(left)} to do, that’s ${onlineCost(left)}. It uses a bigger Whisper model, and keeps the work off this computer.${key ? '' : ' It needs your own OpenRouter key.'}`;
  $('heardSetup').hidden = !local || stt.ready;
  $('heardKeyRow').hidden = local;
  const resume = $('heardResume');
  resume.hidden = !kept;
  resume.textContent = !kept ? '' : heardFull(kept) ? `This video has a dialogue lane from speech to text already, with ${kept.lines.length.toLocaleString('en')} lines. Start again to replace it.`
    : `It stopped after the first ${span(kept.heardTo)}. Find dialogue carries on from there.`;
  const done = kept && heardFull(kept);
  $('heardGo').hidden = !!done;
  $('heardAgain').hidden = !kept;
  for (const b of [$('heardGo'), $('heardAgain')]) b.disabled = local ? !stt.ready : !key;
}

function setHeardEngine(e) {
  heardEngine = e;
  try { localStorage.setItem(HEARD_KEY, JSON.stringify({ engine: e })); } catch { /* ignore */ }
  renderHeardDlg();
}

// Whisper on OpenRouter, for one part.
const heardOnline = async (samples, key, signal) => onlineHeard(await askOnline(onlineRequest(toWav(samples), key), { signal, where: 'Find dialogue' }));

function findDialogue(again = false) {
  const file = S.videoFile, dur = duration(), engine = heardEngine, key = heardKey();
  if (!file || !(dur > 0)) return;
  const kept = again ? null : S.heardKept;
  let lines = kept ? kept.lines.map(({ start, end, text }) => ({ start, end, text })) : [];
  const size = engine === 'online' ? PART_ONLINE : stt.engine === 'web' ? PART_WEB : PART_LOCAL;
  const parts = partsOf(dur, size, kept ? kept.heardTo : 0);
  if (!parts.length) return;
  dialGen++;
  dialWorker?.terminate();
  dialWorker = null;
  useDialogue(file, { choice: 'heard', label: HEARD, lines, heardTo: kept ? kept.heardTo : 0 });
  return asJob(async () => {
    heardRun = new AbortController();
    const { signal } = heardRun, t0 = performance.now();
    let done = 0, problem = '';
    const show = () => {
      const at = parts[done]?.start ?? dur;
      jobBar.value = at / dur;
      jobText.textContent = `Finding dialogue: ${span(at)} of ${span(dur)}${done ? `, ${timeLeft((performance.now() - t0) / 1000, done, parts.length - done)}` : ''}`;
      jobBox.hidden = false;
    };
    show();
    try {
      for (const part of parts) {
        const samples = await clipAudio(part.clipFrom, part.clipTo);
        if (signal.aborted || S.videoFile !== file) break;
        const heard = engine === 'online' ? await heardOnline(samples, key, signal) : await transcribeTimed(samples);
        if (signal.aborted || S.videoFile !== file) break;
        const got = keepIn(linesFrom(heard, part.clipFrom), part).map((l) => ({ ...l, text: spelled(l.text) }));
        lines = lines.filter((l) => (l.start + l.end) / 2 < part.start).concat(got);
        useDialogue(file, { choice: 'heard', label: HEARD, lines, heardTo: part.end });
        done++;
        show();
      }
    } catch (e) {
      if (e.name !== 'AbortError') problem = e.message;
    } finally { heardRun = null; }
    if (S.videoFile !== file) return;
    const d = S.dialogue, n = d?.lines.length || 0;
    if (problem) toast(`Couldn’t finish finding the dialogue: ${problem}. What was found is kept`);
    else if (d && !heardFull(d)) toast(`Stopped after the first ${span(d.heardTo)}. Find dialogue again to carry on`);
    else toast(n ? `Dialogue lane: ${n.toLocaleString('en')} lines from speech to text. Check them against the sound. D and Shift+D jump between free gaps` : 'Speech to text heard no dialogue in this video');
  }, 'Find dialogue');
}

$('heardLocal').addEventListener('click', () => setHeardEngine('local'));
$('heardOnline').addEventListener('click', () => { setHeardEngine('online'); if (!heardKey()) $('heardKey').focus(); });
$('heardSetup').addEventListener('click', () => { heardDlg().close(); openStt(); });
$('heardKeyGet').href = PROVIDERS.openrouter.keyUrl;
$('heardKey').addEventListener('input', (e) => { storeKey('openrouter', e.target.value.trim()); renderHeardDlg(); });
$('heardKey').addEventListener('keydown', (e) => { if (e.key === 'Enter' && heardKey()) { e.preventDefault(); ($('heardGo').hidden ? $('heardAgain') : $('heardGo')).click(); } });
$('heardGo').addEventListener('click', () => { heardDlg().close(); findDialogue(); });
$('heardAgain').addEventListener('click', () => { heardDlg().close(); findDialogue(true); });
$('heardCancel').addEventListener('click', () => heardDlg().close());
heardDlg().addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });

const NO_LANE = 'No dialogue lane. Pick subtitles next to Dialogue, under the video, or find the dialogue with speech to text';

// Goes to the next stretch with room for a block, so it passes gaps already filled.
function jumpGap(dir) {
  if (!S.dialogue) return toast(NO_LANE);
  const gap = gapFrom(freeGaps(currentGaps(), taken()), now(), dir);
  if (!gap) return toast(dir < 0 ? 'No free gap before the playhead' : 'No free gap after the playhead');
  S.playUntil = null;
  seek(gap.start);
  toast(`Gap of ${(gap.end - gap.start).toFixed(1)} s`);
}

// A block filling the free gap at t, ready to type in: from t, or from the gap's start
// when whole, as where a double-click lands on the lane doesn't mean anything.
function gapBlock(t = now(), whole = false) {
  if (qcLocked()) return toast('The script and timings are fixed in QC mode');
  if (!S.dialogue) return toast(NO_LANE);
  const near = 0.02; // a seek lands a frame or so off
  const gap = freeGaps(currentGaps(), taken(), MIN_DUR).find((g) => g.start - near <= t && t < g.end);
  if (!gap) return toast('The playhead isn’t in a free gap');
  const { start, end } = placeInGap(gap, whole ? gap.start : t);
  if (end - start < MIN_DUR) return toast('No room for a block here');
  const c = addBlock(start, end);
  if (!c) return;
  if (whole) { S.playUntil = null; seek(c.start); }
  editText();
}

// How many seconds of a block's sound fall over dialogue: its reading with text to speech
// on, otherwise the block itself. 0 if there's too little to mention. Transcribing and
// recording aren't timed around the dialogue, so it doesn't apply there.
function overDialogue(c) {
  if (!S.dialogue || !(writing() || qc()) || !c.text.trim() || isExt(c)) return 0;
  if (ttsOn() && !spoken(c.text)) return 0;
  const end = ttsOn() ? c.start + speechLength(said(c), c.speed, c.voice).secs : c.end;
  const secs = speechIn(S.dialogue.spans, c.start, end);
  return secs >= MIN_CLASH ? secs : 0;
}

// ---- AI drafts nobody has checked yet

// The first key for an action, as people see it.
const keyText = (id) => { const k = bindings(keyChanges())[id]?.[0]; return k ? comboText(k, IS_MAC) : ''; };
const aiDrafts = () => S.cues.filter((c) => c.ai);
// Words speech to text heard under an AI draft that the subtitles don't have, until it's checked.
const heardUnder = (c) => (c?.ai && c.heard && writing() ? c.heard : '');
// Goes to the next (or previous) AI draft after the selected block, round to the first.
function jumpAiDraft(dir) {
  if (!writing()) return toast('AI drafts are checked in Write mode');
  const list = aiDrafts();
  if (!list.length) return toast('No AI drafts left to check');
  const sel = selCue(), from = sel ? sel.start : now(), near = 0.02;
  const c = (dir > 0 ? list.find((b) => b.start > from + near) : list.findLast((b) => b.start < from - near)) || (dir > 0 ? list[0] : list.at(-1));
  S.playUntil = null;
  select(c.id);
  toast(`Block #${idx(c.id) + 1}: AI draft. ${list.length} left to check`);
}
// Marks the selected AI draft as checked. Editing its words does too.
function acceptAiDraft() {
  if (!writing()) return toast('AI drafts are checked in Write mode');
  const c = selCue();
  if (!c?.ai) return toast(c ? 'This block isn’t an AI draft' : 'Select an AI draft first');
  pushUndo();
  delete c.ai;
  delete c.heard;
  changed(c.id);
  const left = aiDrafts().length;
  toast(left ? `Accepted. ${left} AI draft${left === 1 ? '' : 's'} left: ${keyText('aiNext')} goes to the next` : 'Accepted. No AI drafts left to check');
}
$('edAi').addEventListener('click', (e) => { e.currentTarget.blur(); acceptAiDraft(); });
// The AI drafting the script, as a job under the header. fn(signal, progress) adds the
// blocks; it all comes back with one undo, as long as nothing else was done meanwhile.
function runAiScript(fn, label = 'AI drafts') {
  return asJob(async () => {
    aiRun = new AbortController();
    pushUndo();
    const before = undoStack.at(-1), had = S.cues.length;
    const progress = (frac, text) => { jobBar.value = frac; jobText.textContent = `${label}: ${text}`; jobBox.hidden = false; };
    try {
      const out = await fn(aiRun.signal, progress);
      // Undo takes the whole run back while it's the last thing done.
      return out && { ...out, undoable: undoStack.at(-1) === before && S.cues.length > had };
    } finally {
      aiRun = null;
      // Nothing added: the undo step would do nothing.
      if (undoStack.at(-1) === before && S.cues.length === had) undoStack.pop();
    }
  }, label);
}

function showClashes() {
  refreshList();
  updateEditor();
  tlDirty = true;
}

function jumpClash(dir) {
  if (!S.dialogue) return toast(NO_LANE);
  const t = now(), near = 0.02, over = S.cues.filter((c) => overDialogue(c) || heardUnder(c));
  const c = dir > 0 ? over.find((b) => b.start > t + near) : over.findLast((b) => b.start < t - near);
  if (!c) return toast(dir < 0 ? 'No block over dialogue before the playhead' : 'No block over dialogue after the playhead');
  S.playUntil = null;
  select(c.id);
  const secs = overDialogue(c);
  toast(`Block #${idx(c.id) + 1}: ${secs ? `${secs.toFixed(1)} s over dialogue` : 'speech under it? Speech to text heard words the subtitles don’t have'}`);
}

function useAltAudio(a) {
  if (alt === a) return;
  alt = a;
  altAudio.src = a.url;
  altAudio.playbackRate = video.playbackRate;
  video.muted = true;
  syncAlt(true);
  if (isPlaying()) altAudio.play().catch(() => {});
}
function useNativeAudio() {
  if (alt) {
    alt = null;
    altAudio.pause();
    altAudio.removeAttribute('src');
    altAudio.load();
  }
  video.muted = false;
}
// A copied track can't play until the whole file has been read. Until then, silence is
// better than the last track's sound under the new track's waveform.
function holdSound() {
  useNativeAudio();
  video.muted = true;
}
// The video is the clock; the copied track follows it.
let nudging = 0; // see nudgeFor
const canNudge = nudges(browserName(navigator.userAgent, navigator.userAgentData?.brands || []));
function syncAlt(force) {
  if (!alt) return;
  const target = video.currentTime - alt.start;
  if (target < 0) { altAudio.pause(); return; }
  const drift = altAudio.currentTime - target;
  if (force || Math.abs(drift) > 0.3) {
    altAudio.currentTime = target;
    altAudio.playbackRate = video.playbackRate;
    nudging = 0;
    return;
  }
  if (!canNudge) return;
  // Jumping again would land late again (seeking has latency) and is audible,
  // so close small gaps by playing a little faster or slower for a moment.
  nudging = nudgeFor(drift, nudging);
  const rate = video.playbackRate * (1 + NUDGE * nudging);
  if (altAudio.playbackRate !== rate) altAudio.playbackRate = rate;
}
video.addEventListener('play', () => { if (alt) { syncAlt(true); altAudio.play().catch(() => {}); } });
video.addEventListener('playing', () => { if (alt) { syncAlt(true); altAudio.play().catch(() => {}); } });
video.addEventListener('pause', () => { if (alt) altAudio.pause(); });
video.addEventListener('waiting', () => { if (alt) altAudio.pause(); });
video.addEventListener('seeking', () => syncAlt(true));
video.addEventListener('ratechange', () => { altAudio.playbackRate = video.playbackRate; });
altAudio.addEventListener('error', () => {
  if (!alt) return;
  useNativeAudio();
  toast('The browser couldn’t play the selected track, so the video’s own audio is playing');
});

// The waveform is built in a worker that streams the audio track from disk,
// so any file size works. Formats it can't stream fall back to decoding the
// whole file in memory, which only works for smaller files.
let waveWorker = null;
const LEGACY_LIMIT = 2e9;
// Building it steps aside for the video: it waits while the video seeks, and goes slowly
// while it plays, so a slower computer can keep up (pace in wave-worker.js). Sound that's
// still being made doesn't go slowly: the video is silent until it's done.
let wavePace = null, waveMaking = false;
let waveBuild = null; // for Diagnostics: { t0 } while building, then { ms }, or { kept }
function paceWave() {
  const pace = video.seeking ? 'hold' : isPlaying() ? 'slow' : 'go';
  if (pace === wavePace) return;
  wavePace = pace;
  waveWorker?.postMessage({ cmd: 'pace', pace: waveMaking && pace === 'slow' ? 'go' : pace });
  dialWaiting = !!dialWorker && dialScans && pace === 'slow';
  dialWorker?.postMessage({ cmd: 'pace', pace: dialWaiting ? 'hold' : pace });
  tlDirty = true;
}
for (const ev of ['play', 'playing', 'pause', 'ended', 'seeking', 'seeked']) video.addEventListener(ev, paceWave);

// The close-up waveform, for zooming in past PEAK_RATE: { file, track, from, data }, at
// CLOSE_RATE a second from `from`. Only the stretch on screen and a screen either side is
// read, once zooming and scrolling stop, so a long film never has to be read again.
const CLOSE_RATE = 2000, CLOSE_AT = PEAK_RATE * 1.5;
let closeUp = null, closeWorker = null, closeWant = null, closeTimer = 0, closeFailed = null;
function wantCloseUp(t0, t1) {
  const file = S.videoFile, track = S.track;
  const covers = (c) => c && c.file === file && c.track === track && c.from <= Math.max(0, t0) && c.to >= Math.min(duration(), t1);
  if (!file || closeFailed === file || covers(closeUp) || covers(closeWant)) return;
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    const span = t1 - t0, from = Math.max(0, t0 - span), to = Math.min(duration(), t1 + span);
    closeWorker?.terminate();
    try { closeWorker = new Worker('js/wave-worker.js'); } catch { closeFailed = file; return; }
    const w = closeWorker;
    closeWant = { file, track, from, to };
    const done = () => { w.terminate(); if (closeWorker === w) { closeWorker = null; closeWant = null; } };
    w.onmessage = ({ data: m }) => {
      if (m.type === 'peaks' || m.type === 'progress') return;
      if (m.type === 'detail' && closeWorker === w) { closeUp = { file, track, from, to, data: m.data }; tlDirty = true; }
      else if (m.type !== 'detail') closeFailed = file; // the built waveform stays
      done();
    };
    w.onerror = (e) => { e.preventDefault(); closeFailed = file; done(); };
    w.postMessage({ cmd: 'detail', file, track, from, to, rate: CLOSE_RATE });
  }, 250);
}

function resetWaveform() {
  waveWorker?.terminate();
  waveWorker = null;
  closeWorker?.terminate();
  clearTimeout(closeTimer);
  closeWorker = closeWant = closeUp = closeFailed = null;
  waveBuild = null; // the report says nothing about a waveform that's gone
  S.peaks = null;
  S.peakLen = 0;
  S.peakMax = 0;
  S.waveStatus = '';
  soundProgress(null);
  tlDirty = true;
}

function addPeaks(from, data, max) {
  const need = from + data.length;
  if (!S.peaks || S.peaks.length < need) {
    const grown = new Float32Array(Math.max(need, Math.ceil(duration() * PEAK_RATE) + 1, (S.peaks?.length || 0) * 2));
    if (S.peaks) grown.set(S.peaks.subarray(0, S.peakLen));
    S.peaks = grown;
  }
  S.peaks.set(data, from);
  S.peakLen = Math.max(S.peakLen, need);
  S.peakMax = Math.max(S.peakMax, max);
  tlDirty = true;
}

// Progress over the video while its sound is made: 0..1, or null when it's not.
function soundProgress(done) {
  $('soundWait').hidden = done === null;
  if (done === null) return;
  $('soundBar').value = done;
  $('soundPct').textContent = `${Math.round(done * 100)}%`;
}

let waveGen = 0;
async function buildWaveform(file, track, mux, quiet = false) {
  resetWaveform();
  const gen = ++waveGen;
  const multi = S.tracks.length > 1;
  const prefix = multi ? `Track ${track + 1} · ` : '';
  const making = mux && needsCopy(track);
  const silent = making || (mux && track !== ownTrack(S.tracks)); // nothing to hear until it's copied
  S.waveStatus = `${prefix}${silent ? 'Getting the sound ready' : 'Waveform'} 0%`;
  // A waveform built before, kept in the browser. A track copied out to play still has
  // to be copied, but its waveform shows straight away.
  const key = waveKey(file, track, PEAK_RATE);
  const kept = await loadWave(key);
  const sound = making && kept ? await loadSound(key) : null;
  if (gen !== waveGen || S.videoFile !== file) return;
  waveBuild = kept ? { kept: true } : { t0: performance.now() };
  if (kept) {
    Object.assign(S, kept);
    tlDirty = true;
    if (sound) {
      const audio = { url: URL.createObjectURL(sound.blob), start: sound.start };
      S.waveStatus = '';
      trackCache.set(track, { ...kept, audio, reason: '' });
      if (S.track === track) useAltAudio(audio);
      return;
    }
    if (!mux) {
      S.waveStatus = '';
      trackCache.set(track, { ...kept, audio: null, reason: '' });
      return;
    }
    S.waveStatus = `${prefix}${silent ? 'Getting the sound ready' : 'Copying the track'}`;
  }
  if (silent && !quiet) toast(`Getting the ${S.tracks[track].codec} sound ready. It’ll play when this is done`);
  let worker;
  try {
    worker = new Worker('js/wave-worker.js');
  } catch {
    return multi ? toast('No waveform: workers are unavailable') : legacyWaveform(file, 'workers are unavailable');
  }
  waveWorker = worker;
  if (silent) { holdSound(); soundProgress(0); } else if (mux) useNativeAudio();
  const entry = { audio: null, reason: '' };
  const stale = () => S.videoFile !== file || waveWorker !== worker;
  const stop = (reason) => {
    worker.terminate();
    if (stale()) return;
    waveWorker = null;
    S.waveStatus = '';
    soundProgress(null);
    if (!alt) useNativeAudio();
    tlDirty = true;
    if (S.peakLen) toast(`Waveform may be incomplete: ${reason}`);
    // the in-memory fallback can only see the default track
    else if (multi) toast(`Track ${track + 1} (${S.tracks[track].codec}): ${reason}`);
    else legacyWaveform(file, reason);
  };
  worker.onmessage = ({ data: m }) => {
    if (stale()) return;
    if (m.type === 'peaks') { if (!kept) addPeaks(m.from, m.data, m.max); }
    else if (m.type === 'progress') { S.waveStatus = `${prefix}${silent ? 'Getting the sound ready' : kept ? 'Copying the track' : 'Waveform'} ${Math.round(m.done * 100)}%`; tlDirty = true; if (silent) soundProgress(m.done); }
    else if (m.type === 'audio') {
      if (m.blob && !altAudio.canPlayType(m.mime)) entry.reason = `this browser can’t play ${S.tracks[track].codec} on its own`;
      else if (m.blob) entry.audio = { url: URL.createObjectURL(m.blob), start: m.start || 0 };
      else entry.reason = m.reason;
      if (m.made && entry.audio) saveSound(key, m.blob, m.start);
      if (S.track !== track) return;
      if (entry.audio) useAltAudio(entry.audio);
      else {
        useNativeAudio();
        toast(`Can't play track ${track + 1} on its own: ${entry.reason}`);
      }
    } else if (m.type === 'done') {
      worker.terminate();
      waveWorker = null;
      S.waveStatus = '';
      soundProgress(null);
      tlDirty = true;
      trackCache.set(track, { peaks: S.peaks, peakLen: S.peakLen, peakMax: S.peakMax, ...entry });
      if (waveBuild?.t0) waveBuild = { ms: performance.now() - waveBuild.t0 };
      if (!kept && S.peakMax) saveWave(key, S.peaks, S.peakLen, S.peakMax);
      if (!S.peakMax) toast('No waveform: the audio track is silent');
      else if (!quiet) toast(multi ? `Audio: ${trackLabel(track)}. T switches tracks` : making && entry.audio ? 'Sound and waveform ready' : 'Waveform ready');
    } else stop(m.message);
  };
  worker.onerror = (e) => { e.preventDefault(); stop('the waveform worker crashed'); };
  worker.postMessage({ cmd: 'build', file, rate: PEAK_RATE, track, mux });
  waveMaking = silent;
  wavePace = null;
  paceWave();
}

async function legacyWaveform(file, reason) {
  if (file.size > LEGACY_LIMIT) {
    S.waveStatus = '';
    tlDirty = true;
    return toast(`No waveform: ${reason}`);
  }
  S.waveStatus = 'Waveform…';
  tlDirty = true;
  try {
    const buf = await file.arrayBuffer();
    if (S.videoFile !== file) return;
    // Decode at a low sample rate to keep memory small; we only need the envelope.
    const ctx = new OfflineAudioContext(1, 1, 8000);
    const audio = await ctx.decodeAudioData(buf);
    if (S.videoFile !== file) return;
    const sr = audio.sampleRate, per = sr / PEAK_RATE;
    const n = Math.ceil(audio.duration * PEAK_RATE);
    const peaks = new Float32Array(n);
    let max = 0;
    for (let ch = 0; ch < audio.numberOfChannels; ch++) {
      const d = audio.getChannelData(ch);
      for (let i = 0; i < n; i++) {
        let m = peaks[i];
        const end = Math.min(d.length, Math.floor((i + 1) * per));
        for (let j = Math.floor(i * per); j < end; j++) {
          const v = d[j] < 0 ? -d[j] : d[j];
          if (v > m) m = v;
        }
        peaks[i] = m;
        if (m > max) max = m;
      }
    }
    S.peaks = peaks;
    S.peakLen = n;
    S.peakMax = max;
    if (max) saveWave(waveKey(file, 0, PEAK_RATE), peaks, n, max);
    toast('Waveform ready');
  } catch {
    if (S.videoFile === file) toast(`No waveform: ${reason}`);
  } finally {
    if (S.videoFile === file) { S.waveStatus = ''; tlDirty = true; }
  }
}

video.addEventListener('loadedmetadata', () => {
  showDur();
  if (S.pps * duration() < tl.clientWidth) fitAll();
  tlDirty = true;
  const f = S.videoFile;
  if (f && S.mode === 'record' && S.projectMedia && !sameVideo(S.projectMedia, { name: f.name, duration: video.duration }, S.recVideo)) {
    toast(`This recording was timed to ${S.projectMedia.name}${S.projectMedia.duration ? `, ${tc(S.projectMedia.duration)} long` : ''}. ${f.name} may be a different copy: check with whoever sent it`);
  } else if (f && S.projectMedia && !isProjectVideo(S.projectMedia, f)) {
    toast(`Loaded ${f.name}, but this project was saved with ${S.projectMedia.name}. Check it's the right video`);
  } else toast(`Loaded ${f?.name || 'media'}`);
  if (f && S.pendingPlayhead != null && isProjectVideo(S.projectMedia, f)) { seek(S.pendingPlayhead); S.pendingPlayhead = null; }
});
video.addEventListener('error', () => { if (S.videoFile && video.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) showCodecAlert(S.videoFile, []); else toast('This file couldn’t be played'); });
video.addEventListener('play', updateInd);
video.addEventListener('pause', () => { if (!extHold) qcPlayer.stop(); updateInd(); });
video.addEventListener('seeking', () => { if (!extHold) qcPlayer.stop(); });
let floatKind = loadKind();
const floater = initFloat({
  stage, video, parts: [overlay, $('soundWait')],
  kind: () => floatKind,
  canFloat: () => S.hasVideo,
  note: toast,
  click: togglePlay,
});
function setFloatKind(k) {
  floatKind = k;
  saveKind(k);
  for (const b of document.querySelectorAll('#floatKind button')) b.setAttribute('aria-pressed', String(b.dataset.value === k));
  floater.refloat();
}
for (const b of document.querySelectorAll('#floatKind button')) b.addEventListener('click', () => setFloatKind(b.dataset.value));
if (!canOwnWindow()) {
  const own = document.querySelector('#floatKind [data-value="window"]');
  own.disabled = true;
  own.dataset.tip = 'Only Chrome and Edge can open the video in a window of its own';
}
setFloatKind(floatKind);

function openFiles(files) {
  for (const f of files) {
    if (isDoc(f.name)) openProject(f);
    else if (SCRIPT.test(f.name)) loadSubsFile(f).catch((e) => { console.error(e); toast(`Couldn’t open ${f.name}${readProblem(e)}`); });
    else if (/\.wav$/i.test(f.name)) readNote(f).then((n) => (n ? checkNarration(n, f.name, f) : loadVideoFile(f)));
    else if (/\.zip$/i.test(f.name)) openPackage(f);
    else if (/\.xlsx$/i.test(f.name)) openQcSheet(f);
    else loadVideoFile(f);
  }
}
fileSubs.addEventListener('change', () => { openFiles(fileSubs.files); fileSubs.value = ''; });
fileVideo.addEventListener('change', () => { openFiles(fileVideo.files); fileVideo.value = ''; });

window.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('drop'); });
window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) stage.classList.remove('drop'); });
window.addEventListener('drop', (e) => {
  e.preventDefault();
  stage.classList.remove('drop');
  // Links to dropped videos, so they can be reopened later; only to be had during the drop.
  const links = [...e.dataTransfer.items].map((it) => it.getAsFileSystemHandle?.()).filter(Boolean);
  const files = [...e.dataTransfer.files];
  openFiles(files);
  Promise.all(links).then((hs) => hs.forEach((h, i) => {
    if (files[i] && isDoc(files[i].name)) noteRecent(h, files[i].name);
    else if (files[i] && !SCRIPT.test(files[i].name)) rememberVideo(h, files[i]);
  })).catch(() => {});
});

for (const b of document.querySelectorAll('#videoSide button')) b.addEventListener('click', () => swapSides(b.dataset.value === 'left'));
// An export with choices opens in its own window, with its button ready for Enter.
function openExportWindow({ dlg, btn, stop }) {
  openWith(dlg);
  (stop.hidden ? btn : stop).focus();
}
const actions = {
  openSubs: () => openAny(),
  addScript: () => addScript(),
  fitCut: () => fitCut(),
  importZones: () => openZones(),
  saveProject: () => saveProject(),
  openVideo: () => openVideoPicker(),
  exportSrt: () => exportSubs('srt'),
  exportVtt: () => exportSubs('vtt'),
  exportXlsx: () => exportSubs('xlsx'),
  exportTrack: () => (writing() ? openExportWindow(trackUi) : modeOnly('The description track', 'write')),
  exportMix: () => (writing() ? openExportWindow(mixUi) : modeOnly('The full mix', 'write')),
  exportExtended: () => (writing() ? openExportWindow(extUi) : modeOnly('The extended video', 'write')),
  exportPauses: () => {
    if (!writing()) return modeOnly('The pause list', 'write');
    openTts();
    ttsPauseList.scrollIntoView({ block: 'center' });
    if (!ttsPauseList.disabled) ttsPauseList.click();
  },
  exportDaw: () => (canMakeFiles() ? checkFirst(openDaw) : toast('Only the owner exports a shared project')),
  exportBurn: () => (canMakeFiles() ? openBurn() : toast('Only the owner exports a shared project')),
  exportQc: () => (S.reviewId ? openQcExport() : checkFirst(openQcExport)),
  exportRecording: () => checkFirst(askRecordingFile),
  checkSpelling: () => openCheck(),
  exportNarration: () => recorder.exportWav(),
  exportPickups: () => recorder.exportWav(true),
  exportSession: () => recorder.exportSession(),
  exportDialog: () => openExport(),
  recents: () => openRecents(),
  openDrive: () => openFromDrive(),
  saveDrive: () => saveToDrive(),
  driveVideo: () => openDriveVideo(),
  fileMenu: () => toggleMenu($('fileMenu')),
  importTakes: () => recorder.importTakes(),
  ownTiming: () => changeOwnTiming(),
  saveProjectAs: () => saveProject(true),
  help: () => toggleHelp(),
  settings: () => showGeneral(),
  newProject: () => startAgain(),
  closeProject: () => closeProject(),
  comments: () => toggleComments(),
  bookmarks: () => toggleBookmarks(),
  share: () => shareUi?.open(),
  sharedProjects: () => sharedListUi?.open(),
  ai: () => { if (qc()) return; if (!$('commentsDrawer').hidden) toggleComments(false); if (bookmarksOpen()) toggleBookmarks(false); toggleAi(); },
};

function configureQcAudio() {
  if (!S.review) return qcPlayer.configure(null, []);
  const entries = [];
  for (const c of S.cues) {
    const r = playbackReading(S.review, c, reviewSettings());
    if (r) entries.push({ ...r, start: c.start, gain: volGain(c), ...blockDipOf(c), id: entries.length, uid: c.uid, held: isExt(c) });
  }
  qcPlayer.configure(S.review.file, entries);
}
let liveMissingSaid = '';
// after: runs as the reading ends. Returns whether it's reading.
function qcRead(c, manual = false, after = null) {
  if (!qc() || S.qcSource === 'video') return false;
  S.qcLast = c.id;
  const from = () => Math.max(0, now() - c.start), live = S.qcSource === 'package' && liveRead(c);
  if (S.qcSource === 'package' && !live) {
    const r = playbackReading(S.review, c, reviewSettings());
    const spec = !r && rewriteSpec(S.review, c, reviewSettings());
    if (spec) {
      // Not read yet, such as after a failed request: read it now.
      if (!autoRewrites(spec.voice)) return toast(`Add your ${keyName(spec.voice)} key in Text to speech settings to read changed blocks`);
      if (!autoMaking.has(c.id)) autoRewrite(c.id);
      return toast('Making the new reading. Play the block again when it’s ready');
    }
    if (!r) return toast('No matching original reading for this block. Ask the writer to regenerate the QC package');
    if (manual) S.playUntil = Math.max(c.end, c.start + r.secs);
    return;
  }
  const requested = c.voice || reviewSettings().ttsVoice;
  // A shared project reads as in Write: a voice that isn't here falls back to another.
  const here = reviewVoices().some((v) => v.id === requested);
  if (!here && sharedQc() && (manual || liveMissingSaid !== requested)) {
    toast(pcKeys(`${voiceLabel(requested)} isn’t on this computer, so another voice reads it. Text to speech settings say how to get it (⌥⇧V)`));
    liveMissingSaid = requested;
  }
  const voice = here || sharedQc() ? requested : live ? '' : S.qcPreviewVoice;
  if (!voice && live) {
    if (manual || liveMissingSaid !== requested) toast(`${voiceLabel(requested)} isn’t on this computer. Click QC under the video to get it`);
    liveMissingSaid = requested;
    return;
  }
  if (!voice) return toast('Choose a preview voice in QC playback');
  // Heard from its first word, so the reading's length is all of it.
  const whole = from() * spoken(said(c)).split(' ').length < speechLength(said(c), c.speed, voice).secs;
  return speak(said(c), { id: c.id, speed: c.speed, voice, gain: volGain(c), from: after ? null : from,
    done: (secs) => {
      after?.();
      if (secs == null || !qc() || S.qcLast !== c.id) return;
      // A stand-in voice isn't the writer's reading, so only the block's own voice moves its end.
      // Only those who change the script fit it: a reviewer's fit would arrive as a suggestion.
      if (whole && here && voice === requested && edited.has(c) && S.cues.includes(c) && !sharedLimited() && fitQc(c, secs)) changed(c.id);
      if (manual) { if (now() >= c.end) pause(); else S.playUntil = c.end; }
    },
  });
}
// An extended block in QC: its reading from the package, or read here.
function holdQc(c) {
  if (S.qcSource === 'package' && !liveRead(c)) {
    if (qcPlayer.has(c.uid)) startHold(c, (done) => qcPlayer.hold(c.uid, S.rate, mixLevels(tts.mix).reading, done));
    return;
  }
  startHold(c, (done) => { if (!qcRead(c, false, done)) done(); });
}
function qcSpeech(prevT, t, started, leapt) {
  if (S.qcSource === 'package') {
    const ready = !S.hasVideo || (!video.seeking && video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA);
    qcPlayer.sync(t, isPlaying() && ready, S.rate, mixLevels(tts.mix).reading);
  }
  const e = S.qcSource === 'video' ? null : blockToHold(S.cues, prevT, t, leapt, (c) => isExt(c) && c.id !== heard?.id);
  if (e) return holdQc(e);
  if (S.qcSource === 'package' && !S.review?.live) return;
  if (S.qcSource === 'video') return;
  const jumped = started || t < prevT || t - prevT >= 0.5;
  if (jumped) S.qcLast = null;
  const c = cueAt(t);
  if (!c || isExt(c) || tts.speaking?.id === c.id || S.qcLast === c.id) return;
  if (S.qcSource === 'package' && !liveRead(c)) return;
  if (jumped || (prevT <= c.start && t > c.start)) qcRead(c);
}
initQc({
  package: () => !!S.reviewId,
  compare: openReviewCompare,
  audioReference: () => !S.reviewId && S.reviewAudio, attachAudio: attachAuthorAudio,
  rememberReview: (history, projectId) => { if (S.projectId === projectId) { S.reviewHistory = retainHistory([...(S.reviewHistory?.checkpoints || []), ...history.checkpoints]); changed(); } },
  project: projectData, review: () => S.review, canCreate: () => !S.reviewId, toast, source: () => S.qcSource, qc, shared: sharedQc,
  setSource(source, voice) { qcPlayer.stop(); stopSpeech(); S.qcLast = null; S.qcSource = source; S.qcPreviewVoice = voice; updateEditor(); updateInd(); },
  baseName, said, busy: (on) => { S.makingReview = on; },
  notes: {
    state: () => ({ has: !!S.videoFile && S.hasVideo, voices: qcVoicesExport(), tts: ttsHere(), source: video.videoHeight, extended: withPauses(), file: S.videoFile }),
    ffmpeg: async () => {
      if (HOSTED) return null;
      try { const r = await fetch('ffmpeg/status', { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; }
    },
    browser: async () => (await browserReview()).can,
    make: makeQcNotes, stop: stopExports,
    copy: async (text) => toast(await copyText(text) ? 'Copied the command' : 'Couldn’t copy: the browser blocked clipboard access'),
  },
});

initCheck({
  blocks: () => S.cues, words: () => S.words, everySay, notes: () => S.notes, generalNotes, project: () => S.projectId,
  locked: () => S.mode === 'record', canEdit: () => !qc() && S.mode !== 'record', toast, tc,
  addWord(word) { S.words = cleanWords([...S.words, word]); changed(); },
  // Changes several blocks as one step to undo.
  apply(texts) {
    pushUndo();
    for (const [id, text] of texts) { const c = S.cues.find((x) => x.id === id); if (c) { c.text = text; adapt(c); } }
    refit();
    changed();
  },
  go: (id) => select(id),
  openAiSettings, marks: spellSoon,
});
initSpellMarks({
  blocks: () => S.cues, words: () => S.words, everySay, notes: () => S.notes, generalNotes,
  shows: () => S.mode !== 'record', canEdit: () => !qc() && S.mode !== 'record', closeMenus,
  addWord(word) { S.words = cleanWords([...S.words, word]); changed(); },
  paint(c) { const r = rowMap.get(c.id); if (r && !r.hidden) fillText(r.children[2], c); },
  fix(id, text, start, end, fix) {
    const c = S.cues[idx(id)];
    if (!c || c.text !== text) return toast('That block has changed since. Right-click the word again');
    pushUndo();
    c.text = text.slice(0, start) + fix + text.slice(end);
    adapt(c);
    fitAuto(c);
    changed(id);
  },
});

// A click outside an open drawer gives the keys back to the editor.
document.addEventListener('pointerdown', (e) => { if (leavesDrawer(document.activeElement, e.target)) document.activeElement.blur(); }, true);

initComments({
  blocks: () => S.cues, selected: selCue, comments: () => S.comments,
  canComment, toast,
  now, tc, readTime, duration, closeAi: () => { if (!$('aiDrawer').hidden) toggleAi(false); if (bookmarksOpen()) toggleBookmarks(false); },
  go: ({ block, time }) => { if (block) select(block.id); else { select(null, { seek: false }); seek(time); } },
  change: (apply) => { pushUndo(); apply(); changed(); },
});
initBookmarks({
  bookmarks: () => S.bookmarks, canBookmark: () => bookmarksAllowed(S.mode),
  now, tc, readTime, duration, toast,
  closeOthers: () => { if (!$('commentsDrawer').hidden) toggleComments(false); if (!$('aiDrawer').hidden) toggleAi(false); },
  go: (time) => { S.playUntil = null; seek(time); },
  focusOut: () => document.activeElement?.blur(),
  change: (apply) => { pushUndo(); apply(); changed(); },
});
// Right-click anywhere on the timeline to comment at that time.
tl.addEventListener('contextmenu', (e) => {
  const zEl = e.target.closest('.zone');
  if (zEl && zonesAllowed(S.mode)) { e.preventDefault(); return openZoneMenu(e, zEl.dataset.id); }
  if (!canComment()) return;
  e.preventDefault(); toggleComments(true, clamp(xToT(e.clientX), 0, duration()));
});

// The AI reviewing the script, as a job under the header. fn(signal, progress) adds its
// comments; they all come back with one undo, as long as nothing else was done meanwhile.
const commentCount = () => S.cues.reduce((n, c) => n + (c.comments?.length || 0), 0);
function runAiReview(fn) {
  return asJob(async () => {
    aiRun = new AbortController();
    pushUndo();
    const before = undoStack.at(-1), had = commentCount();
    const progress = (frac, text) => { jobBar.value = frac; jobText.textContent = `AI review: ${text}`; jobBox.hidden = false; };
    try {
      const out = await fn(aiRun.signal, progress);
      return out && { ...out, undoable: undoStack.at(-1) === before && commentCount() > had };
    } finally {
      aiRun = null;
      if (undoStack.at(-1) === before && commentCount() === had) undoStack.pop();
    }
  }, 'AI review');
}

// AI help: the drawer asks the editor for the script and puts drafts into blocks.
initAi({
  runReview: runAiReview,
  // The AI review's comments, each on its block: [{ block (id), text }].
  addReviewComments(list, author) {
    let n = 0;
    for (const { block, text } of list) {
      const c = S.cues[idx(block)];
      if (!c) continue;
      (c.comments ||= []).push({ id: newCommentId(), text, author, created: new Date().toISOString(), resolved: false });
      n++;
    }
    if (n) changed();
    return n;
  },
  openComments: () => toggleComments(true),
  language: spellingLanguage,
  cues: () => S.cues,
  dialogueLines: () => S.dialogue?.lines || [],
  // The stretches no dialogue or block covers, or null without a dialogue lane.
  freeGaps: (min) => (S.dialogue ? freeGaps(currentGaps(), taken(), min) : null),
  duration: () => duration(),
  noLane: NO_LANE,
  identity: () => S.projectId,
  isFree: (b) => !S.cues.some((c) => c.start < b.end && c.end > b.start) && !inZone(activeZones(), b.start, b.end),
  jobBusy: () => jobActive,
  runJob: runAiScript,
  undoKey: () => (IS_MAC ? '⌘Z' : 'Ctrl+Z'),
  nextKey: () => keyText('aiNext'),
  // A draft from the AI going through the script: tagged until someone checks it.
  // Speech to text, to hear speech the subtitles miss. listen gives '' for silence.
  canListen: () => stt.ready && S.dialogue?.choice !== 'heard',
  laneHeard: () => S.dialogue?.choice === 'heard',
  setUpListening: () => openStt(),
  listen: async (b) => transcribe(await clipAudio(Math.max(0, b.start - 0.1), b.end + 0.1)),
  // Text to speech reads the drafts, so a draft may be read a little faster to fit.
  speaks: () => ttsOn(),
  // speed: faster than normal when the draft needs it to fit, as if picked by hand.
  insertDraft(b, text, heard = '', speed = 1) {
    const c = mk(b.start, b.end, text);
    c.ai = true;
    if (heard) c.heard = heard;
    if (ttsOn()) c.auto = true;
    if (ttsOn() && isBlockSpeed(speed) && speed !== 1) { c.speed = speed; c.pinned = true; }
    S.cues.push(c);
    changed();
    return c;
  },
  selIndex: () => selIdx(),
  playhead: () => now(),
  video: () => (S.hasVideo ? video : null),
  writing: () => writing(),
  toast,
  notes: () => S.notes,
  scenes: () => S.scenes,
  // The dialogue's gaps, for where scenes end; [] without a lane.
  dialogueGaps: () => currentGaps(),
  setScenes(list) {
    S.scenes = list;
    S.dirty = true;
    showDocName();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 400);
  },
  seek: (t) => { S.playUntil = null; seek(t); },
  characters: () => S.characters,
  setCharacters(list) {
    S.characters = cleanCharacters(list);
    S.dirty = true;
    showDocName();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 400);
  },
  pause,
  setNotes(text) {
    if (text === S.notes) return;
    S.notes = text;
    S.dirty = true;
    showDocName();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 400);
  },
  // New words for blocks, suggested in the chat, as one step to undo: [{ id, text }].
  applyEdits(list) {
    if (qc()) return 0;
    const found = list.map(({ id, text }) => [S.cues[idx(id)], text]).filter(([c]) => c);
    if (!found.length) { toast('Those blocks aren’t there any more'); return 0; }
    pushUndo();
    for (const [c, text] of found) { c.text = text; adapt(c); }
    refit();
    changed();
    if (found.length === 1) select(found[0][0].id, { seek: false });
    const what = found.length === 1 ? `Block #${idx(found[0][0].id) + 1} changed` : `${found.length} blocks changed`;
    toast(`${what} — ${IS_MAC ? '⌘' : 'Ctrl+'}Z to undo`);
    return found.length;
  },
  select: (id) => select(id),
  // speed: the faster one the draft needs to fit, set as if picked by hand.
  apply(id, text, speed = null) {
    if (qc()) return false;
    const c = S.cues[idx(id)];
    if (!c) { toast('That block isn’t there any more'); return false; }
    pushUndo();
    c.text = text;
    const sped = ttsOn() && isBlockSpeed(speed) && speed > (c.speed ?? 1);
    if (sped) {
      c.speed = speed;
      c.pinned = true;
      tlDirty = true;
    }
    adapt(c);
    fitAuto(c);
    changed();
    select(c.id, { seek: false });
    toast(`Draft used for block #${idx(id) + 1}${sped ? `, read at ${speedLabel(speed)}` : ''} — ${IS_MAC ? '⌘' : 'Ctrl+'}Z to undo`);
    return true;
  },
});
initOpenSubs({ video: () => S.videoFile, use: useSubtitleLines, toast });
for (const bar of [document.querySelector('nav'), $('rail')]) bar.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  b.blur(); // keep Space/Enter for the editor, not the button
  if (b.getAttribute('role') === 'menuitem') closeMenus();
  actions[b.dataset.act]?.();
});

// Takes ▾, in Record mode's panel. Its items are record.js's.
$('takesBtn').addEventListener('click', (e) => { e.currentTarget.blur(); toggleMenu($('takesMenu')); });
$('takesMenu').addEventListener('click', (e) => { if (e.target.closest('button')) closeMenus(); });

document.querySelector('.recbadge button').addEventListener('click', (e) => { e.currentTarget.blur(); leaveRecord(); });

// Menus with a button, such as File: open on click, close on a choice, a click elsewhere or Esc.
function toggleMenu(menu, open = menu.hidden) {
  closeMenus();
  if (!open) return;
  menu.hidden = false;
  fitMenu(menu);
  menu.previousElementSibling.setAttribute('aria-expanded', 'true');
  [...menu.querySelectorAll('[role="menuitem"]')].find((b) => b.offsetParent)?.focus();
}
// Never taller than the window: the menu scrolls inside, so every item can be reached and
// the page doesn't move when the keys go down to one.
function fitMenu(menu) {
  menu.style.maxHeight = '';
  // Takes is partway down the page, in a part that would cut the menu off: it's placed in the
  // window instead, under its button, or above it where there's more room.
  if (menu.classList.contains('clipmenu')) {
    const b = menu.previousElementSibling.getBoundingClientRect(), tall = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(b.left, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = (b.bottom + 4 + tall <= innerHeight - 8 ? b.bottom + 4 : Math.max(8, b.top - 4 - tall)) + 'px';
  }
  menu.style.maxHeight = Math.max(120, innerHeight - menu.getBoundingClientRect().top - 8) + 'px';
}
// What each File item does shows as its tooltip; screen readers hear it after the name.
for (const b of document.querySelectorAll('#fileMenu [data-tip], #takesMenu [data-tip]')) b.setAttribute('aria-description', b.dataset.tip);
addEventListener('resize', () => { for (const m of document.querySelectorAll('.navwrap > .navmenu:not([hidden])')) fitMenu(m); });
// A menu's button is just before it. The take menu on the timeline has none.
const menuBtn = (m) => (m.previousElementSibling?.hasAttribute('aria-haspopup') ? m.previousElementSibling : null);
function closeMenus() {
  for (const m of document.querySelectorAll('.navmenu')) {
    m.hidden = true;
    menuBtn(m)?.setAttribute('aria-expanded', 'false');
  }
}
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.navwrap, .navmenu')) closeMenus(); });
document.addEventListener('keydown', (e) => {
  const menu = e.target.closest?.('.navmenu');
  if (!menu) return;
  e.stopPropagation();
  const items = [...menu.querySelectorAll('[role="menuitem"]')].filter((b) => b.offsetParent);
  const k = items.indexOf(e.target);
  if (e.key === 'Escape') { e.preventDefault(); closeMenus(); document.activeElement?.blur(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    items[(k + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  } else if (e.key === 'Tab') closeMenus();
}, true);

// ---------------------------------------------------------------- Export window

// Every export, grouped by who it's for. Pick one, then Export, Enter or a double-click.
const exportDlg = $('exportDlg'), exportGo = $('exportGo');
const exportPick = () => exportDlg.querySelector('input[name="expPick"]:checked');
const exportShown = () => [...exportDlg.querySelectorAll('input[name="expPick"]')].filter((i) => i.closest('.wzcard').offsetParent);
let lastExport = null;
function exportLabel() {
  const pick = exportPick();
  exportGo.textContent = pick?.value === 'checkSpelling' ? 'Check' : 'Export';
}
function openExport() {
  if (document.body.classList.contains('no-files')) return toast('Only the owner exports a shared project');
  if (qc() && document.body.classList.contains('qc-package')) return;
  closeMenus();
  $('exportExtended').hidden = $('exportPauses').hidden = !hasExtended();
  // AI drafts nobody has checked yet go out like any other block, so say so first.
  const n = writing() ? S.cues.filter((c) => c.ai).length : 0;
  $('exportAiWarn').hidden = !n;
  if (n) $('exportAiWarn').textContent = `${n} AI draft${n === 1 ? '' : 's'} not yet checked. ${keyText('aiNext')} goes to the next.`;
  // With alts recorded, the narration goes out as a zip.
  if (S.mode === 'record') {
    const [name, what] = $('exportNarration').querySelector('span').children;
    name.textContent = recorder.alts ? 'Narration zip' : 'Narration WAV';
    what.textContent = recorder.alts ? 'a zip of the narration WAV, a WAV of the alts alone and the notes, for the mixer'
      : 'the chosen takes in one timestamped file, for the mixer';
  }
  for (const i of exportDlg.querySelectorAll('input[name="expPick"]')) i.checked = false;
  exportDlg.showModal();
  const shown = exportShown();
  // The last export made, or the first choice, is picked to start with.
  const pick = shown.find((i) => i.value === lastExport) || shown[0];
  if (pick) { pick.checked = true; pick.focus(); }
  exportLabel();
}
function runExport() {
  const pick = exportPick();
  if (!pick || !exportDlg.open) return;
  lastExport = pick.value;
  exportDlg.close();
  actions[pick.value]?.();
}
exportDlg.addEventListener('change', exportLabel);
exportGo.addEventListener('click', runExport);
exportDlg.addEventListener('dblclick', (e) => { if (e.target.closest('.wzcard')) runExport(); });
$('exportCancel').addEventListener('click', () => exportDlg.close());
exportDlg.addEventListener('click', (e) => { if (e.target === exportDlg) exportDlg.close(); });
// Enter on a choice exports it. Held a moment too long, it doesn't go on to press a button in
// the window that opens.
const exportWindows = ['trackDlg', 'mixDlg', 'extDlg', 'dawDlg', 'burnDlg'].map($);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.repeat && exportWindows.some((d) => d.open)) e.preventDefault();
  if (!exportDlg.open) return;
  e.stopPropagation();
  if (e.key === 'Enter' && e.target.name === 'expPick') { e.preventDefault(); runExport(); }
}, true);

// ---------------------------------------------------------------- quick navigation / jump to timecode

const pal = $('palette'), palInput = $('palInput'), palList = $('palList'), palTitle = $('palTitle'), palHint = $('palHint');
let palMode = null, palItems = [], palPos = 0;

function openPalette(mode) {
  palMode = mode;
  palPos = 0;
  pal.hidden = false;
  palTitle.textContent = mode === 'time' ? 'Jump to timecode' : 'Quick navigation';
  palInput.placeholder = mode === 'time' ? 'hh:mm:ss:ff · hh:mm:ss.mmm · mm:ss · seconds' : 'Type text or a block number';
  palInput.value = mode === 'time' ? tc(now()) : '';
  renderPalette();
  palInput.focus();
  palInput.select();
}
function closePalette() {
  pal.hidden = true;
  palMode = null;
  palInput.blur();
}
function renderPalette() {
  palList.textContent = '';
  if (palMode === 'time') {
    const t = readTime(palInput.value);
    palHint.textContent = Number.isNaN(t) ? 'Not a valid timecode' : `Enter jumps to ${tc(clamp(t, 0, duration()))}`;
    palItems = [];
    return;
  }
  const q = palInput.value.trim().toLowerCase();
  const num = /^#?\d+$/.test(q) ? q.replace('#', '') : null;
  palItems = S.cues.map((c, i) => ({ c, i }))
    .filter(({ c, i }) => !q || (num && String(i + 1).startsWith(num)) || plain(c.text).toLowerCase().includes(q))
    .slice(0, 80);
  palPos = clamp(palPos, 0, Math.max(0, palItems.length - 1));
  palHint.textContent = palItems.length ? '↑ ↓ choose · Enter jump · Esc close' : 'No matching text blocks';
  palItems.forEach(({ c, i }, k) => {
    const r = document.createElement('div');
    r.className = 'palrow' + (k === palPos ? ' on' : '');
    r.innerHTML = '<span class="n"></span><span class="t"></span><span class="tx"></span>';
    r.children[0].textContent = '#' + (i + 1);
    r.children[1].textContent = tc(c.start);
    r.children[2].textContent = plain(c.text).replace(/\n/g, ' / ') || '(empty)';
    r.addEventListener('mousedown', (ev) => { ev.preventDefault(); palPos = k; palGo(); });
    palList.append(r);
  });
  palList.children[palPos]?.scrollIntoView({ block: 'nearest' });
}
function palGo() {
  if (palMode === 'time') {
    const t = readTime(palInput.value);
    if (Number.isNaN(t)) return toast('Not a valid timecode');
    closePalette();
    S.playUntil = null;
    seek(t);
    return;
  }
  const it = palItems[palPos];
  closePalette();
  if (it) select(it.c.id);
}
palInput.addEventListener('input', () => { palPos = 0; renderPalette(); });
palInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  else if (e.key === 'Enter') { e.preventDefault(); palGo(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    palPos = clamp(palPos + (e.key === 'ArrowDown' ? 1 : -1), 0, Math.max(0, palItems.length - 1));
    renderPalette();
  }
});
palInput.addEventListener('blur', () => { if (!pal.hidden) closePalette(); });
pal.addEventListener('mousedown', (e) => { if (e.target === pal) { e.preventDefault(); closePalette(); } });

// ---------------------------------------------------------------- keyboard (Frazier layout + extras)

const isHelpKey = (e) => e.key === '?' || ((e.code === 'Slash' || e.key === '/') && e.shiftKey);
// match the printed character so + and - work on any layout (e.g. the German "+" key)
// The shortcuts in use: the defaults, with the person's changes on top.
let keyLookup = lookup(keyChanges()), recLookup = lookup(keyChanges(), 'record');
const isPlus = (e) => e.key === '+' || e.code === 'NumpadAdd' || (e.key === '=' && !e.shiftKey);
const isMinus = (e) => e.key === '-' || e.code === 'NumpadSubtract';
const FRAZIER_ONLY = {
  KeyP: 'Glossary', KeyL: 'Glossary', KeyM: 'Markers', KeyS: 'Snippets',
};

document.addEventListener('keydown', (e) => {
  // Keys stay in an open window: Enter and Space press its buttons, and the browser closes it on Esc.
  if (document.querySelector('dialog[open]')) return;
  const mod = e.metaKey || e.ctrlKey;
  if (fileKeys(e)) return;
  if (!helpEl.hidden) {
    if (e.key === 'Escape' || isHelpKey(e) || (e.shiftKey && e.code === 'KeyO')) {
      e.preventDefault();
      toggleHelp(false);
      if (e.key === 'Escape') document.activeElement?.blur();
    }
    return;
  }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
    // Esc in a slider, menu or box acts as it does anywhere else.
    if (e.code !== 'Escape' || e.altKey || e.shiftKey || mod || e.isComposing) return;
  }
  // Undo and redo follow the letter on the key, like other apps, so ⌘Z is still Z on AZERTY.
  const letter = e.key.length === 1 ? e.key.toLowerCase() : '';
  // Record mode's script is locked: ⌘Z only brings back a take just deleted.
  if (S.mode === 'record' && mod && letter === 'z' && !e.shiftKey) { e.preventDefault(); recorder.undoDelete().then((ok) => ok || toast('Nothing to bring back')); return; }
  if (S.mode === 'record' && mod && (letter === 'z' || letter === 'y')) { e.preventDefault(); return; }
  if (mod && letter === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
  if (mod && letter === 'y') { e.preventDefault(); doRedo(); return; }
  if (ticking && mod && letter === 'a' && !e.shiftKey && !e.altKey) { e.preventDefault(); tickAll(); return; }
  if (mod) return; // leave other browser shortcuts (zoom, find, reload…) alone
  if (isHelpKey(e)) { e.preventDefault(); toggleHelp(); return; }
  if (e.key === '/' && !e.altKey) { e.preventDefault(); showList(); listSearch.focus(); listSearch.select(); return; }

  // Record mode: Esc always stops and discards the take. [ ] change a block's speed, which is locked.
  // Its other keys are in the keymap's Record mode group.
  if (S.mode === 'record') {
    if (e.code === 'Escape' && recorder.active) { e.preventDefault(); recorder.finish(true); document.activeElement?.blur(); return; }
    if (e.key === '[' || e.key === ']') { e.preventDefault(); return; }
  }
  // [ ] by the character typed, since some layouts need ⌥ or AltGr for them.
  if (e.key === '[' || e.key === ']') { e.preventDefault(); stepBlockSpeed(e.key === '[' ? -1 : 1); return; }
  if (e.code === 'Escape' && !e.altKey && !e.shiftKey) {
    e.preventDefault();
    closeMenus();
    // An open block closes, even when its text box isn't focused.
    if (edOpen) { closeEditor(true); return; }
    if (zoneMark) { dropZoneMark(); toast('No-go zone dropped'); return; }
    if (S.laneSel) { S.laneSel = null; tlDirty = true; return; }
    if (S.zoneSel) { S.zoneSel = null; tlDirty = true; return; }
    if (ticking) { stopTicking(); return; }
    S.playUntil = null;
    leadRead = null;
    document.activeElement?.blur();
    if (S.loopOnce) stopLoop(); else updateInd();
    return;
  }
  // Everything else is in the keymap, which people can change (see keymap.js).
  const id = (S.mode === 'record' ? recLookup : keyLookup).get(comboOf(e));
  if (id) {
    e.preventDefault();
    if (REC_RUN[id]) { REC_RUN[id](e); return; }
    // While blocks are ticked, Alt+Shift+← → move them a frame, as they move an open block.
    if (ticking && ticked.size && (id === 'blockBack' || id === 'blockNext')) { frameTicked(id === 'blockBack' ? -frame() : frame()); return; }
    if (S.mode === 'record' && id === 'split' && recorder.splitTake()) return; // splits the take being edited
    if (S.mode === 'record' && id === 'deleteNow' && recorder.cutPart()) return; // deletes a part of it
    // Play / pause stops a recording, and keeps the take. Held down, it doesn't start playing.
    if (S.mode === 'record' && id === 'play' && (recorder.active || e.repeat)) { if (!e.repeat) recorder.finish(); return; }
    if (qc() && REC_LOCKED.has(id) && !['createEdit', 'comments', 'bookmarkAdd', 'bookmarks'].includes(id) && (!qcEditable() || !QC_EDIT_KEYS.has(id))) return toast('The script and timings are fixed in QC mode');
    if (S.mode === 'record' && REC_LOCKED.has(id)) return toast('The script is locked in Record mode');
    RUN[id](e);
    return;
  }
  if (!e.altKey && isPlus(e)) { e.preventDefault(); setRate(S.rate + 0.25); return; }
  if (!e.altKey && isMinus(e)) { e.preventDefault(); setRate(S.rate - 0.25); return; }
  // Frazier keys for features this editor doesn't have, unless they've been given a job.
  const frazier = e.altKey && e.shiftKey ? { KeyM: 'Markers' }[e.code] : e.shiftKey && !e.altKey ? FRAZIER_ONLY[e.code] : null;
  if (frazier) { e.preventDefault(); toast(`${frazier} are not part of this editor`); }
});

// Esc out of a dialog comes back to the timeline, not to the button that opened it. The
// browser has put the focus back by the time 'close' fires.
let escapedDialog = null;
document.addEventListener('cancel', (e) => { if (e.target instanceof HTMLDialogElement) escapedDialog = e.target; }, true);
document.addEventListener('close', (e) => {
  if (e.target !== escapedDialog) return;
  escapedDialog = null;
  if (!keepsFocusAfterDialog(document.activeElement, !!document.querySelector('dialog[open]'))) document.activeElement?.blur();
}, true);

const QC_EDIT_KEYS = new Set(['newBlock', 'gapBlock', 'split', 'merge', 'deleteNow', 'deleteAsk', 'setStart', 'setEnd', 'startBack', 'startFwd', 'endBack', 'endFwd', 'moveBack', 'moveFwd', 'startBack10', 'startFwd10', 'endBack10', 'endFwd10', 'moveBack10', 'moveFwd10', 'speedDown1', 'speedUp1', 'soundsLike']);

// What each Record mode action does (keymap.js's Record mode group). Only looked up in Record mode.
// E, Shift+E and S say the script is locked when no block is selected, as their editor keys would.
const recLockedToast = () => toast('The script is locked in Record mode');
const REC_RUN = {
  recToggle: (e) => { if (!e.repeat) recorder.toggle(); },
  recPunch: (e) => { if (!e.repeat) recorder.punch(); },
  recDiscard: () => { if (recorder.active) { recorder.finish(true); document.activeElement?.blur(); } },
  recPartNext: () => recorder.toTakeEnd(1) || recLockedToast(),
  recPartPrev: () => recorder.toTakeEnd(-1) || recLockedToast(),
  recTrim: () => recorder.trimTake() || recLockedToast(),
  recPickup: () => recorder.nextPickup(),
  recAlt: () => recorder.toggleAlt(),
  recZoom: () => zoomToTake(),
  recCues: () => toggleCues(),
  takesMenu: () => { if (!$('takesBtn').hidden && !$('takesBtn').disabled) toggleMenu($('takesMenu')); },
  checkWords: () => recorder.checkWords(),
  importTakes: () => recorder.importTakes(),
  ownTiming: () => changeOwnTiming(),
};

// What each keymap action does.
const RUN = {
  play: () => togglePlay(),
  playBlock: () => playCue(),
  loopBlock: () => loopBlock(),
  loopToggle: () => toggleFlag('loop'),
  followToggle: () => toggleFlag('follow'),
  videoTextToggle: () => toggleVideoText(),
  speedReset: () => setRate(1),
  speedDown1: () => stepBlockSpeed(-1, true),
  speedUp1: () => stepBlockSpeed(1, true),
  frameBack: () => seekBy(-frame()),
  frameFwd: () => seekBy(frame()),
  back3: () => seekBy(-3),
  fwd3: () => seekBy(3),
  blockBack: () => playheadBlock(-1),
  blockNext: () => playheadBlock(1),
  gapBack: () => jumpGap(-1),
  gapNext: () => jumpGap(1),
  overBack: () => jumpClash(-1),
  overNext: () => jumpClash(1),
  videoStart: () => { S.playUntil = null; seek(0); },
  videoEnd: () => { S.playUntil = null; seek(duration()); },
  toStart: orLine(() => gotoSel(false), () => { S.playUntil = null; seek(laneLine().start); }),
  toEnd: orLine(() => gotoSel(true), () => { S.playUntil = null; seek(laneLine().end); }),
  jumpTime: () => openPalette('time'),
  quickNav: () => openPalette('nav'),
  createEdit: orLine(() => createOrEdit(), editLineText),
  newBlock: () => newCue(),
  gapBlock: () => gapBlock(),
  prevBlock: () => selectRel(-1),
  nextBlock: () => selectRel(1),
  back10Blocks: () => selectRel(-10),
  fwd10Blocks: () => selectRel(10),
  selectAtPlayhead: () => selectAtPlayhead(),
  split: () => split(),
  merge: () => merge(),
  deleteNow: orLine(() => (ticked.size ? askBulkDelete() : del()), cutLine),
  deleteAsk: orLine(() => (ticked.size ? askBulkDelete() : confirmDelete()), cutLine),
  tickMode: () => (ticking ? stopTicking() : startTicking()),
  tickBlock: () => { const c = needSel(); if (c && canTick()) { startTicking(); tickOne(c.id); } },
  setStart: orZone(orLine(() => setEdge('start'), () => lineEdge('start')), 'start'),
  setEnd: orZone(orLine(() => setEdge('end'), () => lineEdge('end')), 'end'),
  startBack: orLine(() => nudge('start', -0.1), () => nudgeLine('start', -0.1)),
  startFwd: orLine(() => nudge('start', 0.1), () => nudgeLine('start', 0.1)),
  endBack: orLine(() => nudge('end', -0.1), () => nudgeLine('end', -0.1)),
  endFwd: orLine(() => nudge('end', 0.1), () => nudgeLine('end', 0.1)),
  moveBack: orLine(() => nudge('move', -0.1), () => nudgeLine('move', -0.1)),
  moveFwd: orLine(() => nudge('move', 0.1), () => nudgeLine('move', 0.1)),
  startBack10: orLine(() => nudge('start', -0.01), () => nudgeLine('start', -0.01)),
  startFwd10: orLine(() => nudge('start', 0.01), () => nudgeLine('start', 0.01)),
  endBack10: orLine(() => nudge('end', -0.01), () => nudgeLine('end', -0.01)),
  endFwd10: orLine(() => nudge('end', 0.01), () => nudgeLine('end', 0.01)),
  moveBack10: orLine(() => nudge('move', -0.01), () => nudgeLine('move', -0.01)),
  moveFwd10: orLine(() => nudge('move', 0.01), () => nudgeLine('move', 0.01)),
  // The key that starts a hold ends it when it's let go, whichever key that is.
  hold: (e) => { if (!e.repeat) { holdKey = e.code; holdStart(); } },
  offset: () => cycleOffset(),
  replayToggle: () => setReplay(!S.replay),
  trackNext: () => stepTrack(1),
  trackPrev: () => stepTrack(-1),
  transcribeBlock: () => transcribeSelected(),
  findReplace: () => openFind(),
  checkSpelling: () => openCheck(),
  transcribeWhole: () => openWhole(),
  sttPanel: () => showMarking(),
  read: () => speakBlock(false),
  fitToReading: () => speakBlock(true),
  ttsPanel: () => openTts(),
  soundsLike: () => openSay(),
  comments: () => toggleComments(),
  bookmarkAdd: () => addBookmark(),
  bookmarks: () => toggleBookmarks(),
  aiHelp: () => { if (!qc()) toggleAi(); },
  aiScript: () => { if (!qc()) openDraftScript(); },
  aiReview: () => { if (!qc()) openReviewScript(); },
  aiCharacter: () => { if (!qc() && S.mode !== 'record') addCharacter(); },
  findDialogue: () => { if (S.mode !== 'record') openFindDialogue(); },
  openSubtitles: () => { if (S.mode !== 'record') openOpenSubs(); },
  aiNext: () => jumpAiDraft(1),
  aiBack: () => jumpAiDraft(-1),
  aiAccept: () => acceptAiDraft(),
  help: () => toggleHelp(),
  settings: () => showGeneral(),
  exportDialog: () => openExport(),
  recents: () => openRecents(),
  addScript: () => addScript(),
  fitCut: () => fitCut(),
  zoneMark: () => markZone(),
  importZones: () => openZones(),
  openDrive: () => openFromDrive(),
  saveDrive: () => saveToDrive(),
  driveVideo: () => openDriveVideo(),
  closeProject: () => closeProject(),
  zoomIn: () => zoom(1.5),
  zoomOut: () => zoom(1 / 1.5),
  zoomFit: () => fitAll(),
};

// ---------------------------------------------------------------- main loop

let lastTs = 0, lastT = -1, lastPlaying = false, lastSync = 0;
function tick(ts) {
  const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0;
  lastTs = ts;
  applyDuck(dt);
  if (S.hasVideo || !S.vplaying) stopSilence();
  else if (!extHold && soundStarted(ts)) {
    S.vt += dt * S.rate;
    if (S.vt >= duration()) { S.vt = duration(); S.vplaying = false; }
  }
  const playing = isPlaying();
  if (playing) {
    const c = selCue(), t = now();
    reachBlock(t);
    liveSpeech(lastT, t, !lastPlaying);
    if (S.playUntil != null && t >= S.playUntil) {
      pause();
      setTime(S.playUntil);
      S.playUntil = null;
    } else if (S.loop && c && t >= c.end) {
      leadBefore(c);
    }
    if (S.follow) followPlayhead(now());
    if (alt && ts - lastSync > 100) { lastSync = ts; syncAlt(false); }
  }
  if (playing !== lastPlaying) { lastPlaying = playing; updateInd(); }
  const t = now();
  if (!playing) readAheadPaused(t);
  // A take stopped in its lead-in leaves the playhead where it was: the heads-up goes too.
  if (t !== lastT || S.activeId === undefined || ((headsEl || earlyId) && !recLeadingTo())) {
    lastT = t;
    updateActive(t);
    clockEl.textContent = tc(t);
    if (S.remaining) showDur(t);
    if (zoneMark) growZoneMark(t);
  }
  if (tlDirty) drawTimeline();
  drawScrub();
  updateMark();
  placePlayhead(t);
  placeScrub(t);
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- boot

document.querySelectorAll('.mod').forEach((el) => { el.textContent = IS_MAC ? '⌘' : 'Ctrl+'; });
document.querySelectorAll('[data-tip]').forEach((el) => { el.dataset.tip = pcKeys(el.dataset.tip.replaceAll('{mod}', IS_MAC ? '⌘' : 'Ctrl+')); });
if (!IS_MAC) {
  // Rows whose keys differ off the Mac carry their own markup in data-pc.
  document.querySelectorAll('[data-pc]').forEach((el) => { el.innerHTML = el.dataset.pc; });
  for (const root of [helpEl, document.querySelector('nav'), $('exportDlg'), document.querySelector('.hint'), $('stageEmpty'), $('ctrls'), $('welcome')]) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) walk.currentNode.nodeValue = pcKeys(walk.currentNode.nodeValue);
  }
  document.querySelectorAll('[aria-label]').forEach((el) => el.setAttribute('aria-label', pcKeys(el.getAttribute('aria-label'))));
  edText.placeholder = pcKeys(edText.placeholder);
}
speakKeys(document, IS_MAC);
const restored = loadSaved();
aiNotesChanged();
if (S.reviewId) { const wanted = S.reviewId; storedReview().then(async (saved) => { if (saved?.id !== wanted || S.reviewId !== wanted) return; try { const review = await openReview(saved.file); if (S.reviewId !== wanted) return; S.review = review; S.qcSource = 'package'; syncQcPermission(); fitQcAll(); configureQcAudio(); updateEditor(); if (S.dirty) scheduleAutosave(); updateInd(); refreshQc(); } catch { toast('Reopen the QC package to restore its original readings'); } }); }
if (!S.reviewId && S.reviewAudio) restoreAuthorAudio();
S.dirty = false;
showDocName();
S.pps = Math.max(20, tl.clientWidth / 20);
changed();
S.dirty = restored ? S.savedDirty : false;
showDocName();
// Keep saving in place to the project that was open before the reload.
// One in Google Drive is looked at first, in case it changed elsewhere since.
handleStore.get().then(async (h) => {
  if (!h || h.name !== S.subName || recOwn) return; // Leave picks it up
  S.handle = h;
  if (h.kind === 'drive') await lookForNewer(true);
  checkWrite();
});
updateInd();
setMode(S.reviewId ? 'qc' : S.mode, true);
showDur();
let reRec = null;
try { reRec = JSON.parse(localStorage.getItem(REC_OPEN)); } catch { /* ignore */ }
if (reRec) {
  enterRecording(reRec, reRec.name, reRec.raw || null, reRec.own === true);
  toast(reRec.own ? 'Back in Record mode, recording your own script' : `Back in Record mode: ${reRec.name}`);
  if (reRec.video && reRec.drive) noteRecordingVideo(reRec).then((ok) => { if (ok && Date.now() - recUpdatedAt > 10e3) toast(`Back in Record mode: ${reRec.name}, with ${reRec.video.name}`); });
  else if (reRec.media) reopenVideo(reRec.media).then((ok) => { if (ok) toast(`Back in Record mode: ${reRec.name}, with ${reRec.media.name}`); });
} else if (restored) {
  select(S.cues[0]?.id ?? null, { seek: false });
  toast(`Restored ${plural(restored)} from autosave`);
  // Its video too, straight away if the browser still allows it, or with one click.
  if (S.projectMedia) reopenVideo(S.projectMedia).then((ok) => { if (ok) toast(`Restored ${restored} cues, and reopened ${S.projectMedia.name}`); else noteProjectVideo(); });
} else {
  toast('Ready. Press ? for keyboard shortcuts.');
}
// A new user's first-run questions, update checks included, are in the welcome wizard.
initUpdates({
  toast,
  ask: !FIRST_RUN,
  // Nothing would be lost by reloading for an update: the autosave brings the blocks back,
  // so it's enough that no video is open (it would have to be opened again), no job is
  // running, and nobody is typing or in a dialog.
  idle: () => !S.hasVideo && !measuring && !document.querySelector('dialog[open]')
    && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName),
});
// Readings were made or changed: block ends that follow them, the list and the editor.
// Long jobs make hundreds of readings, and redrawing the whole list for each one held up
// slower computers, so it's done at most four times a second: at once, then again for
// whatever arrived meanwhile.
const READINGS_EVERY = 250;
let readingsAt = 0, readingsTimer = 0;
function readingsChanged() {
  if (readingsTimer) return;
  const wait = readingsAt + READINGS_EVERY - performance.now();
  if (wait > 0) { readingsTimer = setTimeout(() => { readingsTimer = 0; readingsChanged(); }, wait); return; }
  const t0 = performance.now();
  fitAllAuto(); refreshList(); updateEditor(); updateInd(); refreshQc(); tlDirty = true;
  shareVoice();
  // On a slower computer or in a long script this takes longer, so it comes round less
  // often, and most of the time still goes to making the readings.
  readingsAt = performance.now() + Math.max(0, (performance.now() - t0) * 4 - READINGS_EVERY);
}
initTts({
  toast,
  panelOpened: () => showExtended(),
  rate: () => S.rate,
  duck: duckAudio,
  sample: () => spoken(selCue() ? said(selCue()) : ''),
  changed: readingsChanged,
  readingChanged,
  canChangeReading: () => !qc() || S.loadingProject,
  voiceLocked,
  blockVoices: () => S.cues.filter((c) => c.voice).map((c) => c.voice),
  // Text to speech turned off for this project only, with TTS under the video.
  projectOff: () => S.ttsOff,
});
initEvery({ toast, changed: everyChanged, hear: (text) => speak(text, { speed: 1 }) });
initTour();
$('helpTour').addEventListener('click', () => { toggleHelp(false); startTour(S.mode); });
$('helpLoop').addEventListener('click', () => { toggleHelp(false); showLoop(S.mode); });
initKeys({ mac: IS_MAC, toast, onChange: (m, rec) => { keyLookup = m; recLookup = rec; } });
$('helpKeys').addEventListener('click', () => { toggleHelp(false); openKeys(); });
$('helpGuides').addEventListener('click', () => { toggleHelp(false); openGuide(); });
// The guides, inside Scribecue when this copy has them; the Guides button shows then.
initGuides();
guidesHere().then((ok) => { $('helpGuides').hidden = !ok; });
// What works offline, a marker while there's no connection, and keeping storage safe.
initOffline({
  toast: (m) => toast(m),
  voices: () => tts.piper.map((v) => v.name),
  kokoro: () => webKokoro.ready,
  whisper: () => stt.ready,
  readings: () => savedReadings(),
  takes: () => takesInfo(),
  takeGroups: () => takeGroups(),
  videos: () => downloadedVideos(),
  deleteVideos: (ids) => deleteVideos(ids),
  deleteTakes: async (keys) => {
    await deleteTakesOf(keys);
    await recorder.refreshSession();
    // A recording's video goes with its takes, unless it's open.
    const projects = new Set(keys.map((k) => String(k).replace(/-0$/, '')));
    for (const [id, e] of Object.entries(recVideos())) if (!e.removed && projects.has(e.project) && !recVideoOpen(id, e)) await removeRecVideo(id);
  },
  clearReadings: () => clearSavedReadings(),
  openTts: () => openTts(),
  openStt: () => openStt(),
  guides: () => guidesHere(),
  // With Google Drive connected, shared projects are kept there too, so none is lost.
  shares: () => { const n = sharedLib?.sharesHere() || { owned: 0, unrecovered: 0, joined: 0 }; return driveOn() ? { ...n, unrecovered: 0, joined: 0 } : n; },
  unsaved: () => (S.dirty && !myShare ? Math.max(1, S.cues.length + S.comments.length + S.bookmarks.length) : 0),
  save: () => saveProject(),
});
// Settings go to a file and back. Importing reloads, so the blocks are kept first.
initSettingsFile({ toast: (m) => toast(m), version: VERSION, beforeReload: () => { clearTimeout(saveTimer); save(); } });
initDrive({
  toast: (m) => toast(m),
  beforeReload: () => { clearTimeout(saveTimer); save(); },
  // Every save to Drive keeps the revision it wrote, so a reload doesn't mistake it for a change elsewhere.
  // A name changed in Drive shows here too.
  projectSaved: (h) => {
    if (h !== S.handle) return;
    handleStore.set(h);
    if (h.name === S.subName) return;
    S.subName = h.name;
    showDocName();
    save();
    noteRecent(h);
  },
  // Saving found the project changed on another computer, or gone: it went into a copy.
  projectCopied: (h, was, why) => {
    if (h !== S.handle) return;
    noteRecent(h);
    toast(why === 'gone'
      ? `${was} is no longer in Google Drive, so this was saved there as ${h.name}. To delete a project in Drive, choose File → New… first`
      : `${was} was changed on another computer, so this was saved beside it as ${h.name}`);
  },
  // Shared projects come through Drive too. The one open now waits until Scribecue opens again.
  openProject: () => (shared ? sharedProjectId : ''),
  sharesChanged: (added) => {
    showSharedBtn();
    if (added) toast(added === 1 ? 'A shared project from Google Drive is in File → Shared projects' : `${added} shared projects from Google Drive are in File → Shared projects`);
  },
});
initWelcome({
  getMode: () => S.mode,
  setMode,
  getOffset: () => S.offset,
  setOffset,
  getReplay: () => S.replay,
  setReplay: (on) => setReplay(on, true),
  nameChanged: () => showName(),
  offsets: OFFSETS,
  toast,
  recording: () => recorder.open,
  getLook: () => look,
  setLook,
  mic: {
    start: (meter, out) => recorder.startCheck(meter, out),
    stop: () => recorder.stopCheck(),
    reset: () => recorder.resetLoudest(),
    get checking() { return recorder.checking; },
    devices: () => recorder.listDevices(),
    stopSync: () => recorder.stopSyncTest(),
  },
}, (finished) => {
  // Skipped before answering about updates: ask the usual way instead. The web version
  // updates itself, so there's nothing to ask.
  if (!finished && !HOSTED && updateChoice() === null) setTimeout(openUpdates, 300);
  // Then the loop for the mode picked, once nothing else is on screen.
  const loop = () => whenClear(() => maybeShowLoop(S.mode));
  // A share link that started the first visit opens first, after that question.
  if (shareLinkWaits) setTimeout(() => { shareLinkAfterSetup(); loop(); }, 400);
  else loop();
});

// ---------------------------------------------------------------- settings

// Everything that's set up rather than used while working, in one window. The panels
// that were windows of their own are moved in, once they've been set up above.
initSettings();
const showGeneral = () => {
  $('setVersion').textContent = VERSION;
  renderUpdates();
  openSettings('general');
};
const showEditing = () => {
  $('setReplay').checked = S.replay;
  $('setLead').value = S.lead;
  $('setReturn').setAttribute('aria-pressed', String(S.returnToStart));
  showLaneDrag();
  openSettings('editing');
};
const showMarking = () => {
  const sel = $('setOffset');
  if (!sel.options.length) for (const v of OFFSETS) sel.append(new Option(`${Math.round(v * 1000)} ms`, String(v)));
  sel.value = String(S.offset);
  openStt();
};
$('setGeneral').append($('updMain'));
$('updMain').querySelector('h2').hidden = true;
$('updClose').parentElement.hidden = true;
if (HOSTED) $('updMain').remove();
addSection('general', 'General', { open: showGeneral, content: $('setGeneral') });
addSection('editing', 'Editing', { open: showEditing, content: $('setEditing') });
addSection('marking', 'Transcribing', { open: showMarking, content: $('setMarking') });
addSection('look', 'Appearance', { content: $('setLook') });
adopt($('sttDlg'), 'marking', { skip: ['.updbtns:has(#sttClose)'] });
addSection('tts', 'Text to speech', { open: () => openTts() });
adopt($('ttsDlg'), 'tts', { skip: ['#ttsClose'] });
// Google, Amazon and the browser's online voices are part of the text to speech panel, so
// it keeps them up to date, but have their own section: they're keys and accounts.
addSection('voices', 'Online voices', { open: () => { openTts(); openSettings('voices'); } });
share($('ttsDlg'), 'voices', [$('ttsOnlineVoices')]);
addSection('ai', 'AI help', { open: openAiSettings, content: $('aiSetup') });
place($('setAiNotes'), 'ai');
place($('setOpenSubs'), 'ai');
place($('setTmdb'), 'ai');
addSection('keys', 'Keyboard shortcuts', { open: () => openKeys(), search: shortcutEntries });
adopt($('keysDlg'), 'keys', { skip: ['#keysDone'] });
addSection('drive', 'Google Drive', { open: () => { refreshDrive(); openSettings('drive'); }, content: $('setDrive') });
addSection('storage', HOSTED ? 'Offline and storage' : 'Storage', { open: () => openOffline() });
adopt($('offlineDlg'), 'storage', { skip: ['.updbtns:has(#offlineClose)'] });
addSection('stats', 'Stats', { open: () => { showStats(); openSettings('stats'); }, content: $('setStats') });
initStatsView();
// Stats count only while there's something to work on: a video or some blocks.
initStats({
  project: () => ({ id: S.projectId, name: projectTitle() || 'Untitled', empty: !S.videoFile && !S.cues.length }),
  mode: () => S.mode,
  busy: () => !video.paused || !!recorder?.active,
  script: () => ({ gen: S.changeGen, cues: S.cues }),
});
addSection('diagnostics', 'Diagnostics', { open: () => openDiagnostics() });
adopt($('diagDlg'), 'diagnostics', { skip: ['#diagClose'] });
$('setWhatsNew').addEventListener('click', () => openWhatsNew(VERSION));

// Appearance: a row of buttons for each choice, the one in use pressed. save: false
// only shows it, for setup's preview.
function setLook(next, save = true) {
  look = next;
  if (save) saveAppearance(look);
  applyAppearance(look);
  C.accent = css.getPropertyValue('--accent').trim();
  markChoices($('setLook'), look);
  tlDirty = true;
  document.dispatchEvent(new Event('scribecue:appearance'));
}
fillChoices($('setLook'), (name, value) => setLook({ ...look, [name]: value }));
markChoices($('setLook'), look);
$('lookReset').addEventListener('click', () => { setLook({ ...DEFAULTS }); setFloatKind('panel'); swapSides(false); setRecHeads(true); });
// In Record mode, setup is Record mode's, so it can't switch away from the recording.
$('setSetup').addEventListener('click', () => { closeSettings(); openWelcome(S.mode === 'record' ? 'record' : null); });
$('setTour').addEventListener('click', () => { closeSettings(); startTour(S.mode); });
$('setDocker').addEventListener('click', () => { closeSettings(); openGuide('INSTALL.md'); });
// Once setup and the first loop card are done, the web version mentions running it with
// Docker, once: now, or when the tour or loop card ends.
initFfHelp({ platform: navigator.userAgentData?.platform || navigator.platform, hosted: HOSTED,
  copy: async (text) => toast(await copyText(text) ? 'Copied the command' : 'Couldn’t copy: the browser blocked clipboard access'),
  guide: () => openGuide('INSTALL.md', 'the-full-mix-in-the-video-ffmpeg') });
const dockerTip = initDockerTip({ hosted: HOSTED, welcomed, loopSeen: () => loopSeen(S.mode), guide: () => openGuide('INSTALL.md') });
document.addEventListener('tourend', () => setTimeout(() => whenClear(dockerTip), 300));
whenClear(dockerTip);
$('setReplay').addEventListener('change', (e) => setReplay(e.target.checked, true));
$('setLead').addEventListener('change', (e) => setLead(e.target.value));
$('setReturn').addEventListener('click', () => setReturnToStart(!S.returnToStart));
// Settings → Editing: what dragging across the empty timeline does. The shortcuts list follows.
function showLaneDrag() {
  for (const b of document.querySelectorAll('[data-lane-drag]')) b.setAttribute('aria-pressed', String(b.dataset.laneDrag === S.laneDrag));
  const tick = S.laneDrag === 'tick';
  $('keysLaneDrag').textContent = tick ? 'Tick every block it crosses · drag a ticked block to move them all' : 'Draw a new block';
  $('keysLaneShift').textContent = tick ? 'Draw a new block' : 'Tick every block it crosses · drag a ticked block to move them all';
}
for (const b of document.querySelectorAll('[data-lane-drag]')) {
  b.addEventListener('click', () => {
    S.laneDrag = b.dataset.laneDrag;
    try { localStorage.setItem('scribecue.laneDrag', S.laneDrag); } catch { /* ignore */ }
    showLaneDrag();
  });
}
showLaneDrag();
$('setOffset').addEventListener('change', (e) => setOffset(+e.target.value));

// Runs fn once no dialog, notice or tour is showing, checking for up to a minute.
function whenClear(fn, tries = 120) {
  const busy = document.querySelector('dialog[open]') || !$('tour').hidden || !$('browserAlert').hidden;
  if (!busy) return fn();
  if (tries > 0) setTimeout(() => whenClear(fn, tries - 1), 500);
}
// When this browser lacks something Scribecue uses, or is known not to do it well, say
// which. Chrome and Edge, and browsers like them, have nothing to say.
// Shown each time Scribecue opens, until "Don't show again", which lasts until the list
// changes, such as when a new problem is found.
(() => {
  const name = browserName(navigator.userAgent, navigator.userAgentData?.brands || []);
  const missing = noticeItems(name, window);
  const seen = [name, ...missing].join('|');
  let never = false;
  try { never = localStorage.getItem('scribecue.browserNotice') === seen; } catch { /* ignore */ }
  if (!needsNotice(missing) || never) return;
  $('browserAlertTitle').textContent = noticeTitle(name);
  $('browserMissing').textContent = missing.length ? ', including:' : '.';
  $('browserList').replaceChildren(...missing.map((m) => Object.assign(document.createElement('li'), { textContent: m })));
  $('browserList').hidden = !missing.length;
  const box = $('browserAlert');
  box.hidden = false;
  $('browserOk').addEventListener('click', () => { box.hidden = true; });
  $('browserNever').addEventListener('click', () => {
    box.hidden = true;
    try { localStorage.setItem('scribecue.browserNotice', seen); } catch { /* ignore */ }
  });
})();
// After a while of unsaved work, a note asks to save it as a project.
initReminder({
  state: () => ({
    blocks: S.cues.length + S.comments.length, dirty: S.dirty, lastChange: S.lastChange || 0,
    hasFile: !!S.handle || S.subName.endsWith(PROJECT_EXT), name: S.subName,
  }),
  busy: () => !canMakeFiles() || !!edit || !!hold || !!document.querySelector('dialog[open]') || !$('tour').hidden ||
    [...document.querySelectorAll('.updalert')].some((el) => !el.hidden),
  save: () => saveProject(),
});
// After an update, what's new since the version last used.
initWhatsNew({
  version: VERSION,
  firstRun: FIRST_RUN,
  busy: () => !!document.querySelector('dialog[open]') || !$('tour').hidden || !$('browserAlert').hidden || !$('updAlert')?.hidden,
});
// A first visit starts with the tour, then the setup, whether the tour is finished or skipped.
// Someone who opened a recording file gets Record mode's setup instead (see setMode).
if (FIRST_RUN) setTimeout(() => startTour(S.mode, { then: () => (S.mode === 'record' ? shareLinkAfterSetup() : openWelcome()), finish: 'Set up Scribecue' }), 400);
else if (!welcomed()) {
  // Someone who used Scribecue before the wizard existed: mention it once.
  markWelcomed();
  setTimeout(() => toast('New: Settings at the top has setup, which walks you through choosing your task and its tools'), 2500);
}
initReviewCompare({
  project: projectData, generation: () => S.changeGen,
  allowed: () => qc() && (!S.reviewId || !!S.review),
  permission: () => S.reviewId && S.review ? reviewAllowsEdits(S.review) : null,
  authoring: () => !S.reviewId, authorHandle: () => S.handle,
  cacheAudio: (projectId, baselineId, file) => storedReview({ id: baselineId, file }, reviewAudioKey(projectId, baselineId)),
  applyAuthor: (project, audio, handle, name, generation) => {
    if (S.reviewId) return false;
    return openProject(new File([project], name), handle, true, generation, audio);
  },
  baseName, toast, time: tc, startPending, addPending, endPending, sheet: openQcSheet,
  apply: (file, handle, name, generation) => openProject(new File([file], name), handle, true, generation),
});
initPending({
  time: tc, readTime, toast, authoring: () => !S.reviewId, closed: () => refreshLive(),
  finish: (file, decisions) => (file === LIVE ? acceptLive(decisions) : file.sheet ? acceptSheet(file, decisions) : finishReview(file, decisions)),
  numbers: () => new Map(S.cues.map((c, i) => [c.uid, i + 1])),
  redraw: () => { tlDirty = true; },
  // Show the change: select your block, and bring both versions into view.
  focus(item) {
    const c = item.uid && S.cues.find((b) => b.uid === item.uid);
    if (c) select(c.id, { seek: false, reveal: false, toTop: false });
    const spans = [item.ours, item.theirs, item.block].filter((b) => b && Number.isFinite(b.start));
    if (spans.length) {
      S.playUntil = null; seek(Math.min(...spans.map((b) => b.start)), false);
      revealRange(Math.min(...spans.map((b) => b.start)), Math.max(...spans.map((b) => b.end)));
    }
    tlDirty = true;
  },
});
requestAnimationFrame(tick);

// ---------------------------------------------------------------- diagnostics

// How long each jump takes to show its picture, and the page's long tasks, for Diagnostics.
const jumpTimes = [], longTasks = [];
let jumpFrom = null;
video.addEventListener('seeking', () => { jumpFrom ??= performance.now(); });
video.addEventListener('seeked', () => {
  if (jumpFrom == null) return;
  jumpTimes.push(performance.now() - jumpFrom);
  if (jumpTimes.length > 20) jumpTimes.shift();
  jumpFrom = null;
});
video.addEventListener('emptied', () => { jumpFrom = null; jumpTimes.length = 0; });
// Whether the picture really changes. Asks for one frame at a time, not every frame.
const picture = pictureWatch();
let frameWanted = false;
const wantFrame = () => {
  if (frameWanted || !video.requestVideoFrameCallback) return;
  frameWanted = true;
  video.requestVideoFrameCallback((_, m) => {
    frameWanted = false;
    picture.frame(m.mediaTime, performance.now());
    if (picture.jumping) wantFrame();
  });
};
video.addEventListener('seeking', () => { picture.jump(video.currentTime, performance.now()); wantFrame(); });
video.addEventListener('timeupdate', () => {
  if (video.paused || video.seeking || document.hidden || !video.videoWidth) return picture.rest();
  picture.playing(video.currentTime);
  wantFrame();
});
video.addEventListener('pause', () => picture.rest());
video.addEventListener('emptied', () => picture.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) picture.away(); });
try {
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      longTasks.push([e.startTime, e.duration]);
      // Long enough to feel stuck: in the log too, to set beside what was being done.
      if (e.duration >= 500) diagLog.add('warning', `The page was busy for ${(e.duration / 1000).toFixed(1)} s`);
    }
    if (longTasks.length > 500) longTasks.splice(0, longTasks.length - 500);
  }).observe({ type: 'longtask' });
} catch { /* only Chromium reports long tasks */ }

// The browser with its version, for a problem report.
function browserVersion() {
  const ua = navigator.userAgentData;
  if (ua?.brands?.length) {
    const b = ua.brands.filter((x) => !/not.?a.?brand/i.test(x.brand));
    const pick = b.find((x) => x.brand !== 'Chromium') || b[0];
    if (pick) return `${pick.brand} ${pick.version}`;
  }
  const s = navigator.userAgent, m = /(Edg|Firefox|Chrome)\/(\d+)/.exec(s) || /Version\/(\d+).*(Safari)/.exec(s);
  if (!m) return s;
  return m[2] === 'Safari' ? `Safari ${m[1]}` : `${m[1] === 'Edg' ? 'Edge' : m[1]} ${m[2]}`;
}
// The project's outline for Diagnostics: counts and kinds, never names or text.
function projectOutline() {
  const withText = S.cues.filter((c) => spoken(c.text));
  let voices = null;
  if (ttsHere()) {
    voices = {};
    for (const c of withText) { const k = voiceKind(c.voice || reviewSettings().ttsVoice); voices[k] = (voices[k] || 0) + 1; }
  }
  const role = myShare?.role;
  return {
    blocks: S.cues.length, withText: withText.length, lastAt: S.cues.length ? Math.max(...S.cues.map((c) => c.end)) : 0,
    comments: S.comments.length + S.cues.reduce((n, c) => n + (c.comments?.length || 0), 0), bookmarks: S.bookmarks.length,
    voices,
    kokoro: HOSTED ? kokoroReport() : null,
    stt: (stt.source === 'online' ? `OpenRouter for marked blocks${canFill() ? '' : ', no key'}; ` : '') + (stt.engine === 'web' ? `Whisper in the browser${stt.ready ? '' : ', not ready'}`
      : stt.engine === 'server' ? `Whisper in Docker${stt.model ? `, ${stt.model}` : ''}${stt.ready ? '' : ', not ready'}` : 'not set up'),
    drive: !canDrive() ? 'not available here' : !driveOn() ? 'not connected' : inDrive() ? 'connected, this project is in Drive' : 'connected',
    sharing: !shared ? 'off' : `live link, ${{ owner: 'owner', edit: 'editor', review: 'reviewer', comment: 'comments only' }[role] || 'starting'}`,
  };
}
// The sound output's rate, from a context that's never started, so nothing plays.
function soundOut() {
  let ctx = null;
  try { ctx = new AudioContext(); return { rate: ctx.sampleRate, base: ctx.baseLatency || 0 }; }
  catch { return null; }
  finally { ctx?.close().catch(() => {}); }
}
async function diagnosticsInfo() {
  const f = S.videoFile, now = performance.now(), minutes = 5;
  // The video's own length: duration() also covers blocks that run past its end.
  const length = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const recent = longTasks.filter(([at]) => now - at < minutes * 60e3);
  // Asked while the rest is gathered: the slowest takes up to 2 s.
  const services = HOSTED ? Promise.resolve(null) : checkServices();
  let storage = null, decode = null, updates = null;
  try { updates = await updateState(); } catch { /* not available */ }
  try { const e = await navigator.storage?.estimate(); if (e) storage = { used: e.usage, quota: e.quota }; } catch { /* not available */ }
  if (f && S.hasVideo && TESTS[S.videoCodec] && navigator.mediaCapabilities) {
    try {
      decode = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: {
        contentType: TESTS[S.videoCodec], width: video.videoWidth || 1920, height: video.videoHeight || 1080,
        bitrate: Math.round((f.size * 8) / (length || 1)), framerate: S.fps || 24,
      } });
    } catch { /* the browser couldn't say */ }
  }
  const q = video.getVideoPlaybackQuality?.();
  return {
    now: Date.now(),
    names: [...seenNames, ...openNames()],
    app: { version: VERSION, branch: BRANCH || undefined, web: HOSTED, installed: matchMedia('(display-mode: standalone)').matches, mode: MODE_NAMES[S.mode] || S.mode, open: now },
    browser: { name: browserVersion(), platform: navigator.userAgentData?.platform || navigator.platform, cores: navigator.hardwareConcurrency,
      memory: navigator.deviceMemory, screen: `${screen.width}×${screen.height}`, dpr: devicePixelRatio || 1 },
    storage,
    updates,
    project: projectOutline(),
    memory: performance.memory?.jsHeapSizeLimit ? { used: performance.memory.usedJSHeapSize, limit: performance.memory.jsHeapSizeLimit } : null,
    job: jobBox.hidden ? null : jobText.textContent,
    services: await services,
    audio: { out: soundOut(), ...(recorder?.audio || {}) },
    video: f && S.hasVideo ? {
      name: f.name, bytes: f.size, duration: length, width: video.videoWidth, height: video.videoHeight,
      codec: S.videoCodec, fps: S.fps, decode, audio: S.tracks.map((t) => t.codec).filter(Boolean), separate: !!alt,
      frames: q ? { total: q.totalVideoFrames, dropped: q.droppedVideoFrames } : null,
    } : null,
    waveform: S.waveStatus ? { building: S.waveStatus.replace(/^.*?(\d+%)$/, '$1') } : waveBuild?.t0 ? { building: 'starting' } : waveBuild,
    jumps: jumpTimes,
    picture: video.requestVideoFrameCallback ? picture.info(performance.now()) : null,
    longTasks: 'PerformanceObserver' in window && PerformanceObserver.supportedEntryTypes?.includes('longtask') ? { count: recent.length, longest: Math.max(0, ...recent.map(([, d]) => d)), minutes } : null,
    log: diagLog.entries,
  };
}

exposeReport(diagnosticsInfo);

const diagDlg = $('diagDlg');
let diagData = null;
function showDiagnostics() {
  $('diagText').textContent = diagReport(diagData, { names: $('diagNames').getAttribute('aria-pressed') === 'true' });
}
// Its section shows straight away, and fills in once the details are gathered.
let diagAsked = 0;
async function openDiagnostics() {
  const ask = ++diagAsked;
  if (!diagData) $('diagText').textContent = 'Gathering the details…';
  diagDlg.showModal();
  const data = await diagnosticsInfo();
  if (ask !== diagAsked) return;
  diagData = data;
  showDiagnostics();
}
$('diagNames').addEventListener('click', (e) => {
  e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true'));
  showDiagnostics();
});
// Copying says how it went on the button, not in a toast: a toast is hidden behind the
// dialog, and copying again would add to the log each time. If the browser won't copy, the
// text is selected, ready to copy with Ctrl/Cmd+C.
let diagCopied = 0, diagSaved = 0;
$('diagCopy').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  let ok = true;
  try { await navigator.clipboard.writeText($('diagText').textContent); } catch { ok = false; }
  if (!ok) getSelection().selectAllChildren($('diagText'));
  btn.textContent = ok ? 'Copied' : 'Couldn’t copy';
  announce(ok ? 'Copied the diagnostics' : `Couldn’t copy. The text is selected: copy it with ${IS_MAC ? '⌘C' : 'Ctrl+C'}, or save it as a file`, IS_MAC);
  clearTimeout(diagCopied);
  diagCopied = setTimeout(() => { btn.textContent = 'Copy'; }, ok ? 2000 : 4000);
});
$('diagSave').addEventListener('click', () => {
  const d = new Date(), name = `scribecue-diagnostics-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`;
  const url = URL.createObjectURL(new Blob([$('diagText').textContent], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  // On the button, as for Copy: a toast would be hidden behind Settings.
  const btn = $('diagSave');
  btn.textContent = 'Saved';
  announce(`Saved ${name} to your downloads`);
  clearTimeout(diagSaved);
  diagSaved = setTimeout(() => { btn.textContent = 'Save as file'; }, 2000);
});
$('diagClose').addEventListener('click', () => diagDlg.close());
