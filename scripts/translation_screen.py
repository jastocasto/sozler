"""Measure error concentrations in the pinned development data, by source cue.

Development only. The browser receives source strings and language codes.
The summary contains corpus scores, never prompts or reference translations.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import subprocess
import unicodedata

import numpy as np
from sacrebleu.metrics import CHRF

ROOT = Path(__file__).resolve().parent.parent
DEV = {
    "az": "8adfc82af1b71d1018a18f5b8feec3e8ba4b20d48f42992c9539c587dfa9ee97",
    "en": "2537b856e84038d05535fdcdfd587cd636e816e4b78a4838ee5bc396deec3bb0",
}
CUES = {
    "az": {
        "possessed forms": r"\b\w+(?:dığı|diyi|düyü|duğu)\w*\b",
        "accusative ending": r"\b\w+(?:dığını|diyini|düyünü|duğunu)\b",
        "possible modifier": r"\b\w+(?:dığı|diyi|düyü|duğu) \w+\b",
        "before a connector": r"\b\w+(?:dığı|diyi|düyü|duğu) (?:üçün|kimi|zaman|vaxt|görə|halda|qədər)\b",
    },
    "en": {
        "modals": r"\b(?:can|could|would|should|may|might|must)\b",
        "would, should or must": r"\b(?:must|should|would|shouldn[’']t|wouldn[’']t)\b",
        "modal plus be": r"\b(?:can|could|would|should|may|might|must) (?:not )?be\b",
        "relative pronouns": r"\b(?:who|whose|whom)\b",
    },
}

BROWSER = """
const fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const [url,executablePath,lang,mode]=process.argv.slice(1);
 const inputs=JSON.parse(fs.readFileSync(0,'utf8'));
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==url||u.pathname.startsWith('/api/'))return route.abort();
   // Only in this development browser, copy the already-selected options
   // into the worker reply. Keep all ranking and postprocessing unchanged.
   if(mode==='options'&&u.pathname==='/translator/ranked-worker.js'){
    const response=await route.fetch({maxRedirects:0}),body=await response.text();
    const marker='return {target:{text:options[best]}};';
    if(!response.ok()||body.split(marker).length!==2)return route.abort();
    return route.fulfill({response,body:body.replace(marker,
     'return {target:{text:options[best]},diagnostic:{options,best}};')});
   }
   return route.continue();
  });
  await page.goto(url+'/translator/NOTICE.txt');
  if(mode==='options')await page.evaluate(()=>{
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args);
     this.addEventListener('message',({data})=>{
      if(Array.isArray(data.result))for(const item of data.result){
       if(item.diagnostic)window.choices.push(item.diagnostic);
      }
     });
    }
   };
  });
  for(const text of inputs){
   const output=await page.evaluate(async([s,l,log])=>{
    if(log)window.choices=[];
    const api=await import('/translator/engine.js');
    const {text:output}=await api.translateDetailed(s,l);
    return log?{output,calls:window.choices}:output;
   },[text,lang,mode==='options']);
   console.log(JSON.stringify(output));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.name);process.exitCode=1});
"""


def verify(lines, language):
    digest = hashlib.sha256("\n".join(lines).encode()).hexdigest()
    if len(lines) != 997 or digest != DEV[language]:
        raise ValueError("Expected the complete pinned FLORES development split in original order")


def capture(folder, lang, url, browser, options=False):
    if not re.fullmatch(r"http://(?:localhost|127\.0\.0\.1):\d+", url):
        raise ValueError("Expected the local server origin")
    target = "en" if lang == "az" else "az"

    def read(side):
        lines = (folder / f"{lang}-{target}" / f"flores-dev.{side}").read_text(encoding="utf-8").rstrip().splitlines()
        verify(lines, side)
        return lines

    inputs = read(lang)
    run = subprocess.run(["node", "-e", BROWSER, url, browser, lang, "options" if options else "plain"], cwd=ROOT,
                         input=json.dumps(inputs), check=True, text=True, stdout=subprocess.PIPE)
    outputs = [json.loads(line) for line in run.stdout.splitlines()]
    refs = read(target)
    if len(outputs) != len(inputs):
        raise ValueError("Incomplete browser run")
    rows = [dict(split="dev", lang=lang, i=i, input=text, reference=refs[i],
                 output=outputs[i]["output"] if options else outputs[i]) for i, text in enumerate(inputs)]
    if options:
        for row, item in zip(rows, outputs):
            row["calls"] = item["calls"]
        if not any(row["calls"] for row in rows):
            raise ValueError("The development browser did not capture any ranked alternatives")
    return rows


def validate(rows, lang):
    for i, row in enumerate(rows):
        if (row.get("split") != "dev" or row.get("lang") != lang or row.get("i") != i
                or not isinstance(row.get("output"), str) or not row["output"].strip()):
            raise ValueError("Expected complete, ordered development outputs")
    verify([r["input"] for r in rows], lang)
    verify([r["reference"] for r in rows], "en" if lang == "az" else "az")


def screen(rows, lang):
    validate(rows, lang)
    metric = CHRF(word_order=2)
    texts = [r["input"] for r in rows]
    stats = np.asarray(metric._extract_corpus_statistics(
        [r["output"] for r in rows], [[r["reference"] for r in rows]]))
    bins = np.array_split(np.argsort(list(map(len, texts)), kind="stable"), 5)

    def score(values):
        return round(metric._compute_score_from_stats(values.sum(axis=0).tolist()).score, 3)

    for name, pattern in CUES[lang].items():
        hit = np.array([bool(re.search(pattern, s, re.I)) for s in texts])
        # Reweight nonmatches to the count of matches in each source
        # length quintile. Aggregate counts before computing chrF++.
        controls = []
        for group in bins:
            rest = group[~hit[group]]
            if not len(rest):
                raise ValueError("No control for this group")
            controls.append(stats[rest].mean(axis=0) * hit[group].sum())
        yield dict(source=lang, cue=name, matches=int(hit.sum()), matched=score(stats[hit]),
                   comparison=score(np.array(controls)))


def target_words(text, target):
    value = unicodedata.normalize("NFC", text)
    if target == "az":
        value = value.replace("I", "ı").replace("İ", "i")
    return re.findall(r"[^\W\d_]+", value.casefold())


def single_choices(rows, lang):
    """One model call, with the chosen string reaching the screen unchanged."""
    validate(rows, lang)
    for row in rows:
        calls = row.get("calls", [])
        if len(calls) != 1:
            continue
        call = calls[0]
        options, best = call["options"], call["best"]
        if not 0 <= best < len(options):
            raise ValueError("Invalid candidate index")
        if options[best] != row["output"]:
            continue
        yield row, options


def comparison_words(text, target):
    text = unicodedata.normalize("NFC", text)
    if target == "az":
        text = text.replace("I", "ı").replace("İ", "i")
    return re.findall(r"\w+", text.casefold())


def first_change(shown, alternative, target):
    """Position in the displayed answer. The reference never determines the group."""
    left = comparison_words(shown, target)
    right = comparison_words(alternative, target)
    if left == right:
        return "same_words"
    shared = next((i for i, (a, b) in enumerate(zip(left, right)) if a != b),
                  min(len(left), len(right)))
    return "first_half" if 2 * shared < len(left) else "second_half"


def word_edits(first, second, target):
    """Minimum word substitutions, insertions and deletions. Keep numbers."""
    left = comparison_words(first, target)
    right = comparison_words(second, target)
    costs = list(range(len(right) + 1))
    for i, a in enumerate(left, 1):
        previous, costs = costs, [i]
        for j, b in enumerate(right, 1):
            costs.append(min(costs[-1] + 1, previous[j] + 1, previous[j - 1] + (a != b)))
    return costs[-1]


def choice_headroom(rows, lang):
    """Compare whole alternatives on development only. Never export per-passage picks."""
    metric = CHRF(word_order=2)
    shown = [r["output"] for r in rows]
    refs = [r["reference"] for r in rows]
    results = {n: shown.copy() for n in (1, 3, 8)}
    limited = {k: shown.copy() for k in (0, 1, 2, 4)}
    position = {k: shown.copy() for k in ("first_half", "second_half", "same_words")}
    available = Counter()
    target = "en" if lang == "az" else "az"
    groups = improved = substantial = 0
    for row, options in single_choices(rows, lang):
        groups += 1
        i = row["i"]
        # Keep the displayed answer in every pool. This measures the
        # opportunity for a second pass with no new model calls.
        current = score = metric.sentence_score(shown[i], [refs[i]]).score
        choice = shown[i]
        best = dict.fromkeys(limited, current)
        by_position = dict.fromkeys(position, current)
        seen = set()
        for j in range(8):
            if j < len(options) and options[j] != shown[i]:
                key = first_change(shown[i], options[j], target)
                seen.add(key)
                alt = metric.sentence_score(options[j], [refs[i]]).score
                if alt > by_position[key]:
                    position[key][i], by_position[key] = options[j], alt
                # Distance is to the displayed sentence, never to the reference.
                # Compare existing whole options only. Never splice phrases.
                if alt > current:
                    edits = word_edits(shown[i], options[j], target)
                    for k in limited:
                        if edits <= k and alt > best[k]:
                            limited[k][i], best[k] = options[j], alt
                if alt > score:
                    choice, score = options[j], alt
            if j + 1 in results:
                results[j + 1][i] = choice
        improved += score > current
        available.update(seen)
        substantial += score - current >= 5
    if not groups:
        raise ValueError("Expected development logs with displayed decoder choices")

    def corpus(outputs):
        return round(metric.corpus_score(outputs, [refs]).score, 3)

    baseline = metric.corpus_score(shown, [refs]).score
    def compare(outputs):
        return dict(changed=sum(a != b for a, b in zip(shown, outputs)),
                    reference_delta=round(metric.corpus_score(outputs, [refs]).score - baseline, 3))

    return dict(source=lang, passages=len(rows), groups=groups, improved=improved,
                by_max_word_edits={k: compare(outputs) for k, outputs in limited.items()},
                by_first_change={k: dict(available=available[k], **compare(outputs))
                                 for k, outputs in position.items()},
                gained_five=substantial, displayed=corpus(shown),
                with_reference={n: corpus(outputs) for n, outputs in results.items()})


def candidate_gaps(rows, lang):
    """Estimate the ceiling on exact word recovery using alternate decoder choices."""
    target = "en" if lang == "az" else "az"

    def counts(text):
        return Counter(w for w in target_words(text, target) if len(w) >= 5)

    groups = expected = missing = reachable = affected = 0
    for row, options in single_choices(rows, lang):
        groups += 1
        gold, chosen = counts(row["reference"]), counts(row["output"])
        # Take a maximum, never a sum. A word appearing once in each of
        # eight alternatives cannot recover two missing occurrences.
        available = Counter()
        for alternative in options:
            available |= counts(alternative)
        gap = gold - chosen
        possible = gap & (available - chosen)
        expected += gold.total()
        missing += gap.total()
        reachable += possible.total()
        affected += bool(possible)
    if not groups:
        raise ValueError("Expected development logs containing decoder options and the selected index")
    return dict(source=lang, target=target, groups=groups, expected=expected, missing=missing,
                in_other_options=reachable, absent=missing - reachable, groups_with_options=affected)


def word_gaps(rows, lang):
    """Separate surface wording, endings and adjacency. Never expose individual strings."""
    validate(rows, lang)
    target = "en" if lang == "az" else "az"

    def prefixes(tokens):
        return Counter(w[:5] for w in tokens)

    # Clip per passage, just as a corpus metric clips overlap. A missing
    # mention cannot be supplied by repeated words in the next passage.
    counts = Counter()
    for row in rows:
        ref, out = target_words(row["reference"], target), target_words(row["output"], target)
        gold, got = Counter(ref), Counter(out)
        counts["words"] += len(ref)
        counts["exact"] += (gold & got).total()
        # Remove exact mentions first so no token earns credit twice.
        missing = [w for w in (gold - got).elements() if len(w) >= 5]
        extra = [w for w in (got - gold).elements() if len(w) >= 5]
        counts["unmatched_long"] += len(missing)
        counts["same_start"] += (prefixes(missing) & prefixes(extra)).total()
        # For each word pair consider adjacency, even when the two words
        # are individually available elsewhere in the translation.
        present = gold & got
        wanted = Counter(zip(ref, ref[1:]))
        matched = wanted & Counter(zip(out, out[1:]))
        counts["pairs"] += wanted.total()
        counts["adjacent"] += matched.total()
        counts["both_present"] += sum(n for (a, b), n in wanted.items()
                                      if present[a] and present[b] >= 1 + (a == b))
    return dict(source=lang, target=target, passages=len(rows), **counts)


def dictionary_heads(types, target, verbs=False):
    command = ["node", "scripts/translation_inflections.mjs", target]
    if verbs:
        command.append("--verbs")
    result = subprocess.run(command, cwd=ROOT, input=json.dumps(types), check=True,
                            text=True, stdout=subprocess.PIPE)
    return dict(zip(types, json.loads(result.stdout), strict=True))


def verb_choices(rows, lang):
    """Can verb evidence distinguish alternatives? Never emit choices or example text."""
    target = "en" if lang == "az" else "az"
    groups = list(single_choices(rows, lang))
    if not groups:
        raise ValueError("Expected development logs with displayed decoder choices")
    types = sorted({w for _, options in groups for text in options for w in target_words(text, target)})
    ids = dictionary_heads(types, target, verbs=True)

    def profile(text):
        words = [w for w in target_words(text, target) if ids[w] > 0]
        return Counter(ids[w] for w in words), Counter(words)

    # Form the groups without inspecting the reference. Count each
    # passage once, even if several of its alternatives differ.
    metric = CHRF(word_order=2)
    shown = [r["output"] for r in rows]
    refs = [r["reference"] for r in rows]
    names = ("different_head", "different_form", "same_verbs", "unclassified")
    results = {k: shown.copy() for k in names}
    counts, gains = Counter(), Counter()
    for row, options in groups:
        i = row["i"]
        head, form = profile(shown[i])
        others = [profile(option) for option in options[:8]]
        if any(other != head for other, _ in others):
            group = "different_head"
        elif any(other != form for _, other in others):
            group = "different_form"
        else:
            group = "same_verbs" if head else "unclassified"
        counts[group] += 1
        # The reference only estimates opportunity within each group.
        # Never return a selected string or index for any individual input.
        pool = dict.fromkeys([shown[i], *options[:8]])
        winner = max(pool, key=lambda text: metric.sentence_score(text, [refs[i]]).score)
        gains[group] += winner != shown[i]
        results[group][i] = winner
    baseline = metric.corpus_score(shown, [refs]).score
    return dict(source=lang, passages=len(rows), groups=len(groups), displayed=round(baseline, 3),
                by_group={k: dict(count=counts[k], improved=gains[k],
                                  reference_delta=round(metric.corpus_score(results[k], [refs]).score - baseline, 3))
                          for k in names})


def inflection_gaps(rows, lang):
    """Count unique dictionary head matches after clipping exact mentions."""
    validate(rows, lang)
    target = "en" if lang == "az" else "az"
    groups = []
    for row in rows:
        ref, out = [Counter(target_words(row[field], target)) for field in ("reference", "output")]
        missing = [w for w in (ref - out).elements() if len(w) >= 5]
        if missing:
            groups.append((missing, list((out - ref).elements())))
    types = sorted({w for pair in groups for side in pair for w in side})
    ids = dictionary_heads(types, target)
    counts = Counter(missing=0, ambiguous=0, unknown=0, unique=0, same_head=0, no_shared_head=0)
    for missing, extra in groups:
        gap = Counter(ids[w] for w in missing)
        counts["missing"] += gap.total()
        counts["ambiguous"] += gap.pop(-1, 0)
        counts["unknown"] += gap.pop(0, 0)
        counts["unique"] += gap.total()
        counts["same_head"] += (gap & Counter(ids[w] for w in extra)).total()
    counts["no_shared_head"] = counts["unique"] - counts["same_head"]
    return dict(source=lang, target=target, passages=len(rows), **counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=DEV)
    parser.add_argument("log", type=Path, help="Local development JSONL outside the project")
    parser.add_argument("--capture", type=Path, help="Mozilla evaluation directory")
    parser.add_argument("--origin", help="Local HTTP origin for capture")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    parser.add_argument("--word-gaps", action="store_true", help="Count word and adjacent-pair overlap on development only")
    parser.add_argument("--candidate-gaps", action="store_true", help="Compare logged decoder options on development only")
    parser.add_argument("--choice-headroom", action="store_true", help="Score reference-assisted whole choices on development only")
    parser.add_argument("--verb-choices", action="store_true", help="Group alternative translations by changes to verb forms on development only")
    parser.add_argument("--inflection-gaps", action="store_true", help="Compare unique dictionary heads on development only")
    args = parser.parse_args()
    if args.capture:
        if not args.origin or args.log.exists() or args.log.resolve().is_relative_to(ROOT):
            parser.error("Supply a local origin and a new log path outside the project")
        rows = capture(args.capture, args.source, args.origin, args.chromium,
                       args.candidate_gaps or args.choice_headroom or args.verb_choices)
        validate(rows, args.source)
        with args.log.open("x", encoding="utf-8") as log:
            for row in rows:
                print(json.dumps(row, ensure_ascii=False), file=log)
    else:
        rows = [json.loads(line) for line in args.log.read_text(encoding="utf-8").splitlines()]
    if args.inflection_gaps:
        print(json.dumps(inflection_gaps(rows, args.source)))
        return
    if args.verb_choices:
        print(json.dumps(verb_choices(rows, args.source)))
        return
    if args.candidate_gaps:
        print(json.dumps(candidate_gaps(rows, args.source)))
        return
    if args.choice_headroom:
        print(json.dumps(choice_headroom(rows, args.source)))
        return
    if args.word_gaps:
        print(json.dumps(word_gaps(rows, args.source)))
        return
    for summary in screen(rows, args.source):
        print(json.dumps(summary))


if __name__ == "__main__":
    main()
