#!/usr/bin/env python3
"""Build dist/bible-hebrew.json: the Hebrew text of the Old Testament chapters in
dist/bible-text.json (Genesis 1 to 3), word by word, in the same shape as dist/bible-greek.json:
each word's Hebrew, transliteration, literal English, dictionary form, grammar and a short
lexicon definition, and the Berean Standard Bible words that most likely translate it. That
link is found by matching English glosses (as for the Greek), so it is approximate.

Sources, all from STEPBible-Data (https://github.com/STEPBible/STEPBible-Data), CC BY 4.0,
by Tyndale House Cambridge, credit "STEP Bible" linked to www.STEPBible.org:
  TAHOT  Translators Amalgamated Hebrew OT (Leningrad text via the Westminster Leningrad Codex,
         ETCBC grammar). Cantillation marks are left out; letters and vowel points are kept.
  TBESH  Translators Brief lexicon of Extended Strongs for Hebrew (BDB definitions)
  TEHMC  Translators Expansion of Hebrew Morphology Codes

Usage: python3 -I scripts/build_bible_hebrew.py TAHOT TBESH TEHMC [BIBLE_JSON] [OUT]
"""
import importlib.util, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DIST = HERE.parent / 'dist'
spec = importlib.util.spec_from_file_location('build_bible_greek', HERE / 'build_bible_greek.py')
greek = importlib.util.module_from_spec(spec)
spec.loader.exec_module(greek)

BOOKS = {'Gen': 'gen'}
REF = re.compile(r'^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)(?:\(\d+\.\d+\))?#(\d+)=(\S*)$')
CANTILLATION = re.compile('[֑-ֽ֯׀׃׆]')  # accents, meteg, paseq, sof pasuq, nun hafukha


def hebrew_surface(text):
    """The word as it is read: letters and vowel points, maqqef kept, separators and accents gone."""
    text = CANTILLATION.sub('', text.replace('/', '').replace('\\', '')).strip()
    return re.sub(r'\s+[פס]$', '', text)  # the open and closed paragraph marks (pe, samekh) are not words


def plain_translit(text):
    return text.replace('/', '').replace('\\', '').replace('.', '').strip()


def root_part(expanded):
    """{H0776G=אֶ֫רֶץ=: country;_planet»land:2_country;_planet} -> (key, gloss in this place)."""
    m = re.search(r'\{([^}]*)\}', expanded)
    if not m:
        return '', ''
    parts = m.group(1).split('=')
    gloss = parts[2] if len(parts) > 2 else ''
    gloss = re.split(r'[»@]', gloss)[0].lstrip(': ').replace('_', ' ').strip()
    return parts[0], gloss


def read_hebrew(path, books=BOOKS):
    """{(book, chapter, verse): [word, ...]} in English verse numbering."""
    verses = {}
    for line in Path(path).read_text(encoding='utf-8').split('\n'):
        cells = line.split('\t')
        m = REF.match(cells[0])
        if not m or m.group(1) not in books or len(cells) < 6:
            continue
        source = m.group(5)
        if source.startswith('K') or not re.match(r'^[LQRX]', source):  # the Qere is read; a Ketiv is only a variant
            continue
        root = re.search(r'\{([^}]*)\}', cells[4])
        expanded = cells[11] if len(cells) > 11 else ''
        key, meaning = root_part(expanded)
        verses.setdefault((books[m.group(1)], int(m.group(2)), int(m.group(3))), []).append({
            'greek': hebrew_surface(cells[1]), 'translit': plain_translit(cells[2]).lower(),
            'english': re.sub(r'\s*/\s*', ' ', cells[3]).strip(),
            'strong': (root.group(1) if root else cells[4].split('/')[0]).strip(),
            'code': cells[5].strip(), 'lemmaGloss': '', 'meaning': meaning, 'key': key,
        })
    return verses


def grammar_text(code, grammar):
    """HC/Ncfsa -> each part's brief description, joined with ' + ' (as the Greek codes are)."""
    parts = code.split('/')
    keys = [parts[0]] + ['H' + p for p in parts[1:]] if parts and parts[0].startswith('H') else parts
    return [k for k in keys if k in grammar]


def main():
    tahot, tbesh, tehmc = sys.argv[1:4]
    bible = Path(sys.argv[4]) if len(sys.argv) > 4 else DIST / 'bible-text.json'
    out = Path(sys.argv[5]) if len(sys.argv) > 5 else DIST / 'bible-hebrew.json'
    text = json.loads(bible.read_text(encoding='utf-8'))
    lemmas_all, grammar_all, hebrew = greek.read_lexicon(tbesh, 'H'), greek.read_grammar(tehmc), read_hebrew(tahot)
    for k, v in list(lemmas_all.items()):  # the lexicon writes some keys in lower case (H1254a)
        lemmas_all.setdefault(k[:5] + k[5:].upper(), v)
    lemmas, grammar, books = {}, {}, {}
    total = linked = 0
    for book in text['books']:
        if book['id'] not in BOOKS.values():
            continue
        chapters = []
        for c, chapter in enumerate(book['chapters'], 1):
            rows = []
            for _, start, end, english in chapter['en']:
                words = [w for v in range(start, end + 1) for w in hebrew.get((book['id'], c, v), [])]
                if not words:
                    raise SystemExit(f"{book['id']} {c}:{start}: no Hebrew words")
                links = greek.align(words, english, lemmas_all)
                row = []
                for word, link in zip(words, links):
                    key = word['strong'] if word['strong'] in lemmas_all else word['strong'][:5]
                    lex = lemmas_all.get(key)
                    if lex:
                        lemmas[key] = lex
                    codes = grammar_text(word['code'], grammar_all)
                    for k in codes:
                        grammar[k] = grammar_all[k]
                    row.append([word['greek'], word['translit'], word['english'], key if lex else '', ' + '.join(codes) or word['code'],
                                word['meaning'] if word['meaning'].lower() != (lex or ['', '', ''])[2].lower() else '', link])
                    total += 1
                    linked += bool(link)
                rows.append(row)
            chapters.append(rows)
        books[book['id']] = chapters
    data = {
        'source': {'label': 'HEB', 'title': 'İvrit dilində Əhdi-Ətiq (Leninqrad mətni)',
                   'credit': 'Hebrew text, word glosses and grammar: STEP Bible (www.STEPBible.org), Translators Amalgamated Hebrew OT (TAHOT, Leningrad text via the Westminster Leningrad Codex, ETCBC grammar), with definitions from BDB via the STEP Bible brief lexicon (TBESH). Data by Tyndale House Cambridge, CC BY 4.0. Changes by Sözlər: cantillation and paragraph marks are left out, and links to Berean Standard Bible words are worked out by Sözlər and are approximate.',
                   'source': 'https://www.STEPBible.org', 'license': 'https://creativecommons.org/licenses/by/4.0/', 'licenseName': 'CC BY 4.0',
                   'dir': 'rtl'},
        'lemmas': dict(sorted(lemmas.items())), 'grammar': dict(sorted(grammar.items())), 'books': books,
    }
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{out}: {total} Hebrew words, {linked} linked to BSB words, {len(lemmas)} lemmas, {len(grammar)} grammar codes')


if __name__ == '__main__':
    main()
