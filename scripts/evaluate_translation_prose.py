"""Compare two local translators on line-wrapped and ordinary development prose.

Only FLORES development files are accepted. No reference, index or corpus
identifier is sent to the translation engine. Keep these results separate
from the unchanged independent sample.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
import textwrap

from sacrebleu.metrics import CHRF
from score_translation import paired_interval
from translation_screen import BROWSER, ROOT, verify


def passages(folder, lang, group):
    target = "en" if lang == "az" else "az"

    def read(side):
        path = folder / f"{lang}-{target}" / f"flores-dev.{side}"
        rows = path.read_text(encoding="utf-8").rstrip().splitlines()
        verify(rows, side)
        return rows

    inputs, refs = read(lang), read(target)
    if group == "punctuation":
        # The source-only rule also picks up ordinary short sentence endings.
        indices = [i for i, s in enumerate(inputs)
                   if re.search(r"(?:\b[A-ZƏÖİŞĞÜÇ]\.|\b\w{2,4}\.|\.\.\.)\s+\S", s)
                   or re.search(r"[.?!]\s+\S", s) and re.search('[()“«”»"]', s)]
        return [inputs[i] for i in indices], [refs[i] for i in indices]
    start, width = {"page": (0, 48), "confirmation": (12, 56)}[group]
    indices = range(start, len(inputs), 25)
    return [textwrap.fill(inputs[i], width=width, break_long_words=False,
                          break_on_hyphens=False) for i in indices], [refs[i] for i in indices]


def translate(url, browser, lang, inputs):
    if not re.fullmatch(r"http://(?:localhost|127\.0\.0\.1):\d+", url):
        raise ValueError("Expected a local server origin")
    result = subprocess.run(["node", "-e", BROWSER, url, browser, lang], cwd=ROOT,
                            input=json.dumps(inputs), text=True, check=True, stdout=subprocess.PIPE)
    return [json.loads(line) for line in result.stdout.splitlines()]


def summary(refs, before, after):
    if not refs or any(len(values) != len(refs) or any(not isinstance(s, str) or not s.strip()
                                                       for s in values) for values in (before, after)):
        raise ValueError("Incomplete comparison")
    metric = CHRF(word_order=2)
    scores = [metric.corpus_score(x, [refs]).score for x in (before, after)]
    rows = [dict(previous=a, output=b) for a, b in zip(before, after)]
    changes = [metric.sentence_score(b, [r]).score - metric.sentence_score(a, [r]).score
               for a, b, r in zip(before, after, refs) if a != b]
    return dict(count=len(rows), changed=len(changes), improved=sum(d > 0 for d in changes),
                declined=sum(d < 0 for d in changes), before=round(scores[0], 3),
                after=round(scores[1], 3), delta=round(scores[1] - scores[0], 3),
                interval=paired_interval(metric, rows, [refs], "previous"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("before")
    parser.add_argument("after")
    parser.add_argument("browser")
    parser.add_argument("groups", nargs="+", choices=("page", "confirmation", "punctuation"))
    args = parser.parse_args()
    for group in args.groups:
        for lang in ("az", "en"):
            inputs, refs = passages(args.folder, lang, group)
            versions = [translate(url, args.browser, lang, inputs) for url in (args.before, args.after)]
            print(json.dumps(dict(group=group, source=lang, **summary(refs, *versions))), flush=True)
