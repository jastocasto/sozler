"""Compile the authored Bible word senses and audited form aliases into verification.js."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "scripts/content/scripture"
DIST = ROOT / "dist"
EDITION = "Azərbaycan dilində Müqəddəs Kitab (2008)"


def scripture_payload():
    payload = {"entries": [], "revisions": [], "edges": [], "forms": {}}
    declared = set()
    for line in (CONTENT / "entries.tsv").read_text().splitlines():
        if not line or line.startswith("#"):
            continue
        action, word, pos, az, en, reference, anchor, relationship = line.split("|")
        assert action in ("add", "revise") and word not in declared and az and en, word
        declared.add(word)
        book, locator = reference.split()
        chapter, verse = locator.split(":")
        chapter = chapter.zfill(3 if book == "PSA" else 2)
        source = {"title": f"{EDITION} · {reference}",
                  "url": f"https://ebible.org/azb/{book}{chapter}.htm#V{verse}"}
        entry = {"word": word, "pos": pos, "az": az, "en": en, "senses": [], "sources": [source]}
        payload["entries" if action == "add" else "revisions"].append(entry)
        if anchor:
            assert relationship in ("root", "topic", "syn"), relationship
            scope = "reviewed" if relationship != "topic" else "source-related"
            proof = {"scope": scope, "from": word, "language": "az", "head": word,
                     "senseAz": az, "senseEn": en, "refs": [source]}
            payload["edges"].append([word, anchor, relationship, "Müqəddəs Kitab · söz izahı", None, [proof]])
    aliases = CONTENT / "forms.json"
    if aliases.exists():
        payload["forms"] = json.loads(aliases.read_text())
    return payload


if __name__ == "__main__":
    runtime = DIST / "verification.js"
    data = json.loads(runtime.read_text().split("=", 1)[1].strip().removesuffix(";"))
    data["scripture"] = scripture_payload()
    runtime.write_text("window.WORD_WEB_VERIFICATION=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
