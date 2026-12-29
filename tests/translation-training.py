"""Small synthetic fixtures only. No network, model or private text required."""

import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

root = Path(__file__).resolve().parents[1]
sys.path[:0] = [
    str(root / "scripts" / p) for p in ("translation-training", "local-decoder")
]
import anchors
import fit_english
import keyboard_benchmark
import fit_links
import fit_spelling
import llama_pilot
import prepare
import probe


class TrainingTests(unittest.TestCase):
    def test_one_adjacent_key_typo(self):
        keyboard = fit_english.touch_keys()
        for word in ["appointing", "furniture", "xylophone", "question", "science"]:
            typo = keyboard_benchmark.typo(word)
            self.assertEqual(typo, keyboard_benchmark.typo(word))
            self.assertEqual(len(word), len(typo))
            self.assertEqual((word[0], word[-1]), (typo[0], typo[-1]))
            swaps = [(x, y) for x, y in zip(word, typo) if x != y]
            self.assertEqual(len(swaps), 1)
            x, y = swaps[0]
            self.assertIn(y, keyboard[x])
            self.assertIn(typo, set(fit_english.slips(word, keyboard)))
        self.assertEqual(keyboard_benchmark.typo("No edit."), "No edit.")

    def test_dialogue_sample_excludes_both_dev_sides(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            data = {
                "tatoeba-dev": ["ev üçün bir şey", "something for the house"],
                "tatoeba-test": [
                    "sən gələn kimi çıxaq",
                    "let us leave when you arrive",
                ],
            }

            def mock_read(path, digest):
                first, second = data[path.name]
                rows = [(first, second)]
                if path.name.endswith("test"):
                    rows.extend(
                        [
                            (data["tatoeba-dev"][0], "a very different sentence"),
                            ("bir başqa adam gəldi", data["tatoeba-dev"][1]),
                            (first, second),
                        ]
                    )
                return "\n".join(f"1\t2\t{a}\t{b}" for a, b in rows)

            with patch.object(keyboard_benchmark, "read", mock_read):
                self.assertEqual(
                    keyboard_benchmark.pool(root, "az", "dialogue"),
                    [tuple(data["tatoeba-test"])],
                )

    def test_dictionary_support_requires_distinct_matches(self):
        lex = {"böyük": {"big", "large"}, "yekə": {"big"}, "şəhər": {"city"}}
        self.assertEqual(anchors.support(lex, "Böyük yekə", "Big big"), 1)
        self.assertEqual(anchors.support(lex, "Böyük yekə", "Big and large"), 2)
        self.assertEqual(anchors.support(lex, "Böyük şəhərlərdə", "Large cities"), 2)
        self.assertFalse(anchors.backed(lex, "Böyük şəhər", "The evening news"))
        self.assertFalse(anchors.backed(lex, "Böyük;şəhər", "Big;city"))
        self.assertFalse(
            anchors.backed(
                lex, "Şəhərlər haqqında", "The cities have grown over many years"
            )
        )

    def test_filter_keeps_authentic_pairs_and_refuses_evaluation_inputs(self):
        rows = [
            {"split": "train", "kind": "talk", "az": "Dəniz", "en": "Sea"},
            {"split": "train", "kind": "talk", "az": "Günəş", "en": "Tree"},
        ]
        with patch.object(anchors, "lexicon", return_value={"dəniz": {"sea"}}):
            with patch("builtins.print"):
                self.assertEqual(anchors.select(rows), rows[:1])
            with self.assertRaises(ValueError):
                anchors.select([dict(rows[0], split="dev")])

    def test_no_overlap_on_either_side(self):
        seen = {prepare.canonical("IS IT RAINING?")}
        sample = [
            ("Is it raining?", "Yağış yağır?"),
            ("Hello, friend.", "Salam, əziz dostum."),
            ("Hello friend!", "Salam, əzizim!"),
            ("Hello old friend.", "Salam əziz dostum."),
        ]
        accepted = list(prepare.records(sample, seen, "train", "example", "talk"))
        self.assertEqual([x["en"] for x in accepted], ["Hello, friend."])
        self.assertFalse(
            prepare.usable("The bus comes at 2.", "Avtobus saat 3-də gəlir.")
        )
        self.assertFalse(prepare.usable("Add the meeting?", "Görüşü əlavə edin."))
        self.assertFalse(prepare.usable("Open example.com", "Bu saytı açın"))
        self.assertEqual(prepare.detokenize("I &apos;ll come ."), "I'll come.")

    def test_source_splits_and_integrity(self):
        catalogs = prepare.MANIFEST["catalogs"]
        self.assertEqual(len({r["repo"] for r in catalogs}), len(catalogs))
        self.assertEqual({r["split"] for r in catalogs}, {"train", "test", "dev"})
        for r, name, path, digest in prepare.downloads():
            self.assertRegex(r["commit"], r"^[a-f0-9]{40}$")
            self.assertRegex(digest, r"^[a-f0-9]{64}$")
            self.assertEqual(name, Path(name).name)
            self.assertNotIn("..", Path(path).parts)
        with self.assertRaises(ValueError):
            prepare.workspace(root / "dist")
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "catalog-train.jsonl"
            f.write_text('{"split":"test"}\n')
            with self.assertRaises(ValueError):
                list(prepare.training(f.parent, False))
            with (
                patch.dict(
                    prepare.TRAIN_HASHES,
                    catalog=hashlib.sha256(f.read_bytes()).hexdigest(),
                ),
                self.assertRaisesRegex(ValueError, "Non-training"),
            ):
                list(prepare.training(f.parent, False))

    def test_xml_by_key_and_fuzzy_exclusion(self):
        self.assertEqual(
            prepare.xml(
                '<resources><string name="a">abc</string><string name="b" translatable="false">xyz</string><string name="c"><b>open</b></string></resources>'
            ),
            {"a": "abc"},
        )
        data = 'msgid ""\nmsgstr "Last-Translator: Test\\n"\n\nmsgid "Open file"\nmsgstr "Faylı aç"\n\n#, fuzzy\nmsgid "Close file"\nmsgstr "Faylı bağla"\n'
        with patch.object(prepare, "read", return_value=data):
            self.assertEqual(
                list(
                    prepare.pairs(
                        Path("."), {"repo": "a/b", "path": "az.po", "sha256": "x"}
                    )
                ),
                [("Open file", "Faylı aç")],
            )

    def test_character_and_word_models(self):
        self.assertEqual(fit_spelling.lower("IŞIQ İSTƏYİRƏM"), "ışıq istəyirəm")
        self.assertEqual("çiçəklər".translate(fit_spelling.to_key), "cicekler")
        self.assertIn("0ci", list(fit_spelling.cues("cicekler", 0)))
        self.assertEqual(probe.distance(["mən", "sən"], ["mən", "sən", "o"]), 1)
        rank = fit_links.rewards([("saat", "clock", 0.95, 16)], "az")
        self.assertEqual(rank("saat 5", ["time 5", "clock 5"], 0), 1)
        self.assertEqual(rank("saat 5", ["time 5", "clock 6"], 0), 0)
        self.assertEqual(rank("vaxt 5", ["time 5", "clock 5"], 0), 0)

    def test_local_completion_only(self):
        with patch.object(llama_pilot.http.client, "HTTPConnection") as socket:
            conn = socket.return_value
            response = Mock(status=200)
            conn.getresponse.return_value = response
            for value in (
                {"content": "yes", "truncated": True},
                {"content": ""},
                {"content": "bad", "stop_type": "limit"},
            ):
                response.read.return_value = json.dumps(value).encode()
                with self.assertRaises(ValueError):
                    llama_pilot.complete(12901, "translategemma", "az", "Bəli.")
            response.read.return_value = b'{"content":"Yes.","tokens_predicted":2}'
            result = llama_pilot.complete(12901, "qwen35", "az", "Bəli.")
            self.assertEqual(result["output"], "Yes.")
            self.assertEqual(socket.call_args.args, ("127.0.0.1", 12901))
            sent = json.loads(conn.request.call_args.args[2])
            self.assertIn("Bəli.", sent["prompt"])
            self.assertNotIn("Yes.", sent["prompt"])
            response.status = 302
            with self.assertRaises(ValueError):
                llama_pilot.complete(12901, "qwen35", "az", "Bəli.")


if __name__ == "__main__":
    unittest.main()
