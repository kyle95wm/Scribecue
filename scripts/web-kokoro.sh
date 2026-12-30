#!/usr/bin/env bash
# Fetches Kokoro text to speech for the web version of Scribecue into DIR/kokoro:
# transformers.js and the ONNX Runtime build it runs on (WebGPU), kokoro-js, which turns
# text into what the model reads, espeak-ng's phonemizer, and Kokoro's English voices. The
# Pages workflow runs it. The model is on Hugging Face, at a fixed revision, as GitHub Pages
# has little room left: browsers download it from there and check it
# (app/js/voicefiles.js). Every file is checked against the checksum below.
#
#   scripts/web-kokoro.sh DIR
#
# To change versions, update the names and checksums together. scripts/kokoro-model.sh makes
# the model's files. The weights are in files of up to 90 MB, loaded as "external data",
# which takes less of the browser's memory than one file.
set -euo pipefail

out="${1:?usage: scripts/web-kokoro.sh DIR}/kokoro"
mkdir -p "$out"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

TRANSFORMERS=@huggingface/transformers@4.3.1
ORT=onnxruntime-web@1.31.0-dev.20260914-8d85527a0 # the version transformers.js was built with
KOKORO_JS=kokoro-js@1.2.1
PHONEMIZER=phonemizer@1.2.1
MODEL=onnx-community/Kokoro-82M-v1.0-ONNX
MODEL_REV=1939ad2a8e416c0acfeecc08a694d14ef25f2231 # huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX
# Our copy of the model, split up by scripts/kokoro-model.sh.
MODEL_FILES=KyleADVoice/kokoro-82m-web
MODEL_FILES_REV=b825e013a625f015be470f38833ef4a32bd09355
# The English voices, with checksums: kokoro-js only reads US and UK English. The first is
# the default.
VOICES="
af_heart d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b
af_alloy c4a6b876047fd7fb472edf4ebd63cfac7c3b958a7cae7c106e8f038ca6308c45
af_aoede 4a004c33430762e2461eedb2013fad808ef4ab3121f5300f554476caf58d8361
af_bella f69d836209b78eb8c66e75e3cda491e26ea838a3674257e9d4e5703cbaf55c8b
af_jessica a240a5e3c15b43563d6e923bdca8ef5613a23471d9b77653694012435df23bd8
af_kore 9be5221b6a941c04b561959b8ff0b06e809444dcc4ab7e75a7b23606f691819e
af_nicole cd2191ab31b914ed7b318416b0e4440fdf392ddad9106a060819aa600a64f59a
af_nova 18778272caa0d0eebaea251c35fd635f038434f9eee5e691d02a174bd328414f
af_river 00a2bcf82b1d86e8f19902ede58c65ccf6c0e43b44b7d74fad54e5d8933c9c30
af_sarah 4409fbc125afabacc615d94db5398d847006a737b0247d6892b7a9a0007a2f0a
af_sky 4435255c9744f3f31659e0d714ab7689bf65d9e77ec1cce060f083912614f0b9
am_adam 162b035ed91cfc48b6046982184c645f72edcdd1b82843347f605d7bf7b15716
am_echo 3968b92c3c4cd1c4416dbded36c13eaa388a90d5788d02a13e4d781f5f8cf3c3
am_eric e8b5be17edd1e3636901ce7598baafe2dc8dd8ff707a0c23bf9e461add7e2832
am_fenrir c27989f741f7ee34d273a39d8a595cc0837d35f5ced9a29b7cc162614616df43
am_liam 52403be32fd047c6a44517cb0bcd6b134f2a18baa73e70ef41651e0eab921ade
am_michael 1d1f21dd8da39c30705cd4c75d039d265e9bc4a2a93ed09bc9e1b1225eb95ba1
am_onyx da5d135b424164916d75a68ffb4c2abce3d7d5ccc82dd1ee6cf447ce286145e6
am_puck fcf73c989033e9233e0b98713eca600c8c74dcc1614b37009d5450ff4a2274a0
am_santa 61150cf726ab6c5ed7a99f90a304f91f5a72c00c592e89ec94e5df11c319227a
bf_alice 08afa6ba24da61ea5e8efa139e5aadc938d83f0a6da5a900adaf763ac1da5573
bf_emma 669fe0647f9dd04fcab92f1439a40eeb4c8b4ab1f82e4996fe3d918ce4a63b73
bf_isabella 3754352c4aaa46d17f27654ab7518d65b62ad6163a0f55a5f4330c2da2c4e94f
bf_lily 5e0ee32ebe64a467124976b14e69590746f1c4ce41a12b587a50c862edfea335
bm_daniel 6b3194bbceffb746733cbc22c8f593dd44e401a71d53895a2dca891bc595a1e8
bm_fable f889083196807b4adb15e9204252165f503b8d33d3982e681c52443c49d798f1
bm_george c4b235a4c1f2cd3b939fed08b899ce9385638b763f7b73a59616c4fc9bd6c9bc
bm_lewis b8f671cef828c30e66fdf0b0756a76bba58f6bb3398cbbf27058642acbcedb97
"

check() { # file sha256
  echo "$2  $1" | shasum -a 256 -c --quiet - || { echo "Checksum mismatch: $1" >&2; exit 1; }
}

(cd "$work" && npm pack --silent "$TRANSFORMERS" "$ORT" "$KOKORO_JS" "$PHONEMIZER" >/dev/null)
for p in tf:huggingface-transformers ort:onnxruntime-web kj:kokoro-js ph:phonemizer; do
  mkdir "$work/${p%%:*}"
  tar -xzf "$work/${p#*:}"-*.tgz -C "$work/${p%%:*}"
done
cp "$work/tf/package/dist/transformers.min.js" "$out/"
cp "$work/ort/package/dist/ort-wasm-simd-threaded.asyncify.mjs" "$work/ort/package/dist/ort-wasm-simd-threaded.asyncify.wasm" "$out/"
cp "$work/ph/package/dist/phonemizer.js" "$out/"
# kokoro-js imports by package name, which a browser can't follow: point it at the files
# beside it. Node's path and fs are only used to read voices from disk; Scribecue's worker
# hands it its own (kokoroFiles in kokoro-worker.js).
sed -e 's#from"@huggingface/transformers"#from"./transformers.min.js"#' \
  -e 's#from"phonemizer"#from"./phonemizer.js"#' \
  -e 's#import s from"path";import i from"fs/promises";#const s={resolve:(a,b)=>b.replace(/^\\.\\.\\//,"")},i=globalThis.kokoroFiles;#' \
  "$work/kj/package/dist/kokoro.js" > "$out/kokoro.js"
check "$out/transformers.min.js" 8d6716d9086f57c30a4bf367dba61b887593573c770c454465e8019b2703e743
check "$out/ort-wasm-simd-threaded.asyncify.mjs" 0966b6105cd936744498aa60df7a22cbd47af3374dbc64a9ab561c08a71e3611
check "$out/ort-wasm-simd-threaded.asyncify.wasm" 49871f5a4409519797e127440868a6d1923339d9185907f301a5b2a1d90af082
check "$out/phonemizer.js" 193481f474f7c1ea81df3195d18b45df8ef7254dbdccb3f193d60215c4897bec
check "$out/kokoro.js" cf67ae98a5efcd5c062df179b7e90a157c177451c6c4ad45cfebe0f313178125

sums="
config.json df34b4f930b23447cd4dc410fabfb42eb3f24e803e6c3f97d618fb359380a36f
tokenizer.json 77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34
tokenizer_config.json be1cb066d6ef6b074b3f15e6a6dd21ac88ff3cdaedf325f0aaed686c70f75d20
"
files=()
mkdir -p "$out/models/$MODEL"
while read -r name sum; do
  [ -n "$name" ] || continue
  f="$out/models/$MODEL/$name"
  [ -f "$f" ] || curl -sSfL --retry 3 -o "$f" "https://huggingface.co/$MODEL/resolve/$MODEL_REV/$name"
  check "$f" "$sum"
  files+=("\"models/$MODEL/$name\"")
done <<< "$sums"

# The model itself stays on Hugging Face. Each file is downloaded here too, to be sure it's
# still there and is the one expected, but isn't kept.
from=()
model_bytes=0
chunks=0
converted="
model.onnx 06b9e376683bd7db447ee8ebbd94833d65b97e626e639c8ddf2ba83e7492e9fb
model.onnx_data 19673885a695a614b86802e604f6f35e357bc97ae84c250188348608f23db183
model.onnx_data_1 2b1ed47610cc1dc836cc76f825f38ee23a74c2c1d51ffda62839a8f80b09abcb
model.onnx_data_2 c2661941ed54dc1a4e81e96fd253972ef85443b04a1acf6bf4cc9378d44e3c51
model.onnx_data_3 f4542dbe591e36847e1e43237c2398056489b851c564c5ad158af569f3908819
"
while read -r name sum; do
  [ -n "$name" ] || continue
  link="https://huggingface.co/$MODEL_FILES/resolve/$MODEL_FILES_REV/$name"
  curl -sSfL --retry 3 -o "$work/$name" "$link"
  check "$work/$name" "$sum"
  model_bytes=$((model_bytes + $(wc -c < "$work/$name")))
  case "$name" in model.onnx_data*) chunks=$((chunks + 1)) ;; esac
  files+=("\"models/$MODEL/onnx/$name\"")
  from+=("\"models/$MODEL/onnx/$name\": {\"url\": \"$link\", \"sha256\": \"$sum\"}")
done <<< "$converted"

mkdir -p "$out/voices"
voices=()
while read -r v sum; do
  [ -n "$v" ] || continue
  f="$out/voices/$v.bin"
  [ -f "$f" ] || curl -sSfL --retry 3 -o "$f" "https://huggingface.co/$MODEL/resolve/$MODEL_REV/voices/$v.bin"
  check "$f" "$sum"
  files+=("\"voices/$v.bin\"")
  voices+=("\"$v\"")
done <<< "$VOICES"
files+=('"transformers.min.js"' '"ort-wasm-simd-threaded.asyncify.mjs"' '"ort-wasm-simd-threaded.asyncify.wasm"' '"phonemizer.js"' '"kokoro.js"')

# What the web version downloads, with the total size in bytes.
bytes=$(find "$out" -type f ! -name kokoro.json -exec stat -c %s {} + 2>/dev/null || find "$out" -type f ! -name kokoro.json -exec stat -f %z {} +)
total=$(echo "$bytes" | awk -v m="$model_bytes" '{ s += $1 } END { printf "%d", s + m }')
(IFS=,; printf '{"model": "%s", "bytes": %s, "chunks": %s, "voices": [%s], "files": [%s], "from": {%s}}\n' "$MODEL" "$total" "$chunks" "${voices[*]}" "${files[*]}" "${from[*]}") > "$out/kokoro.json"
echo "Kokoro for the web: $(du -sh "$out" | cut -f1) in $out"
