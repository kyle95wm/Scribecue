// Where the web version's voice files come from. The big ones, Piper's voices and Kokoro's
// model, are on Hugging Face, as GitHub Pages has little room left; the rest are on
// Scribecue's own site. voices.json and kokoro.json (scripts/web-piper.sh and
// web-kokoro.sh) say which: from: { name: { url, sha256 } }. A file is stored under its
// address on Scribecue's site either way, so voices downloaded before the move still work.

// Asks for a file. Hugging Face isn't told which page is asking, and its answer isn't kept
// in the browser's own cache too, as the voice is stored by whoever asked.
export async function getFile(name, siteUrl, from) {
  const far = from?.[name];
  const r = far
    ? await fetch(far.url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .catch(() => { throw new Error('couldn’t reach Hugging Face, where the voices come from'); })
    : await fetch(siteUrl, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`couldn’t download ${name} (${r.status})`);
  return r;
}

// A file from another site is only kept if it's exactly the one expected.
export async function checkFile(name, blob, from) {
  const far = from?.[name];
  if (!far) return;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
  if ([...hash].map((b) => b.toString(16).padStart(2, '0')).join('') !== far.sha256) {
    throw new Error('a file wasn’t the one expected. Try again later');
  }
}
