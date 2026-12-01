"""Fit the spoken compound vocabulary from timestamped Azerbaijani captions.

Example: python scripts/train_spoken_compounds.py episode.txt --before-seconds 3600
Only aggregate compound heads are embedded. Keep the next portion for evaluation.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
CLOCK = re.compile(r'^(\d+:\d{2}(?::\d{2})?)(?=\d+ (?:hour|minute|second))')
LIGHT_VERB = re.compile(r'elə(?:[mydsr][a-zəöğıüçş]+|mə)')
WORDS = re.compile(r'[^\W\d_]+', re.UNICODE)


def training_cues(path, before):
    time = 0
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        match = CLOCK.match(line)
        if match:
            parts = list(map(int, match[1].split(':')))
            time = sum(value * 60**i for i, value in enumerate(reversed(parts)))
            label = ', '.join(f'{n} {unit}{"s" if n != 1 else ""}'
                              for n, unit in zip(([0] + parts)[-3:], ['hour', 'minute', 'second']) if n) or '0 seconds'
            rest = line[match.end():]
            if not rest.startswith(label):
                raise ValueError(f'Unrecognized caption time at {match[1]}')
            line = rest[len(label):]
        if time < before:
            yield line.replace('İ', 'i').lower()


def fit(paths, before):
    # A cue is one observation, even if the speaker repeats a word in it.
    counts, totals = Counter(), Counter()
    for path in paths:
        for cue in training_cues(path, before):
            totals.update(set(WORDS.findall(cue)))
            pairs = re.findall(r'([^\W\d_]+)[ \t]+(elə[^\W\d_]*)', cue)
            counts.update({head for head, verb in pairs if LIGHT_VERB.fullmatch(verb)})
    lexicon = set(json.loads((ROOT/'dist/soz-core.json').read_text())['nodes']['cols']['w']['values'])
    # A dictionary-confirmed compound needs one observed use. For an unseen
    # compound require repeated cues and a majority of uses with the verb.
    return sorted(head for head, n in counts.items()
                  if head+' etmək' in lexicon or head+' eləmək' in lexicon
                  or (n >= 2 and n / totals[head] > .5))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('transcripts', nargs='+', type=Path)
    parser.add_argument('--before-seconds', type=int, required=True)
    args = parser.parse_args()
    heads = fit(args.transcripts, args.before_seconds)
    if not heads:
        parser.error('No supported spoken compounds in the training partition.')
    context = ROOT/'dist/translator/context.js'
    code, n = re.subn(r'(?m)^const spokenHeads = new Set\(\[.*?\]\);$',
                      'const spokenHeads = new Set('+json.dumps(heads, ensure_ascii=False)+');',
                      context.read_text())
    if n != 1:
        raise RuntimeError('Expected exactly one spoken head inventory')
    context.write_text(code)
    print(f'{len(heads)} compound heads from cues before {args.before_seconds}s')
