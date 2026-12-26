"""Audit the local decoder on the January interview. Never load a test or comparator file."""

import argparse
import json
import math
import re
from collections import Counter
from hashlib import sha256
from pathlib import Path

import sentencepiece as spm

from train_translation_coverage import paired_examples

SITE = Path(__file__).resolve().parents[1] / 'dist'
FUNCTION_WORDS = {
    'en': 'the a an of to on in for at from into by with about as more also than or and that which who '
          'when before after through this these there is was were be been being are have has had it its their they we our do would',
    'az': 'bir və ya da də ilə üçün daha olan bu həmin o onun onlar olaraq üzrə görə ki isə kimi haqqında qədər sonra həm idi var zaman artıq çox',
}
NARROW = {'en': {'the', 'of'}, 'az': {'bir', 'və', 'üçün'}}


def pieces(text):
    return [x.strip() for x in re.split(r'(?<=[.?!]) (?=[A-ZƏÇĞŞİÜÖ"])', text) if x.strip()]


def estimate(counts, lang):
    """Shrink a log-frequency correction when only a few speakers' turns support it."""
    for token in [',', *('▁' + word for word in FUNCTION_WORDS[lang].split())]:
        wanted = sum(a[token] for a, _ in counts)
        got = sum(b[token] for _, b in counts)
        diffs = [a[token] - b[token] for a, b in counts if a[token] != b[token]]
        if min(wanted, got) < 10 or wanted + got < 54 or len(diffs) < 6:
            continue
        evidence = sum(diffs) ** 2 / sum(d * d for d in diffs)
        if evidence < 2:
            continue
        value = 2 * evidence / (2 + evidence) * math.log((wanted + 12) / (got + 12))
        value = round(max(-.75, min(.75, value)), 4)
        if abs(value) >= .07:
            yield token, wanted, got, value


def audit(work, src, pairs):
    pack = next(p for p in json.loads((SITE / 'translator/models.json').read_text()) if p['from'] == src)
    lang = pack['to']
    files = pack['files']
    vocabulary = SITE / files['vocab']['name']
    if sha256(vocabulary.read_bytes()).hexdigest() != files['vocab']['expectedSha256Hash']:
        raise ValueError('Unexpected vocabulary')
    tokenizer = spm.SentencePieceProcessor(model_file=str(vocabulary))
    digest = files['model']['expectedSha256Hash']
    lines = (work / ('train-' + src)).read_text().splitlines()
    results = iter(json.loads(line) for line in lines)
    counts = []
    for pair in pairs:
        observed = Counter()
        for sentence in pieces(pair[src]):
            row = next(results, None)
            if not row or row['src'] != src or row['input'] != sentence or not row['output']:
                raise ValueError(f'Missing or misaligned {src} interview translation')
            if 'reference' in row or 'google' in row:
                raise ValueError('Validation results must remain separate from interview data')
            if row.get('model', digest) != digest:
                raise ValueError('Model version has changed')
            observed.update(tokenizer.encode(row['output'], out_type=str))
        reference = Counter(tokenizer.encode(pair[lang], out_type=str))
        counts.append((reference, observed))
    if next(results, None) is not None:
        raise ValueError('Unexpected translations after the last speaker turn')
    weights, narrow = [], []
    for token, wanted, got, value in estimate(counts, lang):
        idx = tokenizer.piece_to_id(token)
        if tokenizer.id_to_piece(idx) != token:
            raise ValueError('Tokenizer lacks a selected piece')
        print(src, lang, token, wanted, got, value)
        weights.append([idx, value])
        if token[1:] in NARROW[lang]:
            narrow.append([idx, round(1.5 * value, 4)])
    return {'model': digest, 'weights': sorted(weights), 'narrow': sorted(narrow)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('interviews', type=Path)
    parser.add_argument('work', type=Path)
    parser.add_argument('--fit', action='store_true')
    args = parser.parse_args()
    languages = ['az', 'en']
    editions = [(args.interviews / ('2026-01-05-' + lang + '.txt')).read_text() for lang in languages]
    pairs = [dict(zip(languages, pair)) for pair in paired_examples(*editions, '')]
    if len(pairs) != 44:
        parser.error('Expected the 44 complete January speaker turns')
    args.work.mkdir(exist_ok=True, parents=True)
    if args.fit:
        output = {lang: audit(args.work, lang, pairs) for lang in languages}
        (args.work / 'bias.json').write_text(json.dumps(output, indent=2) + '\n')
    else:
        for lang in languages:
            sentences = [s for pair in pairs for s in pieces(pair[lang])]
            (args.work / ('training.' + lang)).write_text('\n'.join(sentences) + '\n')


if __name__ == '__main__':
    main()
