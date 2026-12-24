// More Piper voices for the web version. GitHub Pages has no room for them next to the
// four Scribecue's own site has (scripts/web-piper.sh), so the browser downloads these
// from Hugging Face, and only when someone picks one. The revision is fixed, and
// piper-worker.js checks each file against its checksum before keeping it.
//
// Only voices whose recordings are in the public domain or CC0, going by their model
// cards. Try a voice in the browser before adding it: only its first speaker is used.
const REV = '5041a7a49ae5b3a0f30e6837769eb03fdbb231bd'; // the same as scripts/web-piper.sh
const REPO = `https://huggingface.co/rhasspy/piper-voices/resolve/${REV}`;

// bytes: the .onnx file's size. model, config: the SHA-256 of the .onnx and .onnx.json.
export const MORE_VOICES = {
  'en_GB-cori-medium': {
    bytes: 63531379,
    model: '1899f98e5fb8310154f3c2973f4b8a929ba7245e722b3d3a85680b833d95f10d',
    config: 'e262c16d7f192f69d4edd6b4ef8a5915379e67495fcc402f1ab15eeb33da3d36',
  },
  'en_US-bryce-medium': {
    bytes: 63531379,
    model: 'dc9caa6c313199ffb5ac698b6e542fa6cba388aeaf2731e25262e33b9810aef1',
    config: '7ceb1bc4af6d4e41b6d1edbb86c67e91e01eaa71f66db4cd0ae92ac704d415be',
  },
  'en_US-joe-medium': {
    bytes: 63201294,
    model: '58afce0321b8d9c46d7cdf9c16500cc55a793b4220212dba6b70fb788b3baf06',
    config: '3d6d5410b3795cb1950595247ef8f06190719e6fdbfa3a2356d8ec368e1aad33',
  },
  'en_US-john-medium': {
    bytes: 63531379,
    model: '789c6c875726e627ddee93d51d8727859abe9c091c3d141591f4b83c2072e988',
    config: 'af60f177b6b550f3d7a302720c0fb89e7f94a82b5dca464775ef63b1c69ba09a',
  },
  'en_US-kristin-medium': {
    bytes: 63531379,
    model: '5849957f929cbf720c258f8458692d6103fff2f0e3d3b19c8259474bb06a18d4',
    config: '5681426d4aead22195de70531eeeeddb46493cfaffc5764b2ea3db73428b651c',
  },
  'en_US-ljspeech-medium': {
    bytes: 63531379,
    model: '6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22',
    config: '141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860',
  },
  'en_US-norman-medium': {
    bytes: 63531379,
    model: 'b9739443232a80a59c7d18810dd856899bf16a7964725f5ab81ea49b1351cb71',
    config: '6c2db7f558a4a8deb9fe822583c1c5105f6c4e834dd0f9de8ad17a888ee9fe1d',
  },
};

// Where one of these voices' files comes from, and its checksum: "en_US-joe-medium.onnx"
// or "….onnx.json". Null for any other file, which comes from Scribecue's own site.
export function moreFile(name) {
  const m = /^((\w+?)_\w+-(\w+)-(\w+))\.onnx(\.json)?$/.exec(name);
  const v = m && Object.hasOwn(MORE_VOICES, m[1]) && MORE_VOICES[m[1]];
  if (!v) return null;
  const [, id, lang, speaker, quality, json] = m;
  return { url: `${REPO}/${lang}/${id.split('-')[0]}/${speaker}/${quality}/${name}`, sha256: json ? v.config : v.model };
}

// Said wherever one of these voices is about to be downloaded.
export const MORE_NOTE = 'comes from Hugging Face, which sees your IP address and the voice you chose, but never your script';
