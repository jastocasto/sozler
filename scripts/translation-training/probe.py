"""Compare two local builds, without modifying the app or storing translations."""

import argparse
import collections
import csv
import hashlib
import io
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from evaluate_translation_prose import summary, translate, typed
from prepare import HERE, MANIFEST, read, validate, workspace


def cases(root, group):
    if group == "prose":
        rows = [json.loads(l) for l in (root / "trial-az").read_text().splitlines()]
        validate(rows, "az")
        pairs = [
            (r["input"], r["reference"]) for r in rows if r["i"] % 25 in (7, 19, 3)
        ]
    elif group == "dialogue":
        dev = {
            l.strip().split("\t")[2]
            for l in (root / "tatoeba-dev").read_text().splitlines()
        }
        pairs = [
            r[2:]
            for line in (root / "tatoeba-test").read_text().splitlines()
            if (r := line.strip().split("\t"))[2] not in dev and len(r[2].split()) >= 4
        ][:160]
    else:
        rows = [
            json.loads(l) for l in (root / (group + ".jsonl")).read_text().splitlines()
        ]
        if any(r["split"] != group.split("-")[-1] for r in rows):
            raise ValueError("Wrong split")
        rows.sort(key=lambda r: hashlib.sha256(r["az"].encode()).digest())
        pairs = [(r["az"], r["en"]) for r in rows if len(r["az"].split()) >= 3][:240]
    for i, (az, en) in enumerate(pairs):
        for kind in ["clean", "plain-keys", "chat-keys", "mixed-keys"]:
            if (
                group == "prose"
                and kind != "clean"
                and ["mixed-keys", "plain-keys", "chat-keys"][i % 3] != kind
            ):
                continue
            yield kind, az, en, az if kind == "clean" else typed(az, "az", kind)


def words(s):
    return re.findall(r"\w+", s.replace("İ", "i").replace("I", "ı").lower())


def distance(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        n = [i]
        for j, y in enumerate(b, 1):
            n.append(min(n[-1] + 1, d[j] + 1, d[j - 1] + (x != y)))
        d = n
    return d[-1]


def spell(folder, texts):
    proc = subprocess.run(
        ["node", str(HERE / "spell.mjs"), str(folder)],
        input=json.dumps(texts),
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


def news(root, builds):
    """Check the first eligible sentence from each excluded article."""
    csv.field_size_limit(2**22)
    sentences = set()
    for row in MANIFEST["additional"]:
        if not row["path"].endswith(".csv"):
            continue
        content = read(root / "source" / Path(row["path"]).name, row["sha256"])
        for n, article in enumerate(csv.DictReader(io.StringIO(content))):
            if n % 8 != 5:
                continue
            for line in re.split(r"(?<=[.?!])\s+|[\n\r]", article["text"]):
                if re.search("[əıöüğçş]", line) and 6 <= len(line.split()) <= 25:
                    sentences.add(line)
                    break
    selected = sorted(sentences, key=lambda s: hashlib.sha256(s.encode()).digest())[
        :1200
    ]
    old, new = [spell(folder, selected) for folder in builds]
    print(
        "news",
        len(selected),
        "changed",
        sum(a != b for a, b in zip(old, new, strict=True)),
        flush=True,
    )


def switches(builds):
    # Authored substitutions only. Checking for regressions does not certify
    # that the current interpreter has translated every borrowed word.
    terms = [
        "po jizni",
        "vobshe",
        "voobwe",
        "probkadayam",
        "uje",
        "prosto",
        "davay",
        "davai",
        "koroche",
        "spasibo",
        "privet",
        "nichego",
        "konechno",
        "normalno",
        "ladno",
        "daje",
        "podojdi",
        "ponyatno",
        "poluchilos",
        "vse ravno",
        "nelzya",
        "segodnya",
        "zavtra",
        "priyatel",
        "raznitsa",
        "stolitsa",
        "pohozhe",
        "otlichno",
        "rabotayet",
        "izvini",
        "nado",
        "nito",
        "xoroşo",
        "ne znayu",
        "vremya",
        "pochemu",
        "pogoda",
        "smotri",
        "poyekhali",
        "dengi",
        "xorosho",
        "okay",
        "webinar",
        "windows",
        "workflow",
        "screenshot",
        "schedule",
        "whatever",
        "whatsapp",
        "camping",
        "account",
        "Google Maps",
        "Silk Way",
        "download",
        "coffee",
        "workshop",
        "backstage",
        "subscription",
        "onboarding",
        "building",
        "laptop",
        "debugging",
        "podcast",
        "mentor",
        "freelance",
        "networking",
        "reels",
        "message",
        "Səbinə",
        "İlham",
        "Vüsal",
        "Qurban",
        "Nəsimi",
        "Neftçi",
        "Fəridə",
        "Günel",
        "Borussia",
        "Alexander",
        "Moscow",
        "Lənkəran",
        "qatar.az",
        "https://misal.az/gelirsiniz",
        "contact@example.org",
        "@muhendisler",
        "`eliyirem`",
        "#bizimkomanda",
    ]
    texts = [f"Bir də {w} yazdı." for w in terms]
    old, new = [spell(folder, texts) for folder in builds]
    if not len(old) == len(new) == len(terms):
        raise ValueError("Incomplete switches")
    print(
        "switches",
        len(terms),
        "changed",
        sum(a != b for a, b in zip(old, new)),
        flush=True,
    )


def compare(root, group, urls, browser, builds):
    if group == "news":
        return news(root, builds)
    if group == "switches":
        switches(builds)
        return
    if group == "confirmation":
        if not urls:
            raise ValueError("Supply two local origins for confirmation")
        rows = [
            json.loads(l) for l in (root / "speech-test.jsonl").read_text().splitlines()
        ]
        if any(x["split"] != "test" for x in rows):
            raise ValueError("Wrong split")
        rows.sort(key=lambda x: hashlib.sha256(x["az"].encode()).digest())
        rows = [x for x in rows if len(x["az"].split()) >= 3][240:320]
        if len(rows) != 80:
            raise ValueError("Incomplete independent sample")
        texts = [
            typed(row["az"], "az", ("plain-keys", "chat-keys", "mixed-keys")[i % 3])
            for i, row in enumerate(rows)
        ]
        translations = [translate(url, browser, "az", texts) for url in urls]
        print(group, summary([x["en"] for x in rows], *translations), flush=True)
        return
    data = list(cases(root, group))
    inputs = [r[3] for r in data]
    if not inputs:
        raise ValueError("No cases")
    before, after = [spell(folder, inputs) for folder in builds]
    results = collections.defaultdict(collections.Counter)
    changed = []
    for row, a, b in zip(data, before, after, strict=True):
        kind, az, en, text = row
        w = words(az)
        x, y = distance(w, words(a)), distance(w, words(b))
        results[kind].update(
            {
                "n": 1,
                "words": len(w),
                "before": x,
                "after": y,
                "changed": a != b,
                "win": x > y,
                "loss": y > x,
            }
        )
        if a != b:
            changed.append((text, en))
    print(group, json.dumps(results), flush=True)
    if urls and changed:
        translations = [
            translate(url, browser, "az", [t for t, _ in changed]) for url in urls
        ]
        print(
            group,
            "changed subset only",
            summary([e for _, e in changed], *translations),
            flush=True,
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=workspace)
    parser.add_argument(
        "groups",
        nargs="*",
        choices=[
            "switches",
            "news",
            "confirmation",
            "prose",
            "dialogue",
            "catalog-dev",
            "speech-dev",
            "catalog-test",
            "speech-test",
        ],
    )
    parser.add_argument("--candidate", type=Path, default=HERE.parents[1] / "dist")
    parser.add_argument(
        "--baseline",
        type=Path,
        required=True,
        help="Path to an unmodified dist for the control",
    )
    parser.add_argument("--origins", nargs=2)
    parser.add_argument("--browser", default="/usr/bin/chromium")
    args = parser.parse_args()
    builds = (args.baseline.resolve(), args.candidate.resolve())
    if builds[0] == builds[1]:
        parser.error("Choose different builds")
    for group in args.groups:
        compare(args.folder, group, args.origins, args.browser, builds)
