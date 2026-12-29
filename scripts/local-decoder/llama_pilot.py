"""Run a source-only comparison against your own loopback llama.cpp process."""

import argparse
import concurrent.futures
import hashlib
import http.client
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from translation_models import sample_ids
from translation_screen import validate


def langcodes(src):
    return (
        ("en", "English", "az", "Azerbaijani")
        if src == "en"
        else ("az", "Azerbaijani", "en", "English")
    )


def prompt(which, lang, line):
    s, S, t, T = langcodes(lang)
    if which == "translategemma":
        return f"""<start_of_turn>user
You are a professional {S} ({s}) to {T} ({t}) translator. Your goal is to accurately convey the meaning and nuances of the original {S} text while adhering to {T} grammar, vocabulary, and cultural sensitivities.
Produce only the {T} translation, without any additional explanations or commentary. Please translate the following {S} text into {T}:


{line}<end_of_turn>
<start_of_turn>model
"""
    if which == "qwen35":
        return f"""<|im_start|>system
You are a professional translator. Translate from {S} to {T}. Use the Latin alphabet for Azerbaijani. Output only the translation, preserving meaning, names, numbers and punctuation.<|im_end|>
<|im_start|>user
{line}<|im_end|>
<|im_start|>assistant
<think>

</think>

"""
    raise ValueError("model")


def complete(port, model, lang, line):
    body = {
        "prompt": prompt(model, lang, line),
        "n_predict": 175,
        "temperature": 0,
        "seed": 23,
        "cache_prompt": True,
        "stop": ["<end_of_turn>", "<|im_end|>"],
    }
    t = time.monotonic()
    client = http.client.HTTPConnection("127.0.0.1", port, timeout=2400)
    try:
        client.request(
            "POST",
            "/completion",
            json.dumps(body),
            {"Content-Type": "application/json"},
        )
        response = client.getresponse()
        if response.status != 200:
            raise ValueError(f"Model HTTP error {response.status}")
        res = json.load(response)
    finally:
        client.close()
    answer = res["content"].strip()
    if (
        not answer
        or res.get("truncated")
        or res.get("stop_type") == "limit"
        or answer.startswith("<think>")
    ):
        raise ValueError("Empty or incomplete generation")
    return {
        "output": answer,
        "source_hash": hashlib.sha256(line.encode()).hexdigest(),
        "seconds": round(time.monotonic() - t, 2),
        "tokens": res["tokens_predicted"],
    }


def jobs(folder, model, lang, pilot):
    rows = [
        json.loads(l) for l in (folder / ("trial-" + lang)).read_text().splitlines()
    ]
    validate(rows, lang)
    ids = sample_ids(pilot)
    path = folder / f"{model}-{pilot}-{lang}.jsonl"
    done = set()
    if path.exists():
        for l in path.read_text().splitlines():
            row = json.loads(l)
            i = row["i"]
            if (
                type(i) != int
                or i not in ids
                or i in done
                or row["model"] != model
                or row["lang"] != lang
                or row["split"] != "dev"
                or row["source_hash"]
                != hashlib.sha256(rows[i]["input"].encode()).hexdigest()
                or not row["output"].strip()
            ):
                raise ValueError("Invalid checkpoint")
            done.add(i)
    return [(path, lang, i, rows[i]["input"]) for i in ids if i not in done]


def run(args):
    if args.folder.resolve().is_relative_to(Path(__file__).resolve().parents[2]):
        raise ValueError("Work outside this checkout")
    if not 0 < args.port <= 65535 or args.slots < 1:
        raise ValueError("Invalid port or slot count")
    if args.pilot == "control":
        for lang, text in [
            ("az", "Dünən avtobusda dostumu gördüm."),
            ("en", "I saw my friend on the bus yesterday."),
        ]:
            print(
                lang, complete(args.port, args.model, lang, text)["output"], flush=True
            )
        return
    work = [
        j for lang in args.lang for j in jobs(args.folder, args.model, lang, args.pilot)
    ]
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.slots) as pool:
        pending = {
            pool.submit(complete, args.port, args.model, lang, line): (path, lang, i)
            for path, lang, i, line in work
        }
        for f in concurrent.futures.as_completed(pending):
            path, lang, i = pending[f]
            row = dict(split="dev", model=args.model, lang=lang, i=i, **f.result())
            with path.open("a") as out:
                print(json.dumps(row, ensure_ascii=False), file=out)
            print(lang, i, row["seconds"], flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("model", choices=["translategemma", "qwen35"])
    parser.add_argument("port", type=int)
    parser.add_argument("--slots", type=int, default=6)
    parser.add_argument(
        "--pilot", choices=["control", "smoke", "followup", "small"], default="smoke"
    )
    parser.add_argument("--lang", choices=["az", "en"], action="append")
    args = parser.parse_args()
    args.lang = list(dict.fromkeys(args.lang or ["az", "en"]))
    run(args)
