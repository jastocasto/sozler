"""Compile reviewed multiword verbs and their evidence into verification.js."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "scripts/content/reader-phrases/entries.tsv"
RUNTIME = ROOT / "dist/verification.js"


def reader_phrase_payload():
    payload = {"entries": [], "revisions": [], "edges": []}
    words = set()
    for line in CONTENT.read_text().splitlines():
        if not line or line.startswith("#"):
            continue
        action, word, az, en, citation, anchor, relation = line.split("|")
        assert action in ("add", "revise") and word not in words and az and en, word
        assert " " in word and word.endswith(("maq", "mək")), word
        words.add(word)
        if citation.isdecimal():
            source = {"title": f"Zaur Pənahov, Qaranlıq günəş · s. {citation}",
                      "url": f"/#study/read/qaranliq-gunes-{citation}"}
        else:
            assert citation.startswith("https://"), citation
            title = "Azərbaycan dilinin izahlı lüğəti" if citation.endswith(".pdf") else "AZLEKS"
            source = {"title": title, "url": citation}
        entry = {"word": word, "pos": "verb", "az": az, "en": en, "senses": [], "sources": [source]}
        payload["entries" if action == "add" else "revisions"].append(entry)
        if anchor:
            assert relation in ("root", "topic", "syn", "ant") and word != anchor, line
            proof = {"scope": "source-related" if relation == "topic" else "reviewed", "language": "az",
                     "from": word, "head": word, "senseAz": az, "senseEn": en, "refs": [source]}
            payload["edges"].append([word, anchor, relation, "Söz birləşməsi · yoxlanmış məna", None, [proof]])
    return payload


if __name__ == "__main__":
    data = json.loads(RUNTIME.read_text().split("=", 1)[1].strip().removesuffix(";"))
    data["readerPhrases"] = reader_phrase_payload()
    RUNTIME.write_text("window.WORD_WEB_VERIFICATION=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
