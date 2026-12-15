#!/usr/bin/env python3
"""Build dist/bible-greek.json: the Greek New Testament for the books in dist/bible-text.json,
word by word, with each word's literal English, dictionary form, gloss, grammar and a short
lexicon definition. Each Greek word also lists the words of the Berean Standard Bible verse
that most likely translate it. That link is found by matching English glosses, so it is
approximate and the reader says so.

Sources, all from STEPBible-Data (https://github.com/STEPBible/STEPBible-Data), CC BY 4.0,
by Tyndale House Cambridge, credit "STEP Bible" linked to www.STEPBible.org:
  TAGNT  Translators Amalgamated Greek NT (words in NA28; variant-only words are left out)
  TBESG  Translators Brief lexicon of Extended Strongs for Greek (Abbott-Smith definitions)
  TEGMC  Translators Expansion of Greek Morphology Codes

Usage: python3 -I scripts/build_bible_greek.py TAGNT TBESG TEGMC [BIBLE_JSON] [OUT]
"""
import html, json, re, sys
from pathlib import Path

DIST = Path(__file__).resolve().parent.parent / 'dist'
BOOKS = {'Gal': 'gal', 'Eph': 'eph', 'Php': 'php', 'Col': 'col'}
TOKEN = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)*")  # the reader splits BSB text with the same pattern
REF = re.compile(r'^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)(?:\[(\d+)\.(\d+)\])?#(\d+)=(.*)$')
FUNCTION = set('''a an the of to in into on at by for from with without and or nor but if as than so then
 not no is are was were be been being am have has had do does did will would shall should may might can could must
 it its this that these those which who whom whose what there here i me my mine we us our ours you your yours
 he him his she her hers they them their theirs one ones own also even just very all any some such each up out
 over under about through upon unto let o oh being having'''.split())
SKIP = {'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'have', 'has', 'had', 'having'}
CASE = {'of', 'to', 'from', 'for', 'by', 'with'}  # in a longer gloss these come from the Greek case ending
FORMS = {'him': ('him', 'his', 'himself'), 'her': ('her', 'hers', 'herself'), 'them': ('them', 'their', 'themselves'),
         'me': ('me', 'my', 'myself'), 'us': ('us', 'our', 'ourselves'), 'you': ('you', 'your', 'yourselves', 'yourself'),
         'it': ('it', 'its', 'itself'), 'i': ('i', 'me', 'my'), 'we': ('we', 'us', 'our'), 'he': ('he', 'him', 'his'), 'they': ('they', 'them', 'their')}


def stem(word):
    w = word.lower().replace('’', "'")
    if w.endswith("'s"):
        w = w[:-2]
    for suffix in ('ings', 'ing', 'edly', 'ied', 'ies', 'ed', 'es', 's', 'ly', 'y', 'e'):
        if len(w) - len(suffix) >= 3 and w.endswith(suffix):
            return w[:-len(suffix)]
    return w


def same(a, b):
    return a == b or (len(a) >= 5 and len(b) >= 5 and a[:5] == b[:5])


def words_of(text):
    text = re.sub(r'<[^>]*>', ' ', text)  # <the> marks a word left untranslated
    return [w.lower() for w in TOKEN.findall(text)]


def clean_definition(raw):
    text = re.sub(r'<ref[^>]*>.*?</ref>', '', raw, flags=re.S)
    text = re.sub(r'<br\s*/?>', ' ', text, flags=re.I)
    text = html.unescape(re.sub(r'<[^>]+>', '', text))
    for _ in range(3):
        text = re.sub(r'\[[^\[\]]*\]', '', text)
        text = re.sub(r'\([^()]*\)', '', text)
    text = text.replace('__', ' ').replace('*', '')
    text = re.sub(r'\s+([,.;:])', r'\1', re.sub(r'\s+', ' ', text)).strip(' ,;:')
    text = re.sub(r'(?:[,;:]\s*)+(?=[,;.])', '', text)
    if len(text) > 280:
        text = text[:280].rsplit(' ', 1)[0].rstrip(',;:') + '…'
    return text


def read_lexicon(path, prefix='G'):
    lemmas = {}
    for line in Path(path).read_text(encoding='utf-8').split('\n'):
        cells = line.split('\t')
        if len(cells) < 8 or not re.match(prefix + r'\d{4}', cells[0]):
            continue
        key = cells[1].split(' ')[0] or cells[0]
        entry = [cells[3].strip(), cells[4].strip(), cells[6].strip(), clean_definition(cells[7])]
        lemmas.setdefault(key, entry)
        lemmas.setdefault(cells[0], entry)
    return lemmas


def read_grammar(path):
    lines = Path(path).read_text(encoding='utf-8').split('\n')
    grammar = {}
    for i, line in enumerate(lines):
        cells = line.split('\t')
        if len(cells) >= 2 and cells[0] and '=' in cells[1] and i + 1 < len(lines):
            brief = lines[i + 1].split('\t')
            if len(brief) >= 2 and not brief[0] and brief[1].strip():
                grammar.setdefault(cells[0].strip(), brief[1].strip().strip('"').strip())
    return grammar


def read_greek(path):
    """{(book, chapter, verse): [word, ...]} in English verse numbering."""
    verses = {}
    for line in Path(path).read_text(encoding='utf-8').split('\n'):
        cells = line.split('\t')
        m = REF.match(cells[0])
        if not m or m.group(1) not in BOOKS or 'N' not in m.group(7) or len(cells) < 10:
            continue
        chapter, verse = (int(m.group(4)), int(m.group(5))) if m.group(4) else (int(m.group(2)), int(m.group(3)))
        surface, _, translit = cells[1].partition(' (')
        strong, _, code = cells[3].partition('=')
        lemma_text, _, lemma_gloss = cells[4].partition('=')
        meaning = re.split(r'[»|@]', cells[9])[0].strip() if len(cells) > 9 else ''
        english = re.sub(r'^\[\d+\]\s*', '', cells[2]).strip()
        verses.setdefault((BOOKS[m.group(1)], chapter, verse), []).append({
            'greek': surface.replace('¶', '').strip(), 'translit': translit.rstrip(')').strip(),
            'english': english, 'strong': strong.strip(), 'code': code.strip(),
            'lemma': lemma_text.strip(), 'lemmaGloss': lemma_gloss.strip(), 'meaning': meaning,
        })
    return verses


def align(words, text, lemmas):
    """For each Greek word, the indexes of the BSB words that most likely translate it."""
    tokens = TOKEN.findall(text)
    stems = [stem(t) for t in tokens]
    lower = [t.lower() for t in tokens]
    claimed, links = set(), [[] for _ in words]
    n, m = max(1, len(words)), max(1, len(tokens))

    def nearest(options, i):
        expect = (i + .5) / n * m
        free = [k for k in options if k not in claimed] or options
        return min(free, key=lambda k: abs(k + .5 - expect))

    for i, word in enumerate(words):  # content words first: they are rarely ambiguous
        lex = lemmas.get(word['strong']) or lemmas.get(word['strong'][:5]) or ['', '', '', '']
        literal = [w for w in words_of(re.sub(r'\[[^\]]*\]', ' ', word['english'])) if w not in FUNCTION]
        extra = [w for w in words_of(word['lemmaGloss'] + ' ' + word['meaning'] + ' ' + lex[2]) if w not in FUNCTION]
        for group in (literal, extra):
            for target in dict.fromkeys(stem(w) for w in group):
                options = [k for k, s in enumerate(stems) if same(s, target)]
                if options:
                    k = nearest(options, i)
                    if k not in links[i]:
                        links[i].append(k)
                        claimed.add(k)
            if links[i]:
                break
    for i, word in enumerate(words):  # then small words, only near where they would fall
        if links[i]:
            continue
        literal = [w for w in words_of(re.sub(r'\[[^\]]*\]', ' ', word['english'])) if w not in SKIP]
        if len(literal) > 1:
            literal = [w for w in literal if w not in CASE] or literal
        for target in literal:
            expect = (i + .5) / n * m
            forms = FORMS.get(target, (target,))
            options = [k for k, t in enumerate(lower) if t in forms and k not in claimed and abs(k - expect) <= max(3, m * .25)]
            if options:
                k = nearest(options, i)
                links[i].append(k)
                claimed.add(k)
    return [sorted(x) for x in links]


def main():
    tagnt, tbesg, tegmc = sys.argv[1:4]
    bible = Path(sys.argv[4]) if len(sys.argv) > 4 else DIST / 'bible-text.json'
    out = Path(sys.argv[5]) if len(sys.argv) > 5 else DIST / 'bible-greek.json'
    text = json.loads(bible.read_text(encoding='utf-8'))
    lemmas_all, grammar_all, greek = read_lexicon(tbesg), read_grammar(tegmc), read_greek(tagnt)
    lemmas, grammar, books = {}, {}, {}
    total = linked = 0
    for book in text['books']:
        if book['id'] not in BOOKS.values():  # Genesis has Hebrew, built by build_bible_hebrew.py
            continue
        chapters = []
        for c, chapter in enumerate(book['chapters'], 1):
            rows = []
            for _, start, end, english in chapter['en']:
                words = [w for v in range(start, end + 1) for w in greek.get((book['id'], c, v), [])]
                if not words:
                    raise SystemExit(f"{book['id']} {c}:{start}: no Greek words")
                links = align(words, english, lemmas_all)
                row = []
                for word, link in zip(words, links):
                    key = word['strong'] if word['strong'] in lemmas_all else word['strong'][:5]
                    lex = lemmas_all.get(key)
                    if lex:
                        lemmas[key] = lex
                    if word['code'] in grammar_all:
                        grammar[word['code']] = grammar_all[word['code']]
                    row.append([word['greek'], word['translit'], word['english'], key if lex else '', word['code'],
                                word['meaning'] if word['meaning'].lower() != (lex or ['', '', ''])[2].lower() else '', link])
                    total += 1
                    linked += bool(link)
                rows.append(row)
            chapters.append(rows)
        books[book['id']] = chapters
    data = {
        'source': {'label': 'GRK', 'title': 'Yunan dilində Əhdi-Cədid (NA28)',
                   'credit': 'Greek text, word glosses and grammar: STEP Bible (www.STEPBible.org), Translators Amalgamated Greek NT (TAGNT), with definitions from Abbott-Smith via the STEP Bible brief lexicon (TBESG). Data by Tyndale House Cambridge, CC BY 4.0. Links to Berean Standard Bible words are worked out by Sözlər and are approximate.',
                   'source': 'https://www.STEPBible.org', 'license': 'https://creativecommons.org/licenses/by/4.0/', 'licenseName': 'CC BY 4.0'},
        'lemmas': dict(sorted(lemmas.items())), 'grammar': dict(sorted(grammar.items())), 'books': books,
    }
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{out}: {total} Greek words, {linked} linked to BSB words, {len(lemmas)} lemmas, {len(grammar)} grammar codes')


if __name__ == '__main__':
    main()
