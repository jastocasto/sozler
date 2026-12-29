"""Compare two local builds on short turns outside the baseline memory.

Only text to translate is sent to each loopback app. Select once for both
versions. Keep constructed typing variants separate from clean results.
"""

import argparse
import json
import re
import subprocess
from pathlib import Path

from prepare import TATOEBA, read, workspace
from evaluate_translation_prose import typed, translate, summary


def conversation(folder, baseline):
    text = read(folder / "tatoeba-test", TATOEBA["tatoeba-test"])
    pairs = [line.split("\t")[2:4] for line in text.splitlines()]
    script = r"""
    import fs from 'node:fs';
    import {pathToFileURL} from 'node:url';
    const lex=pathToFileURL(process.argv[1]+'/translator/transfer-lexicon.js');
    const {remembered}=await import(lex);
    const seen=new Set();
    const keep=JSON.parse(fs.readFileSync(0,'utf8')).filter(([az,en])=>{
      if(az.split(' ').length<3||!/(?:\?|\b(?:[Yy]ou|[Ii]|[Ww]e)\b)/u.test(en))return false;
      if(remembered(az,'az')||remembered(en,'en'))return false;
      const keys=[az,en].map(s=>s.toLocaleLowerCase('az').replace(/[^\p{L}\p{N}]/gu,''));
      if(keys.some(k=>seen.has(k)))return false;
      keys.forEach(k=>seen.add(k));
      return true;
    });
    console.log(JSON.stringify(keep));
    """
    selected = json.loads(
        subprocess.check_output(
            ["node", "--input-type=module", "-e", script, str(baseline.resolve())],
            input=json.dumps(pairs),
            text=True,
        )
    )
    if len(selected) != 841:
        raise ValueError("Expected the original d0faf0dc3 memory for comparison")
    # Development used the first 280 in corpus order. The groups are
    # alphabetically skewed and earlier evaluations may have seen these texts.
    return selected[280:]


def casual(text):
    # Independent surface perturbations. Some are intentionally noisy
    # and may miss a morpheme boundary. This is not recorded speech.
    for full, short in [
        ("əcəyəm", "əcəm"), ("acağam", "acam"),
        ("əcəksən", "əssən"), ("acaqsan", "assan"),
        ("əcəksiniz", "əssiz"), ("acaqsınız", "assız"),
        ("əcəyik", "əciyik"), ("acağıq", "acıyıq"),
        ("ırsınız", "ırsız"), ("irsiniz", "irsiz"),
        ("ursunuz", "ursuz"), ("ürsünüz", "ürsüz"),
        ("misiniz", "misiz"), ("mısınız", "mısız"),
        ("müsünüz", "müsüz"), ("musunuz", "musuz"),
    ]:
        text = re.sub(r"(?<=\w)" + full + r"\b", short, text)
    text = re.sub(r"([mlntzş])əy(?=[iə])", r"\1iy", text)
    text = re.sub(r"([mlnş])ay(?=[ıa])", r"\1ıy", text)
    for full, short in [
        ("mənimlə", "mənimnən"), ("səninlə", "səninnən"),
        ("bizimlə", "biznən"), ("sizinlə", "siznən"),
        ("məndən", "mənnən"), ("səndən", "sənnən"), ("ondan", "onnan"),
        ("burada", "burda"), ("orada", "orda"), ("harada", "harda"),
    ]:
        text = re.sub(r"\b" + full, short, text, flags=re.I)
    return text


def cases(pairs):
    stress = [
        (typed(changed, "az", "chat-keys"), en)
        for az, en in pairs
        if (changed := casual(az)) != az
    ]
    if len(stress) != 128:
        raise ValueError("Unexpected stress set")
    return {"clean": pairs, "simulated": stress}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=workspace)
    parser.add_argument("baseline", type=Path)
    parser.add_argument("origins", nargs=2)
    parser.add_argument("--browser", default="/usr/bin/chromium")
    args = parser.parse_args()
    for group, pairs in cases(conversation(args.folder, args.baseline)).items():
        sources, refs = map(list, zip(*pairs))
        runs = [
            translate(url, args.browser, "az", sources)
            for url in args.origins
        ]
        print(json.dumps(dict(group=group, **summary(refs, *runs))), flush=True)


if __name__ == "__main__":
    main()
