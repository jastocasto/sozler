"""Offline model comparison must stay blind, paired and development only."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import translation_models as models


class ModelTests(unittest.TestCase):
    def setUp(self):
        self.rows = [dict(i=i, lang="az", split="dev", input=f"söz {i}",
                          output=f"old {i}", reference=f"reference {i}") for i in range(997)]
        self.ids = models.sample_ids("small")
        self.sources = [self.rows[i]["input"] for i in self.ids]
        self.results = [dict(i=i, lang="az", split="dev", output=f"new {i}",
                             source_hash=hashlib.sha256(self.rows[i]["input"].encode()).hexdigest())
                        for i in self.ids]

    def read(self, results):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "answers"
            path.write_text("\n".join(map(json.dumps, results)), encoding="utf-8")
            return models.saved_predictions(path, "small")("az", self.sources)

    def test_blind(self):
        self.assertEqual(len(set(self.ids)), 48)
        self.assertEqual(models.sample_ids(None), list(range(997)))
        self.assertEqual(models.sample_ids("smoke"), self.ids[:12])
        translate = Mock(return_value=["answer"] * 48)
        with patch.object(models, "validate") as validate, patch.object(models, "summary") as score:
            models.paired(self.rows, "az", "small", translate)
            validate.assert_called_once_with(self.rows, "az")
            translate.assert_called_once_with("az", self.sources)
            score.assert_called_once_with([f"reference {i}" for i in self.ids],
                                          [f"old {i}" for i in self.ids], ["answer"] * 48)

    def test_reject_unverified_before_translation(self):
        engine = Mock()
        with self.assertRaises(ValueError):
            models.paired(self.rows, "az", "small", engine)
        self.rows[11]["split"] = "test"
        with self.assertRaises(ValueError):
            models.paired(self.rows, "az", "small", engine)
        engine.assert_not_called()

    def test_followup_excludes_discovery_rows(self):
        followup = models.sample_ids("followup")
        self.assertEqual(len(followup), 36)
        self.assertEqual(models.sample_ids("smoke") + followup, self.ids)
        translate = Mock(return_value=["answer"] * 36)
        with patch.object(models, "validate"), patch.object(models, "summary") as score:
            models.paired(self.rows, "az", "followup", translate)
            translate.assert_called_once_with("az", self.sources[12:])
            score.assert_called_once_with([f"reference {i}" for i in followup],
                                          [f"old {i}" for i in followup], ["answer"] * 36)

    def test_align_by_id_and_source(self):
        self.assertEqual(self.read(reversed(self.results)), [f"new {i}" for i in self.ids])
        for change in [dict(i=True), dict(i=997), dict(lang="en"), dict(split="test"),
                       dict(source_hash=self.results[1]["source_hash"])]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.read([dict(self.results[0], **change), *self.results[1:]])
        for bad in [self.results[:-1], self.results + self.results[:1]]:
            with self.assertRaises(ValueError):
                self.read(bad)

    def test_agreement_uses_only_aligned_complete_options(self):
        source = ["Bu gün.", "Sabah."]
        a = Mock(return_value=["Today.", "Tomorrow."])
        b = Mock(return_value=["Today.", "Yesterday."])
        vote = models.agreement(["Yesterday.", "Tomorrow."], a, b)
        self.assertEqual(vote("az", source), ["Today.", "Tomorrow."])
        a.assert_called_once_with("az", source)
        b.assert_called_once_with("az", source)
        for broken in [["Today."], ["Today.", " "]]:
            b.return_value = broken
            with self.assertRaises(ValueError):
                vote("az", source)

    def test_local_model_language_ids_and_truncation(self):
        ct, sp = Mock(), Mock()
        tokenizer = sp.SentencePieceProcessor.return_value
        tokenizer.get_piece_size.return_value = 128000
        tokenizer.encode.return_value = ["▁dünən"]
        tokenizer.decode.return_value = "yesterday"
        engine = ct.Translator.return_value
        engine.translate_batch.return_value = [Mock(hypotheses=[["__en__", "▁yesterday"]])]
        with tempfile.TemporaryDirectory() as tmp, patch.dict(sys.modules, {
                "ctranslate2": ct, "sentencepiece": sp}):
            folder = Path(tmp)
            vocab = [""] * 128112
            vocab[2], vocab[128008], vocab[128022] = "</s>", "__az__", "__en__"
            (folder / "shared_vocabulary.json").write_text(json.dumps(vocab))
            run = models.local_m2m100(folder, 1)
            self.assertEqual(run("az", ["dünən"]), ["yesterday"])
            request = engine.translate_batch.call_args
            self.assertEqual(request.args[0], [["__az__", "▁dünən", "</s>"]])
            self.assertEqual(request.kwargs["target_prefix"], [["__en__"]])
            with self.assertRaises(ValueError):
                run("en", ["yesterday"])
            with self.assertRaises(ValueError):
                run("az", ["dünən", "bu gün"])
            tokenizer.encode.return_value = ["▁dünən"] * 511
            with self.assertRaises(ValueError):
                run("az", ["dünən"])


if __name__ == "__main__":
    unittest.main()
