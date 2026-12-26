"""Compare aligned translations from evaluate_translation.cjs with the archived Google output."""

import argparse
import json
import math
from collections import defaultdict
from hashlib import sha256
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


def paired_interval(metric, passages, references, compare="google"):
    # Resample whole aligned passages in pairs. chrF++ is computed from
    # corpus counts, so averaging sentence scores would give a different metric.
    import numpy as np

    stats = [np.asarray(metric._extract_corpus_statistics([row[k] for row in passages], references))
             for k in ("output", compare)]
    rng = np.random.default_rng(20261226)
    deltas = []
    for _ in range(2000):
        sample = rng.integers(0, len(passages), size=len(passages))
        ours, theirs = [metric._compute_score_from_stats(x[sample].sum(axis=0).tolist()).score
                        for x in stats]
        deltas.append(ours - theirs)
    return [round(float(x), 2) for x in np.percentile(deltas, [2.5, 97.5])]


def load_results(paths, parser, require_set):
    rows = defaultdict(dict)
    for path in paths:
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
    if require_set:
        expected = expected_ids(require_set)
        for source in ("az", "en"):
            if set(rows[source]) != expected:
                parser.error(f"{source} IDs do not match the complete {require_set} comparison")
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("results", type=Path, nargs="+")
    parser.add_argument("--require-set", choices=["sample", "holdout", "all"],
                        help="Require both language directions and every expected FLORES ID.")
    parser.add_argument("--interval", action="store_true",
                        help="Include a paired 95%% bootstrap interval for the score difference.")
    parser.add_argument("--baseline", type=Path,
                        help="Compare against an aligned earlier Sözlər JSONL run.")
    parser.add_argument("--require-gain", type=float,
                        help="Fail if either direction gains less than this many unrounded chrF++ points.")
    args = parser.parse_args()
    if args.require_gain is not None:
        if not args.baseline or not args.require_set:
            parser.error("--require-gain needs --baseline and --require-set")
        if not math.isfinite(args.require_gain) or args.require_gain < 0:
            parser.error("The minimum gain must be a finite nonnegative number.")
    rows = load_results(args.results, parser, args.require_set)
    if args.baseline:
        baseline = load_results([args.baseline], parser, args.require_set)
        if rows.keys() != baseline.keys():
            parser.error("Baseline directions differ from the current results.")
        for source, indexed in rows.items():
            if indexed.keys() != baseline[source].keys():
                parser.error(f"Baseline IDs differ for {source}.")
            for i, item in indexed.items():
                previous = baseline[source][i]
                if not item.get("input") or any(item.get(k) != previous.get(k)
                                                for k in ("input", "reference", "google")):
                    parser.error(f"Misaligned baseline for row {source}/{i}")
                item["previous"] = previous["output"]
    shortfalls = []
    metric = CHRF(word_order=2)
    for source, indexed in sorted(rows.items()):
        passages = [indexed[i] for i in sorted(indexed)]
        references = [[item["reference"] for item in passages]]
        scores = {
            key: metric.corpus_score([item[key] for item in passages], references).score
            for key in (("output", "google", "previous") if args.baseline else ("output", "google"))
        }
        report = {
            "source": source, "passages": len(passages),
            "sozler_chrfpp": round(scores["output"], 2), "archived_google_chrfpp": round(scores["google"], 2),
        }
        if args.interval:
            report["paired_difference_95pct"] = paired_interval(metric, passages, references)
        if args.baseline:
            gain = scores["output"] - scores["previous"]
            report.update(baseline_chrfpp=round(scores["previous"], 2), gain=round(gain, 3),
                          changed=sum(item["output"] != item["previous"] for item in passages))
            if args.interval:
                report["paired_gain_95pct"] = paired_interval(metric, passages, references, "previous")
            if args.require_gain is not None and gain < args.require_gain:
                shortfalls.append(source)
        print(json.dumps(report))
    if shortfalls:
        parser.exit(1, "Below minimum gain from " + ", ".join(shortfalls) + ".\n")


if __name__ == "__main__":
    main()
