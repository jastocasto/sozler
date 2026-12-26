"""Exercise the paired comparison with synthetic text, without any test corpus."""

import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from score_translation import expected_ids, main


def rows():
    return [
        {
            "source": source,
            "id": i,
            "input": f"input {i}",
            "reference": "one two three",
            "output": "one two three",
            "google": "one two",
        }
        for source in ("az", "en")
        for i in sorted(expected_ids("sample"))
    ]


class TranslationScore(unittest.TestCase):
    def compare(self, new, old, *options):
        out = io.StringIO()
        with tempfile.TemporaryDirectory() as folder:
            paths = [Path(folder) / name for name in ("now", "before")]
            for path, items in zip(paths, (new, old)):
                path.write_text(
                    "".join(json.dumps(row) + "\n" for row in items), encoding="utf-8"
                )
            args = [
                "score_translation.py",
                str(paths[0]),
                "--baseline",
                str(paths[1]),
                "--require-set",
                "sample",
                *options,
            ]
            with (
                patch.object(sys, "argv", args),
                contextlib.redirect_stdout(out),
                contextlib.redirect_stderr(io.StringIO()),
            ):
                main()
        return list(map(json.loads, out.getvalue().splitlines()))

    def test_both_directions_must_improve(self):
        old = list(reversed(rows()))
        for row in old:
            if row["source"] == "az":
                row["output"] = "one"
        scores = self.compare(rows(), old)
        self.assertEqual([r["changed"] for r in scores], [48, 0])
        self.assertGreater(scores[0]["gain"], 1)
        self.assertEqual(scores[1]["gain"], 0)
        with self.assertRaises(SystemExit) as fail:
            self.compare(rows(), old, "--require-gain", "1")
        self.assertEqual(fail.exception.code, 1)
        for row in old:
            row["output"] = "one"
        self.assertEqual(len(self.compare(rows(), old, "--require-gain", "1")), 2)

    def test_fixed_rows_only(self):
        for field in ("input", "reference", "google", "id"):
            old = rows()
            old[0][field] = "changed"
            with self.assertRaises(SystemExit) as fail:
                self.compare(rows(), old)
            self.assertEqual(fail.exception.code, 2)
        for old in (rows()[1:], rows() + rows()[:1]):
            with self.assertRaises(SystemExit):
                self.compare(rows(), old)

    def test_interval_uses_baseline(self):
        scores = self.compare(rows(), rows(), "--interval")
        for row in scores:
            self.assertEqual(row["paired_gain_95pct"], [0, 0])
            self.assertGreater(row["paired_difference_95pct"][0], 0)


if __name__ == "__main__":
    unittest.main()
