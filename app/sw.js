// Offline support for the web version of Scribecue. It keeps a copy of the app's own
// files, so once it's been opened it works without a connection. Piper voices people
// download are kept apart, in the "piper-voices" cache, Kokoro in "kokoro-model" and Whisper in "whisper-model", so new versions don't clear them. Video, audio and
// scripts never pass through here: they're opened straight from disk.
// The cache is named after the version, so a new release brings a new copy, and the app
// asks to reload when it's ready. Keep VERSION in step with app/js/update.js.
const VERSION = '0.161.6';
const CACHE = `scribecue-${VERSION}`;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'changelog.json', 'css/style.css',
  'js/newproject.js', 'js/qc.js', 'js/qcspeech.js', 'js/qcdrawer.js', 'js/qcplayer.js', 'js/extended.js', 'js/qc-worker.js', 'js/comments.js', 'js/commentsdrawer.js', 'js/bookmarks.js', 'js/bookmarksdrawer.js', 'js/profile.js', 'js/edits.js', 'js/ai.js', 'js/aiscript.js', 'js/aireview.js', 'js/aichat.js', 'js/characters.js', 'js/charpick.js', 'js/heardlane.js', 'js/aidrawer.js', 'js/a11y.js', 'js/appearance.js', 'js/dawmarkers.js', 'js/setsearch.js', 'js/split.js', 'js/tlsize.js', 'js/winsize.js', 'js/app.js', 'js/browser.js', 'js/nav.js', 'js/tour.js', 'js/keymap.js', 'js/keys.js', 'js/settings.js', 'js/whatsnew.js', 'js/config.js', 'js/formats.js', 'js/polly.js', 'js/piper-engine.js', 'js/piper-worker.js', 'js/piper-more.js', 'js/kokoro-engine.js', 'js/kokoro-worker.js',
  'js/qcnotes.js', 'js/qczip.js', 'js/reviewplan.js', 'js/review-worker.js', 'js/qcsheet.js', 'js/qcreviewdrawer.js', 'js/qcpending.js', 'js/qcreview.js', 'js/collaboration.js', 'js/collaboration-worker.js', 'js/project.js', 'js/recording.js', 'js/bwf.js', 'js/record.js', 'js/levelmeter.js', 'js/takestore.js', 'js/session.js', 'js/recents.js', 'js/stats.js', 'js/pickers.js', 'js/diagnostics.js', 'js/zip.js', 'js/xlsx.js', 'js/rec-worklet.js', 'js/old.js', 'js/tmdb.js', 'js/opensubtitles.js', 'js/osdialog.js', 'js/findreplace.js', 'js/bulk.js', 'js/nogo.js', 'js/mergetext.js', 'js/addscript.js', 'js/guide.js', 'js/offline.js', 'js/settingsfile.js', 'js/drivesync.js', 'js/driveprojects.js', 'js/driveshares.js', 'js/googledrive.js', 'js/syncstart.js', 'js/googlecallback.js', 'google.html', 'privacy.html', 'js/autosave.js', 'js/reminder.js', 'js/dockertip.js', 'js/wavestore.js', 'js/spelling.js', 'js/proofing.js', 'js/proofing-worker.js', 'js/proofdialog.js', 'js/stt.js', 'js/tts.js', 'js/saywords.js', 'js/whisper-worker.js',
  'js/update.js', 'js/welcome.js', 'js/wave-worker.js', 'js/dialogue.js', 'js/mp3.js', 'js/mp3-worker.js', 'js/mix-worker.js', 'js/narrationscan.js', 'js/narration-worker.js', 'js/takeimport.js', 'js/takewords.js', 'js/wordscheck.js', 'js/cutmatch.js', 'js/takeimport-worker.js', 'js/audio.js', 'js/track-worker.js', 'js/ffcmd.js', 'js/ffhelp.js', 'js/muxplan.js', 'js/mux-worker.js', 'vendor/mediabunny.js', 'vendor/mediabunny-aac.js', 'js/codecs.js', 'vendor/lame.min.js', 'vendor/yjs.js', 'js/shared.js', 'js/sharing.js', 'js/sharekeys.js', 'js/relayclient.js', 'js/sharedialog.js', 'js/sharedvideo.js', 'js/sharedvideo-worker.js', 'js/projectvideo.js', 'js/recdrive.js', 'js/drivetakes.js', 'js/takesync.js', 'js/tooltip.js', 'js/floatvideo.js', 'vendor/ac3.js', 'vendor/nspell.js',
  'vendor/dictionaries/en-us.aff', 'vendor/dictionaries/en-us.dic', 'vendor/dictionaries/en-gb.aff', 'vendor/dictionaries/en-gb.dic', 'vendor/dictionaries/en-ca.aff', 'vendor/dictionaries/en-ca.dic',
  'icons/icon-192.png', 'icons/icon-512.png',
];

// The guides and their screenshots, copied next to the app when it's built (see
// .github/workflows/pages.yml). Kept too if they're there, but the app works without them.
const GUIDES = [
  'guides/README.md',
  'guides/FEATURES.md',
  'guides/GETTING-STARTED.md',
  'guides/WRITING.md',
  'guides/VOICES.md',
  'guides/SHORTCUTS.md',
  'guides/TRANSCRIBING.md',
  'guides/RECORDING.md',
  'guides/MIXING.md',
  'guides/QC.md',
  'guides/AI.md',
  'guides/SHARING.md',
  'guides/GOOGLE-VOICES.md',
  'guides/POLLY-VOICES.md',
  'guides/INSTALL.md',
  'guides/TROUBLESHOOTING.md',
  'guides/docs/screenshots/ai-help.png',
  'guides/docs/screenshots/comments.png', 'guides/docs/screenshots/bookmarks.png',
  'guides/docs/screenshots/qc-playback.png',
  'guides/docs/screenshots/qc-editing.png',
  'guides/docs/screenshots/qc-notes.png',
  'guides/docs/screenshots/qc-package.png',
  'guides/docs/screenshots/recording.png',
  'guides/docs/screenshots/recording-menu.png',
  'guides/docs/screenshots/recording-export.png',
  'guides/docs/screenshots/recording-pickups.png',
  'guides/docs/screenshots/recording-floating.png',
  'guides/docs/screenshots/floating-video.png',
  'guides/docs/screenshots/pickup-mark.png',
  'guides/docs/screenshots/check-pickups.png',
  'guides/docs/screenshots/check-mismatch.png',
  'guides/docs/screenshots/hold-to-mark.png',
  'guides/docs/screenshots/import-timings.png',
  'guides/docs/screenshots/main.png',
  'guides/docs/screenshots/qc-compare.png',
  'guides/docs/screenshots/qc-accept.png',
  'guides/docs/screenshots/qc-authoring.png',
  'guides/docs/screenshots/qc-google-rewrite.png',
  'guides/docs/screenshots/piper-tip.png',
  'guides/docs/screenshots/settings.png',
  'guides/docs/screenshots/shortcuts.png',
  'guides/docs/screenshots/sounds-like.png',
  'guides/docs/screenshots/text-to-speech.png',
  'guides/docs/screenshots/ai-settings.png',
  'guides/docs/screenshots/diagnostics.png',
  'guides/docs/screenshots/dialogue-lane.png',
  'guides/docs/screenshots/editor.png',
  'guides/docs/screenshots/export.png',
  'guides/docs/screenshots/online-voices.png',
  'guides/docs/screenshots/settings-search.png',
  'guides/docs/screenshots/setup.png',
  'guides/docs/screenshots/share.png',
  'guides/docs/screenshots/spelling-check.png',
  'guides/docs/voices/lessac.mp3',
  'guides/docs/voices/ryan.mp3',
  'guides/docs/voices/alba.mp3',
  'guides/docs/voices/bryce.mp3',
  'guides/docs/voices/cori.mp3',
  'guides/docs/voices/joe.mp3',
  'guides/docs/voices/john.mp3',
  'guides/docs/voices/kristin.mp3',
  'guides/docs/voices/ljspeech.mp3',
  'guides/docs/voices/norman.mp3',
  'guides/docs/voices/alan.mp3',
  'guides/docs/voices/kokoro-heart.mp3',
  'guides/docs/voices/kokoro-liam.mp3',
  'guides/docs/voices/kokoro-alice.mp3',
  'guides/docs/voices/kokoro-lewis.mp3',
];

// Straight from the site, never the browser's own cache: GitHub Pages lets browsers keep
// files for 10 minutes, so a release soon after a visit would otherwise keep the old
// version's files under the new version's name, until the next release.
const fresh = (f) => new Request(f, { cache: 'reload' });
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(FILES.map(fresh));
    await Promise.allSettled(GUIDES.map((f) => c.add(fresh(f))));
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('scribecue-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// The page asks for this when you choose to reload into a new version.
self.addEventListener('message', (e) => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/tts/') || url.pathname.includes('/stt/') ||
    url.pathname.includes('/ffmpeg/')) return; // the containers' answers, and big files to and from ffmpeg
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    // A page that isn't kept, such as one added since, comes from the network. Only
    // offline does it fall back to the app, so a link never opens Scribecue in its place.
    if (e.request.mode !== 'navigate') return fetch(e.request);
    try { return await fetch(e.request); } catch (err) { return (await caches.match('index.html')) || Promise.reject(err); }
  })());
});
