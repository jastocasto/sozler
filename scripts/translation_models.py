"""Compare offline models on development prose without changing the browser pack.

Use the browser capture from translation_screen.py as the baseline. A local
model sees only the source language and source strings. No fixed test
passages, installed app data, credentials or network requests are needed.
"""
import argparse
import hashlib
import json
from pathlib import Path

from sacrebleu.metrics import CHRF

from evaluate_translation_prose import summary
from translation_screen import validate


def sample_ids(pilot):
    # Choose the same passages in both directions, before looking at any output.
    if pilot is None:
        return list(range(997))
    if pilot == "followup":
        return sample_ids("small")[len(sample_ids("smoke")):]
    size = {"smoke": 12, "small": 48}[pilot]
    return sorted(range(997), key=lambda i: hashlib.sha256(
        f"large-model-dev:{i}".encode()).digest())[:size]


def paired(rows, lang, pilot, translate):
    validate(rows, lang)
    ids = sample_ids(pilot)
    source = [rows[i]["input"] for i in ids]
    answers = translate(lang, source)
    return summary([rows[i]["reference"] for i in ids],
                   [rows[i]["output"] for i in ids], answers)


def local_m2m100(folder, threads):
    """Use the int8 CTranslate2 M2M100 layout with its own SentencePiece file."""
    import ctranslate2
    import sentencepiece

    sp = sentencepiece.SentencePieceProcessor(model_file=str(folder / "sentencepiece.bpe.model"))
    vocab = json.loads((folder / "shared_vocabulary.json").read_text(encoding="utf-8"))
    if (not isinstance(vocab, list) or len(vocab) != 128112 or vocab[2] != "</s>" or vocab[128008] != "__az__"
            or vocab[128022] != "__en__" or sp.get_piece_size() != 128000):
        raise ValueError("Expected M2M100 vocabulary and language IDs")
    engine = ctranslate2.Translator(str(folder), device="cpu", compute_type="int8",
                                   inter_threads=1, intra_threads=threads)

    def translate(lang, texts):
        prefix = "__en__" if lang == "az" else "__az__"
        output = []
        for start in range(0, len(texts), 12):
            batch = [[f"__{lang}__", *sp.encode(t, out_type=str), "</s>"]
                     for t in texts[start:start + 12]]
            if any(len(x) > 512 for x in batch):
                raise ValueError("Model would truncate the source")
            results = engine.translate_batch(
                batch, target_prefix=[[prefix] for _ in batch], beam_size=3,
                max_decoding_length=256, max_input_length=512)
            if len(results) != len(batch):
                raise ValueError("Missing model predictions")
            for result in results:
                if not result.hypotheses:
                    raise ValueError("Missing hypothesis")
                tokens = result.hypotheses[0]
                if not 1 < len(tokens) < 256 or tokens[0] != prefix:
                    raise ValueError("Incomplete or wrong-language hypothesis")
                output.append(sp.decode(tokens[1:]))
        return output

    return translate


def saved_predictions(path, pilot):
    """Score any local engine via source hashes, with no size or architecture restriction."""
    def translate(lang, texts):
        expected = dict(zip(sample_ids(pilot), texts, strict=True))
        answers = {}
        with path.open(encoding="utf-8") as stream:
            for line in stream:
                item = json.loads(line)
                i = item.get("i")
                if (type(i) is not int or i not in expected or i in answers
                        or item.get("split") != "dev" or item.get("lang") != lang
                        or item.get("source_hash") != hashlib.sha256(expected[i].encode()).hexdigest()):
                    raise ValueError("Wrong split, language, source or duplicate prediction")
                answers[i] = item.get("output")
        if len(answers) != len(expected):
            raise ValueError("Missing model predictions")
        return [answers[i] for i in expected]

    return translate


def agreement(primary, first, second):
    """Select a whole translation using only the three predictions, never a reference."""
    metric = CHRF(word_order=2)

    def proximity(a, b):
        return metric.sentence_score(a, [b]).score + metric.sentence_score(b, [a]).score

    def translate(lang, texts):
        sources = primary, first(lang, texts), second(lang, texts)
        result = []
        for options in zip(*sources, strict=True):
            if any(not isinstance(value, str) or not value.strip() for value in options):
                raise ValueError("Incomplete agreement inputs")
            # Symmetrize to avoid favoring the shorter or longer answer.
            # A tie keeps the earliest option, with the app first.
            result.append(max(options, key=lambda a: sum(proximity(a, b) for b in options)))
        return result

    return translate


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lang", choices=["az", "en"], help="Source language")
    parser.add_argument("baseline", type=Path, help="Complete development JSONL from translation_screen")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--m2m100", type=Path, help="Local CT2 model directory including sentencepiece.bpe.model")
    mode.add_argument("--predictions", type=Path, help="Source-hashed development output JSONL")
    mode.add_argument("--agreement", type=Path, nargs=2, metavar=("FIRST", "SECOND"),
                      help="Compare the app with agreement among it and two saved local models")
    parser.add_argument("--pilot", choices=["smoke", "followup", "small"],
                        help="Use the first 12, the next 36, or all 48 development passages")
    parser.add_argument("--threads", type=int, default=2)
    args = parser.parse_args()
    if args.threads < 1:
        parser.error("Use a positive thread count")
    rows = [json.loads(line) for line in args.baseline.read_text(encoding="utf-8").splitlines()]
    if args.m2m100:
        translate = local_m2m100(args.m2m100, args.threads)
    elif args.agreement:
        if args.agreement[0].samefile(args.agreement[1]):
            parser.error("Use two different model runs")
        translate = agreement([rows[i]["output"] for i in sample_ids(args.pilot)],
                              *(saved_predictions(path, args.pilot) for path in args.agreement))
    else:
        translate = saved_predictions(args.predictions, args.pilot)
    report = paired(rows, args.lang, args.pilot, translate)
    print(json.dumps(dict(split="dev", source=args.lang, pilot=args.pilot or "full", **report)))
