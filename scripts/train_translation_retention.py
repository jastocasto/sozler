"""Train the on-device AZ→EN ranking adjustment on local training data.

Both inputs are aligned JSON arrays in original group order.
Groups contain [reserved, genre, source, humanTarget, candidates, rewards].
Rewards are sentence chrF++ scores for those candidates. Baselines contain
[winningIndex, scores] from English consensus before retention scoring, with
null for ineligible paths. Do not supply independent comparison passages.
Only numeric parameters are exported.
"""

import argparse
from collections import Counter
import json
from pathlib import Path
import re

import numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import Ridge


def tokens(text):
    words = re.findall(r'[^\W_]+|[^\w\s]', text)
    chars = ''.join(words)
    bigrams = [a + ' ' + b for a, b in zip(words, words[1:])]
    return [words, bigrams] + [
        [chars[i:i + k] for i in range(len(chars) - k + 1)] for k in (3, 5)
    ]


def units(group):
    counts = Counter()
    for token in group:
        counts[token] += 1
        yield token, counts[token]


def extract(source, reference, options, best, scores, rewards):
    n = len(options)
    if not (2 <= n <= 8 and n == len(scores) == len(rewards) and 0 <= best < n):
        raise ValueError('Malformed candidate group')
    source = re.sub(r'\s', '', source)
    mats = [tokens(t) for t in options]
    sizes = [len(t) for t in options]
    top = max((z for z in scores if z is not None), default=0)
    raw = np.array([v - top if v is not None else -2. for v in scores])
    rel = raw / max(.05, abs(min(raw)))
    rows, target, weights, indices = [], [], [], []
    fixed, counts = [], []
    for k, ref in enumerate(tokens(reference)):
        gold = set(units(ref))
        lists = [list(units(m[k])) for m in mats]
        counts.append([len(seq) for seq in lists])
        support = {}
        for i, seq in enumerate(lists):
            for p, word in enumerate(seq):
                support.setdefault(word, []).append((i, p))
        fixed.append(sum(len(matches) == n for matches in support.values()))
        for (s, num), matches in support.items():
            m = len(matches)
            if m == n:
                continue
            hit = tuple(i for i, _ in matches)
            i, p = matches[0]
            seq = lists[i]
            previous = len(support[seq[p-1]]) / n if p else 1
            following = len(support[seq[p+1]]) / n if p+1 < len(seq) else 1
            # Keep feature order in sync with translator/retention.js.
            rows.append([
                k, n, len(source), len(s), num, m/n, i, i/n, best in hit, i == 0,
                max(rel[u] for u in hit), min(rel[u] for u in hit),
                sum(1/(u+1) for u in hit), sum(hit)/m/n,
                sum(scores[u] is None for u in hit),
                sum(sizes[u] for u in hit)/m - sum(sizes)/n, previous, following,
                s in source, s.lower() in source.lower(), s[0].isupper(), s[-1].isupper(),
                s.isalpha(), s.isascii(), s.isnumeric(), p/len(seq), p == 0, p+1 == len(seq)
            ])
            target.append((s, num) in gold)
            weights.append(1. if k < 2 else .35)
            indices.append((k, hit))
    return (n, rows, target, weights, indices, np.array(fixed), np.array(counts),
            rel, raw, best, np.asarray(rewards))


def train(records):
    def flat(column):
        return np.array([v for row in records for v in row[column]], dtype='f')

    clf = HistGradientBoostingRegressor(
        max_iter=64, max_leaf_nodes=14, learning_rate=.08, l2_regularization=1.5,
        min_samples_leaf=140, early_stopping=False, random_state=59, max_bins=75
    )
    return clf.fit(flat(1), flat(2), sample_weight=flat(3))


def feature_matrix(records, clf):
    prediction = clf.predict(np.array([z for item in records for z in item[1]], dtype='f'))
    offset = 0
    for n, rows, _, _, indices, fixed, counts, rel, raw, best, rewards in records:
        hits = np.tile(fixed[:, None], (1, n)).astype(float)
        for v, (k, hit) in zip(prediction[offset:offset+len(rows)], indices):
            for i in hit:
                hits[k, i] += v
        offset += len(rows)
        cols = [raw, rel, np.arange(n) == best, 1/(1+np.arange(n)), np.arange(n) == 0]
        for k in range(4):
            length = counts[k].mean() + .05
            cols.extend([hits[k]/length, counts[k]/length, hits[k]/(counts[k]+length),
                         hits[k]/np.maximum(1, counts[k])])
        mat = np.stack(cols, 1)
        yield mat - mat.mean(0), rewards - rewards.mean()


def encode(tree, i):
    row = tree[i]
    if row['is_leaf']:
        return float('%.10g' % float(row['value']))
    return [int(row['feature_idx']), float(row['num_threshold']),
            encode(tree, row['left']), encode(tree, row['right'])]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('groups', type=Path)
    parser.add_argument('baselines', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    groups, baselines = [json.loads(p.read_text(encoding='utf8')) for p in (args.groups, args.baselines)]
    records = []
    for (reserved, _, x, y, opts, rewards), (best, scores) in zip(groups, baselines, strict=True):
        if reserved is False:
            records.append(extract(x, y, opts, best, scores, rewards))

    # Neither the fragment predictor nor its combiner sees validation labels.
    # Cross-fit on groups so that each combiner example uses unseen fragments.
    folds = [records[i::2] for i in range(2)]
    data = [pair for i in (0, 1) for pair in feature_matrix(folds[i], train(folds[1-i]))]
    x, y = (np.concatenate(parts) for parts in zip(*data))
    std = np.maximum(.0001, x.std(0))
    weights = Ridge(fit_intercept=False, alpha=2000).fit(x/std, y).coef_ / std
    clf = train(records)
    model = dict(bias=clf._baseline_prediction.item(), score=weights.tolist(),
                 trees=[encode(t[0].nodes, 0) for t in clf._predictors])
    payload = json.dumps(model, separators=(',', ':')).replace(']],[[', ']],\n[[')
    args.output.write_text(
        '// Generated by scripts/train_translation_retention.py. No text is stored.\n'
        'export const model=' + payload + ';\n', encoding='utf8')
    print(len(records), 'training groups,', sum(len(r[1]) for r in records), 'disputed fragments')


if __name__ == '__main__':
    main()
