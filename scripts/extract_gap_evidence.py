"""Extract explicit action-noun references and subject labels from the pinned 2006 dictionary.

Run once against a built reference atlas to prepare the TSV. The normal site build
uses the checked-in evidence, so it needs neither a download nor an older atlas.
"""
import argparse
from collections import defaultdict
import gzip
import hashlib
import json
import re
import sqlite3
from pathlib import Path
from build_print_definitions import LEADING_SEE, ROOT, key

CONTENT = ROOT / 'scripts/content/verification'
# Require the entire entry. Examples, other senses and homonyms need individual review.
ACTION = re.compile(r'^["“«]([^"”»]+)["”»]\s*[-–]?(?:dan|dən)\s+f\.\s*is\.$', re.I)
PREFIX = re.compile(r'^(?:(?:\[[^\]]{1,100}\]|[a-zçğıöşüə]{1,8}\.|[1-9]\.)\s*)+')
FIELDS = {
    'bot': 'botanika', 'zool': 'zoologiya', 'kim': 'kimya', 'riyaz': 'riyaziyyat',
    'dilç': 'dilçilik', 'fiz': 'fizika', 'astr': 'astronomiya', 'biol': 'biologiya',
    'tib': 'tibb', 'tibb': 'tibb', 'anat': 'anatomiya', 'fiziol': 'fiziologiya',
    'coğr': 'coğrafiya', 'hənd': 'həndəsə', 'mus': 'musiqi', 'din': 'din',
    'idm': 'idman', 'fəls': 'fəlsəfə', 'iqt': 'iqtisadiyyat', 'iqtis': 'iqtisadiyyat',
    'tex': 'texnika', 'teatr': 'teatr', 'əcz': 'əczaçılıq', 'mənt': 'məntiq',
}


# Explicit, head-final noun classes. A mere mention elsewhere in the entry is insufficient.
CLASSES = {
    'quş': 'quş', 'quşu': 'quş', 'bitki': 'bitki', 'bitkisi': 'bitki', 'ağac': 'ağac', 'ağacı': 'ağac',
    'meyvə': 'meyvə', 'meyvəsi': 'meyvə', 'çiçək': 'çiçək', 'çiçəyi': 'çiçək', 'ot': 'ot', 'otu': 'ot',
    'balıq': 'balıq', 'balığı': 'balıq', 'heyvan': 'heyvan', 'heyvanı': 'heyvan', 'həşərat': 'həşərat',
    'alət': 'alət', 'aləti': 'alət', 'cihaz': 'cihaz', 'cihazı': 'cihaz', 'xəstəlik': 'xəstəlik',
    'xəstəliyi': 'xəstəlik', 'rəqs': 'rəqs', 'rəqsi': 'rəqs', 'parça': 'parça', 'süxur': 'süxur',
    'mineral': 'mineral', 'geyim': 'geyim', 'yemək': 'yemək', 'yeməyi': 'yemək', 'içki': 'içki',
    'içkisi': 'içki', 'oyun': 'oyun', 'oyunu': 'oyun', 'əlifba': 'əlifba', 'əlifbası': 'əlifba',
}
LEXEME = re.compile(r'[a-zçğıöşüə]+(?:[- ][a-zçğıöşüə]+)?')
def extract(archive, atlas):
    raw = archive.read_bytes()
    if hashlib.sha256(raw).hexdigest() != json.loads((CONTENT/'print-source-summary.json').read_text())['extraction_sha256']:
        raise ValueError('Unexpected dictionary edition')
    db = sqlite3.connect(':memory:')
    records = defaultdict(list)
    try:
        db.deserialize(gzip.decompress(raw))
        for word, body, volume, page in db.execute('SELECT headword, entry_text, volume, start_page FROM entries ORDER BY id'):
            records[key(word)].append((' '.join(body.split()), volume, page))
    finally:
        db.close()
    core = json.loads((atlas/'soz-core.json').read_text())
    words = core['nodes']['cols']['w']['values']
    known = set(words)
    text = json.loads((atlas/core['text']['file']).read_text())['cols']
    missing = {w for w, az, en in zip(words,text['az']['values'],text['en']['values']) if not (az and en)}
    edges = core['edges']['flat']
    connected = {words[i] for i in set(edges[::4]) | set(edges[1::4])}
    p = core['nodes']['cols']['pos']
    pos = {w: p['dict'][v] if v is not None else '' for w,v in zip(words,p['values'])}
    rows = set()
    for word in sorted(known):
        matches = records[key(word)]
        if len(matches) != 1:
            continue
        body, volume, page = matches[0]
        action = ACTION.fullmatch(body)
        if action:
            base = key(action[1])
            if base in known and base.endswith(('maq','mək')) and word == base[:-1]:
                rows.add((word, base, 'action', volume, page))
        if word not in connected:
            prefix = PREFIX.match(body)
            if prefix:
                labels = re.sub(r'\[[^\]]*\]', '', prefix[0])
                for topic in sorted({FIELDS[label] for label in re.findall(r'([a-zəğıçşüö]+)\.', labels) if label in FIELDS}):
                    if topic in known and topic != word:
                        rows.add((word, topic, 'field', volume, page))
        # The direction can run into a disconnected entry as well as out of one.
        def add(target, kind):
            if target in known and target != word and (target not in connected or word not in connected or target in missing or word in missing):
                rows.add((word, target, kind, volume, page))
        see = LEADING_SEE.match(body)
        if see:
            target = key(see[1])
            # A numbered homonym or a restricted sense needs a sense-specific explanation.
            if len(records[target]) == 1 and not re.search(r'\d', see[0][see.start(1):]):
                add(target, 'see')
            continue
        pre = PREFIX.match(body)
        definition = body[pre.end():] if pre else body
        first, stop, _ = definition.partition('.')
        if not stop or not first or len(first) > 250 or not first[0].isupper():
            continue
        parts = [key(item.strip()) for item in first.split(',')]
        if (pre and 1 <= len(parts) <= 5 and all(LEXEME.fullmatch(item) and item in known for item in parts)
                and all(pos[word] == pos[item] for item in parts) and pos[word] in ('adjective','adverb','noun','verb')):
            for item in parts:
                add(item, 'equivalent')
        end = key(first).split()[-1]
        if (pos[word] == 'noun' and end in CLASSES and len(parts) == 1 and len(first.split()) >= 3
                and not re.search(r'[;:/()"]|\b(?:deyil|deyirlər|kimi|olmayan|adlanan)\b',first)):
            add(CLASSES[end], 'class')
    return sorted(rows)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--atlas', type=Path, default=ROOT/'dist')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    rows = extract(args.archive, args.atlas)
    args.output.write_text(''.join('\t'.join(map(str,row))+'\n' for row in rows))
