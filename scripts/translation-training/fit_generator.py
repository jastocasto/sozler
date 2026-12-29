"""Tune continuous parameters in a private copy of a pinned model.

Inputs are constrained to the audited translation-training workspace. Do
not put examples, draft text or experimental checkpoints in the web root.
"""

import argparse
import json
import random

import numpy as np
import torch
import torch.nn.functional as F
from packed_network import Net
from prepare import canonical, exclusion, read, training, workspace

# The news drafts are generated locally from news copy in the target language.
# Pin the exact run. Different CPU integer kernels can produce different drafts.
NEWS = {
    "en": "3793d594804b36f4d3aac0b3988c020a70ba4a30e8595ad75e46ec0db3d395a0",
    "az": "ce565b662ee27f8d00d8414d35ef7ca7c84966703ab5783b5e10324eeadcb913",
}
SPLITS = {
    "speech-test": "34a548a850f052a5f8dca97c75e33d997c9fdce0781187b56a483988c3fb5e69",
    "speech-dev": "e380b71781ef7394a2c461b13e7831e913f29f4c3712a5363c63a113a1e56b04",
    "catalog-test": "5dae664f22f2a1f74393c95c7df85825b6a975f000a756dd8a83de70841b1fd3",
    "catalog-dev": "7b12eedaeaffdf148d8771f08e7dd7eac6300a3e23e58269ed530fc2b22f6130",
}


def exclude(root):
    blocked = exclusion(root)
    for split, digest in SPLITS.items():
        for line in read(root / (split + ".jsonl"), digest).splitlines():
            r = json.loads(line)
            blocked.update((canonical(r["az"]), canonical(r["en"])))
    return blocked


def inputs(root, lang, news=None):
    other = "az" if lang == "en" else "en"
    pairs = list(training(root, True))
    yield "speech", [(r[lang], r[other]) for r in pairs if r["kind"] == "talk"]
    if news:
        rows = [
            json.loads(line)
            for line in read(news / (lang + "-news"), NEWS[lang]).splitlines()
        ]
        if any(r["source"] != lang or r["split"] != "news" for r in rows):
            raise ValueError("Unexpected synthetic inputs")
        yield "news", [(r["src"], r["tgt"]) for r in rows]
    yield (
        "catalog",
        [
            (r[lang], r[other])
            for r in pairs
            if r["kind"] != "talk"
            and len(r["en"].split()) >= 5
            and r["en"][-1] in ".?!"
        ],
    )


def pool(net, groups, blocked):
    rows = []
    for name, pairs in groups:
        selected = []
        for s, t in pairs:
            a, b = canonical(s), canonical(t)
            if a in blocked or b in blocked:
                continue
            selected.append((s, t))
            blocked.update([a, b])
        if not selected:
            continue
        src, tgt = zip(*selected)
        encoded = [
            (s, t)
            for s, t in zip(net.ids(list(src)), net.ids(list(tgt)))
            if max(len(s), len(t)) <= 65 and min(len(s), len(t)) > 2
        ]
        rows.extend(encoded)
        print(name, len(encoded), sum(len(y) for x, y in encoded), flush=True)
    if not rows:
        raise ValueError("Empty training set")
    return rows


def batches(rows, n=670):
    batch = []
    for row in sorted(rows, key=lambda t: max(map(len, t))):
        if len(batch) * max(map(len, row)) > n:
            yield batch
            batch = []
        batch.append(row)
    if batch:
        yield batch


def fit(net, rows, output, rate=0.0008):
    # Keep every matrix and embedding frozen. Fit only biases and
    # layer-normalization parameters in the last two encoder blocks and
    # the decoder. Attention key offsets cancel inside the softmax.
    params = {
        f"{i}_{key}": v.requires_grad_()
        for (i, key), v in net.fields.items()
        if i >= 4 and key != "bk"
    }
    base = {key: v.detach().clone() for key, v in params.items()}
    opt = torch.optim.AdamW(params.values(), lr=rate, weight_decay=0)
    rng = random.Random(389)
    rng.shuffle(rows)
    groups = list(batches(rows))
    rng.shuffle(groups)
    for i, part in enumerate(groups):
        opt.zero_grad(set_to_none=True)
        h, target = net.teacher(*zip(*part))
        loss = F.cross_entropy(net.logits(h), target)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(params.values(), 1.0, error_if_nonfinite=True)
        opt.step()
        if i in (len(groups) // 2, len(groups) - 1):
            path = output / f"fit-{net.lang}-{i + 1}.npz"
            np.savez(
                path, **{k: (v.detach() - base[k]).numpy() for k, v in params.items()}
            )
            print(path.name, len(groups), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workspace", type=workspace)
    parser.add_argument("lang", choices=("en", "az"))
    parser.add_argument("--drafts", type=workspace)
    args = parser.parse_args()
    root = args.workspace
    blocked = exclude(root)
    net = Net(args.lang)
    fit(net, pool(net, inputs(root, args.lang, args.drafts), blocked), root)
