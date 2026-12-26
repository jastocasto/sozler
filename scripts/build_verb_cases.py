"""Compile sense-specific case frames. --refresh-print imports the 2006 explanatory dictionary (dict-data-1.sqlite)."""
import argparse
import collections
import json
import re
import sqlite3
import verb_uses
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
CONTENT = ROOT / "scripts/content/verb-cases"
FRAMES = set("acc dat abl loc with owner about for because after bare clause intr none cause passive change".split())
LETTERS = "abcçdeəfgğhxıijkqlmnoöprsştuüvyz"
TOKEN = re.compile(rf"[{LETTERS}]+(?:-[{LETTERS}]+)*")
VOWELS = "aıoueəiöü"


def lower(text):
    return text.replace("İ", "i").replace("I", "ı").lower()


def read_rows(name):
    return [line.split("|") for line in (CONTENT / name).read_text().splitlines()
            if line and not line.startswith("#")]


def inventory():
    core = json.loads((DIST / "soz-core.json").read_text())
    meanings = json.loads((DIST / "soz-text.json").read_text())["cols"]
    cols = core["nodes"]["cols"]
    pos = cols["pos"]
    verbs = {word: (meanings["az"]["values"][i] or "", meanings["en"]["values"][i] or "",
                   meanings["definitionBase"]["values"][i] or "")
            for i, word in enumerate(cols["w"]["values"])
            if pos["values"][i] == pos["dict"].index("verb")}
    homonyms = set(core["verbEvidence"]) - verbs.keys()
    for word in homonyms:
        verbs[word] = ("", "", "")  # Their primary definition belongs to another part of speech.
    return verbs, homonyms


def noun_forms(nouns):
    forms = collections.defaultdict(set)
    for noun in nouns:
        vowels = [ch for ch in noun if ch in VOWELS]
        if not vowels or len(noun) < 2:
            continue
        last = vowels[-1]
        a = "a" if last in "aıou" else "ə"
        i = "ı" if last in "aı" else "i" if last in "eəi" else "u" if last in "ou" else "ü"
        vowel = noun[-1] in VOWELS
        for root in {noun, noun[:-1] + {"q": "ğ", "k": "y"}.get(noun[-1], noun[-1])}:
            forms[root + ("y" if vowel else "") + a].add("dat")
        if vowel:  # kitabı alone may instead be possessive ('his book').
            forms[noun + "n" + i].add("acc")
        forms[noun + "d" + a + "n"].add("abl")
        forms[noun + "d" + a].add("loc")
    for slot, words in {"acc": "məni səni onu bizi sizi bunu onları bunları nəyi",
                        "abl": "məndən səndən ondan bizdən sizdən onlardan bundan",
                        "dat": "mənə sənə ona bizə sizə onlara buna",
                        "with": "mənimlə səninlə onunla bizimlə sizinlə onlarla bununla"}.items():
        for word in words.split():
            forms[word] = {slot}
    return {word: next(iter(slots)) for word, slots in forms.items() if len(slots) == 1 and word not in nouns}


def refresh_print(path, verbs):
    db = sqlite3.connect(f"file:{Path(path).resolve()}?mode=ro", uri=True)
    entries = list(db.execute("SELECT headword, entry_text, volume, start_page FROM entries ORDER BY volume, start_page, headword"))
    db.close()
    refs, nouns, voices = {}, set(), {}
    for head, text, volume, page in entries:
        word = lower(head)
        refs.setdefault(word, f"{volume}:{page}")
        if text.lstrip().startswith("is.") and TOKEN.fullmatch(word):
            nouns.add(word)
        if word in verbs:
            opening = lower(text[:95]).replace("-\n", "").replace("\n", " ")
            match = re.match(r'^[\s"«]*(\w+m[əa][qk])["»]?[dt][aə]n\s+(məch|icb)\.', opening)
            initial = re.match(r"(?:f\.\s*)?(?:1\.\s*)?(məch|icb)\.", opening)
            if match or initial:
                tag = match[2] if match else initial[1]
                # In a causative-passive stack the outer passive determines the subject.
                if tag == "icb" and word.endswith(("dırılmaq","dirilmək","durulmaq","dürülmək")):
                    tag = "məch"
                voices[word] = ("passive" if tag == "məch" else "cause", match[1] if match else "", refs[word])
    forms = noun_forms(nouns)
    by_last = collections.defaultdict(list)
    for word in verbs:
        by_last[word.split()[-1]].append(word)
    for group in by_last.values():
        group.sort(key=lambda w: (-len(w), w))
    exact = {}
    for head, text, volume, page in entries:
        # Only short, complete dictionary illustrations that end in the verb itself.
        text = re.sub(r"(?<=\w)-\s*\n(?=\w)", "", text).replace("\n", " ")
        for phrase in re.findall(r'(?:^|(?<=[.!?]))\s*([A-ZÇƏĞİÖŞÜ][^.,:;!?()\[\]–]{2,90})\.', text):
            tokens = lower(phrase).split()
            if not 2 <= len(tokens) <= 6 or not all(TOKEN.fullmatch(t) for t in tokens):
                continue
            for word in by_last.get(tokens[-1], ()):
                width = len(word.split())
                if len(tokens) <= width or " ".join(tokens[-width:]) != word:
                    continue
                before = tokens[:-width]
                arg = before[-1]
                if arg == "ilə" and len(before) > 1:
                    slot = "with"
                elif arg == "haqqında" and len(before) > 1:
                    slot = "about"
                else:
                    slot = forms.get(arg)
                if arg in {"yerə", "içdən", "ürəkdən", "ürəkdən", "hərdən", "birdən", "qəsdən", "yenidən", "əvvəldən", "ucadan"} and word not in {"düşmək","qoymaq","atmaq","sərmək","sərilmək","enmək","salmaq"}:
                    slot = None
                if slot:
                    ref = f"{volume}:{page}"
                    score = (lower(head) != word, len(tokens), phrase)
                    key = (word, slot)
                    if key not in exact or score < exact[key][0]:
                        exact[key] = (score, phrase.strip() + ".", ref)
                break
    authored = read_rows("examples.tsv")
    (CONTENT / "example-sources.tsv").write_text("# Dictionary entry for the vocabulary used in an editorial learning example.\n" +
        "".join(f"{head}|{refs[head]}\n" for head in sorted({r[4] for r in authored} & refs.keys())))
    (CONTENT / "print-voices.tsv").write_text("# Headword | voice explicitly identified by the dictionary | base | volume:PDF page.\n" +
        "".join("|".join((w, *row)) + "\n" for w, row in sorted(voices.items())))
    (CONTENT / "print-examples.tsv").write_text("# The adjacent noun form occurs in this dictionary example. It need not be obligatory.\n" +
        "".join("|".join((word, slot, phrase, ref)) + "\n" for (word, slot), (_, phrase, ref) in sorted(exact.items())))


def productive(word, meaning, verbs):
    az, en, base = meaning
    stem = word.split()[-1][:-3]
    reading = en.casefold()
    if " " not in word and re.search(r"(?:dırıl|diril|durul|dürül|latdırıl|lətdiril)$", stem):
        if stem[:-2] + word[-3:] in verbs:
            return "passive"
    if re.match(r"^to be (?:\w+(?:ed|en)|put|made|cut|cast|sent|sold|told|taught|given|brought|built|set|read|held|kept|sown|bent|led|drawn|taken|seen|hung)\b", reading):
        if base in verbs and (stem.endswith(("l", "n")) or word.endswith((" edilmək", " olunmaq"))):
            return "passive"
        for suffix in ("ıl", "il", "ul", "ül", "nıl", "nil", "nul", "nül", "n"):
            if stem.endswith(suffix) and stem[:-len(suffix)] + word[-3:] in verbs:
                return "passive"
    if " " not in word:
        for suffix in ("dır", "dir", "dur", "dür", "t"):
            if stem.endswith(suffix) and stem[:-len(suffix)] + word[-3:] in verbs:
                if suffix != "t" or re.search(r"\b(?:make|cause|have|force|let|induce)\b", reading):
                    return "cause"
    if re.search(r"(?:laşdır|ləşdir|landır|ləndir|lat|lət|dır|dir|dur|dür|t)$", stem) and (
        re.match(r"^to (?:make |cause |turn (?:something|someone) into|have .*(?:ed|en)\b)", reading)
        or base in verbs and re.search(r"məcbur|etdirmək|olmasına səbəb", az)):
        return "cause"
    if stem.endswith(("laşdır", "ləşdir")) and " " not in word:
        return "cause"
    if re.search(r"\b(?:become|becomes|grow|turn into)\b", reading) and re.search(r"(laş|ləş|lan|lən|al|əl|ar|ər|il|ıl|ul|ül)$",stem):
        if not re.search(r"\b(?:with|from|on|towards|into contact|involved|familiar|accustomed|acquainted|interested|attached|dependent)\b", reading):
            return "change"
    return None


def marked_example(text):
    """Square brackets in an editorial row delimit the letters taught by this example."""
    spans = []
    def unmark(match):
        start = match.start() - 2 * len(spans)
        spans.append([start, len(match[1])])
        return match[1]
    clean = re.sub(r"\[([a-zəğıöüşç]+)\]", unmark, text)
    if "[" in clean or "]" in clean:
        raise ValueError(f"Malformed case marker: {text}")
    return clean, spans


def build(verbs, homonyms):
    examples = collections.defaultdict(list)
    refs = dict(read_rows("example-sources.tsv"))
    for name in ("examples.tsv", "frequent-examples.tsv", "bivaltyp.tsv", "sourced-examples.tsv"):
        for word, pattern, az, en, ref in read_rows(name):
            if word not in verbs:
                continue
            az, spans = marked_example(az)
            row = [pattern, az, en, refs.get(ref, "") if name == "examples.tsv" else ref]
            if spans:
                row.append(spans)
            if row not in examples[word]:
                examples[word].append(row)
    for word, _, ref, pattern, _, _, marked, en in verb_uses.rows():
        if word not in verbs:
            raise ValueError('Rebuild the dictionary before building case frames: '+word)
        az, spans = marked_example(marked)
        examples[word].append([pattern, az, en, ref, spans])
    for word, pattern, az, ref in read_rows("print-examples.tsv"):
        # Prefer a full bilingual example when the exact pattern is already illustrated.
        if word in verbs and not any(row[0] == pattern for row in examples.get(word, ())):
            examples[word].append([pattern, az, "", ref])
    manual = {word: patterns.split("/") for word, patterns in read_rows("groups.tsv")}
    voices = {word: pattern for word, pattern, _, _ in read_rows("print-voices.tsv")}
    def active_frames(word):
        return [row[0] for row in examples.get(word, ()) if row[2]] + manual.get(word, [])
    def derived_patterns(word):
        if word.endswith(" eləmək"):
            return active_frames(word.rsplit(" ", 1)[0] + " etmək")
        if word.endswith((" edilmək", " olunmaq")):
            base = word.rsplit(" ", 1)[0] + " etmək"
            return list(dict.fromkeys(p for frame in active_frames(base)
                for p in ["+".join(s for s in frame.split("+") if s not in ("acc", "cause", "none"))] if p))
        return []
    groups = collections.defaultdict(list)
    for word, meaning in verbs.items():
        patterns = list(dict.fromkeys(manual.get(word, []) + derived_patterns(word)))
        voice = voices.get(word) or productive(word, meaning, verbs)
        if word.endswith((" edilmək", " olunmaq")):
            base = word.rsplit(" ", 1)[0] + " etmək"
            if base in verbs and any("acc" in f.split("+") for f in active_frames(base)):
                voice = "passive"
            elif active_frames(base):
                voice = None
        if word in {"baxılmaq", "inanılmaq", "qorxulmaq", "fəxr edilmək", "gedilmək", "oturulmaq", "dayanılmaq", "uzanılmaq", "qaçılmaq", "varılmaq"}:
            voice = None
        if voice and voice not in patterns:
            patterns.append(voice)
        shown = {row[0] for row in examples.get(word, ())}
        bilingual = {row[0] for row in examples.get(word, ()) if row[2]}
        patterns = [p for p in patterns if p not in bilingual and not (p == 'cause' and 'acc' in shown)]
        if patterns:
            groups["/".join(patterns)].append(word)
        assert all(set(p.split("+")) <= FRAMES for p in [*shown, *patterns]), word
    examples = dict(sorted((w,rows) for w,rows in examples.items() if rows))
    citations = {key: [title, url] for key, title, url in read_rows("citations.tsv")}
    citations.update({key:[ref['title'],ref['url']] for key,ref in verb_uses.references().items()})
    packed = {"homonyms": sorted(homonyms), "citations": citations, "examples": examples, "groups": {p: "|".join(sorted(ws)) for p,ws in sorted(groups.items())}}
    (DIST / "verb-case-data.js").write_text("globalThis.SozVerbCaseData=" + json.dumps(packed, ensure_ascii=False, separators=(",", ":")) + ";\n")
    known = set(examples).union(w for words in groups.values() for w in words)
    print(f"{len(known):,} of {len(verbs):,} verbs have complement evidence; {len(examples):,} have usage examples.")
    return known


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh-print", type=Path)
    parser.add_argument("--list-unresolved", type=Path)
    args = parser.parse_args()
    verbs, homonyms = inventory()
    if args.refresh_print:
        refresh_print(args.refresh_print, verbs)
    known = build(verbs, homonyms)
    if args.list_unresolved:
        args.list_unresolved.write_text("".join(f"{w}\t{verbs[w][1]}\n" for w in verbs if w not in known))
