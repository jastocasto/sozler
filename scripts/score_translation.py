"""Compare aligned translations from evaluate_translation.cjs with the archived Google output."""

import argparse
import json
from hashlib import sha256
from collections import defaultdict
from pathlib import Path

from sacrebleu.metrics import CHRF


def expected_ids(split):
    # Keep the development loop's original 48 test indices fixed. All other
    # IDs form a disjoint confirmation set, even after repeated sample runs.
    ids = range(1012)
    by_hash = sorted(ids, key=lambda i: sha256(f"sozler-dec02/{i}".encode()).hexdigest())
    sample = {i + 1 for i in by_hash[:48]}
    all_ids = set(range(1, 1013))
    return {"sample": sample, "holdout": all_ids - sample, "all": all_ids}[split]


def paired_interval(metric, passages, references):
    # Resample whole aligned passages in pairs. chrF++ is computed from
    # corpus counts, so averaging sentence scores would give a different metric.
    import numpy as np

    stats = [np.asarray(metric._extract_corpus_statistics([row[k] for row in passages], references))
             for k in ("output", "google")]
    rng = np.random.default_rng(20261226)
    deltas = []
    for _ in range(2000):
        sample = rng.integers(0, len(passages), size=len(passages))
        ours, theirs = [metric._compute_score_from_stats(x[sample].sum(axis=0).tolist()).score
                        for x in stats]
        deltas.append(ours - theirs)
    return [round(float(x), 2) for x in np.percentile(deltas, [2.5, 97.5])]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("results", type=Path, nargs="+")
    parser.add_argument("--require-set", choices=["sample", "holdout", "all"],
                        help="Require both language directions and every expected FLORES ID.")
    parser.add_argument("--interval", action="store_true",
                        help="Include a paired 95%% bootstrap interval for the score difference.")
    args = parser.parse_args()
    rows = defaultdict(dict)
    for path in args.results:
        with path.open(encoding="utf-8") as stream:
            for line in stream:
                item = json.loads(line)
                source, row_id = item["source"], item["id"]
                if source not in {"en", "az"} or row_id in rows[source]:
                    parser.error(f"Unexpected or duplicate row {source}/{row_id} in {path}")
                if any(not item.get(key) for key in ("reference", "output", "google")):
                    parser.error(f"Missing translation for row {source}/{row_id} in {path}")
                rows[source][row_id] = item
    if not rows:
        parser.error("The input files contain no comparison rows.")
    if args.require_set:
        expected = expected_ids(args.require_set)
        for source in ("az", "en"):
            if set(rows[source]) != expected:
                parser.error(f"{source} IDs do not match the complete {args.require_set} comparison")
    metric = CHRF(word_order=2)
    for source, indexed in sorted(rows.items()):
        passages = [indexed[i] for i in sorted(indexed)]
        references = [[item["reference"] for item in passages]]
        scores = {
            key: round(metric.corpus_score([item[key] for item in passages], references).score, 2)
            for key in ("output", "google")
        }
        report = {
            "source": source, "passages": len(passages),
            "sozler_chrfpp": scores["output"], "archived_google_chrfpp": scores["google"],
        }
        if args.interval:
            report["paired_difference_95pct"] = paired_interval(metric, passages, references)
        print(json.dumps(report))


if __name__ == "__main__":
    main()
