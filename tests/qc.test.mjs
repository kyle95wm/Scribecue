import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReview, readReview, resaveReview, reviewReading, readingKey, voiceReport, openingMode, withProjectReading, qcReadsAhead, hasReviewText, previousReading, reviewAllowsEdits, liveBlock, liveVoices, playbackReading } from '../app/js/qc.js';
import { toProject, fromProject } from '../app/js/project.js';
const block = { start: 3, end: 6, text: 'Mara arrives.', speed: 1, say: [['Mara', 'Mah-ra']] };
const project = () => toProject({ blocks: [block, { start: 10, end: 12, text: 'Another block.', voice: 'kokoro:af_heart' }], settings: { mode: 'qc', ttsBase: 1, ttsVoice: 'kokoro:bf_emma', ttsSkipNotes: true } });
const wav = () => new Blob([new Uint8Array(100)], { type: 'audio/wav' });
const make = async (b) => ({ blob: wav(), secs: b.end - b.start, voice: b.voice || 'kokoro:bf_emma' });

test('QC settings and comments survive a normal project round trip', () => {
  const p = fromProject(project());
  assert.equal(p.settings.mode, 'qc'); assert.equal(p.settings.ttsSkipNotes, true);
});
test('voice checks cover main and individual block voices without accepting substitutes', () => {
  const p = project();
  const r = voiceReport(p.blocks, p.settings, [{ id: 'kokoro:bf_emma', exportable: true }, { id: 'Samantha', exportable: false }]);
  assert.deepEqual(r.map((v) => [v.id, v.available, v.blocks]), [['kokoro:bf_emma', true, [1]], ['kokoro:af_heart', false, [2]]]);
  assert.equal(voiceReport([{...block, voice:'Samantha'}], p.settings, [{id:'Samantha',exportable:false}])[0].exportable, false);
  assert.equal(hasReviewText({text:'[A note]'}, {ttsSkipNotes:true}), false);
});
test('a package contains the script and independently sliced audio, with no voice installation needed', async () => {
  const p = project(), blob = await buildReview(p, make), r = await readReview(blob);
  assert.deepEqual(r.project, p); assert.equal(r.readings.length, 2);
  const first = reviewReading(r, p.blocks[0], p.settings);
  assert.equal(first.secs, 3); assert.equal(first.offset, 8);
  assert.equal(r.file.slice(first.offset, first.offset + first.bytes).size, 100);
});
test('comments can be saved and reopened without changing or regenerating any audio', async () => {
  const p = project(), r = await readReview(await buildReview(p, make));
  p.blocks[0].comments = [{text:'Check this',author:'Sam',resolved:false}];
  p.comments = [{text:'Scene note', time:20}];
  const next = await readReview(resaveReview(r, p));
  assert.deepEqual(next.project, p);
  assert.deepEqual(new Uint8Array(await next.file.slice(8, next.audioEnd).arrayBuffer()), new Uint8Array(await r.file.slice(8,r.audioEnd).arrayBuffer()));
  assert.ok(reviewReading(next, p.blocks[0], p.settings));
});
test('text, pronunciation, speed, voice and note settings invalidate a supplied reading', async () => {
  const p = project(), r = await readReview(await buildReview(p, make));
  for (const change of [{text:'Changed'}, {say:[]}, {speed:1.15}, {voice:'Samantha'}]) {
    assert.equal(reviewReading(r, {...p.blocks[0], ...change}, p.settings), null, JSON.stringify(change));
  }
  for (const change of [{ttsVoice:'Samantha'},{ttsBase:1.1},{ttsSkipNotes:false}]) assert.equal(reviewReading(r,p.blocks[0],{...p.settings,...change}),null);
  assert.equal(readingKey({...block, comments:[{text:'A note'}]},p.settings),readingKey(block,p.settings));
});
test('stale audio stays stale when a changed review is saved', async () => {
  const p=project(), r=await readReview(await buildReview(p,make));p.blocks[0].text='A correction';
  const next=await readReview(resaveReview(r,p));assert.equal(reviewReading(next,p.blocks[0],p.settings),null);
});
test('package export is sequential, yields progress, and writes one reading at a time to disk', async () => {
  let active=0,max=0,closed=false;const writes=[], progress=[];
  const sink={write:async b=>writes.push(b),close:async()=>{closed=true},abort:async()=>{},file:async()=>new Blob(writes)};
  const blob=await buildReview(project(),async b=>{active++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,1));active--;return make(b)}, {sink,progress:(a,b)=>progress.push([a,b])});
  assert.equal(max,1);assert.equal(closed,true);assert.equal((await readReview(blob)).readings.length,2);assert.deepEqual(progress.at(-1),[2,2]);
});
test('cancelling a package aborts the disk writer without producing a partial result', async () => {
  const c=new AbortController();let aborted=false;
  await assert.rejects(buildReview(project(),async b=>{c.abort();return make(b)}, {signal:c.signal,sink:{write:async()=>{},abort:async()=>{aborted=true}}}), /stopped/);
  assert.equal(aborted,true);
});
test('corrupt, truncated and unsupported packages are rejected before playback', async () => {
  const blob=await buildReview(project(),make);
  await assert.rejects(readReview(new Blob(['not a package'])),/isn’t/);
  await assert.rejects(readReview(blob.slice(0,blob.size-1)),/isn’t/);
  const bytes=new Uint8Array(await blob.arrayBuffer());new DataView(bytes.buffer).setUint32(bytes.length-12,0xffffffff,true);
  await assert.rejects(readReview(new Blob([bytes])),/damaged/);
});
test('invalid audio cannot produce a package that appears successful', async () => {
  await assert.rejects(buildReview(project(),async()=>({blob:new Blob(['tiny']),secs:3,voice:'x'})),/could not/);
});


test('stopping after the last reading does not publish a completed package', async () => {
  const controller = new AbortController();
  const p = project(); p.blocks = [p.blocks[0]];
  await assert.rejects(buildReview(p, async b => {
    setTimeout(() => controller.abort(), 0);
    return make(b);
  }, {signal:controller.signal}), /stopped/);
});
test('a spoken block without audio fails instead of silently omitting its reading', async () => {
  await assert.rejects(buildReview(project(), async()=>null), /could not/);
});


test('moving and resizing a block reuses the original audio at its saved length', async () => {
  const p = project(), r = await readReview(await buildReview(p, make));
  const original = reviewReading(r, p.blocks[0], p.settings);
  for (const change of [{start:4}, {end:4}, {start:30,end:31}]) {
    assert.equal(reviewReading(r,{...p.blocks[0],...change},p.settings),original);
    assert.equal(original.secs,3);
  }
});
test('an edited block keeps a reference to its previous reading through saves', async () => {
  const p=project(), r=await readReview(await buildReview(p,make));
  p.blocks[0].qcReading=r.readings[0].offset;p.blocks[0].text='Corrected description';
  const next=await readReview(resaveReview(r,p));
  assert.equal(reviewReading(next,next.parsed.blocks[0],p.settings),null);
  assert.equal(previousReading(next,next.parsed.blocks[0]).offset,r.readings[0].offset);
  assert.equal(fromProject(toProject({blocks:next.parsed.blocks})).blocks[0].qcReading,8);
});
test('fresh exports discard references to the previous package audio', async () => {
  const p=project();p.blocks[1].qcReading=8;
  const r=await readReview(await buildReview(p,make));
  assert.equal(r.project.blocks[1].qcReading,undefined);
  assert.equal(reviewReading(r,r.project.blocks[1],p.settings).voice,'kokoro:af_heart');
});
test('early packages with timing keys can move their readings too', async () => {
  const p=project(), r=await readReview(await buildReview(p,make));
  r.readings[0].key=JSON.stringify([p.blocks[0].start,p.blocks[0].end,...JSON.parse(r.readings[0].key)]);
  const legacy=await readReview(resaveReview(r,p));
  assert.equal(reviewReading(legacy,{...p.blocks[0],start:15,end:16},p.settings).secs,3);
});


test('QC package creation defaults to comments only and accepts explicit editing permission', async () => {
  for (const allowEdits of [undefined, false, true, 'true']) {
    const r=await readReview(await buildReview(project(),make,{allowEdits}));
    assert.equal(reviewAllowsEdits(r),allowEdits===true);
  }
});
test('resaving comments and corrected blocks preserves the source package permission', async () => {
  for (const allowEdits of [false,true]) {
    const r=await readReview(await buildReview(project(),make,{allowEdits}));
    const edited=structuredClone(r.project);
    edited.settings.allowEdits=!allowEdits;
    edited.permissions={allowEdits:!allowEdits};
    edited.blocks[0].comments=[{text:'Review note',author:'Sam'}];
    const next=await readReview(resaveReview(r,edited));
    assert.equal(reviewAllowsEdits(next),allowEdits);
    assert.equal(next.parsed.blocks[0].comments.length,1);
  }
});
test('older packages without a permission remain comments only, including after saving', async () => {
  const r=await readReview(await buildReview(project(),make,{allowEdits:true}));
  const json=new TextEncoder().encode(JSON.stringify({review:1,project:r.project,readings:r.readings}));
  const footer=new Uint8Array(12);new DataView(footer.buffer).setUint32(0,json.length,true);footer.set(new TextEncoder().encode('SCQC0001'),4);
  const older=await readReview(new Blob([r.file.slice(0,r.audioEnd),json,footer]));
  assert.equal(reviewAllowsEdits(older),false);
  assert.equal(reviewAllowsEdits(await readReview(resaveReview(older,older.project))),false);
});


test('permission-aware packages require a reader that understands their review version', async () => {
  const r=await readReview(await buildReview(project(),make,{allowEdits:true}));
  const footerBytes=new Uint8Array(await r.file.slice(-12).arrayBuffer());
  const length=new DataView(footerBytes.buffer).getUint32(0,true);
  const manifest=JSON.parse(await r.file.slice(r.audioEnd,r.audioEnd+length).text());
  assert.equal(manifest.review,2);
  const repack=(version)=>{
    const json=new TextEncoder().encode(JSON.stringify({...manifest,review:version}));
    const footer=new Uint8Array(footerBytes);new DataView(footer.buffer).setUint32(0,json.length,true);
    return new Blob([r.file.slice(0,r.audioEnd),json,footer]);
  };
  assert.equal(reviewAllowsEdits(await readReview(repack(1))),false);
  await assert.rejects(readReview(repack(7)),/newer Scribecue/);
});

test('Piper readings stay out of a package; Google and Kokoro readings stay in', async () => {
  const p = project();
  p.blocks[0].voice = 'piper:en_US-lessac-medium'; p.blocks[1].voice = 'kokoro:bf_emma';
  const asked = [], r = await readReview(await buildReview(p, async (b, i) => { asked.push(i); return make(b, i); }));
  assert.deepEqual(asked, [1]);
  assert.equal(r.readings.length, 1); assert.equal(r.live, true);
  assert.equal(liveBlock(r, p.blocks[0], p.settings), true);
  assert.equal(liveBlock(r, p.blocks[1], p.settings), false);
  assert.deepEqual(liveVoices(r, p.blocks, p.settings), ['piper:en_US-lessac-medium']);
  assert.equal(playbackReading(r, p.blocks[0], p.settings), null);
  assert.ok(playbackReading(r, p.blocks[1], p.settings));
});
test('a package of only Piper blocks opens, and stays live when saved again', async () => {
  const p = project(); p.settings.ttsVoice = 'piper:en_US-lessac-medium'; delete p.blocks[0].voice; delete p.blocks[1].voice;
  const blob = await buildReview(p, async () => { throw new Error('nothing should be read'); }), r = await readReview(blob);
  assert.equal(r.readings.length, 0); assert.equal(r.live, true);
  assert.ok(blob.size < 5000);
  assert.equal((await readReview(resaveReview(r, p))).live, true);
  assert.equal(JSON.parse(await blob.slice(8, -12).text()).review, 5);
});
test('packages without Piper voices keep their version and all their audio', async () => {
  const r = await readReview(await buildReview(project(), make));
  assert.equal(r.live, false); assert.equal(r.readings.length, 2);
  assert.equal(JSON.parse(await r.file.slice(r.audioEnd, -12).text()).review, 2);
});

test('a project opens in its saved mode, unless a missing voice would retime it', () => {
  assert.equal(openingMode('transcribe'), 'transcribe');
  assert.equal(openingMode('transcribe', { missingVoice: true }), 'transcribe', 'Transcribe doesn’t read aloud');
  assert.equal(openingMode('write'), 'write');
  assert.equal(openingMode('write', { missingVoice: true }), 'qc', 'Write waits in QC for its voices');
  assert.equal(openingMode('qc'), 'qc');
  assert.equal(openingMode('transcribe', { review: true }), 'qc', 'a QC package opens in QC');
  assert.equal(openingMode(undefined), 'qc');
  assert.equal(openingMode('record'), 'qc', 'Record isn’t a saved mode');
});

test('QC follows a shared project’s voice, base speed and notes setting as they arrive', () => {
  const saved = { ttsVoice: 'Samantha (English (United States))', ttsBase: 1, ttsSkipNotes: true };
  const owner = { ttsVoice: 'google:en-US-Standard-C', ttsBase: 1.15, ttsSkipNotes: false };
  assert.deepEqual(withProjectReading(saved, owner), owner);
  assert.equal(saved.ttsBase, 1, 'a new object');
  assert.deepEqual(withProjectReading(saved, { ttsVoice: 'google:en-US-Standard-C', ttsBase: null, ttsSkipNotes: null }),
    { ...saved, ttsVoice: 'google:en-US-Standard-C' }, 'only what the owner has sent');
  assert.deepEqual(withProjectReading(saved, { ttsVoice: '', ttsBase: 1.15, ttsSkipNotes: null }), { ...saved, ttsBase: 1.15 }, 'the base speed alone');
  assert.equal(withProjectReading(owner, owner), null, 'already reading with them');
  assert.equal(withProjectReading(null, owner), null, 'not in QC');
  assert.equal(withProjectReading(saved, { ttsVoice: '', ttsBase: null, ttsSkipNotes: null }), null, 'nothing from the owner yet');
});

test('QC reads ahead whatever it reads here, so readings start on time', () => {
  assert.equal(qcReadsAhead('preview', { shared: true }), 'shared', 'a shared project’s live readings');
  assert.equal(qcReadsAhead('preview'), 'preview', 'the preview voice');
  assert.equal(qcReadsAhead('package', { live: true }), 'package');
  assert.equal(qcReadsAhead('package'), null, 'a package’s own readings are already made');
  assert.equal(qcReadsAhead('video'), null, 'programme sound reads nothing');
});
