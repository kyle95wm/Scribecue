// Checks that Scribecue fits a short window, about 900 × 500 px, in headless Chrome. Every
// dialog, drawer, menu, tour card and tooltip must stay inside the window, scroll downwards
// rather than sideways, and leave the page where it was. At 900 × 500 and 1100 × 500 the
// video must keep some room, and at 720 × 600 nothing may be cut off. It also presses real
// keys in every dialog, which must not reach the script behind.
// See "Short windows" in AGENTS.md.
// Usage: node scripts/fit-check.mjs   (CHROME=/path/to/chrome to choose the browser)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { findChrome, startChrome } from './chrome.mjs';

const APP = new URL('../app/', import.meta.url).pathname;
const chrome = findChrome();
if (!chrome) { console.error('No Chrome or Chromium found. Set CHROME to its path.'); process.exit(1); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join(APP, normalize(path).replace(/^(\.\.[/\\])+/, '')));
    res.setHeader('content-type', TYPES[extname(path)] || 'application/octet-stream');
    res.end(body);
  } catch { res.statusCode = 404; res.end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.on('listening', r));
const site = `http://127.0.0.1:${server.address().port}/`;

// What doesn't fit, as a list of messages. Runs in the page.
const AUDIT = `(() => {
  const W = innerWidth, H = innerHeight, out = [];
  const sideways = (root) => [...root.querySelectorAll('*')].find((e) => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX));
  const outside = (r) => r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1;
  const page = () => document.scrollingElement.scrollTop || document.scrollingElement.scrollLeft;
  const name = (e) => '#' + (e.id || e.className);
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  for (const d of document.querySelectorAll('dialog')) {
    try { d.showModal(); } catch { continue; }
    if (outside(d.getBoundingClientRect())) out.push(name(d) + ' runs off the window');
    const s = sideways(d);
    if (s) out.push(name(d) + ' scrolls sideways in ' + name(s));
    d.close();
  }
  // Import takes, with all it can show: every place to begin, a warning and a long list.
  {
    const d = document.getElementById('wavInDlg'), $ = (id) => document.getElementById(id);
    for (const id of ['wavInFound', 'wavInWarn', 'wavInLook', 'wavInGo']) $(id).hidden = false;
    $('wavInWhat').textContent = 'A long name for a session bounce, version 2.wav has takes for 42 of 180 blocks. 12 others are here already. 3 blocks already have a take in the export, which stay there.';
    $('wavInFrom').innerHTML = ['At its timestamp', 'With the video', 'Where it fits the blocks', 'At the playhead'].map((t) => '<button>' + t + '</button>').join('');
    $('wavInWarn').textContent = 'The lines drift 4.2 s later by the end. The DAW may be set to another frame rate. Fix it there and export again.';
    $('wavInList').innerHTML = '<li><span class="what"><strong>Block 100</strong><span class="dim small">Ends 0.50 s past its slot. Peaks at −1.9 dBFS, which is too loud: the export stops until it’s fixed</span></span><button>Play</button></li>'.repeat(60);
    d.showModal();
    if (outside(d.getBoundingClientRect())) out.push('Import takes runs off the window when full');
    if (sideways(d)) out.push('Import takes scrolls sideways when full');
    $('wavInCancel').focus();
    if (outside($('wavInCancel').getBoundingClientRect())) out.push('Cancel is out of reach in Import takes');
    d.close();
  }
  // The QC package for someone without Scribecue, with every choice, a long note and a command.
  {
    const d = document.getElementById('qcExportDlg'), $ = (id) => document.getElementById(id);
    const was = ['qcPackagePart', 'qcNotesPart', 'qcVideoOpts', 'qcVideoRes', 'qcExportCost', 'qcNotesCmds', 'qcExportProgress', 'qcExportStop'].map((id) => [$(id), $(id).hidden]);
    for (const [el] of was) el.hidden = el.id === 'qcPackagePart';
    for (const b of $('qcVideoHeight').children) b.hidden = false;
    $('qcVideoNote').textContent = 'It stops for extended blocks. The times in the spreadsheet match it. ffmpeg in Docker needs updating to make it: run docker compose up -d --build. Until then, you get what it needs and a command for ffmpeg of your own.';
    $('qcExportStart').textContent = 'Make spreadsheet and video';
    $('qcNotesCmd').textContent = 'ffmpeg -i "A_Long_Name_For_A_Programme_S01E04_LOCKED_CUT_v12_textless_2398_ProRes_proxy.mov" '.repeat(8);
    d.showModal();
    if (outside(d.getBoundingClientRect())) out.push('The QC package for Excel runs off the window when full');
    if (sideways(d) || d.scrollWidth > d.clientWidth + 2) out.push('The QC package for Excel scrolls sideways when full');
    $('qcExportClose').focus();
    if (outside($('qcExportClose').getBoundingClientRect())) out.push('Close is out of reach in the QC package for Excel');
    d.close();
    for (const [el, h] of was) el.hidden = h;
  }
  // The full mix, part-way through, with every note and both commands.
  {
    const d = document.getElementById('mixDlg'), $ = (id) => document.getElementById(id);
    const was = [...d.querySelectorAll('[hidden]')];
    for (const el of was) el.hidden = false;
    $('ttsMixStatus').textContent = 'Saved A_Long_Name_For_A_Programme_S01E04_LOCKED_CUT_v12_textless_2398 - full mix.wav. Loudness: −23.0 LUFS, from −18.2 LUFS.';
    $('ttsCmdAdd').textContent = $('ttsCmdReplace').textContent = 'ffmpeg -i "A_Long_Name_For_A_Programme_S01E04_LOCKED_CUT_v12_textless_2398_ProRes_proxy.mov" '.repeat(4);
    d.showModal();
    if (outside(d.getBoundingClientRect())) out.push('Full mix runs off the window when full');
    if (sideways(d) || d.scrollWidth > d.clientWidth + 2) out.push('Full mix scrolls sideways when full');
    $('mixClose').focus();
    if (outside($('mixClose').getBoundingClientRect())) out.push('Close is out of reach in Full mix');
    d.close();
    for (const el of was) el.hidden = true;
    $('ttsMixStatus').textContent = '';
  }
  // A returned spreadsheet with a lot to check.
  {
    const d = document.getElementById('sheetDlg'), $ = (id) => document.getElementById(id);
    for (const id of ['sheetList', 'sheetNote']) $(id).hidden = false;
    $('sheetWhat').textContent = 'A_Long_Name_For_A_Programme_S01E04_LOCKED_CUT_v12_textless_2398 QC notes.xlsx has 120 block changes to choose from in Pending review, and 240 comments to add. To check:';
    $('sheetNote').textContent = 'Each row to check is kept as a comment. 12 already in your project.';
    $('sheetList').innerHTML = '<li><span class="what"><strong>Row 1042</strong><span class="dim small">A block to add, but its time isn’t clear (about a minute after the car). “She crosses the hall and looks up at the clock.”</span></span></li>'.repeat(60);
    d.showModal();
    if (outside(d.getBoundingClientRect())) out.push('Notes from a spreadsheet runs off the window when full');
    if (sideways(d) || d.scrollWidth > d.clientWidth + 2) out.push('Notes from a spreadsheet scrolls sideways when full');
    $('sheetCancel').focus();
    if (outside($('sheetCancel').getBoundingClientRect())) out.push('Cancel is out of reach in Notes from a spreadsheet');
    d.close();
    $('sheetList').replaceChildren();
  }
  // Sounds like, with many long words, each with its Every project button.
  {
    const d = document.getElementById('sayDlg'), box = document.getElementById('sayRows');
    box.innerHTML = '<input value="A long double-barrelled name"><span class="arrow">→</span><input value="how it is said"><button class="every" aria-pressed="true">Every project</button><button>×</button>'.repeat(14);
    d.showModal();
    if (outside(d.getBoundingClientRect())) out.push('Sounds like runs off the window when full');
    if (sideways(d) || d.scrollWidth > d.clientWidth + 2) out.push('Sounds like scrolls sideways when full');
    document.getElementById('sayDone').focus();
    if (outside(document.getElementById('sayDone').getBoundingClientRect())) out.push('Done is out of reach in Sounds like');
    d.close();
    box.textContent = '';
  }
  // Check the words, with a long list and every button.
  {
    const d = document.getElementById('wordsDlg'), $ = (id) => document.getElementById(id);
    $('wordsList').hidden = $('wordsNext').hidden = false;
    $('wordsWhat').textContent = 'Whisper has heard 120 of 180 takes. 60 takes to look at:';
    $('wordsNext').textContent = 'Export anyway';
    $('wordsNote').textContent = 'Whisper can mishear, so play a take before you record it again.';
    $('wordsList').innerHTML = '<li><span class="what"><strong>Block 100, alt, take 12</strong><span class="dim small">It sounds like another line. Whisper heard “Meanwhile, two police cars race across town towards the bridge, their lights flashing.”</span></span><button>Play</button><button>Go to</button><button>It’s fine</button></li>'.repeat(60);
    d.showModal();
    if (outside(d.getBoundingClientRect())) out.push('Check the words runs off the window when full');
    if (sideways(d)) out.push('Check the words scrolls sideways when full');
    $('wordsCancel').focus();
    if (outside($('wordsCancel').getBoundingClientRect())) out.push('Cancel is out of reach in Check the words');
    d.close();
  }
  // Fit to a new cut, with long names and a long list.
  {
    const d = document.getElementById('cutDlg'), $ = (id) => document.getElementById(id);
    for (const id of ['cutWhat', 'cutList', 'cutNote']) $(id).hidden = false;
    $('cutOldName').textContent = $('cutNewName').textContent = 'A_Long_Name_For_A_Programme_S01E04_LOCKED_CUT_v12_textless_2398_ProRes_proxy.mov';
    $('cutWhat').textContent = '1200 of 1500 blocks will move, and 120 stay where they are. To look at after:';
    $('cutNote').textContent = 'Each gets a bookmark. The words of any block taken out are in its bookmark’s notes. Only sound is compared, so a change to the picture alone doesn’t show here.';
    $('cutList').innerHTML = '<li><span class="what"><strong>New scene at 01:00:04:21</strong><span class="dim small">12.0 s that isn’t in the old version</span></span></li>'.repeat(60);
    d.showModal();
    if (outside(d.getBoundingClientRect())) out.push('Fit to a new cut runs off the window when full');
    if (sideways(d)) out.push('Fit to a new cut scrolls sideways when full');
    $('cutCancel').focus();
    if (outside($('cutCancel').getBoundingClientRect())) out.push('Cancel is out of reach in Fit to a new cut');
    d.close();
  }
  // The File menu, opened as a person would, then down to its last item with the keys.
  const btn = document.getElementById('fileBtn'), menu = document.getElementById('fileMenu');
  for (const el of menu.querySelectorAll('[hidden]')) el.hidden = false; // the optional items too
  btn.click();
  if (menu.hidden) out.push('the File menu did not open');
  else {
    if (outside(menu.getBoundingClientRect())) out.push('the File menu runs off the window');
    if (sideways(menu)) out.push('the File menu scrolls sideways');
    const items = [...menu.querySelectorAll('[role="menuitem"]')].filter((b) => b.offsetParent);
    items.at(-1).focus();
    if (page()) out.push('reaching the last File item moved the page');
    if (outside(items.at(-1).getBoundingClientRect())) out.push('the last File item is out of reach');
  }
  if (document.scrollingElement.scrollWidth > W + 1) out.push('the page is wider than the window');
  return out;
})()`;

// The rest of what opens over the page: the drawers, each section of Settings, the tour's
// cards, the right-click menus and the tallest tooltip. Runs in the page.
const AUDIT_MORE = `(async () => {
  const W = innerWidth, H = innerHeight, out = [];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const sideways = (root) => [...root.querySelectorAll('*')].find((e) => e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX));
  const outside = (r) => r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1;
  const page = () => document.scrollingElement.scrollTop || document.scrollingElement.scrollLeft;
  const focusable = (root) => [...root.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')].filter((e) => !e.disabled && e.getClientRects().length);
  // Its last control can be reached: focused, it scrolls into sight inside the window.
  const reach = (root, what) => {
    const last = focusable(root).at(-1);
    if (!last) return;
    last.focus();
    if (page()) out.push('reaching the last control in ' + what + ' moved the page');
    const r = last.getBoundingClientRect(), box = root.getBoundingClientRect();
    if (outside(r) || r.bottom > box.bottom + 1 || r.top < box.top - 1) out.push('the last control in ' + what + ' is out of reach (' + (last.id || last.textContent.trim().slice(0, 20)) + ' at ' + Math.round(r.top) + '–' + Math.round(r.bottom) + ' px)');
    last.blur();
  };
  // Something cut off at its right edge, with no way to scroll to it.
  const cut = (root) => {
    const edge = root.getBoundingClientRect().right + 1;
    return [...root.querySelectorAll('*')].find((e) => {
      if (!e.getClientRects().length || e.getBoundingClientRect().right <= edge) return false;
      for (let a = e.parentElement; a && a !== root; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX)) return false;
      return true;
    });
  };
  const check = (el, what) => {
    if (outside(el.getBoundingClientRect())) out.push(what + ' runs off the window');
    if (sideways(el)) out.push(what + ' scrolls sideways');
    const c = cut(el);
    if (c) out.push(what + ' cuts off ' + (c.id ? '#' + c.id : c.tagName.toLowerCase() + '.' + c.className) + ' at its right');
    reach(el, what);
  };
  for (const d of document.querySelectorAll('dialog[open]')) d.close();

  // The recording file's window with every optional row, as for a project sent through
  // Google Drive before, and its longest note.
  {
    const d = document.getElementById('recFileDlg');
    d.showModal();
    for (const el of d.querySelectorAll('[hidden]')) el.hidden = false;
    document.getElementById('recFileVersion').textContent = 'Version 12. It asks for 40 pickups: blocks ' + Array.from({ length: 40 }, (_, i) => i * 7 + 3).join(', ') + '. Takes of the other blocks carry over.';
    document.getElementById('recFileCmd').textContent = 'ffmpeg -i "A rather long film title, director’s cut, final mix v3.mov" -vf "scale=-2:min(720\\\\,trunc(ih/2)*2),format=yuv420p" -map 0:v:0 -map "0:a:0?" -c:v libx264 -preset veryfast -crf 26 -af asidedata=mode=delete:type=DOWNMIX_INFO -ac 2 -c:a aac -b:a 192k -movflags +faststart "A rather long film title, director’s cut, final mix v3 - narrator.mp4"';
    document.getElementById('recFileSmallNote').textContent = 'About 1.1 GB instead of 12.4 GB. ffmpeg in Docker makes it first, which can take a while for a long film.';
    document.getElementById('recFileDriveNote').textContent = 'Sends A rather long film title, director’s cut, final mix v3.mov (12.4 GB) in place of A rather long film title, director’s cut, final mix v2.mov. Narrators are asked to download it.';
    await wait(50);
    check(d, 'the recording file window, sent through Google Drive');
    d.close();
  }
  // The window for the project's video in Google Drive, with every optional row and long names.
  {
    const d = document.getElementById('driveVideoDlg');
    d.showModal();
    for (const el of d.querySelectorAll('[hidden]')) el.hidden = false;
    document.getElementById('driveVidNow').textContent = 'A rather long film title, director’s cut, final mix v2 - 720p.mp4, 1.1 GB, is in your Google Drive. It’s a smaller copy of A rather long film title, director’s cut, final mix v2.mov. The video open now is A rather long film title, director’s cut, final mix v3.mov, 12.4 GB.';
    document.getElementById('driveVidGo').textContent = 'Use this video instead';
    document.getElementById('driveVidSmallNote').textContent = 'About 1.1 GB instead of 12.4 GB. ffmpeg in Docker makes it first, which can take a while for a long film.';
    document.getElementById('driveVidCmd').textContent = document.getElementById('recFileCmd').textContent;
    await wait(50);
    check(d, 'the window for the video in Google Drive');
    d.close();
  }
  // The window for takes in Google Drive, with both buttons and its longest note.
  {
    const d = document.getElementById('takesDriveDlg');
    d.showModal();
    for (const el of d.querySelectorAll('[hidden]')) el.hidden = false;
    document.getElementById('takesDriveNow').textContent = 'Not every take is in your Google Drive: Scribecue isn’t allowed to keep projects in your Drive. Connect Google Drive again. They’re safe on this computer.';
    document.getElementById('takesDriveGo').textContent = 'Keep takes in Google Drive';
    await wait(50);
    check(d, 'the window for takes in Google Drive');
    d.close();
  }
  // Settings → Storage → Downloaded videos, with many long names.
  {
    const d = document.getElementById('videosDlg');
    document.getElementById('videosList').innerHTML = Array.from({ length: 12 }, (_, i) => '<li><span class="what"><strong>A rather long film title, director’s cut, episode ' + (i + 1) + ' - narrator.mp4</strong><span class="dim small">1240 MB. For a recording file, last opened 3 Dec 2026. Open now, so it can’t be deleted.</span></span><button aria-pressed="false">Choose</button></li>').join('');
    d.showModal();
    await wait(50);
    check(d, 'the window for deleting downloaded videos');
    d.close();
  }

  // AI help's Characters, with long names and both pictures, as the drawer draws them.
  {
    const pic = '<div class="charpic"><button class="charthumb" aria-label="Picture"><img alt=""></button><button class="charx" aria-label="Remove picture">×</button></div>';
    document.getElementById('aiChars').innerHTML = Array.from({ length: 6 }, (_, i) => '<li' + (i === 5 ? ' class="unsent"' : '') + '><div class="charpics">' + pic + (i % 2 ? pic : '<button class="charadd" aria-label="Add a picture">+</button>') +
      '</div><div class="charfields"><input type="text" aria-label="Name" value="Detective Inspector Margaret Featherstonehaugh-Smythe ' + i + '"><input type="text" aria-label="Who" value="the sister of the man who runs the hospital in Leeds, in the flashbacks"><button class="link">Remove</button></div></li>').join('');
    document.getElementById('aiCharStatus').textContent = '13 characters go with every request. Small models, such as Ollama’s, may mix people up: remove those not in this part.';
  }

  // Drawers, from the side bar. AI help's icon shows once a provider is chosen: here, Ollama.
  document.getElementById('aiProvider').value = 'ollama';
  document.getElementById('aiConnect').click();
  await wait(300);
  if (!document.getElementById('aiBtn').getClientRects().length) out.push('AI help’s icon did not show once connected');
  for (const b of document.querySelectorAll('#rail button[aria-controls]')) {
    if (!b.getClientRects().length) continue;
    for (const x of document.querySelectorAll('dialog[open]')) x.close(); // such as the update check's, which opens late
    const d = document.getElementById(b.getAttribute('aria-controls'));
    b.click();
    await wait(300);
    if (d.hidden) { out.push(d.getAttribute('aria-label') + ' did not open'); continue; }
    for (const el of d.querySelectorAll('[hidden]')) el.hidden = false; // every optional part
    await wait(50);
    check(d, 'the ' + d.getAttribute('aria-label') + ' drawer');
    const log = d.querySelector('.ailog');
    if (log && log.getBoundingClientRect().height < 60) out.push('the ' + d.getAttribute('aria-label') + ' drawer leaves ' + Math.round(log.getBoundingClientRect().height) + ' px for its messages');
    b.click();
    await wait(300);
  }

  // Settings, a section at a time. A long line in Diagnostics first, as an error with the
  // places it came from gives: the report wraps it, rather than scrolling sideways.
  console.warn('A long warning for the fit check ' + 'app.js:1234 < '.repeat(30));
  document.querySelector('[data-act="settings"]').click();
  await wait(100);
  const set = document.getElementById('settingsDlg');
  if (!set.open) out.push('Settings did not open');
  else {
    for (const tab of [...document.querySelectorAll('#setTabs [role="tab"]')].filter((t) => t.getClientRects().length)) {
      tab.click();
      await wait(50);
      for (let i = 0; i < 40 && /Gathering the details/.test(set.textContent); i++) await wait(50); // Diagnostics fills in
      check(set, 'Settings → ' + tab.textContent.trim());
    }
    // Every tab opens from every other, and a section found by search opens even when it
    // was the one showing. Some sections share a window, so it can seem open already.
    const tabs = [...document.querySelectorAll('#setTabs [role="tab"]')].filter((t) => t.getClientRects().length);
    const showing = (t) => t.getAttribute('aria-selected') === 'true' && !document.getElementById(t.getAttribute('aria-controls')).hidden;
    const search = document.getElementById('setSearch');
    for (const from of tabs) {
      for (const to of tabs) {
        from.click();
        to.click();
        if (!showing(to)) out.push('Settings → ' + to.textContent + ' does not open from ' + from.textContent);
        tabs.find((t) => t !== from && t !== to).click();
      }
      from.click();
      search.value = from.textContent;
      search.dispatchEvent(new Event('input'));
      const hit = [...document.querySelectorAll('.setresult')].find((b) => b.querySelector('.setwhere').textContent.replace(' ›', '') === from.textContent);
      if (!hit) { out.push('Settings search does not find ' + from.textContent); continue; }
      hit.click();
      await wait(20);
      if (!showing(from)) out.push('Settings → ' + from.textContent + ' does not open from a search made in it');
    }
    set.close();
  }

  // The tour and the loop cards.
  const tour = await import('./js/tour.js');
  for (const mode of ['write', 'transcribe', 'qc', 'record']) {
    tour.startTour(mode);
    for (let k = 0; k < 40 && !document.getElementById('tour').hidden; k++) {
      await wait(30);
      const card = document.querySelector('.tourcard');
      const name = mode + ' tour card ' + (k + 1);
      if (outside(card.getBoundingClientRect())) out.push('the ' + name + ' runs off the window');
      reach(card, 'the ' + name);
      document.getElementById('tourNext').click();
    }
    tour.endTour();
    tour.showLoop(mode);
    await wait(30);
    check(document.querySelector('.tourcard'), 'the ' + mode + ' loop card');
    tour.endTour();
  }

  // Right-click menus: they open above the click, so each must be shorter than the window.
  for (const m of document.querySelectorAll('.clipmenu')) {
    m.hidden = false;
    for (const el of m.querySelectorAll('[hidden]')) el.hidden = false;
    if (m.getBoundingClientRect().height > H - 16) out.push('#' + m.id + ' is taller than the window');
    m.hidden = true;
  }

  // Takes, in Record mode, with every item: opened from its button, all of it inside the window.
  {
    const was = document.body.className, btn = document.getElementById('takesBtn'), menu = document.getElementById('takesMenu');
    document.body.classList.remove('mode-write', 'mode-transcribe', 'mode-qc');
    document.body.classList.add('mode-record', 'rec-own');
    btn.hidden = false;
    for (const el of menu.querySelectorAll('[hidden]')) el.hidden = false;
    btn.click();
    await wait(50);
    if (menu.hidden || !menu.offsetHeight) out.push('the Takes menu did not open');
    else check(menu, 'the Takes menu');
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    if (!menu.hidden) out.push('a click elsewhere did not close the Takes menu');
    btn.hidden = true;
    document.body.className = was;
  }

  // The tallest tooltip still fits: the longest text, as wide as a tooltip gets.
  const tip = document.getElementById('tip');
  const longest = [...document.querySelectorAll('[data-tip]')].map((e) => e.getAttribute('data-tip')).sort((a, b) => b.length - a.length)[0];
  if (tip && longest) {
    tip.textContent = longest;
    try { tip.showPopover?.(); } catch { /* already open */ }
    if (tip.offsetHeight > H - 16) out.push('the longest tooltip is taller than the window (' + tip.offsetHeight + ' px)');
    else if (!tip.offsetHeight) out.push('the tooltip could not be measured');
    try { tip.hidePopover?.(); } catch { /* already closed */ }
    tip.textContent = '';
  }
  return out;
})()`;

let browser;
let failed = false;
const report = (ok, what) => { if (!ok) failed = true; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
try {
  browser = await startChrome(chrome);
  const ws = new WebSocket(browser.wsUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const js = async (expression) => {
    const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (m.result?.exceptionDetails) throw Error(m.result.exceptionDetails.exception?.description || 'script error');
    return m.result.result.value;
  };
  const open = async (width, height) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send('Page.navigate', { url: site }, sessionId);
    const ready = `location.href.startsWith(${JSON.stringify(site)}) && document.readyState === "complete" && !!document.getElementById('fileBtn')`;
    for (let i = 0; i < 150 && !(await js(ready).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 500)); // the first-run messages
  };

  await send('Page.enable', {}, sessionId);
  await open(900, 500);
  const problems = await js(AUDIT);
  report(!problems.length, `dialogs, full Import takes and Check the words windows and the File menu fit 900 × 500${problems.length ? ':\n       ' + problems.join('\n       ') : ''}`);
  await open(900, 500);
  const more = await js(AUDIT_MORE);
  report(!more.length, `drawers, Settings, the tour, menus and tooltips fit 900 × 500${more.length ? ':\n       ' + more.join('\n       ') : ''}`);

  // The spelling menu, opened on a word, then at the window's corners: all of it inside.
  await js(`localStorage.setItem('scribecue.v1', JSON.stringify({ cues: [{ start: 1, end: 3, text: 'She recieves a letter.' }], dirty: false })); localStorage.setItem('scribecue.mode', 'write'); true`);
  await open(900, 500);
  const spell = await js(`(async () => {
    const out = [], menu = document.getElementById('spellMenu'), wait = async (test) => { for (let n = 0; n < 100 && !test(); n++) await new Promise((r) => setTimeout(r, 50)); return test(); };
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    const word = () => document.querySelector('#list .misspelled');
    if (!await wait(word)) return ['no word was underlined'];
    for (const [x, y] of [[100, 150], [898, 498], [2, 498], [898, 2]]) {
      word().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
      if (!await wait(() => !menu.hidden && menu.querySelectorAll('[role=menuitem]').length > 2)) { out.push('it did not open at ' + x + ', ' + y); continue; }
      const r = menu.getBoundingClientRect();
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push('it runs off the window at ' + x + ', ' + y);
      [...menu.querySelectorAll('[role=menuitem]')].at(-1).focus();
      if (document.scrollingElement.scrollTop || document.scrollingElement.scrollLeft) out.push('it moved the page');
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    }
    return out;
  })()`);
  report(!spell.length, `the spelling menu fits 900 × 500${spell.length ? ': ' + spell.join(', ') : ''}`);
  await js(`localStorage.clear(); true`);

  // A narrow, short window keeps the list beside the video, so the picture has room.
  await open(900, 500);
  const narrow = await js(`Math.round(document.querySelector('.stage').getBoundingClientRect().height)`);
  report(narrow >= 160, `the video keeps room at 900 × 500 (${narrow} px)`);

  // The narrowest window Scribecue fits: nothing cut off at the right of its part of the
  // window, such as an indicator under the side bar, and no sideways scrolling.
  await open(720, 600);
  const cutoff = await js(`(() => {
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    const parts = 'header, .right, .rail, .timeline, footer';
    const cut = [...document.querySelectorAll(parts.split(', ').map((p) => p + ' *').join(', '))].filter((e) => {
      if (e.children.length || !e.getClientRects().length || e.closest('[hidden], .aidrawer')) return false;
      const r = e.getBoundingClientRect(), part = e.closest(parts).getBoundingClientRect();
      return r.width && r.right > Math.min(part.right, innerWidth) + 1;
    }).map((e) => e.id ? '#' + e.id : (e.textContent.trim() || e.tagName.toLowerCase()).slice(0, 16));
    if (document.scrollingElement.scrollWidth > innerWidth + 1) cut.unshift('the page scrolls sideways');
    return [...new Set(cut)];
  })()`);
  report(!cutoff.length, `nothing is cut off at 720 × 600${cutoff.length ? ': ' + cutoff.join(', ') : ''}`);

  await open(1100, 500);
  const stage = await js(`Math.round(document.querySelector('.stage').getBoundingClientRect().height)`);
  report(stage >= 200, `the video keeps room at 1100 × 500 (${stage} px)`);

  // Last, as it changes modes. Real key presses in every dialog, in each mode: Enter and Space press the button that has
  // the focus, and the app's own keys don't reach the script behind.
  const key = async (key, code, keyCode, text, modifiers = 0) => {
    await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: keyCode, text, modifiers }, sessionId);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode, modifiers }, sessionId);
  };
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId);
  const leaks = [];
  let windows = 0;
  for (const mode of ['write', 'transcribe', 'qc', 'record']) {
    await js(`localStorage.setItem('scribecue.mode', '${mode === 'record' ? 'write' : mode}'); localStorage.setItem('scribecue.setupModes', '{"write":true,"transcribe":true,"qc":true,"record":true}'); localStorage.setItem('scribecue.welcome', '1'); true`);
    await open(900, 500);
    // Record mode needs a script, and is chosen from the switch.
    if (mode === 'record') {
      await js(`(async () => {
        const wait = (test) => new Promise((r) => { let n = 0; const t = setInterval(() => { if (test() || ++n > 60) { clearInterval(t); r(); } }, 50); });
        const shut = () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); };
        const files = new DataTransfer();
        files.items.add(new File(['1\\n00:00:01,000 --> 00:00:04,000\\nA door opens.\\n'], 'one.srt'));
        shut();
        window.dispatchEvent(new DragEvent('drop', { dataTransfer: files, bubbles: true, cancelable: true }));
        await wait(() => document.querySelector('#list .row'));
        shut();
        document.querySelector('#modeSw [data-mode="record"]').click();
        await wait(() => document.getElementById('ownRecDlg').open || document.body.classList.contains('mode-record'));
        if (document.getElementById('ownRecDlg').open) document.getElementById('ownRecGo').click();
        await wait(() => document.body.classList.contains('mode-record'));
        return 1;
      })()`);
    }
    if (!(await js(`document.body.classList.contains('mode-${mode}')`))) { leaks.push(`${mode} mode didn't open`); continue; }
    // Buttons note that they were pressed, and do nothing. Keys note whether the app took them.
    await js(`(() => {
      window.__pressed = 0; window.__took = [];
      addEventListener('click', (e) => { if (window.__testing) { e.stopImmediatePropagation(); e.preventDefault(); __pressed++; } }, true);
      addEventListener('keydown', (e) => { if (window.__testing) setTimeout(() => { if (e.defaultPrevented) __took.push(e.key); }); }, true);
      return 1;
    })()`);
    for (const dlg of await js(`[...document.querySelectorAll('dialog')].map((d) => d.id)`)) {
      const ready = await js(`(() => {
        window.__testing = false;
        for (const o of document.querySelectorAll('dialog[open]')) o.close();
        const d = document.getElementById('${dlg}');
        try { d.showModal(); } catch { return false; }
        const b = [...d.querySelectorAll('button')].filter((x) => x.getClientRects().length && !x.disabled).at(-1);
        b?.focus();
        __pressed = 0; __took = []; __testing = true;
        return !!b && document.activeElement === b;
      })()`);
      if (!ready) continue; // no button of its own: Settings holds it, or it fills in when used
      windows++;
      await key('Enter', 'Enter', 13, '\r');
      await key(' ', 'Space', 32, ' ');
      const pressed = await js('__pressed');
      await key('b', 'KeyB', 66, 'b');
      await key('z', 'KeyZ', 90, '', 2); // Ctrl+Z
      const took = await js(`new Promise((r) => setTimeout(() => r(__took.map((k) => k === ' ' ? 'Space' : k).join(', ')), 5))`);
      if (pressed !== 2 || took) leaks.push(`#${dlg} in ${mode} mode: ${pressed} of 2 presses${took ? `, and the app took ${took}` : ''}`);
    }
  }
  report(!leaks.length && windows > 100, `keys stay in open windows (${windows} tried over four modes)${leaks.length ? ':\n       ' + leaks.join('\n       ') : ''}`);
} catch (e) {
  failed = true;
  console.error(e.message);
} finally {
  await browser?.stop();
  server.close();
}
process.exit(failed ? 1 : 0);
