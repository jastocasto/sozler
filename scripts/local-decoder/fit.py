"""Refit the deployable ranker on independent English training groups.

The selection code sees only the source and candidate strings. Rewards
are computed offline against the human training translation. Keep the
training set and all training text outside dist.
"""

import argparse
import json
import math
import re
import struct
from collections import Counter
from itertools import pairwise
from pathlib import Path

import numpy as np
import sentencepiece as sp
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[2]


def common(s):
    return " ".join(re.findall(r"\w+", s.lower()))


def stats(values):
    if not values:
        return [0.0] * 3
    return [sum(values), sum(values) / len(values), min(values)]


def f1(a, b):
    if not a and not b:
        return 1.0
    if not a or not b:
        return 0.0
    return 2 * sum(min(v, b.get(k, 0)) for k, v in a.items()) / (a.total() + b.total())


def number(s):
    return Counter(re.findall(r"\d+", s))


def chars(s, n):
    s = "".join(s.split())
    return Counter(s[i : i + n] for i in range(len(s) - n + 1))


def summary(candidate, other):
    return [f1(a, b) for a, b in zip(candidate, other)]


def clean(x):
    return common(x.replace("İ", "i").replace("I", "ı"))


def safe(n):
    return max(1, n)


class Features:
    def __init__(self):
        manifest = json.loads((ROOT / "dist/translator/models.json").read_text())
        files = next(
            row for row in manifest if row["from"] == "en" and row["to"] == "az"
        )["files"]
        self.p = sp.SentencePieceProcessor(
            model_file=str(ROOT / "dist" / files["vocab"]["name"])
        )
        raw = (ROOT / "dist" / files["lex"]["name"]).read_bytes()
        ix = struct.unpack_from("<32001Q", raw, 48)
        ids = struct.unpack_from("<" + str(ix[-1]) + "I", raw, 48 + 8 * len(ix))
        self.lex = [frozenset(ids[ix[i] : ix[i + 1]]) for i in range(32000)]

    def links(self, s, t):
        lex = self.lex
        source = set(s)
        eligible = set().union(*(lex[i] for i in source))
        allids = [i for i in t if i >= 5]
        linked = [float(i in eligible or i in source) for i in allids]
        return (
            stats(linked)
            + stats([v for i, v in zip(allids, linked) if i >= 400])
            + stats([v for i, v in zip(allids, linked) if i >= 3000])
        )

    def matrix(self, source, candidates):
        proc = self.p
        si = proc.encode(source)
        sw = clean(source).split()
        sc = Counter(sw)
        caps = {t for t in source.split() if t[:1].isupper()}
        results = []
        forms = []
        for index, text in enumerate(candidates):
            ids = proc.encode(text)
            words = clean(text).split()
            wc = Counter(words)
            forms.append(
                [chars(text, n) for n in (1, 2, 4, 6)]
                + [wc, Counter(pairwise(words)), Counter(ids)]
            )
            overlap = sum((sc & wc).values())
            cap_overlap = sum(w in caps for w in text.split())
            features = [
                len(text),
                len(ids),
                len(words),
                len(wc),
                len(set(ids)),
                len(ids) / safe(len(words)),
                len(text) / safe(len(words)),
                len(wc) / safe(len(words)),
                len(set(ids)) / safe(len(ids)),
                overlap,
                overlap / safe(len(words)),
                cap_overlap,
                f1(sc, wc),
                f1(number(source), number(text)),
                float(number(source) == number(text)),
                float(source[-1:] == text[-1:]),
                float(text[:1].isupper()),
                float("�" in text),
                float(bool(re.search("[əƏĞğİıŞşÇç]", text))),
                len(re.findall("[əƏĞğİıŞşÇç]", text)),
                len(text.split(",")),
                text.count("-"),
                text.count('"'),
                text.count(" "),
                text.count("'"),
                abs(text.count(",") - source.count(",")),
                index,
                int(index == 0),
                1 / (1 + index),
            ]
            for a, b in [
                (len(ids), len(si)),
                (len(text), len(source)),
                (len(words), len(sw)),
            ]:
                ratio = a / safe(b)
                features += [
                    ratio,
                    math.log(max(0.01, ratio)),
                    abs(math.log(max(0.01, ratio))),
                ]
            features += self.links(si, ids)
            results.append(features)
        sim = np.ones((len(forms), len(forms), 7))
        for i, a in enumerate(forms):
            for j in range(i):
                sim[i, j] = sim[j, i] = summary(a, forms[j])
        for i in range(len(forms)):
            for v in [
                sim[i].mean(axis=0),
                sim[i].min(axis=0),
                sim[i, 0],
                np.average(sim[i], axis=0, weights=1 / (1 + np.arange(len(forms)))),
            ]:
                results[i].extend(v)
        return np.asarray(results, dtype=float)


def fit(path):
    features = Features()
    cases = []
    with path.open(encoding="utf-8") as groups:
        for i, line in enumerate(groups):
            row = json.loads(line)
            if "google" in row or "reference" in row:
                raise ValueError("Only independent candidate groups are accepted")
            if len(row["options"]) < 2 or i % 8 == 5:
                continue
            x = features.matrix(row["x"], row["options"])
            y = np.array(row["rewards"], dtype=float)
            if (
                y.shape != (len(x),)
                or not np.isfinite(y).all()
                or np.any((y < 0) | (y > 100.00001))
            ):
                raise ValueError(f"Invalid rewards at row {i + 1}")
            cases.append((x - x.mean(0), y - y.mean()))
    if not cases:
        raise ValueError("No candidate groups")
    X, Y = map(np.concatenate, zip(*cases))
    scaler = StandardScaler().fit(X)
    model = Ridge(alpha=1150).fit(scaler.transform(X), Y)
    weights = model.coef_ / scaler.scale_
    if not np.isfinite(weights).all() or len(weights) != 75:
        raise ValueError("Invalid fitted coefficients")
    return weights.tolist()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("groups", type=Path)
    args = parser.parse_args()
    print(json.dumps(fit(args.groups)))
