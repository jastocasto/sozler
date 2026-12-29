"""Estimate how much bilingual vocabulary supports a training pair, locally."""

import argparse
import collections
import json
import re

from prepare import HERE, read, training, workspace

# Only the headword list is parsed. Sentence memory and examples are excluded.
LEXICON_HASH = "07ff8ffccf5c9258a8d328e9e082bc481f728cf85448625f155433666196a514"
AZ = re.compile(r"[a-zəıöüğşç]+")
EN = re.compile(r"[a-z]+")
# fmt: off
STOP = {
    "the", "and", "but", "that", "this", "who", "with", "from",
    "them", "they", "their", "then", "have", "has", "had", "were",
    "are", "was", "for", "not", "your", "you", "our", "her",
    "his", "its", "she", "into", "when", "how", "what", "which",
    "where", "more", "will", "would", "could", "should", "can", "may",
    "also", "about", "than", "all", "does", "did", "been", "being",
    "some", "one", "only", "out", "any", "there", "these", "those",
    "other", "just", "very", "something", "someone", "oneself",
}
# fmt: on


def lower(text):
    return text.replace("İ", "i").replace("I", "ı").lower()


def glosses(text):
    return {w for w in EN.findall(text.lower()) if len(w) >= 3 and w not in STOP}


def lexicon():
    data = read(HERE.parents[1] / "dist/translator/lexicon-data.js", LEXICON_HASH)
    lines = data.split("export const lexicon=[\n", 1)[1].split("\n];", 1)[0]
    lex = collections.defaultdict(set)
    for line in lines.splitlines():
        word, pos, en, *variants = json.loads(line.rstrip(","))
        root = lower(word)
        if not AZ.fullmatch(root):
            continue
        forms = {root}
        if pos == "v" and root.endswith(("maq", "mək")):
            forms.add(root[:-3])
            if variants and isinstance(variants[0], str):
                forms.add(variants[0])
        elif root.endswith(("k", "q")):
            forms.add(root[:-1] + ("y" if root.endswith("k") else "ğ"))
        for form in forms:
            if len(form) >= 3:
                lex[form].update(glosses(en))
    return lex


def english_forms(word):
    yield word
    if word.endswith("ies"):
        yield word[:-3] + "y"
    for suffix in ("s", "es", "ing", "ed"):
        if word.endswith(suffix):
            root = word[: -len(suffix)]
            yield root
            if suffix in ("ing", "ed"):
                yield root + "e"


def support(lex, az, en):
    # Maximum matching prevents one repeated translation from supporting
    # several different roots. Do not score repeated source forms twice.
    words = {w: set(english_forms(w)) for w in glosses(en)}
    neighbors = {}
    for token in set(AZ.findall(lower(az))):
        for end in range(len(token), max(2, len(token) - 12), -1):
            root = token[:end]
            if root in lex and (
                end >= 4 or end == len(token) or token[end] in "aeəıiouöü"
            ):
                neighbors[root] = {w for w, forms in words.items() if forms & lex[root]}
                break

    owners = {}

    def assign(root, used):
        for word in sorted(neighbors[root]):
            if word in used:
                continue
            used.add(word)
            if word not in owners or assign(owners[word], used):
                owners[word] = root
                return True
        return False

    for root in sorted(neighbors):
        assign(root, set())
    return len(owners)


def backed(lex, az, en):
    if ";" in en or ";" in az:
        return False
    needed = 1 + (max(len(az.split()), len(en.split())) - 1) // 6
    return support(lex, az, en) >= needed


def select(rows):
    lex = lexicon()
    groups = collections.defaultdict(list)
    for row in rows:
        if row["split"] != "train":
            raise ValueError("Expected training pairs")
        groups[row["kind"]].append(row)
    selected = []
    for kind, pool in groups.items():
        kept = [r for r in pool if backed(lex, r["az"], r["en"])]
        selected.extend(kept)
        # Negative control only. Never pass shifted text to a trainer.
        shifted = sum(
            backed(lex, r["az"], pool[(i + 1) % len(pool)]["en"])
            for i, r in enumerate(pool)
        )
        print(
            kind, "total", len(pool), "kept", len(kept), "shifted", shifted, flush=True
        )
    return selected


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=workspace)
    args = parser.parse_args()
    print("Overall", len(select(training(args.folder, True))))
