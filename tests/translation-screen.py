"""Safety checks for the local development diagnostic."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import translation_screen as diagnostic


class ScreenTests(unittest.TestCase):
    def test_pinned_sources_and_no_reference_in_browser(self):
        sources = [("They could arrive " if i % 3 else "They must be ready ") + str(i)
                   for i in range(997)]
        refs = ["İstinad " + str(i) for i in range(997)]
        hashes = {lang: hashlib.sha256("\n".join(lines).encode()).hexdigest()
                  for lang, lines in [("az", refs), ("en", sources)]}
        with tempfile.TemporaryDirectory() as temp, patch.dict(diagnostic.DEV, hashes):
            folder = Path(temp)
            (folder / "en-az").mkdir()
            for lang, lines in [("en", sources), ("az", refs)]:
                (folder / "en-az" / ("flores-dev." + lang)).write_text("\n".join(lines), encoding="utf-8")
            output = "\n".join(json.dumps("Tərcümə") for _ in sources)
            with patch.object(subprocess, "run", return_value=subprocess.CompletedProcess([], 0, output)) as run:
                rows = diagnostic.capture(folder, "en", "http://localhost:3000", "chromium")
                self.assertEqual(json.loads(run.call_args.kwargs["input"]), sources)
                self.assertNotIn("İstinad", str(run.call_args.args))
            diagnostic.validate(rows, "en")
            for change in [dict(split="test"), dict(i=12), dict(lang="az"), dict(input="Other"),
                           dict(reference="Other"), dict(output=" ")]:
                with self.assertRaises(ValueError):
                    diagnostic.validate([{**rows[0], **change}, *rows[1:]], "en")
            with self.assertRaises(ValueError):
                diagnostic.validate(rows[:-1], "en")

    def test_no_external_origin(self):
        with self.assertRaises(ValueError):
            diagnostic.capture(Path("."), "az", "https://example.com", "chromium")

    def test_word_overlap_respects_case_repetitions_and_passage_boundaries(self):
        rows = [
            dict(split="dev", lang="en", i=i, input=str(i), reference=r, output=s)
            for i, (r, s) in enumerate([
                ("İŞIQ kitabı kitabı açdı", "işıq kitabı açdı"),
                ("Kitabdan danışdı", "Danışdı, kitablar."),
                ("A B C", "C B A"),
            ] + [("A", "A")] * 994)
        ]
        def digest(key):
            return hashlib.sha256("\n".join(r[key] for r in rows).encode()).hexdigest()
        with patch.dict(diagnostic.DEV, {"en": digest("input"), "az": digest("reference")}):
            result = diagnostic.word_gaps(rows, "en")
            self.assertEqual(result["exact"], 1001)
            self.assertEqual(result["unmatched_long"], 2)
            self.assertEqual(result["same_start"], 1)
            self.assertEqual(result["pairs"], 6)
            self.assertEqual(result["adjacent"], 2)
            self.assertEqual(result["both_present"], 4)
            self.assertNotIn("kitab", json.dumps(result))
            with self.assertRaises(ValueError):
                diagnostic.word_gaps([{**rows[0], "split": "test"}, *rows[1:]], "en")


if __name__ == "__main__":
    unittest.main()
