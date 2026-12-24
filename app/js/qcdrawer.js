import { POLLY_REGIONS, POLLY_REGION, pollyRegionLabel } from './polly.js';
import { keyName } from './qcspeech.js';
import { buildReview, openReview, hasReviewText, playbackReading, reviewSink, voiceReport, liveBlock, liveVoices, REVIEW_EXT } from './qc.js';
import { MORE_VOICES, MORE_NOTE } from './piper-more.js';
import { reviewVoices, reviewAudio, voiceLabel, chosenVoice, cloudOf, hasGoogleKey, hasPollyKey, isPersonalGoogleKey, isPersonalPollyKey, reviewPollyCreds, webPiper, downloadVoice, loadPiper, megabytes, missingVoiceAdvice } from './tts.js';
import { HOSTED } from './config.js';
import { HOW_TO, zipName, howTo, askZip, saveZip, removeHalfMade, outOfZip, DOWNLOAD_TIME } from './qczip.js';
import { initNotes, openNotes, startNotes, paintNotes, forNotes, notesRunning, packedVideo } from './qcnotes.js';
const $ = (id) => document.getElementById(id);
let h, controller = null;
export function refreshQc() {
  if (!h) return;
  if (!$('qcPlaybackDlg').open && !$('qcExportDlg').open) return;
  const p = h.project(), report = voiceReport(p.blocks, p.settings, reviewVoices()), shared = !!h.shared?.();
  for (const id of ['qcVoiceList', 'qcExportVoices']) {
    const list = $(id); list.replaceChildren();
    for (const v of report) {
      const row = document.createElement('li');
      row.textContent = `${v.id ? voiceLabel(v.id) : 'No voice chosen'} · blocks ${v.blocks.slice(0, 12).join(', ')}${v.blocks.length > 12 ? '…' : ''}: ${!v.available ? 'not available here' : shared && id === 'qcVoiceList' ? 'read here' : !v.exportable ? 'playback only; cannot package audio' : v.id.startsWith('piper:') ? 'read on the reviewer’s computer' : 'audio kept in the package'}`;
      list.append(row);
    }
  }
  const review = h.review(), spoken = p.blocks.filter((b) => hasReviewText(b, p.settings));
  const live = spoken.filter((b) => liveBlock(review, b, p.settings)).length, missing = review ? missingVoices() : [];
  const valid = spoken.filter((b) => playbackReading(review, b, p.settings) || liveBlock(review, b, p.settings)).length;
  $('qcPackageInfo').textContent = review ? `${valid} of ${spoken.length} blocks have matching saved readings. ${valid < spoken.length ? 'Changed Google and Amazon Polly blocks are read when you finish editing them. Other missing readings need a new package from the writer.' : live ? 'Piper blocks are read on this computer. Other audio is included.' : 'The included audio plays without installing these voices or adding a key.'}` : 'No original readings are included. Use the programme sound, ask for a QC package, or explicitly choose an approximate TTS preview.';
  for (const [id, source] of [['qcSourceVideo', 'video'], ['qcSourcePackage', 'package'], ['qcSourcePreview', 'preview']]) {
    $(id).setAttribute('aria-pressed', String(h.source() === source));
  }
  $('qcAttachReadings').hidden = !h.audioReference?.() || !!review;
  $('qcGetVoices').hidden = !missing.length;
  if (!review && h.audioReference?.()) $('qcPackageInfo').textContent = 'Original readings are not available in this browser. Locate the matching QC package to hear them again.';
  $('qcSourcePackage').disabled = !review;
  $('qcSourcePackage').textContent = review?.proposals.length ? 'Saved readings' : 'Original readings';
  const rereading = h.package() && review?.permissions.allowEdits ? [...new Set([...review.rereadVoices].map(keyName))] : [];
  $('qcKeyInfo').hidden = !rereading.length;
  $('qcKeyInfo').textContent = `${rereading.map((name) => keyNote(name, review)).join(' ')} Only changed wording or speed needs ${rereading.map((name) => (name === 'AWS' ? 'Amazon' : name)).join(' or ')}. Saved readings play offline. The saved package keeps the review key. The writer can delete it when the review is done.`;
  const select = $('qcPreviewVoice'), selected = select.value;
  select.replaceChildren(...reviewVoices().map((v) => new Option(v.name, v.id)));
  select.value = reviewVoices().some((v) => v.id === selected) ? selected : chosenVoice();
  $('qcSourcePreview').disabled = !select.options.length;
  // A shared project has no package: blocks are read here with its voices, and the
  // programme alone is the mix slider turned to the programme.
  for (const id of ['qcSourceRow', 'qcPreviewNote', 'qcPreviewVoiceRow', 'qcCompareReturned']) $(id).hidden = shared;
  if (shared) {
    for (const id of ['qcAttachReadings', 'qcGetVoices', 'qcKeyInfo']) $(id).hidden = true;
    $('qcPackageInfo').textContent = 'Blocks are read here with the project’s voices, as in Write. To hear the programme alone, move the mix slider under the video all the way to Video.';
  }
  $('qcPreviewNote').textContent = 'Approximate preview: missing voices use the voice selected below, and blocks read in it keep their timings. This is not the writer’s original reading. Online voices send text to their provider.';
  if (!controller) $('qcExportStart').disabled = !spoken.length || report.some((v) => !v.available || !v.exportable);
  $('qcExportCost').hidden = !report.some((v) => cloudOf(v.id));
  const googleAccess = $('qcExportAllowEdits').getAttribute('aria-pressed') === 'true' && report.some((v) => v.id.startsWith('google:'));
  $('qcGoogleAccess').hidden = !googleAccess;
  if (!googleAccess) { $('qcExportGoogle').setAttribute('aria-pressed', 'false'); $('qcGoogleKey').value = ''; }
  $('qcGoogleKeyRow').hidden = $('qcExportGoogle').getAttribute('aria-pressed') !== 'true';
  const pollyAccess = $('qcExportAllowEdits').getAttribute('aria-pressed') === 'true' && report.some((v) => v.id.startsWith('polly:'));
  $('qcPollyAccess').hidden = !pollyAccess;
  if (!pollyAccess) { $('qcExportPolly').setAttribute('aria-pressed', 'false'); clearPollyFields(); }
  $('qcPollyKeyRow').hidden = $('qcExportPolly').getAttribute('aria-pressed') !== 'true';
  paintNotes(report.some((v) => cloudOf(v.id)));
}
// What reads a package's changed blocks, for one kind of key.
function keyNote(name, review) {
  const aws = name === 'AWS', mine = aws ? hasPollyKey() : hasGoogleKey(), bundled = aws ? review.reviewAccess?.polly : review.reviewAccess?.googleKey;
  if (mine) return `Your ${name} key reads changed blocks when you finish editing them${bundled ? '. If it fails, the separate key in this package is used' : ''}.`;
  return bundled ? `The separate ${name} key in this package reads changed blocks when you finish editing them.` : `Add your ${name} key in Text to speech settings to read changed blocks.`;
}
function missingVoices() {
  const p = h.project(), here = new Set(reviewVoices().map((v) => v.id));
  return liveVoices(h.review(), p.blocks, p.settings).filter((id) => !here.has(id));
}
// Downloadable voices in the web version. Docker's Piper voices come with its setup.
const offered = (id) => webPiper.offered?.[id.slice(6)];
function showVoiceOffer() {
  const missing = missingVoices();
  if (!missing.length) { if ($('qcVoiceDlg').open) $('qcVoiceDlg').close(); return; }
  const get = HOSTED ? missing.filter(offered) : [];
  const size = get.reduce((sum, id) => sum + offered(id), webPiper.engineReady ? 0 : webPiper.engine);
  $('qcVoiceList2').replaceChildren(...missing.map((id) => {
    const row = document.createElement('li');
    row.textContent = `${voiceLabel(id)}${get.includes(id) ? '' : `: ${missingVoiceAdvice(id, { pollyKey: hasPollyKey(), hosted: HOSTED })}`}`;
    return row;
  }));
  $('qcVoiceGet').hidden = !get.length;
  $('qcVoiceGet').textContent = `Download ${megabytes(size)}`;
  const far = get.filter((id) => MORE_VOICES[id.slice(6)]);
  $('qcVoiceFrom').hidden = !far.length;
  $('qcVoiceFrom').textContent = far.length ? `${new Intl.ListFormat('en-GB').format(far.map(voiceLabel))} ${far.length > 1 ? MORE_NOTE.replace('comes', 'come').replace('voice', 'voices') : MORE_NOTE}.` : '';
  $('qcVoiceStatus').textContent = '';
  if (!$('qcVoiceDlg').open) $('qcVoiceDlg').showModal();
}
async function getVoices() {
  $('qcVoiceGet').disabled = true;
  const timer = setInterval(() => {
    const d = webPiper.downloading;
    $('qcVoiceStatus').textContent = d?.total ? `${megabytes(d.loaded)} of ${megabytes(d.total)}` : 'Starting…';
  }, 300);
  try { for (const id of missingVoices().filter(offered)) await downloadVoice(id.slice(6), { choose: false }); }
  finally { clearInterval(timer); $('qcVoiceGet').disabled = false; }
  showVoiceOffer(); refreshQc();
}
// Offered once a package has opened and anything showing first, such as setup, has closed.
export async function offerLiveVoices() {
  const review = h.review();
  await loadPiper();
  while (document.querySelector('dialog[open]')) await new Promise((r) => setTimeout(r, 500));
  if (h.review() === review) showVoiceOffer();
}
export function openQcPlayback() { if (!h.qc()) return; refreshQc(); $('qcPlaybackDlg').showModal(); refreshQc(); }
export function openQcExport() {
  if (!h.canCreate()) return h.toast('QC packages are made from the writer’s project. Open it to create a new package');
  if (notesRunning()) return $('qcExportDlg').showModal(); // still making the reviewer's video
  $('qcExportAllowEdits').setAttribute('aria-pressed', 'false'); $('qcExportGoogle').setAttribute('aria-pressed', 'false'); $('qcGoogleKey').value = ''; $('qcExportPolly').setAttribute('aria-pressed', 'false'); clearPollyFields(); $('qcExportStatus').textContent = ''; $('qcExportDlg').showModal(); refreshQc(); openNotes(); }
const clearPollyFields = () => { $('qcPollyKey').value = ''; $('qcPollySecret').value = ''; };
const POLLY_FIELDS = ['qcExportPolly', 'qcPollyKey', 'qcPollySecret', 'qcPollyRegion'];
export function initQc(hooks) {
  h = hooks;
  initNotes({ ...h.notes, refresh: refreshQc, idle: () => !controller && !notesRunning() });
  $('qcPollyRegion').append(...POLLY_REGIONS.map((r) => new Option(pollyRegionLabel(r), r[0])));
  $('qcExportAllowEdits').onclick = () => { if (!controller) { $('qcExportAllowEdits').setAttribute('aria-pressed', String($('qcExportAllowEdits').getAttribute('aria-pressed') !== 'true')); refreshQc(); } };
  $('qcExportGoogle').onclick = () => {
    if (controller) return;
    const on = $('qcExportGoogle').getAttribute('aria-pressed') !== 'true';
    $('qcExportGoogle').setAttribute('aria-pressed', String(on));
    if (!on) $('qcGoogleKey').value = '';
    refreshQc(); if (on) $('qcGoogleKey').focus();
  };
  $('qcExportPolly').onclick = () => {
    if (controller) return;
    const on = $('qcExportPolly').getAttribute('aria-pressed') !== 'true';
    $('qcExportPolly').setAttribute('aria-pressed', String(on));
    if (on) $('qcPollyRegion').value = reviewPollyCreds()?.region || POLLY_REGION;
    else clearPollyFields();
    refreshQc(); if (on) $('qcPollyKey').focus();
  };
  for (const [id, source] of [['qcSourceVideo', 'video'], ['qcSourcePackage', 'package'], ['qcSourcePreview', 'preview']]) {
    $(id).onclick = () => { h.setSource(source, $('qcPreviewVoice').value); refreshQc(); };
  }
  $('qcPreviewVoice').onchange = () => { if (h.source() === 'preview') h.setSource('preview', $('qcPreviewVoice').value); };
  $('qcCompareReturned').onclick = () => { $('qcPlaybackDlg').close(); h.compare(); };
  $('qcAttachReadings').onclick = () => $('qcReadingsFile').click();
  $('qcReadingsFile').onchange = async () => {
    const file = $('qcReadingsFile').files[0]; $('qcReadingsFile').value = ''; if (!file) return;
    $('qcAttachReadings').disabled = true; $('qcPackageInfo').textContent = 'Checking original readings…';
    try { await h.attachAudio(await outOfZip(file)); refreshQc(); }
    catch (error) { $('qcPackageInfo').textContent = error.message; }
    finally { $('qcAttachReadings').disabled = false; }
  };
  $('qcPlaybackClose').onclick = () => $('qcPlaybackDlg').close();
  $('qcGetVoices').onclick = () => { $('qcPlaybackDlg').close(); showVoiceOffer(); };
  $('qcVoiceGet').onclick = getVoices;
  $('qcVoiceLater').onclick = () => $('qcVoiceDlg').close();
  $('qcExportClose').onclick = () => { controller?.abort(); $('qcExportDlg').close(); };
  $('qcExportStop').onclick = () => (controller ? controller.abort() : h.notes.stop());
  $('qcExportDlg').addEventListener('cancel', () => controller?.abort());
  $('qcExportDlg').addEventListener('close', () => { $('qcGoogleKey').value = ''; clearPollyFields(); });
  for (const id of ['qcPlaybackDlg', 'qcExportDlg', 'qcVoiceDlg']) document.addEventListener('keydown', (e) => { if ($(id).open) e.stopPropagation(); }, true);
  $('qcExportStart').onclick = async () => {
    if (controller || !h.canCreate()) return;
    if (forNotes()) return startNotes();
    const allowEdits = $('qcExportAllowEdits').getAttribute('aria-pressed') === 'true';
    const googleReviewKey = $('qcExportGoogle').getAttribute('aria-pressed') === 'true' ? $('qcGoogleKey').value.trim() : '';
    if ($('qcExportGoogle').getAttribute('aria-pressed') === 'true' && !googleReviewKey) { $('qcExportStatus').textContent = 'Paste the separate review key first'; return; }
    if (isPersonalGoogleKey(googleReviewKey)) { $('qcExportStatus').textContent = 'Use a separate review key. This is your main Google key'; return; }
    const pollyOn = $('qcExportPolly').getAttribute('aria-pressed') === 'true';
    const pollyReviewKey = pollyOn ? { key: $('qcPollyKey').value.trim(), secret: $('qcPollySecret').value.trim(), region: $('qcPollyRegion').value } : null;
    if (pollyOn && !(pollyReviewKey.key && pollyReviewKey.secret)) { $('qcExportStatus').textContent = 'Paste the separate access key and secret key first'; return; }
    if (isPersonalPollyKey(pollyReviewKey?.key)) { $('qcExportStatus').textContent = 'Use a separate review key. This is your main AWS key'; return; }
    const project = h.project();
    project.settings.mode = 'qc';
    const report = voiceReport(project.blocks, project.settings, reviewVoices());
    if (report.some((v) => !v.available || !v.exportable)) return refreshQc();
    controller = new AbortController(); h.busy(true); $('qcExportAllowEdits').disabled = true; $('qcExportGoogle').disabled = true; $('qcGoogleKey').disabled = true; for (const id of POLLY_FIELDS) $(id).disabled = true;
    $('qcForScribecue').disabled = $('qcForNotes').disabled = $('qcExportStart').disabled = true; $('qcExportStop').hidden = false; $('qcExportProgress').hidden = false;
    let sink, handle = null;
    const main = h.baseName() + REVIEW_EXT, zip = zipName(h.baseName()), film = packedVideo();
    try {
      try { handle = await askZip(zip); } catch { throw new Error('Not saved.'); }
      sink = await reviewSink();
      if (!sink) throw new Error('Making a QC package needs browser disk storage. Use a current Chrome or Edge browser');
      const blob = await buildReview(project, (b) => reviewAudio(h.said(b), b.speed || 1, b.voice || project.settings.ttsVoice), {
        sink, signal: controller.signal, allowEdits, handoff: true, googleReviewKey, pollyReviewKey, progress: (done, total) => {
          $('qcExportProgress').value = total ? 0.5 * done / total : 0;
          $('qcExportStatus').textContent = `Packaging blocks: ${done} of ${total}`;
        },
      });
      if (controller.signal.aborted) throw new Error('QC export stopped');
      const prepared = await openReview(blob);
      if (controller.signal.aborted) throw new Error('QC export stopped');
      const how = howTo({ kind: 'scribecue', main, video: film?.name || '', edits: allowEdits });
      const name = await saveZip([{ name: HOW_TO, blob: new Blob([how]) }, { name: main, blob }, ...(film ? [{ name: film.name, blob: film }] : [])], {
        name: zip, handle, progress: (f) => {
          if (controller.signal.aborted) throw new Error('QC export stopped');
          $('qcExportProgress').value = 0.5 + 0.5 * f;
          $('qcExportStatus').textContent = `Packing: ${Math.round(f * 100)}%`;
        },
      });
      h.rememberReview(prepared.parsed.reviewHistory, project.projectId);
      if (handle) await sink.clean(); else setTimeout(() => sink.clean(), DOWNLOAD_TIME);
      $('qcExportStatus').textContent = `Saved ${name}. ${film ? 'Send it to the reviewer.' : 'Send it with the matching video.'}`;
    } catch (e) { await sink?.clean(); await removeHalfMade(handle); $('qcExportStatus').textContent = e.message; }
    finally { controller = null; h.busy(false); $('qcExportAllowEdits').disabled = false; $('qcExportGoogle').disabled = false; $('qcGoogleKey').disabled = false; for (const id of POLLY_FIELDS) $(id).disabled = false; $('qcExportStop').hidden = true; $('qcExportProgress').hidden = true; refreshQc(); }
  };
}
