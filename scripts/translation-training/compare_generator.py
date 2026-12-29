"""Compare a local training checkpoint against the unchanged browser decoder.

Run with an isolated unpacked snapshot of the desired site revision.
Both servers bind only to the loopback interface. No files are patched.
"""

import argparse
import base64
import hashlib
import json
import sys
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from evaluate_translation_prose import summary, translate
from fit_generator import SPLITS
from packed_network import PACKS, Net, attr, layers, torch
from prepare import read, workspace
from translation_screen import validate


def pack(file):
    records = []
    with np.load(file, allow_pickle=False) as deltas:
        for i, row in enumerate(layers):
            if i < 4:
                continue
            for field, offset in zip(attr, row):
                if field.startswith("w") or field == "bk":
                    continue
                v = deltas[f"{i}_{field}"]
                if (
                    v.shape != (1536 if field == "b1" else 384,)
                    or not np.isfinite(v).all()
                ):
                    raise ValueError(field)
                scale = float(abs(v).max() / 127)
                if not scale:
                    continue
                encoded = base64.b64encode(
                    np.rint(v / scale).astype("int8").tobytes()
                ).decode("ascii")
                records.append([offset, scale, encoded])
    if not records:
        raise ValueError("Empty checkpoint")
    return json.dumps(records, separators=(",", ":"))


def worker(site, lang, file, speech=False):
    registry = json.loads((site / "translator/models.json").read_text())
    model = next(row for row in registry if row["from"] == lang)["files"]["model"]
    if model["expectedSha256Hash"] != PACKS[lang]:
        raise ValueError("Unexpected model layout")
    code = (site / "translator/ranked-worker.js").read_text()
    run = " decoder=await create("
    if code.count(run) != 1:
        raise ValueError("Unexpected decoder")
    # device.js checks the original model before transferring its private
    # buffer to the worker. Blend only that buffer, never a cached file.
    patch = """ if(from===LANG){
  for(const [offset,scale,b] of DATA){
   const d=Int8Array.from(atob(b),c=>c.charCodeAt(0));
   const v=new Float32Array(files.model,offset,d.length);
   for(let i=0;i<v.length;i++)v[i]+=scale*d[i]*BLEND;
  }
 }
"""
    return code.replace(
        run,
        patch.replace("BLEND", "1.0" if speech else "0.6")
        .replace("LANG", json.dumps(lang))
        .replace("DATA", pack(file))
        + run,
    ).encode()


@contextmanager
def serve(root, replacement=None):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def send_head(self):
            if (
                replacement
                and urlsplit(self.path).path == "/translator/ranked-worker.js"
            ):
                self.send_response(200)
                self.send_header("Content-Type", "text/javascript")
                self.send_header("Content-Length", str(len(replacement)))
                self.end_headers()
                self.server.patched = True
                return BytesIO(replacement)
            return super().send_head()

    with ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Handler, directory=str(root))
    ) as server:
        server.patched = False
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield "http://127.0.0.1:" + str(server.server_port)
            if replacement and not server.patched:
                raise ValueError("Worker never loaded")
        finally:
            server.shutdown()
            thread.join()


def speech_rows(root):
    lines = read(root / "speech-dev.jsonl", SPLITS["speech-dev"]).splitlines()
    speech = sorted(
        map(json.loads, lines),
        key=lambda r: hashlib.sha256(r["en"].encode()).hexdigest(),
    )
    return speech


def samples(root):
    yield "speech", [(r["az"], r["en"]) for r in speech_rows(root)[:100]]
    dev = [json.loads(l) for l in (root / "trial-az").read_text().splitlines()]
    validate(dev, "az")
    yield "prose", [(r["input"], r["reference"]) for r in dev[80::12]]


def greedy(root, lang, file):
    # This diagnostic excludes the first 100 browser examples. It uses the
    # full-precision update and a single path, with no in-app ranking or rules.
    source = Net(lang)
    target = "en" if lang == "az" else "az"
    rows = speech_rows(root)[100:228]
    filtered = [
        (tokens, r[target])
        for tokens, r in zip(source.ids([r[lang] for r in rows]), rows)
        if len(tokens) <= 65
    ]
    ids, refs = zip(*filtered)

    def decode():
        return [item[0] if item else "" for item in source.greedy(ids)]

    original = decode()
    with np.load(file, allow_pickle=False) as fit:
        for (i, k), value in source.fields.items():
            if i >= 4 and k != "bk":
                value.add_(torch.from_numpy(fit[f"{i}_{k}"]))
    return summary(list(refs), original, decode())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lab", type=workspace)
    parser.add_argument("site", type=workspace)
    parser.add_argument("lang", choices=("en", "az"))
    parser.add_argument("step", type=int)
    parser.add_argument(
        "--speech",
        action="store_true",
        help="Use the separate speech checkpoint at full strength",
    )
    parser.add_argument(
        "--greedy", action="store_true", help="Run the fast single-path diagnostic only"
    )
    args = parser.parse_args()
    lang = args.lang
    folder = args.lab / "speech-adapter" if args.speech else args.lab
    file = folder / f"fit-{lang}-{args.step}.npz"
    if args.greedy:
        print(lang, "greedy", greedy(args.lab, lang, file))
        sys.exit()
    patch = worker(args.site, lang, file, args.speech)
    with serve(args.site) as before, serve(args.site, patch) as after:
        for name, pairs in samples(args.lab):
            inputs, refs = zip(*pairs)
            if lang == "en":
                inputs, refs = refs, inputs
            results = [
                translate(origin, "/usr/bin/chromium", lang, list(inputs))
                for origin in (before, after)
            ]
            print(lang, name, summary(list(refs), *results), flush=True)
