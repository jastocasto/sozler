"""Use invented text for checks on the supplementary comparisons."""
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import translation_probes as probes


class ProbeTests(unittest.TestCase):
    def test_dev_and_earlier_groups_cannot_reappear(self):
        with tempfile.TemporaryDirectory() as folder:
            dev, test = Path(folder) / "dev", Path(folder) / "test"
            dev.write_text("aze_Latn\teng\tSən gələ bilərsən.\tYou can come.\n", encoding="utf-8")
            rows = [
                ("Sən gələ bilərsən!", "You can come here."),
                ("Bura gələ bilərsən.", "YOU CAN COME!"),
                ("O dedi ki, gələ bilər.", "He said he might come."),
                ("Dünən gələ bilmədik.", "We couldn't come yesterday."),
                ("İndi gedə bilərik.", "We may go now."),
                ("İndi gedə bilərik!", "We can go now."),
                ("Sabah yağış yağacaq.", "It will rain tomorrow."),
            ]
            test.write_text("".join(f"aze_Latn\teng\t{a}\t{b}\n" for a, b in rows), encoding="utf-8")
            self.assertEqual(probes.modals(dev, test), [["modals", *rows[4]]])

    def test_case_probe_excludes_previous_groups_and_duplicate_targets(self):
        with tempfile.TemporaryDirectory() as folder:
            dev, test = Path(folder) / "dev", Path(folder) / "test"
            dev.write_text("aze_Latn\teng\tKim gəldi?\tWho came?\n", encoding="utf-8")
            rows = [
                ("Kim buraya gəldi?", "Who came!"),
                ("Kim dedi?", "Who said it?"),
                ("Dünən kim getdi?", "Who left yesterday?"),
                ("Kim gələ bilər?", "Who can come?"),
                ("Kimə kömək etdin?", "Who did you help?"),
                ("Sən kimə kömək etdin?", "Who did you help?"),
                ("Kitabım var.", "I have a book."),
            ]
            test.write_text("".join(f"aze_Latn\teng\t{a}\t{b}\n" for a, b in rows), encoding="utf-8")
            self.assertEqual(probes.cases(dev, test), [["cases", *rows[4]]])

    def test_sequences_keep_the_first_pair_and_exclude_earlier_cues(self):
        with tempfile.TemporaryDirectory() as folder:
            dev, test = Path(folder) / "dev", Path(folder) / "test"
            dev.write_text("aze_Latn\teng\tGəl danışaq.\tCome and talk.\n", encoding="utf-8")
            rows = [
                ("Gəlib danış.", "Come and talk!"),
                ("Kim durub getdi?", "Who got up and left?"),
                ("Gəlib bax.", "Come and look."),
                ("Gəlib bir bax.", "Come and look!"),
                ("Gülərək soruşdum.", "I asked with a smile."),
                ("Mən gedirəm.", "I am leaving."),
            ]
            test.write_text("".join(f"aze_Latn\teng\t{a}\t{b}\n" for a, b in rows), encoding="utf-8")
            self.assertEqual(probes.sequences(dev, test), [["sequences", *rows[i]] for i in (2, 4)])

    def test_unpinned_questions_rejected_before_comparison(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "questions.jsonl"
            record = dict(id=1, category="science", question_az="Nədir?", question_en="What is it?")
            path.write_text(json.dumps(record), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "AZ-Eval"):
                probes.questions(path, None, None, None)


if __name__ == "__main__":
    unittest.main()
