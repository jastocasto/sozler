"""Build offline English word priors using public news and bilingual training text."""

import csv
import hashlib
import io
import json
import math
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from collections import Counter, defaultdict

from build_english_guard import words
from prepare import HERE, canonical, exclusion, training, workspace

NEWS = {
    "ag": "76a0a2d2f92b286371fe4d4044640910a04a803fdd2538e0f3f29a5c6f6b672e",
    "bbc": "7107e17267db7181bb2325201f642cbc3d1d95cf8649b9ea92d9c5b4ef84b5bc",
}


def articles(news, held=False):
    for key, digest in NEWS.items():
        data = (news / (key + ".csv")).read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError("Unexpected input " + key)
        records = csv.reader(
            io.StringIO(
                data.decode("utf8" if key == "ag" else "cp1252", errors="replace")
            )
        )
        if key == "bbc":
            next(records)
        for i, r in enumerate(records):
            if (i % 8 == 5) != held:
                continue
            yield r[2] if key == "ag" else r[0]


def touch_keys():
    coords = {
        key: (x + shift, y)
        for y, (shift, row) in enumerate(
            ((0, "qwertyuiop"), (0.25, "asdfghjkl"), (0.75, "zxcvbnm"))
        )
        for x, key in enumerate(row)
    }
    return {
        key: "".join(
            k
            for k, (u, v) in coords.items()
            if k != key and (x - u) ** 2 + (y - v) ** 2 < 1.6
        )
        for key, (x, y) in coords.items()
    }


def slips(word, keyboard):
    # Only actual one-step neighbours of supported target words need a guard.
    for i in range(1, len(word)):
        a, b = word[:i], word[i:]
        yield a + b[1:]
        yield a + b[0] + b
        yield a[:-1] + b[0] + a[-1] + b[1:]
        if i + 1 < len(word):
            for letter in keyboard[b[0]]:
                yield a + letter + b[1:]
    yield word[0] + word


def fit(lab, news):
    seen = exclusion(lab)
    for source in ["catalog", "speech"]:
        for split in ["test", "dev"]:
            for l in (lab / f"{source}-{split}.jsonl").read_text().splitlines():
                seen.add(canonical(json.loads(l)["en"]))
    counts = Counter()
    for text in articles(news):
        for line in re.split(r"(?<=[.!?])\s+|[\r\n]", text):
            k = canonical(line)
            if len(k) < 16 or k in seen:
                continue
            seen.add(k)
            counts.update(re.findall(r"\b[a-z]{5,18}\b", line))
    for row in training(lab, True):
        counts.update(re.findall(r"\b[a-z]{5,18}\b", row["en"]) * 5)
    # Only established headwords and inflections may be proposed.
    code = """import {englishSpellings} from './dist/translator/lexicon-data.js';
    import {englishForms} from './dist/translator/transfer-lexicon.js';
    console.log([...englishForms(),englishSpellings].join(' '))"""
    app = set(
        subprocess.check_output(
            ["node", "--input-type=module", "-e", code], cwd=HERE.parents[1], text=True
        ).split()
    )
    dictionary = set(words())
    groups = defaultdict(list)
    # Known words of any frequency and documented variants block changes.
    for s, n in sorted(counts.items()):
        if (s in app or s in dictionary) and n >= 3:
            groups[min(15, int(math.log2(n)))].append(s)
    veto = set(dictionary) - app
    veto.update(s for s, n in counts.items() if n >= 2 and s not in app)
    output = {str(i): " ".join(group) for i, group in sorted(groups.items())}
    keyboard = touch_keys()
    risk = {
        w
        for row in groups.values()
        for target in row
        for w in slips(target, keyboard)
        if w in veto
    }
    output["guard"] = " ".join(sorted(risk))
    output["keys"] = keyboard
    return output


if __name__ == "__main__":
    lab, news, dest = map(workspace, sys.argv[1:])
    result = fit(lab, news)
    pack = (
        "// Offline frequency buckets and protected spellings. See SCOWL-LICENSE.txt.\nexport default "
        + json.dumps(result, separators=(",", ":"))
        + ";\n"
    )
    (dest / "english-priors.js").write_text(pack)
    print(
        "Stored",
        sum(len(g.split()) for k, g in result.items() if k not in ("guard", "keys")),
        len(result["guard"].split()),
        len(pack),
    )
