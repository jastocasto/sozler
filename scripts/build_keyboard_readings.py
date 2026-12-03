"""Build the translator's compact spelling vocabulary from the usage-source manifest.

Usage: python scripts/build_keyboard_readings.py DIRECTORY [DIRECTORY ...]
Only canonical words, aggregate frequencies and reliable one-word context cues ship.
"""
from collections import Counter, defaultdict
from pathlib import Path
import argparse
import hashlib
import json
import math
import re
import subprocess
import unicodedata
from count_chat_usage import messages, telegram_messages, URL, SYSTEM

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT/'scripts/content/frequency'
# Entire works reserved for measuring restoration on unfamiliar prose and speech.
HELD_OUT = {'euronews-az.txt', 'Balaca_qara_baliq.txt', 'itv1.txt'}
FOLD = str.maketrans('əıöüğçş', 'eiougcs')
LOWER = str.maketrans({'İ':'i','I':'ı'})
LETTERS = 'abcçdeəfgğhxıijkqlmnoöprsştuüvyz'
WORD = re.compile(r'[^\W\d_]+', re.UNICODE)
AZ = re.compile('[' + LETTERS + ']+')
BOUNDARY = re.compile(r'[^\w \t]+|[\d_]+')
CAPTION = re.compile(r'^\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:\d+\s+(?:hours?|minutes?|seconds?)[, ]*)*', re.I)


def clauses(raw, genre):
    for line in raw.decode('utf-8-sig').splitlines():
        if genre == 'spoken':
            line = CAPTION.sub('', line)
        elif genre == 'interview':
            line = re.sub(r'^.{1,70}?:\s+', '', line, count=1)
        for clause in BOUNDARY.split(unicodedata.normalize('NFC',line)):
            words = WORD.findall(clause)
            if words:
                yield words


def chat_support(streams,heads,public):
    inflected = subprocess.check_output(['node',str(ROOT/'scripts/keyboard_inflections.cjs')],text=True)
    vocabulary = heads | set(inflected.splitlines())
    unique = {}
    for w in vocabulary | public:
        k = w.translate(FOLD)
        unique[k] = w if k not in unique else None
    totals, dispersion = Counter(), Counter()
    for stream in streams:
        counts = Counter()
        for text in stream:
            if SYSTEM.search(text):
                continue
            for token in WORD.findall(URL.sub(' ',text)):
                if not token.islower() or len(token)<3:
                    continue
                k = token.replace('ch','ç').replace('sh','ş').replace('w','ş').translate(FOLD)
                w = token if token in vocabulary else unique.get(k)
                if w in vocabulary and w!=w.translate(FOLD):
                    counts[w] += 1
        totals.update(counts)
        dispersion.update(counts.keys())
    return {w:min(n,64) for w,n in sorted(totals.items()) if n>=3 and dispersion[w]>=2}


def train(paths, streams):
    freq, dispersion, capitals = Counter(), Counter(), Counter()
    documents = []
    for source in json.loads((DATA/'usage-sources.json').read_text()):
        name = source['file']
        if name in HELD_OUT:
            continue
        path = next((p for base in paths for p in base.rglob(name)), None)
        if path is None:
            raise ValueError(f'Missing source {name}')
        raw = path.read_bytes()
        if source.get('sha256') and hashlib.sha256(raw).hexdigest() != source['sha256']:
            raise ValueError(f'Checksum mismatch for {name}')
        seen = set()
        for words in clauses(raw,source['genre']):
            clause = []
            for i,token in enumerate(words):
                w = token.translate(LOWER).lower()
                clause.append(w)
                if not AZ.fullmatch(w) or not 2 <= len(w) <= 25:
                    continue
                if token.islower():
                    freq[w] += 1
                    seen.add(w)
                elif i and token.istitle():
                    capitals[w] += 1
            documents.append(clause)
        dispersion.update(seen)

    core = json.loads((ROOT/'dist/soz-core.json').read_text())
    words = core['nodes']['cols']['w']['values']
    heads = {w for w in words if AZ.fullmatch(w)}
    ranks = {w:r for w,r in zip(words,core['frequency']) if r and w in heads}
    surfaces = {w for w,n in freq.items() if (w in heads and n>=2) or (n>=3 and dispersion[w]>=2)}
    surfaces.update(w for w,r in ranks.items() if r<=3000)
    support_path = DATA/'keyboard-chat-support.json'
    if streams:
        support = chat_support(streams,heads,surfaces)
        support_path.write_text(json.dumps(support,ensure_ascii=False,indent=1)+'\n')
    else:
        support = json.loads(support_path.read_text())
    surfaces.update(support)
    freq.update(support)
    groups = defaultdict(list)
    for w in surfaces:
        groups[w.translate(FOLD)].append(w)
    # A legal plain-keyboard word may coincide with an accented word even if the
    # less frequent meaning happened to be absent from this collection of texts.
    for w in heads:
        key = w.translate(FOLD)
        if key in groups and w not in groups[key]:
            groups[key].append(w)
    for key,family in list(groups.items()):
        if family == [key]:
            del groups[key]
        elif key not in family and (key in heads or freq[key]>=2):
            family.append(key)
    candidates = {w for family in groups.values() for w in family}
    adjacent = defaultdict(Counter)
    ambiguous = {w for family in groups.values() if len(family)>1 for w in family}
    for clause in documents:
        for i,w in enumerate(clause):
            if w not in ambiguous:
                continue
            for j,side in ((i-1,'<'),(i+1,'>')):
                if 0 <= j < len(clause):
                    neighbor = clause[j]
                    if freq[neighbor]>=3:
                        adjacent[w.translate(FOLD),side+neighbor.translate(FOLD)][w] += 1
    contexts = defaultdict(list)
    for (key,near),counts in sorted(adjacent.items()):
        (winner,n),*others = counts.most_common()
        if n>=3 and n>=5*(others[0][1] if others else 0):
            contexts[winner].append((n,near))
    # Log buckets preserve relative evidence and keep the download small.
    buckets = defaultdict(list)
    for w in sorted(candidates):
        buckets[round(math.log2(1+freq[w]))].append(w)
    casing = sorted(w for w in candidates if capitals[w]>=2 and capitals[w]*2>=freq[w])
    cue_rows = [w+' '+' '.join(k for _,k in sorted(items,key=lambda x:(-x[0],x[1]))[:40])
                for w,items in sorted(contexts.items())]
    return {'vocabulary':{i:' '.join(v) for i,v in sorted(buckets.items())},
            'context':cue_rows,'names':' '.join(casing),
            'literal':' '.join(sorted(w for w in surfaces if w==w.translate(FOLD) and len(w)>=5))}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directories',nargs='+',type=Path)
    parser.add_argument('--whatsapp',action='append',default=[],type=Path)
    parser.add_argument('--telegram',action='append',nargs='+',default=[],type=Path)
    args = parser.parse_args()
    model = train(args.directories,[messages(p) for p in args.whatsapp]+[telegram_messages(g) for g in args.telegram])
    text = json.dumps(model,ensure_ascii=False,separators=(',',':'))
    (ROOT/'dist/translator/keyboard-data.js').write_text(
        '// Generated by scripts/build_keyboard_readings.py.\nexport default '+text+';\n')
    patterns = subprocess.check_output(['node',str(ROOT/'scripts/keyboard_inflections.cjs'),'--patterns'])
    (ROOT/'dist/translator/keyboard-paradigms.js').write_bytes(patterns)
    print(sum(len(row.split()) for row in model['vocabulary'].values()),'candidate forms;',
          len(model['context']),'forms with context cues;',len(text.encode()),'bytes')
