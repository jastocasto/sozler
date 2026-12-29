"""Recreate supplementary speech, event and software translation probes from local files.

Keep the generated JSON outside the site and training sets. Only supplementary
data goes through this script. The primary comparison has a separate scorer.
"""

import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import unicodedata


def normalize(text):
    text = unicodedata.normalize("NFC", text.casefold())
    return "".join(char for char in text if char.isalnum())


def tatoeba(path):
    for line in path.read_text(encoding="utf-8").splitlines():
        src, dst, az, en = line.split("\t")
        if (src, dst) != ("aze_Latn", "eng"):
            raise ValueError("Expected Azerbaijani-English pairs")
        yield az, en


def reports(dev, test):
    seen = {normalize(text) for pair in tatoeba(dev) for text in pair}
    cue = re.compile(r"\b(?:say|says|said|knew|knows?|thought|thinks?|deyir\w*|dedi\w*)\b", re.I)
    candidates = []
    for az, en in tatoeba(test):
        keys = normalize(az), normalize(en)
        if not seen.isdisjoint(keys):
            continue
        seen.update(keys)
        if cue.search(az + " " + en):
            candidates.append(["reports", az, en])
    return candidates


def events(dev, test):
    seen = {normalize(text) for pair in tatoeba(dev) for text in pair}
    spoken = {normalize(az) for _, az, _ in reports(dev, test)}
    cue = re.compile(
        r"\b(?:already|late|yesterday|exam\w*|last (?:night|week|month|year)|"
        r"artıq|gecik\w*|dünən\w*|imtahan\w*|(?:keçən|ötən) (?:həftə|ay|il))\b", re.I)
    candidates = []
    for az, en in tatoeba(test):
        keys = normalize(az), normalize(en)
        if not seen.isdisjoint(keys):
            continue
        seen.update(keys)
        if keys[0] not in spoken and cue.search(az + " " + en):
            candidates.append(["events", az, en])
    return candidates


def simple_messages(path):
    """Collect plain text by Fluent message and attribute. Exclude markup later."""
    values = defaultdict(list)
    current = None
    for line in path.read_text(encoding="utf-8").splitlines():
        header = re.fullmatch(r"([a-z][-a-z0-9]*)\s*=\s*(.*)", line)
        if header:
            current, text = header.groups()
        elif current and line.startswith(" "):
            attr = re.fullmatch(r"\s*\.(\w+)\s*=\s*(.*)", line)
            if attr:
                current = current.split(".")[0] + "." + attr[1]
                text = attr[2]
            else:
                text = line.strip()
        else:
            current = None
            continue
        if text:
            values[current].append(text)
    return {key: " ".join(parts) for key, parts in values.items()}


def firefox(root, dev, test, flores):
    seen = {normalize(text) for path in (dev, test) for pair in tatoeba(path) for text in pair}
    for pair in ("az-en", "en-az"):
        for lang in ("az", "en"):
            path = flores / pair / ("flores-dev." + lang)
            seen.update(normalize(line) for line in path.read_text(encoding="utf-8").splitlines())
    candidates = []
    for path in sorted((root / "az").rglob("*.ftl")):
        name = path.relative_to(root / "az").as_posix()
        if not (name.startswith("browser/browser/") or "neterror" in name) or path.stat().st_size < 11000:
            continue
        english = simple_messages(root / "en-GB" / name)
        for key, az in simple_messages(path).items():
            en = english.get(key)
            if not en or not (4 <= len(az.split()) <= 30 and 5 <= len(en.split()) <= 32):
                continue
            if az[-1] != en[-1] or az[-1] not in ".?!" or not 0.6 <= len(az)/len(en) <= 1.65:
                continue
            if re.search(r"[<>=@{}*\[\]/\\]|https?|www\.|\.{2,}", az + en):
                continue
            if re.findall(r"\d+", az) != re.findall(r"\d+", en) or not re.search("[Əəığşİ]", az):
                continue
            keys = normalize(az), normalize(en)
            if not seen.isdisjoint(keys):
                continue
            seen.update(keys)
            candidates.append([name + "#" + key, az, en])
    candidates.sort(key=lambda row: hashlib.sha256(row[0].encode()).digest())
    return candidates[:64]


def compare(rows, files):
    from score_translation import CHRF, paired_interval
    metric = CHRF(word_order=2)
    expected = [(src, i, pair[0]) for src in ("az", "en") for i, pair in enumerate(rows)]
    runs = []
    for path in files:
        run = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
        if [(r["src"], r["i"], r["typ"]) for r in run] != expected:
            raise ValueError(f"Missing, duplicated or misaligned rows in {path.name}")
        runs.append(run)
    for src in ("az", "en"):
        refs = [row[2 if src == "az" else 1] for row in rows]
        groups = [[r for r in run if r["src"] == src] for run in runs]
        candidates = [[r["text"] for r in group] for group in groups]
        aligned = [dict(previous=a, output=b) for a, b in zip(*candidates)]
        print(json.dumps({
            "source": src,
            "pairs": len(rows),
            "completed": [sum(r["complete"] for r in group) for group in groups],
            "changed": sum(a != b for a, b in zip(*candidates)),
            "chrfpp": [round(metric.corpus_score(texts, [refs]).score, 3) for texts in candidates],
            "paired_95": paired_interval(metric, aligned, [refs], "previous"),
        }))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tatoeba_dev", type=Path)
    parser.add_argument("tatoeba_test", type=Path)
    probes = parser.add_mutually_exclusive_group()
    probes.add_argument("--events", action="store_true", help="Use time and event cues outside the reports probe")
    probes.add_argument("--firefox", type=Path, help="firefox-l10n checkout with az and en-GB")
    parser.add_argument("--flores", type=Path, help="Mozilla evaluation folder for development exclusions")
    parser.add_argument("--compare", type=Path, nargs=2, metavar=("BEFORE", "AFTER"))
    args = parser.parse_args()
    if args.firefox:
        if not args.flores:
            parser.error("Supply --flores for development exclusions")
        rows = firefox(args.firefox, args.tatoeba_dev, args.tatoeba_test, args.flores)
        expected = "7f24b6945c6bca9f9cd931cb6dc6c66113ed3d21280fa55fa8882de24960395e"
    elif args.events:
        rows = events(args.tatoeba_dev, args.tatoeba_test)
        expected = "2df55c851f30dc28352459a3b55542aef75ec781bca07cee8faf47facc78f249"
    else:
        rows = reports(args.tatoeba_dev, args.tatoeba_test)
        expected = "bb4fa237cb3061a90d371d9a4b84dd1041b7255865266a1e4b9a1b56b00483bc"
    content = json.dumps(rows, ensure_ascii=False)
    if hashlib.sha256(content.encode()).hexdigest() != expected:
        parser.error("Probe text or order has changed. Check the pinned inputs.")
    if args.compare:
        compare(rows, args.compare)
    else:
        print(content, end="")


if __name__ == "__main__":
    main()
