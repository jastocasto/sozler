"""Measure how much choice of candidate matters, on development groups only.

Read JSONL records with split="dev", source, reference and an ordered list
of candidates. The selector receives only source text and candidates. Print
aggregate chrF++ scores, never examples. Reference-assisted choices measure
opportunity for improvement. They are not deployable translation scores.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess

from sacrebleu.metrics import CHRF


ROOT = Path(__file__).resolve().parents[2]
SELECT = """
import fs from 'node:fs';
import {englishConsensus, makeRanker, preferDetails} from './dist/translator/candidate-ranking.js';
import {weights} from './dist/translator/rank-weights.js';
import {sentencePiece} from './dist/translator/candidate-decoder.js';
const lang=process.argv[1], groups=JSON.parse(fs.readFileSync(0,'utf8'));
const packs=JSON.parse(fs.readFileSync('dist/translator/models.json','utf8'));
const pack=packs.find(p=>p.from===lang);
const read=k=>new Uint8Array(fs.readFileSync('dist/'+pack.files[k].name));
const rank=lang==='en'&&makeRanker(sentencePiece(read('vocab')),read('lex'),weights);
const result=groups.map(([source,options])=>rank?
 preferDetails(source,options,rank(source,options)):englishConsensus(source,options));
process.stdout.write(JSON.stringify(result));
"""


def load(path):
    groups, refs = [], []
    with path.open(encoding='utf-8') as f:
        for number, line in enumerate(f, 1):
            row = json.loads(line)
            if row.get('split') != 'dev':
                raise ValueError(f'Expected development rows only at line {number}')
            src, ref, options = row['source'], row['reference'], row['candidates']
            if (not isinstance(options, list) or not 1 <= len(options) <= 8
                    or not all(isinstance(x, str) and x.strip() for x in [src, ref, *options])):
                raise ValueError(f'Invalid text or candidate list at line {number}')
            groups.append([src, options])
            refs.append(ref)
    if not groups:
        raise ValueError('No development rows')
    return groups, refs


def compare(lang, path):
    groups, refs = load(path)
    result = subprocess.run(
        ['node', '--input-type=module', '-e', SELECT, lang], cwd=ROOT,
        input=json.dumps(groups), text=True, capture_output=True, check=True)
    selected = json.loads(result.stdout)
    metric = CHRF(word_order=2)
    # Several paths can decode to the same sentence. Count how much
    # choice was actually available, without changing the ranking.
    widths = Counter()
    missed = Counter()
    columns = {'selector': [], 'first': [], 'best2': [], 'best4': [], 'best8': []}
    for (_, options), ref, idx in zip(groups, refs, selected, strict=True):
        if not 0 <= idx < len(options):
            raise ValueError('Invalid candidate index')
        columns['selector'].append(options[idx])
        columns['first'].append(options[0])
        rewards = [metric.sentence_score(x, [ref]).score for x in options]
        width = len(set(options))
        widths[width] += 1
        if max(rewards) > rewards[idx] + 1e-9:
            missed[width] += 1
        for n in (2, 4, 8):
            winner = max(range(min(len(options), n)), key=rewards.__getitem__)
            columns[f'best{n}'].append(options[winner])
    scores = {name: round(metric.corpus_score(texts, [refs]).score, 3)
              for name, texts in columns.items()}
    by_width = {n: dict(groups=widths[n], higher_overlap_available=missed[n])
                for n in sorted(widths)}
    return dict(source=lang, groups=len(groups), **scores,
                distinct_candidates=by_width)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', choices=('az', 'en'))
    parser.add_argument('dev_groups', type=Path)
    args = parser.parse_args()
    print(json.dumps(compare(args.source, args.dev_groups)))
