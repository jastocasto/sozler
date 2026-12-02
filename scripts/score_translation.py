"""Score the aligned JSONL from evaluate_translation.cjs --google-all or --google-sample."""

import argparse
import json
from collections import defaultdict
from pathlib import Path

from sacrebleu.metrics import CHRF


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("results", type=Path, nargs="+")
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
    metric = CHRF(word_order=2)
    for source, indexed in sorted(rows.items()):
        passages = list(indexed.values())
        references = [[item["reference"] for item in passages]]
        scores = {
            key: round(metric.corpus_score([item[key] for item in passages], references).score, 2)
            for key in ("output", "google")
        }
        print(json.dumps({
            "source": source, "passages": len(passages),
            "sozler_chrfpp": scores["output"], "archived_google_chrfpp": scores["google"],
        }))


if __name__ == "__main__":
    main()
