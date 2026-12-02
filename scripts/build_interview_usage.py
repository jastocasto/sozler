"""Count exact printed headwords and phrases in Azerbaijani interview transcripts.

Pass one or more directories containing the source filenames in interview-sources.json.
Only aggregate counts and the source catalogue ship with the site.
"""
import argparse
import collections
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOKEN = re.compile(r"[^\W\d_]+(?:[-’'][^\W\d_]+)*")
TIMECODE = re.compile(r"^\s*\d+(?::\d+)+(?:\d+\s*(?:hours?|minutes?|seconds?)[, ]*)*", re.I)

def lower(text):
    return unicodedata.normalize("NFC", text.translate(str.maketrans("Iİ", "ıi")).lower())

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directories", type=Path, nargs="+")
    args = parser.parse_args()
    catalogue = json.loads((ROOT / "scripts/content/frequency/interview-sources.json").read_text())
    words = json.loads((ROOT / "dist/soz-core.json").read_text())["nodes"]["cols"]["w"]["values"]
    spellings = collections.defaultdict(set)
    for word in words:
        if word != lower(word):
            continue
        spellings[len(word.split())].add(word)
    counts = collections.defaultdict(dict)
    for i, source in enumerate(catalogue):
        path = next((p for directory in args.directories for p in directory.rglob(source["file"])), None)
        if not path:
            raise SystemExit(f'Missing transcript: {source["file"]}')
        raw = path.read_text(encoding="utf-8-sig")
        counter = collections.Counter()
        tokens = 0
        for line in raw.splitlines():
            line = TIMECODE.sub("", line)
            line = re.sub(r"^(?:Müxbir|Jurnalist|Prezident İlham Əliyev):\s*|\[[^]]*\]", "", line)
            for clause in re.split(r"[^\w\s’'-]+", lower(line)):
                items = TOKEN.findall(clause)
                tokens += len(items)
                for length, entries in spellings.items():
                    for start in range(len(items)-length+1):
                        phrase = " ".join(items[start:start+length])
                        if phrase in entries:
                            counter[phrase] += 1
        for word, value in counter.items():
            counts[word][i] = value
        source["tokens"] = tokens
        del source["file"]
    data = {"sources": catalogue, "words": dict(sorted(counts.items()))}
    (ROOT / "dist/interview-usage.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"))+"\n")
    print(len(catalogue),"sources,",sum(s["tokens"] for s in catalogue),"tokens,",len(counts),"headword spellings")

if __name__ == "__main__":
    main()
