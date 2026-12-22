import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPEEDS, toBase, atBase, baseFromSpeed, DEFAULT_CPS, pickVoices, groupVoices, estimate, spoken, spokenLines, runsPast, tts, isSpeed, speedLabel,
  splitReadingKey, piperVoiceList, kokoroVoiceList, readWav, voiceEnd, voiceStart, withoutLeadIn, joinLines, LINE_GAP, writeWav, mixTrack, onlyNotes, TRACK_PEAK_DB, TRACK_MAX_DB, mixLevels,
  googleVoiceList, googleRequest, googleWords, googleFailure, makesAudio, overCap, nextFitSpeed, bestFit, resample,
  toggleFavourite, favouriteVoices, voiceLabel, missingVoiceAdvice, voiceTitle, voiceLanguages, inLanguage, baseLang, freshReading, isFreshReading, blocksToReadAhead, cutsLeadIn, leadInCut } from '../app/js/tts.js';
import { awsSignature, pollyRequest, pollyVoicesRequest, pollyVoiceList, pollyRate, ssmlText, pollyFailure, pollyThrottled, pollyHost, POLLY_REGIONS, pollyRegionLabel } from '../app/js/polly.js';

const v = (name, lang, localService, extra = {}) => ({ name, lang, localService, voiceURI: name, ...extra });
const voices = [
  v('Zed', 'en-US', true), v('Google UK', 'en-GB', false), v('Amélie', 'fr-CA', true),
  v('Alex', 'en-GB', true), v('Anna', 'en-US', true),
];

test('text to speech is off until turned on, showing English voices', () => {
  assert.equal(tts.on, false);
  assert.equal(tts.language, 'en');
  assert.equal(tts.online, false);
});

test('only voices on this computer are offered unless online voices are allowed', () => {
  assert.deepEqual(pickVoices(voices, { lang: 'en-US' }).map((x) => x.name), ['Anna', 'Zed', 'Alex', 'Amélie']);
  assert.ok(pickVoices(voices, { online: true, lang: 'en-US' }).some((x) => x.name === 'Google UK'));
});

test('voices in the user language come first', () => {
  assert.deepEqual(pickVoices(voices, { lang: 'fr-FR' }).map((x) => x.name)[0], 'Amélie');
  assert.deepEqual(pickVoices(voices, { online: true, lang: 'en-GB' }).map((x) => x.name).slice(0, 2), ['Alex', 'Google UK']);
});

test('a voice listed twice under the same name is offered once', () => {
  const sam = v('Samantha (English (United States))', 'en-US', true);
  assert.deepEqual(pickVoices([sam, { ...sam }, ...voices], { lang: 'en-US' }).map((x) => x.name),
    ['Anna', 'Samantha (English (United States))', 'Zed', 'Alex', 'Amélie']);
});

test('voice names leave out the language the menu already shows', () => {
  assert.equal(voiceTitle(v('Eddy (English (United Kingdom))', 'en-GB', true)), 'Eddy');
  assert.equal(voiceTitle(v('Google UK English Female', 'en-GB', false)), 'Google UK English Female');
  assert.equal(voiceTitle(v('Piper Amy (medium)', 'en-US', true)), 'Piper Amy (medium)');
  assert.equal(voiceTitle(null), '');
});

test('the speeds match Frazier, from −30% to +100%', () => {
  assert.deepEqual(SPEEDS.map(([s]) => s), [0.7, 0.85, 1, 1.15, 1.3, 1.5, 2]);
});

test('reading time scales with length and speed', () => {
  const line = 'x'.repeat(30);
  assert.equal(estimate(line), 30 / DEFAULT_CPS);
  assert.equal(estimate(line, 10, 2), 1.5);
  assert.ok(estimate(line, 15, 0.7) > estimate(line, 15, 1));
  assert.equal(estimate('   '), 0);
});

test('tags and line breaks are not read out', () => {
  assert.equal(spoken('<i>Hello</i>\n  {\\an8}there'), 'Hello there');
});

test('the voice menu lists Piper and Kokoro, then voices on this computer, then online ones', () => {
  const piper = piperVoiceList({ 'en_GB-alba-medium': {}, 'en_US-lessac-medium': {} });
  const kokoro = kokoroVoiceList({ voices: [{ id: 'af_heart', lang: 'en-US' }] });
  const groups = groupVoices([...piper, ...kokoro, ...pickVoices(voices, { online: true, lang: 'en-US' })]);
  assert.deepEqual(groups.map(([label]) => label),
    ['Piper: natural voices on this computer', 'Kokoro: natural voices on this computer', 'Google Cloud: the text is sent to Google',
      'Amazon Polly: the text is sent to Amazon', 'On this computer', 'Online: the text is sent to the provider']);
  assert.deepEqual(groups[0][1].map((x) => x.name), ['Alba', 'Lessac']);
  assert.deepEqual(groups[1][1].map((x) => x.name), ['Heart']);
  assert.deepEqual(groups[2][1], []);
  assert.deepEqual(groups[4][1].map((x) => x.name), ['Anna', 'Zed', 'Alex', 'Amélie']);
  assert.deepEqual(groups[5][1].map((x) => x.name), ['Google UK']);
});

test('Kokoro voice names are made readable, with the language from the first letter', () => {
  const list = kokoroVoiceList({ voices: [{ id: 'bf_emma', lang: 'en-GB', gender: 'female' }, 'am_santa_claus', 'ff_siwis', 'zf_xiaobei', 'nonsense'] });
  assert.deepEqual(list, [
    { voiceURI: 'kokoro:am_santa_claus', kokoro: 'am_santa_claus', name: 'Santa Claus', lang: 'en-US', localService: true },
    { voiceURI: 'kokoro:bf_emma', kokoro: 'bf_emma', name: 'Emma', lang: 'en-GB', localService: true },
    { voiceURI: 'kokoro:ff_siwis', kokoro: 'ff_siwis', name: 'Siwis', lang: 'fr-FR', localService: true },
    { voiceURI: 'kokoro:zf_xiaobei', kokoro: 'zf_xiaobei', name: 'Xiaobei', lang: '', localService: true },
  ]);
  assert.equal(makesAudio(list[0]), true);
  assert.deepEqual(kokoroVoiceList(null), []);
});

test('Piper voice names are made readable', () => {
  assert.deepEqual(piperVoiceList({ 'en_GB-northern_english_male-medium': {} })[0],
    { voiceURI: 'piper:en_GB-northern_english_male-medium', piper: 'en_GB-northern_english_male-medium',
      name: 'Northern English Male', lang: 'en-GB', localService: true });
  assert.deepEqual(piperVoiceList(null), []);
});

test('WAV files round-trip, and their length is exact', async () => {
  const samples = Int16Array.from({ length: 22050 * 2 }, (_, i) => Math.round(8000 * Math.sin(i / 10)));
  const buf = await writeWav(samples, 22050).arrayBuffer();
  const wav = readWav(buf);
  assert.equal(wav.rate, 22050);
  assert.equal(wav.secs, 2);
  assert.deepEqual(wav.samples, samples);
  assert.throws(() => readWav(new ArrayBuffer(20)), /not a WAV/);
});

const dbfs = (v) => 20 * Math.log10(Math.abs(v) / 32767);
const peakOf = (a) => a.reduce((m, s) => Math.max(m, Math.abs(s)), 0);

test('the description track puts each reading at its start, at the same level, with headroom', () => {
  const quiet = new Int16Array(10).fill(1000), full = new Int16Array(10).fill(32767);
  const out = mixTrack([{ start: 0.5, samples: quiet }, { start: 1.2, samples: full }], 20, 2);
  assert.equal(out.length, 40);
  assert.equal(out[9], 0);
  assert.equal(out[10], out[24]); // a quiet reading and a full-scale one come out the same
  assert.equal(out[20], 0);
  assert.ok(Math.abs(dbfs(out[10]) - TRACK_PEAK_DB) < 0.01, `peaks at ${dbfs(out[10])} dBFS`);
  assert.ok(TRACK_PEAK_DB >= -10 && TRACK_PEAK_DB <= -6);
});

test('overlapping readings never take the track past the ceiling', () => {
  const full = new Int16Array(10).fill(32767);
  const out = mixTrack([{ start: 0, samples: full }, { start: 0.25, samples: full }], 20, 1);
  assert.ok(Math.abs(dbfs(peakOf(out)) - TRACK_MAX_DB) < 0.01, `peaks at ${dbfs(peakOf(out))} dBFS`);
  const silent = mixTrack([{ start: 0, samples: new Int16Array(5) }], 20, 1);
  assert.equal(peakOf(silent), 0);
});

test('block speed labels and validation', () => {
  assert.deepEqual(SPEEDS.map(([s]) => speedLabel(s)), ['−30%', '−15%', 'normal', '+15%', '+30%', '+50%', '+100%']);
  assert.equal(isSpeed(1.15), true);
  assert.equal(isSpeed(1.2), false);
  assert.equal(isSpeed(undefined), false);
});

test('notes in [square brackets] are left out of readings only when the setting is on', () => {
  const line = '[Wide shot, pause here] She opens the door. [Check name]';
  assert.equal(spoken(line), '[Wide shot, pause here] She opens the door. [Check name]');
  assert.equal(spoken(line, true), 'She opens the door.');
  assert.equal(spoken('A [note\nacross lines] B', true), 'A B');
  assert.equal(spoken('Unclosed [bracket is read', true), 'Unclosed [bracket is read');
  tts.skipNotes = true;
  try {
    assert.equal(estimate(line), estimate('She opens the door.'));
    assert.equal(onlyNotes('[Music cue]'), true);
    assert.equal(onlyNotes('She waves.'), false);
    assert.equal(onlyNotes(''), false);
  } finally {
    tts.skipNotes = false;
  }
  assert.equal(onlyNotes('[Music cue]'), false);
});

test('a reading is sped up or slowed down to fill a block, within limits', async () => {
  const { speedToFit, speedName, isBlockSpeed, MIN_SPEED, MAX_SPEED } = await import('../app/js/tts.js');
  assert.equal(speedToFit(3, 1, 2.5), 1.2); // 3 s at normal speed into 2.5 s: 20% faster
  assert.equal(speedToFit(3, 1, 4), 0.75);
  assert.equal(speedToFit(2.4, 1.2, 2.5), 1.15); // from a reading already measured at 1.2
  assert.equal(speedToFit(3, 1, 0.5), MAX_SPEED);
  assert.equal(speedToFit(3, 1, 60), MIN_SPEED);
  assert.equal(speedToFit(0, 1, 2), null);
  assert.equal(speedName(1.15), 'fast (+15%)');
  assert.equal(speedName(1.2), 'custom (+20%)');
  assert.equal(speedName(0.88), 'custom (−12%)');
  assert.equal(isBlockSpeed(1.2), true);
  assert.equal(isBlockSpeed(3), false);
});

test('fitting from two readings allows for reading time not scaling evenly with speed', async () => {
  const { speedFromReadings } = await import('../app/js/tts.js');
  // Piper's real lengths for one line: 2.87 s at normal speed, 3.27 s at 0.76.
  // secs = a + b / speed through those gives about 0.66 for 3.5 s, where an even
  // scale would have said 0.82.
  const two = [{ speed: 1, secs: 2.87 }, { speed: 0.76, secs: 3.27 }];
  const s = speedFromReadings(two, 3.5, 0.76);
  assert.ok(s > 0.6 && s < 0.7, `got ${s}`);
  assert.equal(speedFromReadings([{ speed: 1, secs: 3 }], 2.5), 1.2); // one reading: even scale
  assert.equal(speedFromReadings([], 2), null);
});

test('from one reading, the part that doesn’t change with speed is allowed for', async () => {
  const { speedFromReadings, MAX_SPEED } = await import('../app/js/tts.js');
  // A Piper line: 3.077 s at normal speed, of which about a quarter stays the same at any
  // speed. Fitting it into 1.95 s from that one reading:
  const one = [{ speed: 1, secs: 3.077 }];
  assert.equal(speedFromReadings(one, 1.95, 1), 1.58); // even scale would say 1.58 too…
  const s = speedFromReadings(one, 1.95, 1, 0.25);
  assert.ok(s > 1.9 && s < 2, `got ${s}`); // …but the real answer is close to 2
  // Shorter than the fixed part can ever be: as fast as it goes.
  assert.equal(speedFromReadings(one, 0.5, 1, 0.25), MAX_SPEED);
  // A reading at another speed works out the same.
  assert.equal(speedFromReadings([{ speed: 2, secs: 3.077 * (0.25 + 0.75 / 2) }], 3.077, 2, 0.25), 1);
});

test('sounds like changes only the reading, as whole words in any case', async () => {
  const { soundsLike, hasWord } = await import('../app/js/tts.js');
  const say = [['Siobhan', 'shiv-awn'], ['York', 'yawk'], ['New York', 'noo yawk']];
  assert.equal(soundsLike('SIOBHAN met siobhan in New York, not York.', say), 'shiv-awn met shiv-awn in noo yawk, not yawk.');
  assert.equal(soundsLike('Siobhans and Yorkshire', say), 'Siobhans and Yorkshire'); // part of a word: left alone
  assert.equal(soundsLike('Siobhan’s coat', say), 'shiv-awn’s coat');
  assert.equal(soundsLike('Café crème', [['café', 'ka-fay']]), 'ka-fay crème'); // accented letters count as letters
  assert.equal(soundsLike('a (b) c', [['(b)', 'bee']]), 'a bee c'); // punctuation in a phrase is matched as written
  assert.equal(soundsLike('Same text', []), 'Same text');
  assert.equal(soundsLike('Same text', [['text', ' '], [' ', 'x']]), 'Same text'); // empty halves ignored
  assert.ok(hasWord('Wave to Niamh.', 'niamh'));
  assert.ok(!hasWord('Niamhs', 'Niamh'));
  assert.ok(!hasWord('anything', '  '));
});

test('the web version offers its Piper voices in the user’s language first, with their sizes', async () => {
  const { webPiper, webVoiceChoices, megabytes } = await import('../app/js/tts.js');
  webPiper.offered = null;
  assert.deepEqual(webVoiceChoices(), []);
  webPiper.offered = { 'en_GB-alba-medium': 63201294, 'en_US-lessac-medium': 63201294 };
  const list = webVoiceChoices();
  assert.deepEqual(list.map((v) => v.id).sort(), ['en_GB-alba-medium', 'en_US-lessac-medium']);
  assert.ok(list.every((v) => v.bytes === 63201294 && v.name && v.lang));
  const lang = (globalThis.navigator?.language || 'en').toLowerCase();
  if (lang === 'en-us') assert.equal(list[0].id, 'en_US-lessac-medium');
  if (lang === 'en-gb') assert.equal(list[0].id, 'en_GB-alba-medium');
  assert.equal(megabytes(63201294), '63 MB');
  webPiper.offered = null;
});

test('a sounds-like list takes more words, and a word already in it takes the new sound', async () => {
  const { mergeSay } = await import('../app/js/tts.js');
  assert.deepEqual(mergeSay([['Siobhan', 'shiv-awn']], [['Okafor', 'oh-KAH-for']]), [['Siobhan', 'shiv-awn'], ['Okafor', 'oh-KAH-for']]);
  assert.deepEqual(mergeSay([['siobhan', 'old']], [['Siobhan', 'shiv-AWN']]), [['Siobhan', 'shiv-AWN']]);
  assert.deepEqual(mergeSay(undefined, [['Leeds', 'leeds']]), [['Leeds', 'leeds']]);
});

test('the mix slider turns one side down, never either up past full', () => {
  assert.deepEqual(mixLevels(0), { reading: 1, video: 1 });
  assert.deepEqual(mixLevels(0.4), { reading: 1, video: 0.6 });
  assert.deepEqual(mixLevels(-0.25), { reading: 0.75, video: 1 });
  assert.deepEqual(mixLevels(1), { reading: 1, video: 0 });
  assert.deepEqual(mixLevels(-3), { reading: 0, video: 1 }, 'kept within the ends');
  assert.deepEqual(mixLevels(undefined), { reading: 1, video: 1 });
  assert.equal(tts.mix, 0, 'even unless moved');
});

const googleJson = { voices: [
  { name: 'en-GB-Standard-A', languageCodes: ['en-GB'], ssmlGender: 'FEMALE' },
  { name: 'en-GB-Wavenet-B', languageCodes: ['en-GB'], ssmlGender: 'MALE' },
  { name: 'en-US-Standard-B', languageCodes: ['en-US'], ssmlGender: 'MALE' },
  { name: 'fr-CA-Standard-A', languageCodes: ['fr-CA'], ssmlGender: 'FEMALE' },
] };

test('Google voices: only Standard ones, in the user languages, with readable names', () => {
  const list = googleVoiceList(googleJson, ['en-CA']);
  assert.deepEqual(list.map((x) => x.name), ['Google Standard A, female', 'Google Standard B, male']);
  assert.deepEqual(list[0], { voiceURI: 'google:en-GB-Standard-A', google: 'en-GB-Standard-A',
    name: 'Google Standard A, female', lang: 'en-GB', localService: false });
  assert.deepEqual(googleVoiceList(googleJson, ['fr-FR', 'en']).map((x) => x.lang), ['en-GB', 'en-US', 'fr-CA']);
  // No voices in the user languages: all the Standard ones, rather than none.
  assert.equal(googleVoiceList(googleJson, ['ja-JP']).length, 3);
  assert.deepEqual(googleVoiceList(null), []);
});

test('Google voices make audio, so they give exact lengths and export, as Piper does', () => {
  const [g] = googleVoiceList(googleJson, ['en']);
  assert.equal(makesAudio(g), true);
  assert.equal(makesAudio(piperVoiceList({ 'en_GB-alba-medium': 1 })[0]), true);
  assert.equal(makesAudio(v('Zed', 'en-US', true)), false);
  assert.equal(makesAudio(null), false);
  const groups = groupVoices([g, v('Google UK', 'en-GB', false)]);
  assert.deepEqual(groups[2][1], [g]);
  assert.deepEqual(groups[5][1].map((x) => x.name), ['Google UK']);
});

test('a Google reading sends the text, voice and speed, with the key in a header, not the address', () => {
  const [g] = googleVoiceList(googleJson, ['en']);
  const { url, init } = googleRequest('A door opens.', g, 1.15, 'AIzaTEST');
  assert.equal(url, 'https://texttospeech.googleapis.com/v1/text:synthesize');
  assert.ok(!url.includes('AIza'));
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['x-goog-api-key'], 'AIzaTEST');
  // Only Scribecue's address goes with it, for keys restricted to its website, and no cookies.
  assert.equal(init.referrerPolicy, 'strict-origin');
  assert.equal(init.credentials, 'omit');
  assert.deepEqual(JSON.parse(init.body), {
    input: { text: 'A door opens.' },
    voice: { languageCode: 'en-GB', name: 'en-GB-Standard-A' },
    audioConfig: { audioEncoding: 'LINEAR16', speakingRate: 1.15 },
  });
});

test('Google reads without the quotation marks Frazier leaves out: straight and opening curly double quotes', () => {
  // Heard in Frazier: no pause at "T" or "Sing"; none before “Sold Out” but one after it;
  // pauses around ‘Sing’.
  assert.equal(googleWords('It flies over a "T" as the view widens.'), 'It flies over a T as the view widens.');
  assert.equal(googleWords('A hand writes “Sold Out” across the chart.'), 'A hand writes Sold Out” across the chart.');
  assert.equal(googleWords('A sheet cake with ‘Sing’ written in icing.'), 'A sheet cake with ‘Sing’ written in icing.');
  assert.equal(googleWords("He says 'go' and doesn't."), "He says 'go' and doesn't.");
  assert.equal(googleWords('Credits:\n"Sing"\nRosie: Louise Lasser'), 'Credits:\nSing\nRosie: Louise Lasser');
  assert.equal(googleWords('" "'), '" "'); // nothing else to read: as written
  const [g] = googleVoiceList(googleJson, ['en']);
  assert.equal(JSON.parse(googleRequest('Over a "T".', g, 1, 'k').init.body).input.text, 'Over a T.');
});

test('Google errors are explained', async () => {
  const res = (status, message) => ({ status, json: async () => ({ error: { message } }) });
  assert.match(await googleFailure(res(400, 'API key not valid. Please pass a valid API key.')), /didn’t accept the key/);
  assert.match(await googleFailure(res(403, 'Cloud Text-to-Speech API has not been used in project 1')), /^Google refused: Cloud Text-to-Speech/);
  assert.match(await googleFailure(res(403, 'Requests from referer https://example.com/ are blocked.')), /restricted to other websites/);
  assert.match(await googleFailure(res(429, 'Quota exceeded')), /too many readings/);
  assert.equal(await googleFailure({ status: 500, json: async () => { throw new Error('x'); } }), 'Google answered 500');
});

test('saved readings over the limit go, the ones used longest ago first', () => {
  const e = (key, bytes, at) => ({ key, bytes, at });
  const entries = [e('new', 40, 300), e('old', 50, 100), e('mid', 30, 200)];
  assert.deepEqual(overCap(entries, 200), []);
  assert.deepEqual(overCap(entries, 120), []);
  assert.deepEqual(overCap(entries, 100), ['old']);
  assert.deepEqual(overCap(entries, 60), ['old', 'mid']);
  assert.deepEqual(overCap(entries, 0), ['old', 'mid', 'new']);
  assert.deepEqual(overCap([], 0), []);
});

test('Piper and Kokoro readings go before Google ones, which cost money to make again', () => {
  const e = (key, bytes, at) => ({ key, bytes, at });
  const entries = [e('google:en-US-Standard-C|1|Old', 50, 100), e('kokoro:af_heart|1|New', 40, 300), e('piper:en_US-lessac-medium|1|Mid', 30, 200)];
  assert.deepEqual(overCap(entries, 60), ['piper:en_US-lessac-medium|1|Mid', 'kokoro:af_heart|1|New']);
  assert.deepEqual(overCap(entries, 0), ['piper:en_US-lessac-medium|1|Mid', 'kokoro:af_heart|1|New', 'google:en-US-Standard-C|1|Old']);
});

test('favourite voices: pinning adds to the end, pinning again takes it out', () => {
  assert.deepEqual(toggleFavourite([], 'piper:a'), ['piper:a']);
  assert.deepEqual(toggleFavourite(['piper:a'], 'google:b'), ['piper:a', 'google:b']);
  assert.deepEqual(toggleFavourite(['piper:a', 'google:b'], 'piper:a'), ['google:b']);
});

test('favourites that are not available right now are kept, without a voice', () => {
  const list = [v('Zed', 'en-US', true), v('Anna', 'en-US', true)];
  assert.deepEqual(favouriteVoices(['Anna', 'google:gone', 'Zed'], list).map((f) => [f.uri, f.voice?.name ?? null]),
    [['Anna', 'Anna'], ['google:gone', null], ['Zed', 'Zed']]);
  assert.deepEqual(favouriteVoices([], list), []);
});

test('favourites start empty', () => {
  assert.deepEqual(tts.favourites, []);
});

test('the base speed is 50% to 150%, and readings are made at it times their speed', () => {
  assert.equal(toBase(1.05), 1.05);
  assert.equal(toBase(1.054), 1.05);
  for (const odd of [0.49, 1.51, NaN, '1', undefined]) assert.equal(toBase(odd), 1);
  assert.equal(atBase(1.15, 1), 1.15, 'at 100% speeds are unchanged, so earlier readings still match');
  assert.equal(atBase(1.15, 1.05), 1.2075);
  assert.equal(atBase(0.7, 0.5), 0.35);
  assert.equal(tts.base, 1);
});

test('an old overall speed becomes the base speed, as near as it can be', () => {
  assert.equal(baseFromSpeed(1.15), 1.15);
  assert.equal(baseFromSpeed(0.7), 0.7);
  assert.equal(baseFromSpeed(2), 1.5, 'the base speed goes no higher than 150%');
  assert.equal(baseFromSpeed(1.15, 1.05), 1.21);
  assert.equal(tts.speed, undefined, 'there is no overall speed any more');
});

test('a voice that isn\'t available is named from its id', () => {
  assert.equal(voiceLabel('google:en-US-Standard-C'), 'Google Standard C (en-US)');
  assert.equal(voiceLabel('google:fil-PH-Standard-A'), 'Google Standard A (fil-PH)');
  assert.equal(voiceLabel('piper:en_US-lessac-medium'), 'Lessac (en-US)');
  assert.equal(voiceLabel('kokoro:bf_emma'), 'Kokoro Emma (en-GB)');
  assert.equal(voiceLabel('kokoro:zz_nobody'), 'Kokoro zz_nobody');
  assert.equal(voiceLabel('com.apple.voice.compact.en-US.Samantha'), 'Samantha');
  assert.equal(voiceLabel('Google US English'), 'Google US English');
});

test('a missing voice comes with what to do about it', () => {
  assert.match(missingVoiceAdvice('google:en-US-Standard-C'), /Add your Google Cloud key/);
  assert.match(missingVoiceAdvice('google:en-US-Standard-C', { googleKey: true }), /key doesn’t offer it/);
  assert.match(missingVoiceAdvice('piper:en_US-lessac-medium', { hosted: true }), /Download it/);
  assert.match(missingVoiceAdvice('piper:en_US-lessac-medium'), /Piper isn’t running/);
  assert.match(missingVoiceAdvice('kokoro:af_heart'), /Kokoro isn’t running/);
  assert.match(missingVoiceAdvice('kokoro:af_heart', { hosted: true }), /Docker version/);
  assert.match(missingVoiceAdvice('Samantha'), /isn’t on this computer/);
});

test('nothing in tts.js hides the worker’s ask, which the web version uses to reach Piper', async () => {
  // A local "ask" in loadPiper once made the web version's ask('status') throw, so its
  // Piper voices disappeared.
  const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('../app/js/tts.js', import.meta.url), 'utf8'));
  assert.deepEqual(src.match(/\b(?:const|let|var)\s+ask\b|\(\s*ask\s*[,)]/g), null);
  assert.equal(src.match(/^function ask\(/gm)?.length, 1);
});

// Heart (Kokoro) reading one line: its length goes in steps, not smoothly, with speed.
const heart = { 0.8: 6.38, 0.85: 5.74, 0.9: 5.44, 0.94: 5.36, 0.95: 5.25, 1: 4.99, 1.05: 4.9, 1.1: 4.8, 1.15: 4.69, 1.3: 4.25 };
const readHeart = (...speeds) => speeds.map((speed) => ({ speed, secs: heart[speed] }));

test('fitting tries a new guess, then halfway between the closest readings either side', () => {
  assert.equal(nextFitSpeed(readHeart(1), 5.3, 0.95), 0.95);
  // The guess was read already: between 1 (4.99, fits) and 0.85 (5.74, too long).
  assert.equal(nextFitSpeed(readHeart(1, 0.85), 5.3, 0.85, 0.03), 0.93);
  assert.equal(nextFitSpeed(readHeart(1, 0.85, 0.9, 0.95), 5.3, 0.9, 0.03), 0.93);
  // Nothing left between 0.95 (fits) and 0.94 (too long), so it settles on the best fit.
  assert.equal(nextFitSpeed(readHeart(1, 0.85, 0.94, 0.95), 5.3, 0.94, 0.03), 0.95);
});

test('fitting stops once a reading is close enough, and never guesses outside what’s known', () => {
  // 0.95 reads 5.25, within 0.06 of 5.3: no more tries, whatever the guess.
  assert.equal(nextFitSpeed(readHeart(1, 0.85, 0.95), 5.3, 0.97, 0.06), 0.95);
  // A block shrunk to 2.5 s, read by Kokoro near its fastest, where readings barely change:
  // a guess slower than a reading that's already too long (1.48) is not tried.
  const fast = [{ speed: 1, secs: 4.16 }, { speed: 1.95, secs: 2.517 }, { speed: 1.97, secs: 2.496 }, { speed: 2, secs: 2.453 }];
  assert.equal(nextFitSpeed(fast, 2.5, 1.48, 0.01), 1.97);
  assert.equal(nextFitSpeed(fast.slice(0, 1).concat(fast.slice(3)), 2.5, 1.48, 0.01), 1.48);
  // Nor one faster than a reading that already fits.
  assert.equal(nextFitSpeed(readHeart(1, 0.85), 5.3, 1.1, 0.03), 0.93);
});

test('fitting settles on the reading that fills the block best without running over', () => {
  assert.equal(bestFit(readHeart(1, 0.9, 0.95), 5.3, 0.03), 0.95); // 5.25 fits; 5.44 runs over
  assert.equal(bestFit(readHeart(1, 0.9, 0.95), 5.45, 0.03), 0.9); // 5.44 fits now
  assert.equal(bestFit(readHeart(1, 1.3), 4, 0.03), 1.3); // none fits: the shortest
  // Speeds before the base speed come back to the block's own 1% steps.
  assert.equal(bestFit([{ speed: 1.155 / 1.05, secs: 3 }], 3.1), 1.1);
  // Read at a speed between the steps, such as with another base speed: that speed, as
  // the nearest step has no reading, and its length would only be an estimate.
  assert.equal(bestFit([{ speed: 0.82 / 0.9, secs: 5.3 }], 5.5), 0.82 / 0.9);
  assert.equal(bestFit([], 3), null);
});

test('readings by voices with different rates are brought to one rate for the export', () => {
  const s = Int16Array.from([0, 100, 200, 300]);
  assert.equal(resample(s, 22050, 22050), s);
  const up = resample(s, 2, 4);
  assert.equal(up.length, 8);
  assert.deepEqual([...up.slice(0, 7)], [0, 50, 100, 150, 200, 250, 300]);
  assert.deepEqual([...resample(Int16Array.from([0, 10, 20, 30]), 4, 2)], [0, 20]);
  assert.equal(resample(new Int16Array(22050), 22050, 24000).length, 24000);
});

test('a reading picked up partway starts at the word it would have reached', async () => {
  const { wordsFrom } = await import('../app/js/tts.js');
  const text = 'one two three four five six seven eight nine ten';
  assert.equal(wordsFrom(text, 0), text);
  assert.equal(wordsFrom(text, 0.5), 'six seven eight nine ten');
  assert.equal(wordsFrom(text, 0.95), 'ten');
  // Never nothing, even right at the end.
  assert.equal(wordsFrom(text, 1.5), 'ten');
  assert.equal(wordsFrom('<i>one</i>  two\nthree', 0.4), 'two three');
});

test('a reading’s length stops where the voice does, not at the silence after it', async () => {
  const rate = 24000, voice = rate * 2, quiet = rate / 2;
  // Two seconds of voice, a 30 ms fade, then near-silence as Google ends its readings.
  const samples = Int16Array.from({ length: voice + quiet }, (_, i) =>
    i < voice ? Math.round(8000 * Math.sin(i / 10)) : i < voice + 720 ? Math.round(300 * Math.sin(i / 10)) : (i % 2 ? 2 : -2));
  const wav = readWav(await writeWav(samples, rate).arrayBuffer());
  assert.ok(wav.secs > 2.03 && wav.secs < 2.1, `${wav.secs}`);
  assert.equal(wav.samples.length, samples.length, 'all of it still plays');
  assert.equal(voiceEnd(new Int16Array(rate), 1, rate), 1, 'silence keeps its length');
  assert.equal(voiceEnd(Int16Array.from({ length: rate }, (_, i) => 9000 * Math.sin(i)), 1, rate), 1, 'voice to the end');
  // Stereo: frames, not samples.
  const stereo = new Int16Array(rate * 2); for (let i = 0; i < rate; i++) stereo[i] = 9000 * Math.sin(i);
  assert.ok(Math.abs(voiceEnd(stereo, 2, rate) - 0.55) < 0.011);
});

test('Google gets a block’s line breaks, so it pauses between paragraphs as Frazier does', () => {
  assert.equal(spokenLines('Cast of Characters\nDominic:  Peter Dobson \r\n\n  Hannah: Jessica Steen'), 'Cast of Characters\nDominic: Peter Dobson\nHannah: Jessica Steen');
  assert.equal(spokenLines('One line, <i>no</i> breaks.'), 'One line, no breaks.');
  // Notes are taken out before lines are split, even a note over two lines.
  assert.equal(spokenLines('Credits [check\nspelling] roll.\nFeaturing', true), 'Credits roll.\nFeaturing');
  assert.equal(spokenLines('[only a note]\n', true), '');
  assert.equal(spoken('Cast\nDominic'), 'Cast Dominic', 'other voices still read it as one line');
});

test('a reading counts as too long only past its block’s end and a tenth of a second', () => {
  // Readings are measured to the voice plus a short fade; Frazier's block ends stop on the voice.
  assert.equal(runsPast(4.074, 4.013), false, 'measured 0.06 s over a Frazier block: fits');
  assert.equal(runsPast(2.1, 2), false);
  assert.equal(runsPast(2.11, 2), true);
  assert.equal(runsPast(3.2, 2), true);
});

test('a block’s lines are read apart and joined half a second apart, as in Frazier', async () => {
  const rate = 24000;
  // A line: voice for `secs`, then the near-silence Google ends with.
  const line = (secs, tail = 0.4) => writeWav(Int16Array.from({ length: Math.round((secs + tail) * rate) }, (_, i) =>
    (i < secs * rate ? Math.round(8000 * Math.sin(i / 10)) : (i % 2 ? 2 : -2))), rate).arrayBuffer();
  const joined = readWav(await joinLines([await line(0.8), await line(1.5, 0.1), await line(2)]));
  // 0.8 + 0.5, 1.5 + 0.5 (padded past its short tail), then the last line whole.
  assert.ok(Math.abs(joined.samples.length / rate - (0.8 + LINE_GAP + 1.5 + LINE_GAP + 2.4)) < 0.011, `${joined.samples.length / rate}`);
  assert.ok(Math.abs(joined.secs - (0.8 + 0.5 + 1.5 + 0.5 + 2 + 0.05)) < 0.011, `${joined.secs}`);
  assert.ok(Math.abs(joined.samples[Math.round(1.1 * rate)]) < 10, 'silence in the gap');
  const one = await line(1);
  assert.equal(await joinLines([one]), one, 'one line comes back as it was');
});

test('Google’s silence before the voice is cut, so the voice starts on the block’s start', async () => {
  const rate = 24000, lead = rate * 0.06, voice = rate;
  // 60 ms of near-silence, as Google starts its readings, then a second of voice.
  const samples = Int16Array.from({ length: lead + voice }, (_, i) => (i < lead ? (i % 2 ? 2 : -2) : Math.round(8000 * Math.sin(i / 10))));
  assert.equal(voiceStart(samples, 1, rate), lead);
  assert.equal(voiceStart(new Int16Array(rate), 1, rate), 0, 'silence: nothing to cut');
  const cut = readWav(await withoutLeadIn(await writeWav(samples, rate).arrayBuffer()));
  assert.equal(cut.samples.length, voice);
  assert.equal(cut.samples[0], samples[lead]);
  assert.equal(cut.secs, 1, 'only as long as the voice');
  // A reading that starts at once, or isn't a WAV file, comes back as it was.
  const prompt = await writeWav(samples.slice(lead), rate).arrayBuffer();
  assert.equal(await withoutLeadIn(prompt), prompt);
  const junk = new ArrayBuffer(8);
  assert.equal(await withoutLeadIn(junk), junk);
});

test('Kokoro’s silence before the voice is cut too, and saved readings that still have it are cut once', async () => {
  assert.ok(cutsLeadIn('google:en-GB-Standard-A|1|Hello'));
  assert.ok(cutsLeadIn('kokoro:af_heart|1|Hello'));
  assert.ok(!cutsLeadIn('piper:en_GB-alba-medium|1|Hello'), 'Piper starts on its voice');
  // About a third of a second of silence, as Kokoro starts its readings.
  const rate = 24000, lead = rate * 0.32;
  const samples = Int16Array.from({ length: lead + rate }, (_, i) => (i < lead ? 0 : Math.round(8000 * Math.sin(i / 10))));
  const cut = readWav(await withoutLeadIn(await writeWav(samples, rate).arrayBuffer()));
  assert.equal(cut.secs, 1);
  // Saved before: Kokoro's without kokoroStart, Google's without voiceStart. Others never had one.
  assert.equal(leadInCut({ key: 'kokoro:af_heart|1|Hi', voiceStart: true }), false);
  assert.equal(leadInCut({ key: 'kokoro:af_heart|1|Hi', voiceStart: true, kokoroStart: true }), true);
  assert.equal(leadInCut({ key: 'google:en-GB-Standard-A|1|Hi' }), false);
  assert.equal(leadInCut({ key: 'google:en-GB-Standard-A|1|Hi', voiceStart: true }), true);
  assert.equal(leadInCut({ key: 'piper:en_GB-alba-medium|1|Hi' }), true);
});

test('a reading’s key splits into its voice, speed and words, even with bars in them', () => {
  assert.deepEqual(splitReadingKey('piper:en_US-lessac|1.15|Hello there'), { voice: 'piper:en_US-lessac', speed: 1.15, words: 'Hello there' });
  assert.deepEqual(splitReadingKey('piper:x|0.7|A | B |2| C'), { voice: 'piper:x', speed: 0.7, words: 'A | B |2| C' });
  assert.deepEqual(splitReadingKey('odd|voice|1|Words'), { voice: 'odd|voice', speed: 1, words: 'Words' });
  assert.deepEqual(splitReadingKey('google:a|1.5|Two\nlines'), { voice: 'google:a', speed: 1.5, words: 'Two\nlines' });
  assert.equal(splitReadingKey('no speed here'), null);
});

// ---- Amazon Polly

const AWS_EXAMPLE = { region: 'us-east-1', service: 'service', key: 'AKIDEXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY', amzDate: '20150830T123600Z' };
const AWS_HEADERS = { host: 'example.amazonaws.com', 'x-amz-date': AWS_EXAMPLE.amzDate };
const creds = { key: 'AKIDEXAMPLE', secret: 'secret', region: 'ca-central-1' };
const matthew = pollyVoiceList({ Voices: [{ Id: 'Matthew', Name: 'Matthew', Gender: 'Male', LanguageCode: 'en-US', SupportedEngines: ['neural', 'standard', 'generative'] }] })[0];

test('Polly signing matches AWS’s published Signature Version 4 examples', async () => {
  // get-vanilla, post-vanilla and get-vanilla-query-order-key-case from AWS's test suite.
  const sig = (req) => awsSignature({ ...AWS_EXAMPLE, path: '/', headers: AWS_HEADERS, ...req });
  assert.equal(await sig({ method: 'GET' }), 'AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/service/aws4_request, SignedHeaders=host;x-amz-date, Signature=5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31');
  assert.match(await sig({ method: 'POST' }), /Signature=5da7c1a2acd57cee7505fc6676e4e544621c30862966e37dddb68e92efbe5d6b$/);
  assert.match(await sig({ method: 'GET', query: { Param2: 'value2', Param1: 'value1' } }), /Signature=b97d918cfa904a5beff61c982a1b6f458b799221646efd99d3219ec94cdf2500$/);
});

test('A Polly reading asks for MP3 at the block’s speed, in the region of the key', async () => {
  const { url, init } = await pollyRequest('Tom & "Jerry" <run>', matthew, 1.25, creds, new Date('2026-11-06T12:00:00.5Z'));
  assert.equal(url, 'https://polly.ca-central-1.amazonaws.com/v1/speech');
  assert.equal(init.method, 'POST');
  assert.equal(init.credentials, 'omit');
  const body = JSON.parse(init.body);
  assert.equal(body.Engine, 'neural');
  assert.equal(body.VoiceId, 'Matthew');
  assert.equal(body.OutputFormat, 'mp3');
  assert.equal(body.SampleRate, '24000');
  assert.equal(body.TextType, 'ssml');
  assert.equal(body.Text, '<speak><prosody rate="125%">Tom &amp; &quot;Jerry&quot; &lt;run&gt;</prosody></speak>');
  assert.equal(init.headers['x-amz-date'], '20261106T120000Z');
  assert.match(init.headers.authorization, /^AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE\/20261106\/ca-central-1\/polly\/aws4_request, SignedHeaders=content-type;host;x-amz-date, Signature=[0-9a-f]{64}$/);
  assert.equal('host' in init.headers, false); // browsers refuse to set it
});

test('Polly speeds stay in what it accepts, and text can’t break the markup', () => {
  assert.equal(pollyRate(1), 100);
  assert.equal(pollyRate(0.85), 85);
  assert.equal(pollyRate(2.4), 200);
  assert.equal(pollyRate(0.1), 20);
  assert.equal(pollyRate(undefined), 100);
  assert.equal(ssmlText("it's\u0007 a </speak>"), 'it&apos;s  a &lt;/speak&gt;');
  assert.equal(ssmlText('line\none'), 'line\none');
});

test('The voice list request signs the page it asks for', async () => {
  const first = await pollyVoicesRequest(creds, '', new Date('2026-11-06T12:00:00Z'));
  assert.equal(first.url, 'https://polly.ca-central-1.amazonaws.com/v1/voices');
  assert.equal(first.init.body, undefined);
  const next = await pollyVoicesRequest(creds, 'a+b/c=', new Date('2026-11-06T12:00:00Z'));
  assert.equal(next.url, 'https://polly.ca-central-1.amazonaws.com/v1/voices?NextToken=a%2Bb%2Fc%3D');
  assert.notEqual(next.init.headers.authorization, first.init.headers.authorization);
});

test('Polly’s voices become one voice per engine, Neural first, leaving out the rest', () => {
  const list = pollyVoiceList({ Voices: [
    { Id: 'Joanna', Name: 'Joanna', Gender: 'Female', LanguageCode: 'en-US', SupportedEngines: ['standard', 'neural'] },
    { Id: 'Tiffany', Name: 'Tiffany', Gender: 'Female', LanguageCode: 'en-US', SupportedEngines: ['generative'] },
    { Id: 'Lea', Name: 'Léa', Gender: 'Female', LanguageCode: 'fr-FR', SupportedEngines: ['neural'] },
  ] }, ['en-CA']);
  assert.deepEqual(list.map((x) => x.name), ['Polly Neural Joanna, female', 'Polly Standard Joanna, female']);
  assert.deepEqual(list[0].polly, { id: 'Joanna', engine: 'neural' });
  assert.equal(list[0].voiceURI, 'polly:neural:en-US:Joanna');
  assert.equal(list[0].localService, false);
  assert.equal(makesAudio(list[0]), true);
  // No voices in the user's languages: all of them are offered.
  assert.equal(pollyVoiceList({ Voices: [{ Id: 'Lea', Name: 'Léa', LanguageCode: 'fr-FR', SupportedEngines: ['neural'] }] }, ['en'])[0].name, 'Polly Neural Léa');
  assert.deepEqual(pollyVoiceList(null), []);
});

test('The Polly regions without Neural voices only offer Standard ones, and say so', () => {
  const joanna = { Voices: [{ Id: 'Joanna', Name: 'Joanna', Gender: 'Female', LanguageCode: 'en-US', SupportedEngines: ['standard', 'neural'] }] };
  const engines = (region) => pollyVoiceList(joanna, ['en'], region).map((v) => v.polly.engine);
  assert.deepEqual(engines('ca-central-1'), ['neural', 'standard']);
  assert.deepEqual(engines('us-east-2'), ['standard']);
  assert.deepEqual(engines('eu-north-1'), ['standard']);
  const label = (id) => pollyRegionLabel(POLLY_REGIONS.find(([r]) => r === id));
  assert.equal(label('us-east-2'), 'US East (Ohio), us-east-2 (Standard voices only)');
  assert.equal(label('ca-central-1'), 'Canada (Central), ca-central-1');
});

test('Polly voices sit in their own group, and are kept like Google’s', () => {
  const groups = groupVoices([matthew, v('Google UK', 'en-GB', false)]);
  assert.deepEqual(groups.map(([label, list]) => [label, list.length]).filter(([, n]) => n), [
    ['Amazon Polly: the text is sent to Amazon', 1], ['Online: the text is sent to the provider', 1]]);
  const entries = [
    { key: 'polly:neural:en-US:Matthew|1|Old', bytes: 50, at: 1 },
    { key: 'piper:en_US-lessac-medium|1|New', bytes: 50, at: 2 },
  ];
  assert.deepEqual(overCap(entries, 60), ['piper:en_US-lessac-medium|1|New']);
});

test('A missing Polly voice says what to do', () => {
  assert.equal(voiceLabel('polly:neural:en-US:Matthew'), 'Polly Neural Matthew (en-US)');
  assert.equal(voiceLabel('polly:standard:en-GB:Amy'), 'Polly Standard Amy (en-GB)');
  assert.match(missingVoiceAdvice('polly:neural:en-US:Matthew'), /Add your AWS key/);
  assert.match(missingVoiceAdvice('polly:neural:en-US:Matthew', { pollyKey: true }), /doesn’t offer it/);
});

test('Amazon’s errors become something to act on', async () => {
  const answer = (status, type, message) => ({ status, headers: new Headers({ 'x-amzn-ErrorType': type }), json: async () => ({ message }) });
  assert.match(await pollyFailure(answer(403, 'UnrecognizedClientException:http://x', 'nope')), /didn’t accept the access key/);
  assert.match(await pollyFailure(answer(403, 'InvalidSignatureException', 'The request signature we calculated does not match')), /secret key/);
  assert.match(await pollyFailure(answer(403, 'InvalidSignatureException', 'Signature expired')), /clock/);
  assert.match(await pollyFailure(answer(403, 'AccessDeniedException', 'User is not authorized')), /not authorized.*budget/);
  // AWS's own limit on new accounts, not the user's budget.
  const blocked = await pollyFailure(answer(403, 'AccessDeniedException', 'not authorized to perform: polly:DescribeVoices with an explicit deny in a service control policy'));
  assert.match(blocked, /home region/);
  assert.doesNotMatch(blocked, /budget/);
  assert.match(await pollyFailure(answer(400, 'EngineNotSupportedException', 'x')), /region/);
  assert.equal(await pollyFailure(answer(500, 'ServiceFailureException', 'Oops')), 'Amazon answered 500: Oops');
  assert.equal(pollyThrottled(answer(400, 'ThrottlingException', 'x')), true);
  assert.equal(pollyThrottled({ status: 429, headers: new Headers() }), true);
  assert.equal(pollyThrottled(answer(400, 'InvalidSsmlException', 'x')), false);
});

test('Every Polly region is allowed by the page’s security rules, in both copies', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const file of ['app/index.html', 'nginx.conf']) {
    const rules = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    for (const [region] of POLLY_REGIONS) assert.ok(rules.includes(`https://${pollyHost(region)}`), `${region} in ${file}`);
    assert.equal(rules.includes('*.amazonaws.com'), false);
  }
});

test('the Language menu lists each language once, the user’s own first', () => {
  const langs = voiceLanguages([...voices, v('Thorsten', 'de_DE', true), v('Odd', '', true)], 'fr-CA');
  assert.deepEqual(langs.map((l) => l.code), ['fr', 'en', 'de']);
  assert.equal(langs.find((l) => l.code === 'en').count, 4);
  assert.equal(langs.find((l) => l.code === 'en').name, 'English');
  assert.equal(baseLang({ lang: 'en_GB' }), 'en');
});

test('filtering by language keeps every English voice, and the one chosen', () => {
  assert.deepEqual(inLanguage(voices, 'en').map((x) => x.name), ['Zed', 'Google UK', 'Alex', 'Anna']);
  assert.deepEqual(inLanguage(voices, 'fr', 'Zed').map((x) => x.name), ['Zed', 'Amélie']);
  assert.equal(inLanguage(voices, '').length, voices.length);
});

test('voices that stop getting faster have a top speed, base speed included', async () => {
  const { topSpeedAt, MAX_SPEED } = await import('../app/js/tts.js');
  // Kokoro reads at most twice its normal speed.
  assert.equal(topSpeedAt('kokoro', 1), 2);
  assert.equal(topSpeedAt('kokoro', 1.2), 1.66);
  assert.equal(topSpeedAt('kokoro', 0.8), MAX_SPEED);
  // Piper hardly gets faster past +50%.
  assert.equal(topSpeedAt('piper', 1), 1.5);
  assert.equal(topSpeedAt('piper', 1.3), 1.15);
  assert.equal(topSpeedAt('piper', 0.5), MAX_SPEED);
  // Other voices go as fast as any block can.
  assert.equal(topSpeedAt(null, 1.5), MAX_SPEED);
  assert.equal(topSpeedAt('google', 1), MAX_SPEED);
});

test('Kokoro reads no slower than half its normal speed, base speed included', async () => {
  const { lowSpeedAt, MIN_SPEED } = await import('../app/js/tts.js');
  assert.equal(lowSpeedAt('kokoro', 1), MIN_SPEED);
  assert.equal(lowSpeedAt('kokoro', 0.6), 0.84);
  assert.equal(lowSpeedAt('kokoro', 0.5), 1);
  // Piper and others keep getting slower.
  assert.equal(lowSpeedAt('piper', 0.5), MIN_SPEED);
  assert.equal(lowSpeedAt(null, 0.5), MIN_SPEED);
});

test('new projects start with the voice and base speed kept for them', () => {
  assert.equal(tts.fresh, null, 'none kept until Use for new projects is clicked');
  assert.equal(freshReading(null), null);
  assert.equal(freshReading({ voice: '', base: 1.1 }), null);
  assert.equal(freshReading({ voice: 7 }), null);
  assert.deepEqual(freshReading({ voice: 'piper:en_US-lessac-medium', base: 1.1 }), { voice: 'piper:en_US-lessac-medium', base: 1.1 });
  // A base speed out of range, or missing, is normal speed.
  assert.deepEqual(freshReading({ voice: 'Alex', base: 9 }), { voice: 'Alex', base: 1 });
  assert.deepEqual(freshReading({ voice: 'Alex' }), { voice: 'Alex', base: 1 });
  const f = { voice: 'Alex', base: 1.1 };
  assert.equal(isFreshReading(f, 'Alex', 1.1), true);
  assert.equal(isFreshReading(f, 'Alex', 1), false);
  assert.equal(isFreshReading(f, 'Anna', 1.1), false);
  assert.equal(isFreshReading(null, 'Alex', 1.1), false);
});

test('the block at the playhead is read ahead too, then the next few soon after it', () => {
  const b = (id, start, end, extra = {}) => ({ id, start, end, ...extra });
  const blocks = [b(4, 40, 44), b(1, 1, 3), b(2, 5, 9), b(3, 12, 14), b(5, 6, 7, { skip: true })];
  const ids = (t, o) => blocksToReadAhead(blocks, t, o).map((c) => c.id);
  // Paused or played from inside a block, its own reading is wanted first.
  assert.deepEqual(ids(6, { wanted: (c) => !c.skip }), [2, 3]);
  assert.deepEqual(ids(6), [2, 5, 3]);
  // At a block's start, it's the one at the playhead.
  assert.deepEqual(ids(5), [2, 5, 3]);
  // Between blocks, only those ahead: the nearest first, within the time and count.
  assert.deepEqual(ids(0), [1, 2]);
  assert.deepEqual(ids(10), [3]);
  assert.deepEqual(ids(10, { secs: 40 }), [3, 4]);
  assert.deepEqual(ids(10, { secs: 40, count: 1 }), [3]);
  // Past a block's end, it isn't read again.
  assert.deepEqual(ids(14, { secs: 40 }), [4]);
});

test('a custom speed is typed as a percentage, faster or slower', async () => {
  const { typedSpeed, speedPercent } = await import('../app/js/tts.js');
  assert.equal(typedSpeed('+8'), 1.08);
  assert.equal(typedSpeed(' 8 % '), 1.08);
  assert.equal(typedSpeed('−5'), 0.95, 'a typographic minus too');
  assert.equal(typedSpeed('-5'), 0.95);
  assert.equal(typedSpeed('0'), 1);
  assert.equal(typedSpeed('15'), 1.15, 'the same as the menu’s own speed');
  for (const t of ['', '%', '+', 'fast', null]) assert.equal(typedSpeed(t), null);
  assert.deepEqual([1.08, 0.95, 1, 0.82 / 0.9].map(speedPercent), ['+8', '−5', '0', '−9']);
  for (let p = -50; p <= 100; p++) assert.equal(speedPercent(typedSpeed(String(p))), `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)}`);
});

test('1% steps land on whole percents, from between them too', async () => {
  const { nudgeSpeed } = await import('../app/js/tts.js');
  let s = 0.5;
  for (let p = 51; p <= 200; p++) { s = nudgeSpeed(s, 1); assert.equal(s, p / 100); }
  for (let p = 199; p >= 50; p--) { s = nudgeSpeed(s, -1); assert.equal(s, p / 100); }
  assert.equal(nudgeSpeed(0.82 / 0.9, 1), 0.92);
  assert.equal(nudgeSpeed(0.82 / 0.9, -1), 0.91);
});
