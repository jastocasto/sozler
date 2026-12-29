"""Fit a diacritic decision at each ambiguous character of an Azerbaijani word."""

import argparse
import collections
import csv
import io
import json
import math
import re

import numpy as np
from prepare import HERE, MANIFEST, canonical, exclusion, read, training, workspace
from scipy import sparse

freq = HERE.parents[1] / "scripts/content/frequency"
symbols = "əıöüğçş"
plain = "eiougcs"
to_key = str.maketrans(symbols, plain)


def lower(s):
    return s.replace("I", "ı").replace("İ", "i").lower()


def forms(root, speech):
    counts = collections.Counter()
    for r in training(root, speech):
        for w in re.findall(r"\b[a-zəıöüğçşA-ZƏİÖÜĞÇŞ]+\b", r["az"]):
            counts[lower(w)] += 6 if r["kind"] in {"credited", "talk"} else 3
    print("translation types", len(counts), flush=True)
    for row in (freq / "headword-frequency.tsv").read_text().splitlines():
        if row.startswith("#"):
            continue
        _, w, ppm, *_ = row.strip().split("\t")
        counts[w] += min(25, 1 + int(float(ppm)))
    for w, k in json.loads((freq / "keyboard-chat-support.json").read_text()).items():
        counts[w] += min(25, k)
    # Require original orthography and screen out evaluation sentences.
    tmp = collections.Counter()
    csv.field_size_limit(2**22)

    banned = exclusion(root)
    for split in ("dev", "test"):
        for group in ("speech", "catalog"):
            for line in (root / f"{group}-{split}.jsonl").read_text().splitlines():
                banned.add(canonical(json.loads(line)["az"]))
    for meta in MANIFEST["additional"]:
        if not meta["path"].endswith(".csv"):
            continue
        content = read(root / "source" / meta["path"].split("/")[-1], meta["sha256"])
        for n, row in enumerate(csv.DictReader(io.StringIO(content))):
            if n % 8 == 5:
                continue
            for s in re.split(r"(?<=[.?!])\s+|[\n\r]", row["text"]):
                if not re.search("[əıöüğçş]", s) or canonical(s) in banned:
                    continue
                tmp.update(re.findall(r"\b[a-zəıöüğçş]{3,32}\b", s))
    print("article types", len(tmp), flush=True)
    for w, k in tmp.items():
        if k >= 3:
            counts[w] += min(k, 25)
    return sorted(
        (w, n)
        for w, n in counts.items()
        if re.fullmatch("[a-zəıöüğçş]{3,32}", w) and n >= 2
    )


def cues(x, i):
    t = "^" + x + "$"
    for n in range(2, 7):
        for j in range(max(0, i + 2 - n), min(i + 2, len(t) - n + 1)):
            yield str(i + 1 - j) + t[j : j + n]
    v = "aeiou"
    a = next((c for c in reversed(x[:i]) if c in v), "_")
    b = next((c for c in x[i + 1 :] if c in v), "_")
    yield "a" + a + x[i] + b
    yield "b" + a + t[i + 1 : i + 3]
    yield "c" + t[i : i + 2] + b
    yield "d" + a + t[i + 1 : i + 4]
    yield "e" + t[max(i - 1, 0) : i + 2] + b
    yield "f" + x[i]


def train(words):
    from array import array

    features = {}
    ids = array("i")
    pointers = array("i", [0])
    labels = []
    weights = []
    for w, k in words:
        x = w.translate(to_key)
        for i, c in enumerate(x):
            if c not in plain:
                continue
            for key in cues(x, i):
                ids.append(features.setdefault(key, len(features)))
            pointers.append(len(ids))
            labels.append(w[i] != c)
            weights.append(1 + min(2, math.log2(k) * 0.35))
    hits = np.bincount(np.frombuffer(ids, dtype="i"))
    ok = hits >= 4
    X = sparse.csr_matrix(
        (
            np.ones(len(ids), dtype="f"),
            np.frombuffer(ids, dtype="i"),
            np.frombuffer(pointers, dtype="i"),
        ),
        shape=(len(labels), len(features)),
    )[:, ok]
    print("features", X.shape, X.nnz, flush=True)
    y = np.array(labels, dtype="f")
    w = np.asarray(weights, dtype="f")
    coef = np.zeros(X.shape[1], dtype="f")
    var = np.full_like(coef, 1)
    for n in range(90):
        logits = X @ coef
        err = 1 / (1 + np.exp(-logits)) - y
        g = X.T @ (w * err) + 0.4 * coef
        var += g * g
        coef -= 0.36 * g / np.sqrt(var)
        if n in [0, 39, 89]:
            print("fit", n, ((logits > 0) == y).mean(), flush=True)
    vocab = [key for key, i in features.items() if ok[i]]
    out = {key: round(float(v) * 30) for key, v in zip(vocab, coef) if abs(v) > 0.045}
    return out


def write_model(folder, out):
    compact = json.dumps(out, separators=(",", ":"))
    (folder / "cues.json").write_text(compact)
    header = "// Learned character evidence. Rebuild with scripts/translation-training/fit_spelling.py.\n"
    (folder / "accent-weights.js").write_text(
        header + "export default " + compact + ";\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=workspace)
    parser.add_argument("--catalog-only", action="store_true")
    args = parser.parse_args()
    out = train(forms(args.folder, not args.catalog_only))
    write_model(args.folder, out)
    print("Stored coefficients", len(out))
