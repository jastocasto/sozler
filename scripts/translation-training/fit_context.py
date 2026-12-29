"""Train a small bidirectional Azerbaijani diacritic restorer, offline."""

import argparse
import csv
import io
import json
import random
import re
import time
from pathlib import Path

import numpy as np
import torch
from fit_spelling import lower
from prepare import MANIFEST, canonical, exclusion, read, training, workspace
from torch import nn

torch.set_num_threads(2)
V = " abcdefghijklmnopqrstuvwxyz"
P = "eiougcs"
M = "əıöüğçş"
norm = str.maketrans(M, P)


def examples(root):
    banned = exclusion(root)
    for split in ("dev", "test"):
        for source in ("catalog", "speech"):
            for l in (root / f"{source}-{split}.jsonl").read_text().splitlines():
                banned.add(canonical(json.loads(l)["az"]))
    seen = set()
    csv.field_size_limit(2**22)
    for meta in MANIFEST["additional"]:
        if not meta["path"].endswith(".csv"):
            continue
        data = read(root / "source" / Path(meta["path"]).name, meta["sha256"])
        for n, row in enumerate(csv.DictReader(io.StringIO(data))):
            if n % 8 == 5:
                continue
            for line in re.split(r"(?<=[.?!])\s+|[\n\r]", row["text"]):
                if len(line) > 450 or not re.search("[ıəöüğşç]", line):
                    continue
                key = canonical(line)
                if key in banned or key in seen:
                    continue
                seen.add(key)
                if len(key) > 14:
                    yield line
    for row in training(root, True):
        for _ in range(4 if row["kind"] == "talk" else 2):
            yield row["az"]


def data(root):
    # Strip all marked letters in the input. Each ambiguous position
    # gets one binary label for the correct original spelling.
    lines = list(examples(root))
    random.Random(741).shuffle(lines)
    text = re.sub("[^a-zəıöüğçş]+", " ", lower(" ".join(lines)))
    x = text.translate(norm)
    ix = np.frombuffer(x.encode("ascii"), dtype=np.uint8)
    table = np.zeros(128, dtype=np.uint8)
    for i, k in enumerate(V):
        table[ord(k)] = i
    X = table[ix]
    y = np.frombuffer(
        text.translate(
            {ord(c): int(c in M) if c in M + P else 2 for c in M + V}
        ).encode("ascii"),
        dtype=np.uint8,
    )
    return torch.from_numpy(X), torch.from_numpy(y.copy())


def network():
    return nn.ModuleList(
        [
            nn.Embedding(len(V), 16),
            nn.LSTM(
                16, 48, num_layers=2, batch_first=True, bidirectional=True, dropout=0.1
            ),
            nn.Linear(96, 1),
        ]
    )


def fit(root, work):
    torch.manual_seed(741)
    x, y = data(root)
    print(len(x), int((y < 2).sum()), time.monotonic(), flush=True)
    layers = network()
    opt = torch.optim.AdamW(layers.parameters(), lr=0.005)
    size, bs = 60, 128
    n = len(x) // size - 1
    steps = (n // bs) * 2
    sched = torch.optim.lr_scheduler.OneCycleLR(
        opt, 0.006, steps, pct_start=0.08, div_factor=5, final_div_factor=6
    )
    idx = 0
    for epoch in range(2):
        offset = epoch * 25
        X = x[offset : offset + n * size].view(n, size)
        Y = y[offset : offset + n * size].view(n, size)
        start = time.monotonic()
        trainloss = 0
        correct = 0
        total = 0
        for j, sel in enumerate(torch.randperm(n)[: n // bs * bs].split(bs)):
            opt.zero_grad(set_to_none=True)
            yy = Y[sel]
            mask = yy < 2
            out = layers[2](layers[1](layers[0](X[sel].long()))[0]).squeeze(-1)
            loss = (
                nn.functional.binary_cross_entropy_with_logits(
                    out, yy.float(), reduction="none"
                )
                * mask
            ).sum() / mask.sum()
            loss.backward()
            nn.utils.clip_grad_norm_(layers.parameters(), 1.0)
            opt.step()
            sched.step()
            trainloss += float(loss.detach())
            correct += int((((out.detach() > 0) == yy.bool()) & mask).sum())
            total += int(mask.sum())
            idx += 1
            if j % 100 == 99 or j == n // bs - 1:
                print(
                    epoch,
                    idx,
                    steps,
                    round(trainloss / (j + 1), 4),
                    round(correct / total, 5),
                    round(time.monotonic() - start, 1),
                    flush=True,
                )
                torch.save(layers.state_dict(), work / "net.pt")


def export(work):
    import base64

    params = torch.load(work / "net.pt", weights_only=True, map_location="cpu")

    def pack(t):
        x = t.detach().numpy()
        scale = float(np.max(np.abs(x))) / 127 or 1
        values = np.rint(x / scale).clip(-127, 127).astype("i1")
        return [scale, base64.b64encode(values.tobytes()).decode("ascii")]

    layers = []
    for layer in (0, 1):
        for direction in ("", "_reverse"):
            suffix = "_l" + str(layer) + direction
            weight = params["1.weight_ih" + suffix]
            bias = params["1.bias_ih" + suffix] + params["1.bias_hh" + suffix]
            if layer == 0:
                # The first projection has only 27 possible inputs.
                weight = params["0.weight"] @ weight.T
            layers.append(
                [pack(weight), pack(params["1.weight_hh" + suffix]), pack(bias)]
            )
    data = [layers, pack(params["2.weight"]), float(params["2.bias"].item())]
    (work / "context-weights.js").write_text(
        "// Rebuild with scripts/translation-training/fit_context.py.\nexport default "
        + json.dumps(data, separators=(",", ":"))
        + ";\n"
    )


if __name__ == "__main__":
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("lab", type=workspace)
    options.add_argument("dest", type=workspace)
    options.add_argument("--export-only", action="store_true")
    args = options.parse_args()
    if not args.export_only:
        fit(args.lab, args.dest)
    export(args.dest)
