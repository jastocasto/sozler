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
import evaluate_translation_prose as prose


class ScreenTests(unittest.TestCase):
    def test_first_change_keeps_numbers_and_distinguishes_trailing_additions(self):
        change = diagnostic.first_change
        self.assertEqual(change("İŞIQ, 7!", "işıq 7", "az"), "same_words")
        self.assertEqual(change("She sent me 2 letters", "She sent him 2 letters", "en"), "first_half")
        self.assertEqual(change("He paid 12 manats", "He paid 15 manats", "en"), "second_half")
        self.assertEqual(change("He went", "He went home", "en"), "second_half")
        self.assertEqual(change("He went home", "He went", "en"), "second_half")

    def test_distances_ignore_punctuation_but_count_numbers_and_order(self):
        distance = diagnostic.word_edits
        self.assertEqual(distance("İŞIQ, 7!", "işıq 7", "az"), 0)
        self.assertEqual(distance("They paid 15.", "They paid 50.", "en"), 1)
        self.assertEqual(distance("Aysel called Murad", "Murad called Aysel", "en"), 2)
        self.assertEqual(distance("He came", "He never came", "en"), 1)
        self.assertEqual(distance("He never came", "He came", "en"), 1)

    def test_keyboard_rows_only_change_the_sources(self):
        self.assertEqual(prose.typed("Şəki, Çörək, çığır, İŞ!", "az", "plain-keys"),
                         "Seki, Corek, cigir, IS!")
        self.assertEqual(prose.typed("Şəki, Çörək, çığır, İŞ!", "az", "chat-keys"),
                         "Weki, Chorek, chigir, IW!")
        self.assertEqual(prose.typed("My tickets are here.", "en", "plain-keys"), "My tikcets are here.")
        self.assertEqual(prose.typed("My tickets are here.", "en", "chat-keys"), "My tikets are here.")
        self.assertEqual(prose.typed("I am here.", "en", "mixed-keys"), "I am here.")

    def test_printed_lines_use_distinct_development_rows(self):
        rows = [("A longer sentence to check the simulated right margin of a page " + str(i))
                for i in range(997)]
        refs = ["Reference " + str(i) for i in range(997)]
        hashes = {key: hashlib.sha256("\n".join(values).encode()).hexdigest()
                  for key, values in [("en", rows), ("az", refs)]}
        with tempfile.TemporaryDirectory() as temp, patch.dict(diagnostic.DEV, hashes):
            folder = Path(temp)
            (folder / "en-az").mkdir()
            for lang, values in [("en", rows), ("az", refs)]:
                (folder / "en-az" / ("flores-dev." + lang)).write_text("\n".join(values), encoding="utf-8")
            pages, ref1 = prose.passages(folder, "en", "page")
            confirm, ref2 = prose.passages(folder, "en", "confirmation")
            self.assertEqual(len(pages), 40)
            self.assertEqual(len(confirm), 40)
            self.assertFalse(set(ref1) & set(ref2))
            _, plain = prose.passages(folder, "en", "plain-keys")
            _, chat = prose.passages(folder, "en", "chat-keys")
            mixed, confirm_refs = prose.passages(folder, "en", "mixed-keys")
            clean, clean_refs = prose.passages(folder, "en", "clean-keys")
            self.assertEqual(len(set(plain + chat + confirm_refs + ref1 + ref2)), 200)
            self.assertEqual(confirm_refs, clean_refs)
            self.assertEqual(clean, rows[3::25])
            self.assertNotEqual(mixed, clean)
            self.assertEqual(pages[0].replace("\n", " "), rows[0])
            self.assertEqual(confirm[0].replace("\n", " "), rows[12])
            with self.assertRaises(ValueError):
                prose.summary(ref1, pages[:-1], pages)
            with self.assertRaises(ValueError):
                prose.translate("https://example.org", "chromium", "en", pages)
            (folder / "en-az" / "flores-dev.en").write_text("\n".join(rows[::-1]), encoding="utf-8")
            with self.assertRaises(ValueError):
                prose.passages(folder, "en", "page")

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
            calls = [dict(best=0, options=["Tərcümə", "Variant"])]
            logged = "\n".join(json.dumps(dict(output="Tərcümə", calls=calls)) for _ in sources)
            with patch.object(subprocess, "run", return_value=subprocess.CompletedProcess([], 0, logged)) as run:
                choice_rows = diagnostic.capture(folder, "en", "http://localhost:3000", "chromium", True)
                self.assertEqual(run.call_args.args[0][-1], "options")
                self.assertEqual(json.loads(run.call_args.kwargs["input"]), sources)
                self.assertEqual(choice_rows[0], dict(**rows[0], calls=calls))
                diagnostic.validate(choice_rows, "en")
            empty = "\n".join(json.dumps(dict(output="Tərcümə", calls=[])) for _ in sources)
            with patch.object(subprocess, "run", return_value=subprocess.CompletedProcess([], 0, empty)):
                with self.assertRaises(ValueError):
                    diagnostic.capture(folder, "en", "http://localhost:3000", "chromium", True)
            for change in [dict(split="test"), dict(i=12), dict(lang="az"), dict(input="Other"),
                           dict(reference="Other"), dict(output=" ")]:
                with self.assertRaises(ValueError):
                    diagnostic.validate([{**rows[0], **change}, *rows[1:]], "en")
            with self.assertRaises(ValueError):
                diagnostic.validate(rows[:-1], "en")

    def test_no_external_origin(self):
        with self.assertRaises(ValueError):
            diagnostic.capture(Path("."), "az", "https://example.com", "chromium")

    def test_verb_profiles_group_inflections_and_skip_nouns(self):
        for lang, head, variant, different, noun in (
            ("az", "göndərdim", "göndərdik", "getdim", "qələm"),
            ("en", "describe", "described", "went", "bicycle"),
        ):
            ids = diagnostic.dictionary_heads([head, variant, different, noun], lang, verbs=True)
            self.assertGreater(ids[head], 0)
            self.assertEqual(ids[head], ids[variant])
            self.assertGreater(ids[different], 0)
            self.assertNotEqual(ids[head], ids[different])
            self.assertLessEqual(ids[noun], 0)

    def test_only_verb_differences_group_choices_before_scoring(self):
        rows = [dict(split="dev", lang="az", i=i, input=str(i), output=out, reference=ref,
                     calls=[dict(best=0, options=[out, ref])])
                for i, (out, ref) in enumerate([
                    ("I went", "I waited"), ("I wait", "I waited"),
                    ("I waited here", "I waited there"), ("One", "Two")
                ])]
        self.assertRaises(ValueError, diagnostic.verb_choices, rows, "az")
        with patch.object(diagnostic, "verify"), patch.object(
                diagnostic, "dictionary_heads", return_value={
                    "i": 0, "went": 1, "wait": 2, "waited": 2, "here": 0,
                    "there": -1, "one": 0, "two": 0}) as lookup:
            result = diagnostic.verb_choices(rows, "az")
            self.assertEqual(lookup.call_args.kwargs, {"verbs": True})
            self.assertEqual(len(result["by_group"]), 4)
            for group in result["by_group"].values():
                self.assertEqual(group["count"], 1)
                self.assertEqual(group["improved"], 1)
                self.assertGreater(group["reference_delta"], 0)
            self.assertNotIn("waited", json.dumps(result))
            rows[0]["split"] = "test"
            self.assertRaises(ValueError, diagnostic.verb_choices, rows, "az")
            lookup.assert_called_once()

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
            with self.assertRaises(ValueError):
                diagnostic.candidate_gaps(rows, "en")
            heads = diagnostic.inflection_gaps(rows, "en")
            self.assertEqual(heads["missing"], 2)
            self.assertEqual(heads["same_head"], 1)
            self.assertEqual(heads["unique"] + heads["ambiguous"] + heads["unknown"], 2)
            self.assertNotIn("kitab", json.dumps(heads))
            with self.assertRaises(ValueError):
                diagnostic.inflection_gaps([{**rows[0], "split": "test"}, *rows[1:]], "en")
            rows[0]["calls"] = [dict(best=0, options=[rows[0]["output"], "kitabı", "Kitabı"])]
            rows[1]["calls"] = [dict(best=0, options=[rows[1]["output"], "Kitabdan danışdı"])]
            result = diagnostic.candidate_gaps(rows, "en")
            self.assertEqual(result["groups"], 2)
            self.assertEqual(result["missing"], 2)
            self.assertEqual(result["in_other_options"], 1)
            self.assertEqual(result["absent"], 1)
            self.assertNotIn("kitab", json.dumps(result))
            with self.assertRaises(ValueError):
                diagnostic.candidate_gaps([{**rows[0], "split": "test"}, *rows[1:]], "en")
            rows[0]["calls"][0]["options"] += [rows[0]["reference"]]
            # Ignore multiple calls and a choice replaced by postprocessing.
            rows[2]["calls"] = rows[0]["calls"]
            rows[3]["calls"] = rows[1]["calls"] * 2
            scores = diagnostic.choice_headroom(rows, "en")
            self.assertEqual(scores["groups"], 2)
            self.assertEqual(scores["with_reference"][1], scores["displayed"])
            self.assertGreater(scores["with_reference"][8], scores["with_reference"][3])
            self.assertEqual(scores["improved"], 2)
            position = scores["by_first_change"]
            self.assertEqual(position["first_half"]["available"], 2)
            self.assertEqual(position["second_half"]["available"], 1)
            self.assertEqual(position["second_half"]["changed"], 1)
            self.assertEqual(position["same_words"]["changed"], 0)
            limited = scores["by_max_word_edits"]
            self.assertEqual(limited[0]["changed"], 0)
            self.assertEqual(limited[1]["changed"], 1)
            self.assertEqual(limited[2]["changed"], 2)
            self.assertGreater(limited[2]["reference_delta"], limited[1]["reference_delta"])
            self.assertNotIn("kitab", json.dumps(scores))
            with self.assertRaises(ValueError):
                diagnostic.choice_headroom([{**rows[0], "split": "test"}, *rows[1:]], "en")
            rows[0]["calls"][0]["best"] = -1
            with self.assertRaises(ValueError):
                diagnostic.choice_headroom(rows, "en")


if __name__ == "__main__":
    unittest.main()
