#!/usr/bin/env bash
# Makes the Kokoro model files the web version downloads, in DIR, to upload to Hugging Face:
# the full-precision model with its weights moved into files of up to 90 MB beside it, which
# transformers.js loads as "external data" (model.onnx_data, model.onnx_data_1, ...). That
# takes less of the browser's memory than one file. It also writes a README.md saying where
# the model came from.
#
#   scripts/kokoro-model.sh DIR
#
# Only needed to change the model. Afterwards, upload DIR, then set MODEL_FILES_REV and the
# checksums in scripts/web-kokoro.sh.
# Half precision (fp16) is smaller but reads some blocks as silence, so it isn't used.
# Needs python3, for the onnx package: 3.12 or another version onnx has a ready-made install for.
set -euo pipefail

out="${1:?usage: scripts/kokoro-model.sh DIR}"
mkdir -p "$out"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

ONNX=onnx==1.17.0
MODEL=onnx-community/Kokoro-82M-v1.0-ONNX
MODEL_REV=1939ad2a8e416c0acfeecc08a694d14ef25f2231 # huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX

curl -sSfL --retry 3 -o "$work/model.onnx" "https://huggingface.co/$MODEL/resolve/$MODEL_REV/onnx/model.onnx"
echo "8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb  $work/model.onnx" | shasum -a 256 -c --quiet -

python3 -m venv "$work/py"
"$work/py/bin/pip" install --quiet --disable-pip-version-check "$ONNX"
"$work/py/bin/python" - "$work/model.onnx" "$out" <<'PY'
import os, sys
import onnx
from onnx.external_data_helper import set_external_data
src, out = sys.argv[1], sys.argv[2]
LIMIT = 90 * 1024 * 1024
model = onnx.load(src)
names, files, size = [], {}, 0
for t in model.graph.initializer:
    n = len(t.raw_data)
    if n < 1024:
        continue  # small ones stay in the model
    if not names or size + n > LIMIT:
        names.append("model.onnx_data" + (f"_{len(names)}" if names else ""))
        files[names[-1]] = open(os.path.join(out, names[-1]), "wb")
        size = 0
    f = files[names[-1]]
    set_external_data(t, location=names[-1], offset=f.tell(), length=n)
    f.write(t.raw_data)
    t.ClearField("raw_data")
    size += n
for f in files.values():
    f.close()
onnx.save_model(model, os.path.join(out, "model.onnx"))
PY

cat > "$out/README.md" <<MD
---
license: apache-2.0
base_model: hexgrad/Kokoro-82M
---
The model from [$MODEL](https://huggingface.co/$MODEL), by hexgrad, with its weights moved
into separate files of up to 90 MB so a browser can load it in parts. Nothing else is changed.
Used by [Scribecue](https://github.com/kyle95wm/Scribecue).
MD
(cd "$out" && shasum -a 256 model.onnx*)
