"""Compile a frozen editorial review. Never grant a review from a spelling match."""
from collections import defaultdict
import json

def compile_review(directory, records, source, contexts):
    sources = json.loads((directory/'ranked-sources.json').read_text())
    def citation(code):
        tag, *loc = code.split(':')
        if tag not in sources:
            return source(code)
        ref = sources[tag].copy()
        if tag == 'it':
            letter, page = loc
            ref['url'] += letter+'.json'
            ref['title'] += ', s. '+str(int(page))
        elif tag == 'collection':
            ref['title'] += ', sətir '+str(int(loc[0]))
        elif tag == 'tdk':
            ref['title'] += ' · '+str(int(loc[0]))
        elif loc:
            line = str(int(loc[0]))
            ref['url'] += '#L'+line
            if tag in {'news1','news2','wiki','proc','tariff','science','invest'}:
                ref['title'] += ', sətir '+line
        return ref

    readings = defaultdict(list)
    for row in records(directory/'ranked-usage.tsv'):
        word, label, az, en, *pair = row
        key, pos = label.split('@')
        senses = readings[word]
        if (not all(row) or len(pair) not in (0,2) or any(s['id']==key for s in senses)
                or pos not in 'adjective noun verb adverb form pronoun phrase'.split()):
            raise ValueError('Invalid ranked usage: '+word)
        item = dict(id=key, pos=pos, az=az, en=en)
        if pair:
            item['example'] = pair
        senses.append(item)

    # Keep the support for one sense separate from homonyms, including on a
    # card whose primary definition is still awaiting confirmation.
    sense_refs = {}
    for word, key, codes in records(directory/'ranked-sense-sources.tsv'):
        pair = (word, key)
        if pair in sense_refs or not codes.strip():
            raise ValueError('Duplicate or missing references: '+word+' / '+key)
        sense_refs[pair] = [citation(c) for c in codes.split()]

    out, ranks, words = [], set(), set()
    for rank, word, status, codes, az, en in records(directory/'ranked-audit.tsv'):
        if word in words or status not in {'compare','form','hold','research','check-form','draft'}:
            raise ValueError('Invalid decision for '+word)
        words.add(word)
        if rank != '-':
            if not az or not en or rank in ranks or not 1<=int(rank)<=10000:
                raise ValueError('Invalid baseline for '+word)
            ranks.add(rank)
        evidence = [citation(c) for c in codes.split()]
        changes = readings.pop(word, [])
        if status in ('compare','form') and not evidence:
            raise ValueError('Missing evidence for '+word)
        if bool(changes) != (status=='draft') and status not in ('compare','form'):
            raise ValueError('Unexpected revision status for '+word)
        for i, sense in enumerate(changes or contexts.get(word, [])):
            refs = sense_refs.pop((word, sense['id']), None)
            if refs is not None:
                sense['refs'] = refs
            elif i == 0 and status in ('compare', 'form') and not changes:
                sense['refs'] = evidence
        if changes or status in ('compare','form'):
            out.append([word, status, az, en, changes, evidence])
    if sense_refs:
        raise ValueError('Unknown reading references: '+str(list(sense_refs)))
    if readings or len(ranks)!=1668:
        raise ValueError('Incomplete ranked review: '+str(list(readings)))
    return out
