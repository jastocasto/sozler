"""Fit bidirectional lexical alignment, then test it on saved development choices."""

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from evaluate_translation_prose import summary
from prepare import training, workspace
from translation_screen import single_choices


def terms(s, lang):
    if lang == "az":
        s = s.replace("I", "ı").replace("İ", "i")
    words = re.findall(r"\b[a-zəıöüğçş]+\b", s.lower())
    return {w[:5] if lang == "az" else w[:6] for w in words}


def train(bitext):
    data = [(terms(r["az"], "az"), terms(r["en"], "en")) for r in bitext]
    counts = Counter((x, y) for a, e in data for x in a for y in e)
    ca = Counter(x for a, e in data for x in a)
    ce = Counter(y for a, e in data for y in e)

    def fit(data):
        params = defaultdict(lambda: 1.0)
        for step in range(8):
            freq = Counter()
            sums = Counter()
            for src, tgt in data:
                for t in tgt:
                    z = sum(params[s, t] for s in src) + 0.02
                    for s in src:
                        m = params[s, t] / z
                        freq[s, t] += m
                        sums[s] += m
            params = {k: v / (sums[k[0]] + 0.12) for k, v in freq.items()}
        return params

    f = fit(data)
    b = fit([(e, a) for a, e in data])
    links = []
    for (x, y), c in counts.items():
        if min(len(x), len(y)) < 3 or c < 4 or x == y:
            continue
        agree = (f[x, y] * b[y, x]) ** 0.5
        if agree < 0.25 or min(f[x, y], b[y, x]) < 0.095:
            continue
        if c * len(data) < 12 * ca[x] * ce[y]:
            continue
        links.append((x, y, round(agree, 4), c))
    return sorted(links, key=lambda l: (-l[2] * min(l[3], 30), l[:2]))


def rewards(links, src):
    rules = defaultdict(list)
    for a, e, w, c in links:
        x, y = (a, e) if src == "az" else (e, a)
        rules[x].append((y, w))
    dst = "en" if src == "az" else "az"

    def rank(text, options, base):
        cues = [rule for x in sorted(terms(text, src)) for rule in rules[x]]
        if not cues:
            return base
        sets = [terms(s, dst) for s in options]
        scores = [sum(w for k, w in cues if k in cand) for cand in sets]
        allowed = [
            i
            for i, s in enumerate(options)
            if scores[i] > scores[base] + 0.24
            and re.findall(r"\d+", s) == re.findall(r"\d+", options[base])
            and 0.75 * len(options[base]) < len(s) < 1.3 * len(options[base])
        ]
        return max(allowed, key=scores.__getitem__) if allowed else base

    return rank


def rescore(links, rows, lang):
    # Restrict the experiment to one dispatch with a known, unedited winner.
    # All other translations remain in the denominator unchanged.
    if not any(r.get("calls") for r in rows):
        raise ValueError("Capture decoder choices first")
    rank = rewards(links, lang)
    base = [row["output"] for row in rows]
    trial = base.copy()
    for row, options in single_choices(rows, lang):
        trial[row["i"]] = options[rank(row["input"], options, row["calls"][0]["best"])]
    return summary([r["reference"] for r in rows], base, trial)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=workspace)
    parser.add_argument("--catalog-only", action="store_true")
    parser.add_argument(
        "--anchors",
        action="store_true",
        help="Require dictionary support before fitting",
    )
    parser.add_argument("--score", action="store_true")
    args = parser.parse_args()
    p = args.folder
    # Worker text can be normalized. Rank from the pinned source, and require the displayed choice to match exactly.
    bitext = training(p, not args.catalog_only)
    if args.anchors:
        from anchors import select

        bitext = select(bitext)
    links = train(bitext)
    print("learned", len(links), flush=True)
    dest = "links-anchored.json" if args.anchors else "links.json"
    (p / dest).write_text(json.dumps(links, ensure_ascii=False))
    if not args.score:
        raise SystemExit
    for lang in ["az", "en"]:
        rows = [json.loads(l) for l in (p / ("trial-" + lang)).read_text().splitlines()]
        print(lang, rescore(links, rows, lang), flush=True)
