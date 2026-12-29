"""Compare a local float checkpoint with the browser export on development captions."""

import argparse
import json
import re
import subprocess

import numpy as np
from fit_context import M, P, V, lower, network, norm, torch
from prepare import HERE, workspace

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("lab", type=workspace)
p.add_argument("dest", type=workspace)
args = p.parse_args()
w, lab = args.dest, args.lab
model = network()
model.load_state_dict(torch.load(w / "net.pt", weights_only=True, map_location="cpu"))
model.eval()
lines = [
    json.loads(l)["az"] for l in (lab / "speech-dev.jsonl").read_text().splitlines()
][:90]
s = [" " + re.sub("[^a-z]+", " ", lower(l).translate(norm)) + " " for l in lines]
code = """import {logits} from './dist/translator/context-net.js';
import fs from 'node:fs';console.log(JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')).map(s=>[...logits(s)])))"""
js = json.loads(
    subprocess.check_output(
        ["node", "--input-type=module", "-e", code],
        input=json.dumps(s),
        text=True,
        cwd=HERE.parents[1],
    )
)
a = []
b = []
y = []
with torch.no_grad():
    for i, t in enumerate(s):
        ids = torch.tensor([[V.index(c) for c in t]])
        preds = model[2](model[1](model[0](ids))[0])[0, :, 0]
        gold = [c in M for c in lower(lines[i]) if c in M + P]
        keep = [j for j, c in enumerate(t) if c in P]
        assert len(keep) == len(gold)
        a.extend(preds[keep].tolist())
        b.extend(np.array(js[i])[keep].tolist())
        y.extend(gold)
a, b, y = map(np.asarray, (a, b, y))
print(
    len(y),
    "scored",
    "torch",
    round(np.mean((a > 0) == y), 5),
    "js",
    round(np.mean((b > 0) == y), 5),
    "agreement",
    round(np.mean((a > 0) == (b > 0)), 5),
    "mae",
    np.mean(np.abs(a - b)),
    "confident sign reversals",
    sum((np.abs(b) >= 4) & ((b > 0) != (a > 0))),
)

if (
    not len(y)
    or not np.isfinite(b).all()
    or np.mean((a > 0) == (b > 0)) < 0.995
    or np.any((np.abs(b) >= 4) & ((b > 0) != (a > 0)))
):
    raise RuntimeError("Export failed the decision agreement check")
