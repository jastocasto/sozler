"""Generate synthetic sources ONLY. Target sentences remain in the original language.

Draft generation uses the untuned reverse pack. Keep CSV files and drafts
outside the site. Reject truncated translations and suspect numerals.
"""

import argparse
import csv
import hashlib
import html
import json
import random
import re
import time

from fit_english import NEWS
from packed_network import Net
from prepare import MANIFEST, canonical, exclusion, workspace


def verify_input(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(path.name)


def aztext(s):
    return bool(re.search("[şığəçöü]", s.lower()))


def clean(s):
    return " ".join(
        html.unescape(s)
        .replace("“", '"')
        .replace("”", '"')
        .replace("’", "'")
        .replace("‘", "'")
        .replace("–", "-")
        .split()
    )


def good(s):
    if (
        len(s) < 36
        or len(s) > 214
        or s[-1] != "."
        or not s[0].isupper()
        or s.count('"') % 2
        or s.count("(") != s.count(")")
    ):
        return False
    if re.search(
        r"[^A-Za-zƏəĞğÇçŞşÖöÜüIıİ\d .,;!?%'()\-:$\u0022]|https?|www|\.\.\.|[A-Z]{4}|\d{5}",
        s,
    ):
        return False
    if re.search(r"(\w+)(?: \1){2}", s, re.I) or len(
        set(s.lower().split())
    ) < 0.65 * len(s.split()):
        return False
    return len(s.split()) >= 7


def articles(target, lab, news):
    csv.field_size_limit(2**22)
    for fname in ["news1", "news2"] if target == "az" else ["bbc", "ag"]:
        if fname.startswith("news"):
            name = f"client_{fname[-1]}.csv"
            path = lab / "source" / name
            digest = next(
                row["sha256"]
                for row in MANIFEST["additional"]
                if row["path"].endswith("/" + name)
            )
        else:
            path = news / (fname + ".csv")
            digest = NEWS[fname]
        verify_input(path, digest)
        with open(
            path, encoding="cp1252" if fname == "bbc" else "utf8", errors="replace"
        ) as f:
            records = csv.reader(f) if fname == "ag" else csv.DictReader(f)
            for n, rec in enumerate(records):
                if n % 8 == 5:
                    continue
                raw = (
                    rec[2]
                    if fname == "ag"
                    else rec["news" if fname == "bbc" else "text"]
                )
                yield fname, n, raw


def sample(target, n, net, banned, lab, news):
    seen = set()
    rng = random.Random(19837)
    sets = {}
    for name, i, article in articles(target, lab, news):
        options = []
        for sentence in re.split(r"(?<=[.?!])\s+|[\r\n]", article):
            s = clean(sentence)
            if not good(s) or aztext(s) != (target == "az"):
                continue
            if re.search(r"\b(?:AP|AFP|Reuters|BBC|Trend|APA|Lent\.az)\b", s):
                continue
            key = canonical(s)
            if key in seen or key in banned:
                continue
            seen.add(key)
            options.append(s)
        rng.shuffle(options)
        for j, text in enumerate(
            options[: (1 if target == "az" or name == "ag" else 4)]
        ):
            sets.setdefault(name, []).append((name, i, j, text))
    for k, ls in sets.items():
        rng.shuffle(ls)
        print(k, len(ls), flush=True)
    if target == "en":
        candidates = sets["bbc"][: n * 2 // 3] + sets["ag"][:n]
    else:
        candidates = sets["news1"] + sets["news2"]
        rng.shuffle(candidates)
    rows = []
    for name, i, j, s in candidates:
        ids = net.sp.encode(s) + [0]
        if 13 <= len(ids) <= 58:
            rows.append((name, i, j, s, ids))
        if len(rows) == n:
            break
    rng.shuffle(rows)
    return sorted(rows, key=lambda x: len(x[4]))


def valid(x, y):
    if (
        not y
        or not 0.4 < len(x) / len(y) < 2.35
        or re.findall("[0-9]", x) != re.findall("[0-9]", y)
    ):
        return False
    if (
        len(y) < 20
        or y[-1] != "."
        or re.search(r"[^A-Za-zƏəĞğÇçŞşÖöÜüIıİ\d .,;!?%'()\-:$\u0022]|\.\.\.", y)
    ):
        return False
    if re.search(r"(\w+)(?: \1){2}", y, re.I) or len(
        set(y.lower().split())
    ) < 0.54 * len(y.split()):
        return False
    return True


def generate(target, n, lab, news):
    start = time.time()
    source = "en" if target == "az" else "az"
    net = Net(target)
    blocked = exclusion(lab)
    rows = sample(target, n, net, blocked, lab, news)
    print("selected", target, len(rows), round(time.time() - start), flush=True)
    seen = set()
    count = 0
    with open(lab / f"{source}-news", "w") as f:
        for i in range(0, len(rows), 128):
            part = rows[i : i + 128]
            for r, out in zip(part, net.greedy([t[4] for t in part])):
                name, doc, j, text, _ = r
                if (
                    not out
                    or out[1] > 1.05
                    or not valid(text, out[0])
                    or aztext(out[0]) != (source == "az")
                ):
                    continue
                key = canonical(out[0])
                if key in seen or key in blocked:
                    continue
                seen.add(key)
                print(
                    json.dumps(
                        dict(
                            source=source,
                            split="news",
                            doc=[name, doc, j],
                            confidence=out[1],
                            src=out[0],
                            tgt=text,
                        ),
                        ensure_ascii=False,
                    ),
                    file=f,
                )
                count += 1
            f.flush()
            if i % 512 == 0:
                print(
                    "generated",
                    source,
                    i,
                    count,
                    round(time.time() - start, 1),
                    flush=True,
                )
    print("done", source, len(rows), count, round(time.time() - start, 1), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lab", type=workspace)
    parser.add_argument(
        "news", type=workspace, help="A private directory containing ag.csv and bbc.csv"
    )
    args = parser.parse_args()
    for target in ["az", "en"]:
        generate(target, 4608, args.lab, args.news)
