"""Compare the source reader and real browser translations on separate keyboard conditions."""

import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from evaluate_translation_prose import summary, translate, typed
from prepare import TATOEBA, canonical, read, workspace
from probe import distance

KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"]


def typo(text):
    key = hashlib.sha256(text.encode()).digest()
    matches = list(re.finditer(r"\b[a-z]{6,}\b", text))
    if not matches:
        return text
    m = matches[key[0] % len(matches)]
    i = m.start() + 1 + key[1] % (len(m.group()) - 2)
    row = next(s for s in KEYS if text[i] in s)
    j = row.index(text[i])
    k = j + 1 if j == 0 or (key[2] % 2 and j < len(row) - 1) else j - 1
    return text[:i] + row[k] + text[i + 1 :]


def pool(folder, lang, group):
    if group in ("captions", "dev"):
        part = "test" if group == "captions" else "dev"
        rows = [
            json.loads(l)
            for l in (folder / f"speech-{part}.jsonl").read_text().splitlines()
        ]
        if not all(r["split"] == part for r in rows):
            raise ValueError("Wrong partition")
        rows.sort(key=lambda r: hashlib.sha256(r["az"].encode()).digest())
        rows = [r for r in rows if len(r["az"].split()) >= 3]
        rows = rows[320:480] if group == "captions" else rows[:240]
    else:

        def data(part):
            f = "tatoeba-" + part
            return [
                l.split("\t")[2:] for l in read(folder / f, TATOEBA[f]).splitlines()
            ]

        seen = {canonical(t) for pair in data("dev") for t in pair}
        rows = []
        for a, e in sorted(
            data("test"), key=lambda x: hashlib.sha256(x[0].encode()).digest()
        ):
            keys = {canonical(a), canonical(e)}
            if seen & keys or len(a.split()) < 4 or len(e.split()) < 4:
                continue
            seen.update(keys)
            rows.append({"az": a, "en": e})
        rows = rows[:240]
    return [(r[lang], r["en" if lang == "az" else "az"]) for r in rows]


def spell(folder, lang, texts):
    js = """const fs=require('node:fs');(async()=>{
    const {spelling}=await import(process.argv[1]+'/translator/engine.js');
    const out=[];
    for(const text of JSON.parse(fs.readFileSync(0,'utf8')))out.push(await spelling(text,process.argv[2]));
    console.log(JSON.stringify(out));})()"""
    return json.loads(
        subprocess.check_output(
            ["node", "-e", js, str(folder.resolve()), lang],
            input=json.dumps(texts),
            text=True,
        )
    )


def sample(folder, lang, group, condition):
    if group == "both":
        # Rotate conditions independently in each stratum before pooling.
        for part in ("captions", "dialogue"):
            yield from sample(folder, lang, part, condition)
        return
    rows = pool(folder, lang, group)
    required = {"captions": 160, "dialogue": 240}
    if group in required and len(rows) != required[group]:
        raise ValueError("Incomplete evaluation split")
    for i, (s, t) in enumerate(rows):
        if condition == "clean":
            x = s
        elif condition == "qwerty":
            if lang != "en":
                raise ValueError("English only")
            x = typo(s)
        else:
            x = typed(s, lang, ("plain-keys", "chat-keys", "mixed-keys")[i % 3])
        yield s, x, t


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=workspace)
    parser.add_argument("language", choices=["en", "az"])
    parser.add_argument("group", choices=["dev", "captions", "dialogue", "both"])
    parser.add_argument("condition", choices=["clean", "rotating", "qwerty"])
    parser.add_argument("origins", nargs=2)
    parser.add_argument("--browser", default="/usr/bin/chromium")
    parser.add_argument(
        "--dist",
        nargs=2,
        type=Path,
        help="Control and candidate dist folders for source character edit distances",
    )
    a = parser.parse_args()
    from urllib.parse import urlsplit

    for url in a.origins:
        u = urlsplit(url)
        if (
            u.scheme != "http"
            or u.hostname not in ("127.0.0.1", "localhost")
            or u.netloc != f"{u.hostname}:{u.port}"
            or url != f"http://{u.netloc}"
        ):
            parser.error("Use loopback origins only")
    s, x, t = zip(*sample(a.folder, a.language, a.group, a.condition))
    if a.dist:
        print(
            "Character edits",
            [
                sum(
                    distance(j, k)
                    for j, k in zip(spell(d, a.language, x), s, strict=True)
                )
                for d in a.dist
            ],
        )
    outputs = [translate(url, a.browser, a.language, x) for url in a.origins]
    print(
        a.language,
        a.group,
        a.condition,
        sum(y != z for y, z in zip(s, x)),
        summary(t, *outputs),
    )
