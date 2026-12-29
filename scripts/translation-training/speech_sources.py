"""Prepare separate research-only speech adapters with open, pinned downloads.

Use the original talk splits for exclusions. Translations of unmatched
captions are search queries, never a substitute for the transcript.
"""

import argparse
import csv
import json
import math
import random
import re
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

from fit_generator import exclude, fit, inputs, pool
from packed_network import Net
from prepare import MANIFEST, canonical, exclusion, read, workspace

sources = json.loads(Path(__file__).with_name("generation_sources.json").read_text())


def fetch(lab, key):
    r = sources[key]
    path = lab / Path(r["path"]).name
    if not path.exists():
        url = f"https://raw.githubusercontent.com/{r['repo']}/{r['commit']}/{r['path']}"
        with urllib.request.urlopen(url, timeout=90) as res:
            path.write_bytes(res.read())
    return read(path, r["sha256"])


def benchmarks(lab):
    # No translations or answers from these sets are used for fitting.
    pairs = []
    for rec in fetch(lab, "grammar").split("\n\n"):
        x = re.search(r"^# text = (.*)$", rec, re.M)
        y = re.search(r"^# text\[en\] = (.*)$", rec, re.M)
        if x and y:
            pairs.append((x[1], y[1]))
    yield "grammar", list(dict.fromkeys(pairs))
    rows = [json.loads(line) for line in fetch(lab, "questions").splitlines()]
    yield (
        "questions",
        list(dict.fromkeys((x["question_az"], x["question_en"]) for x in rows)),
    )


# Find long gaps in the old translation inventory using four-word
# shingles across all existing splits. Short gaps are often retokenizations.
def keys(s):
    return re.findall(r"\w+", s.lower().replace("i\u0307", "i"))


def raw(lab):
    raw = " ".join(fetch(lab, "captions").split())
    return [s.strip() for s in re.split(r"(?<=[.?!])\s+", raw)]


def extra(lab):
    known = set()
    for meta in MANIFEST["additional"]:
        if not meta["path"].endswith(".en-az.az.txt"):
            continue
        w = keys(read(lab / "source" / Path(meta["path"]).name, meta["sha256"]))
        known.update(zip(w, w[1:], w[2:], w[3:]))
    rows = raw(lab)

    def score(s):
        z = keys(s)
        return sum(n in known for n in zip(z, z[1:], z[2:], z[3:])) / max(1, len(z) - 3)

    hit = [i for i, s in enumerate(rows) if score(s) > 0.35]
    for a, b in zip([-1] + hit, hit + [len(rows)]):
        if b - a > 28:
            yield a + 1, b, rows[a + 1 : b]


def draft(lab):
    net = Net("az")
    parts = []
    for a, b, ss in extra(lab):
        for n, s in enumerate(ss):
            ids = net.sp.encode(s) + [0]
            if 5 <= len(ids) <= 55:
                parts.append((a, n, s, ids))
    parts.sort(key=lambda v: len(v[3]))
    with open(lab / "ted-probes", "w") as f:
        for i in range(0, len(parts), 96):
            b = parts[i : i + 96]
            for (a, n, s, _), g in zip(b, net.greedy([x[3] for x in b])):
                if g:
                    print(json.dumps([a, n, s, g[0]], ensure_ascii=False), file=f)
            f.flush()
            print(i, len(parts), flush=True)


# Retrieve candidate talks by inverse document frequency, then compare
# translated anchors using weighted cosine similarity. Require at least
# two nearby anchors with consistent offsets in the source and target.
def normalize(s):
    return [
        x
        for x in keys(s)
        if len(x) > 2
        and x
        not in [
            "the",
            "and",
            "that",
            "you",
            "she",
            "this",
            "for",
            "but",
            "was",
            "are",
            "his",
            "who",
            "there",
            "with",
            "has",
            "had",
            "have",
            "can",
            "did",
            "they",
            "our",
            "him",
            "out",
            "not",
            "all",
            "how",
            "her",
            "will",
        ]
    ]


def corpus(lab):
    csv.field_size_limit(2**23)
    fetch(lab, "talks")
    with (lab / "transcripts.csv").open() as f:
        for r in csv.DictReader(f):
            t = re.sub(r"\([^()]{1,20}\)", " ", r["transcript"])
            t = re.sub(r"(?<=[.!?])(?=[A-Z])", " ", t)
            t = " ".join(t.replace("’", "'").split())
            yield r["url"].strip(), re.split(r"(?<=[.!?])\s+", t)


def align(lab):
    rows = defaultdict(list)
    for line in (lab / "ted-probes").read_text().splitlines():
        a, n, az, en = json.loads(line)
        rows[a].append((n, az, en))
    docs = list(corpus(lab))
    inv = defaultdict(set)
    for i, (_, ss) in enumerate(docs):
        for k in set(normalize(" ".join(ss))):
            inv[k].add(i)
    wt = {k: math.log(len(docs) / len(v)) for k, v in inv.items()}

    def wn(s):
        return {k: wt[k] for k in normalize(s) if k in wt}

    def sim(x, y):
        return (
            sum(x[k] for k in x if k in y)
            / (sum(x.values()) * sum(y.values()) + 0.5) ** 0.5
        )

    emitted = 0
    with open(lab / "more.jsonl", "w") as out:
        for a, group in sorted(rows.items()):
            scores = Counter()
            for k, v in Counter(k for n, az, g in group for k in normalize(g)).items():
                for idx in inv[k]:
                    scores[idx] += wt[k] ** 2 * min(v, 4)
            candidates = scores.most_common(5)
            if not candidates:
                continue
            for i, _ in candidates:
                uid, sents = docs[i]
                eng = [wn(s) for s in sents]
                aligned = []
                for n, az, g in sorted(group):
                    x = wn(g)
                    m, j = max((sim(x, y), j) for j, y in enumerate(eng))
                    if m > 0.57 and len(x.keys() & eng[j].keys()) >= 2:
                        aligned.append((n, j, az, sents[j], m))
                close = [
                    r
                    for r in aligned
                    if sum(
                        0 < abs(r[0] - n) < 15
                        and 0 < abs(r[1] - j) < 20
                        and abs(r[0] - r[1] - (n - j)) < 4
                        for n, j, *_ in aligned
                    )
                    >= 2
                ]
                if len(close) < 5:
                    continue
                print(a, len(group), len(close), uid.split("/")[-1][:52])
                for n, j, az, en, m in close:
                    if not (
                        0.62 < len(az) / len(en) < 1.65
                        and az[0].isupper()
                        and en[0].isupper()
                        and az[-1] == en[-1]
                        and az[-1] in ".?!"
                        and not re.search(r"[()\[\]:\d]|\.\.", az + en)
                    ):
                        continue
                    print(json.dumps(dict(az=az, en=en), ensure_ascii=False), file=out)
                    emitted += 1
                break
    print("extra", emitted)


def backtranslate(lab):
    net = Net("az")
    banned = exclusion(lab)
    fetch(lab, "official")
    raw = lab / "aliyev_speeches_full.csv"
    candidates = []
    csv.field_size_limit(2**22)
    rng = random.Random(28763)
    with raw.open() as f:
        for rec in csv.DictReader(f):
            lines = []
            for row in re.split(r"(?<=[.!?])\s+|[\r\n]", rec["text"]):
                s = " ".join(row.split())
                if not (
                    37 < len(s) < 183
                    and s[0].isupper()
                    and s[-1] in ".?!"
                    and 7 <= len(s.split()) <= 22
                ):
                    continue
                if re.search("[^a-zA-ZəğıçşöüƏĞİÇŞÖÜ,.!? -]|\\.\\.|[A-Z]{3}", s):
                    continue
                if not re.search("[əğış]", s) or re.search(
                    "Azərbaycan|İlham|Türkiyə|Ermənis|Prezident|Qarabağ|Prezidenti|Bakı|xalqı|müharibə",
                    s,
                ):
                    continue
                k = canonical(s)
                if k in banned:
                    continue
                banned.add(k)
                lines.append(s)
            rng.shuffle(lines)
            candidates.extend(lines[:5])
    rng.shuffle(candidates)
    rows = [
        (s, k) for s, k in zip(candidates, net.ids(candidates)) if 11 <= len(k) <= 48
    ][:1792]
    print("sample", len(candidates), len(rows), flush=True)
    rows.sort(key=lambda v: len(v[1]))
    j = 0
    with open(lab / "official.jsonl", "w") as f:
        for i in range(0, len(rows), 128):
            b = rows[i : i + 128]
            for (az, _), g in zip(b, net.greedy([x[1] for x in b])):
                if not g:
                    continue
                en, loss = g
                if (
                    loss > 0.75
                    or canonical(en) in banned
                    or not 0.6 < len(en) / len(az) < 1.8
                    or az[-1] != en[-1]
                    or len(en.split()) < 5
                    or re.search("[^A-Za-z .,?!\\x27-]", en)
                ):
                    continue
                if re.search(r"(\w+)(?: \1){2}", en, re.I) or len(
                    set(en.lower().split())
                ) < 0.66 * len(en.split()):
                    continue
                banned.add(canonical(en))
                print(json.dumps(dict(az=az, en=en), ensure_ascii=False), file=f)
                j += 1
            f.flush()
            print(i, j, flush=True)


def supplemental(lab, news, lang):
    net = Net(lang)
    target = "az" if lang == "en" else "en"
    blocked = exclude(lab)
    for _, pairs in benchmarks(lab):
        blocked.update(canonical(s) for pair in pairs for s in pair)
    for _, rows in inputs(lab, lang, news):
        for a, b in rows:
            blocked.update([canonical(a), canonical(b)])
    # Refuse truncated or substituted drafts. Re-audit before accepting
    # a new digest if local quantization gives different alignments.
    hashes = {
        "more": "1c8b9c42dc6815cb2752ea5f78fbc4f2487a7c1072cad6f37419b47dc8c073a6",
        "official": "bf27d1fb9fa48b639e7f999016646df7199e64f4f29317ecc9dc4bbc04a0aa62",
    }
    groups = []
    for name in ["more"] + (["official"] if lang == "en" else []):
        valid = []
        for line in read(lab / (name + ".jsonl"), hashes[name]).splitlines():
            r = json.loads(line)
            if min(len(r[x].split()) for x in ["az", "en"]) < 4:
                continue
            if name == "more" and not 0.70 < len(r["en"]) / len(r["az"]) < 1.5:
                continue
            valid.append((r[lang], r[target]))
        groups.append((name, valid))
    rows = pool(net, groups, blocked)
    dest = lab / "speech-adapter"
    dest.mkdir(exist_ok=True)
    fit(net, rows, dest, rate=0.0005)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lab", type=workspace)
    parser.add_argument(
        "stage", choices=["draft", "align", "backtranslate", "az", "en"]
    )
    args = parser.parse_args()
    if args.stage in ("az", "en"):
        supplemental(args.lab, args.lab, args.stage)
    else:
        {"draft": draft, "align": align, "backtranslate": backtranslate}[args.stage](
            args.lab
        )
