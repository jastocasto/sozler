"""Export unambiguous, whole-entry 'bax …' references from the recorded print edition."""
import argparse
from collections import defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import re
import sqlite3

from build_print_definitions import ROOT, key

CONTENT = ROOT / 'scripts/content/verification'
# Exclude numbered senses, marked usage (e.g. dialectal), and entries with examples or other meanings.
REDIRECT = re.compile(r'(?:\[[^\]]{1,55}\]\s*)?bax\s+([a-zçğıöşüə]+(?:[- ][a-zçğıöşüə]+)*)\.', re.I)


def extract(archive):
    raw = archive.read_bytes()
    edition = json.loads((CONTENT / 'print-source-summary.json').read_text())
    if hashlib.sha256(raw).hexdigest() != edition['extraction_sha256']:
        raise ValueError('Unexpected dictionary edition')
    entries = defaultdict(list)
    db = sqlite3.connect(':memory:')
    try:
        db.deserialize(gzip.decompress(raw))
        for word, gloss, volume, page in db.execute('SELECT headword, entry_text, volume, start_page FROM entries'):
            entries[key(word)].append((' '.join(gloss.split()), volume, page))
    finally:
        db.close()
    rows = []
    for word, records in sorted(entries.items()):
        if len(records) != 1:
            continue
        gloss, volume, page = records[0]
        match = REDIRECT.fullmatch(gloss)
        if match:
            target = key(match[1])
            if target != word and len(entries.get(target, ())) == 1:
                rows.append([word, target, volume, page])
    return rows


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    args = parser.parse_args()
    rows = extract(args.archive)
    (CONTENT / 'dictionary-redirects.tsv').write_text(''.join('\t'.join(map(str, row)) + '\n' for row in rows))
    print(len(rows), 'print cross-references')
