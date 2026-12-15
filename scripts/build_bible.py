#!/usr/bin/env python3
"""Build dist/bible-text.json: Genesis 1 to 3 and Galatians to Colossians, Azerbaijani and English side by side.

Sources (eBible.org corpus, one verse per line aligned to metadata/vref.txt):
  Azerbaijani: azb-azb.txt, Azərbaycan dilində Müqəddəs Kitab, Copyright (c) 2008 Müqəddəs Kitab Sirkəti,
               CC BY-NC-ND 4.0. Words and punctuation are copied unchanged.
  English:     eng-engbsb.txt, Berean Standard Bible, public domain.

Usage: python3 -I scripts/build_bible.py VREF AZB ENG [OUT]
A line holding only <range> means the previous verse's text also covers this verse.
"""
import json, sys
from pathlib import Path

# (code, id, Azerbaijani name, short, English name, short, chapters kept or None for all)
BOOKS = [
    ('GEN', 'gen', 'Yaradılış', 'Yar', 'Genesis', 'Gen', 3),
    ('GAL', 'gal', 'Qalatiyalılara', 'Qal', 'Galatians', 'Gal', None),
    ('EPH', 'eph', 'Efeslilərə', 'Ef', 'Ephesians', 'Eph', None),
    ('PHP', 'php', 'Filipililərə', 'Fil', 'Philippians', 'Phil', None),
    ('COL', 'col', 'Kolosselilərə', 'Kol', 'Colossians', 'Col', None),
]


def read(path):
    return Path(path).read_text(encoding='utf-8').split('\n')


def column(refs, lines, code):
    """Return {chapter: [[label, from, to, text], ...]} for one book."""
    chapters = {}
    for ref, text in zip(refs, lines):
        book, _, loc = ref.partition(' ')
        if book != code:
            continue
        chapter, verse = (int(x) for x in loc.split(':'))
        rows = chapters.setdefault(chapter, [])
        text = text.strip()
        if text == '<range>':
            if not rows:
                raise SystemExit(f'{ref}: range with no verse before it')
            rows[-1][2] = verse
            continue
        if not text:
            continue
        rows.append([None, verse, verse, text])
    for rows in chapters.values():
        for row in rows:
            row[0] = str(row[1]) if row[1] == row[2] else f'{row[1]}–{row[2]}'
    return chapters


def main():
    vref, azb, eng = sys.argv[1:4]
    out = Path(sys.argv[4]) if len(sys.argv) > 4 else Path(__file__).resolve().parent.parent / 'dist/bible-text.json'
    refs, az_lines, en_lines = read(vref), read(azb), read(eng)
    if not (len(refs) == len(az_lines) == len(en_lines)):
        raise SystemExit('source files are not aligned')
    books = []
    for code, slug, az_name, az_short, en_name, en_short, keep in BOOKS:
        az, en = column(refs, az_lines, code), column(refs, en_lines, code)
        if keep:
            az, en = ({c: v for c, v in col.items() if c <= keep} for col in (az, en))
        if sorted(az) != sorted(en):
            raise SystemExit(f'{code}: chapter lists differ')
        books.append({
            'id': slug, 'az': az_name, 'azShort': az_short, 'en': en_name, 'enShort': en_short,
            'chapters': [{'az': [r for r in az[c]], 'en': [r for r in en[c]]} for c in sorted(az)],
        })
    data = {
        'sources': {
            'az': {'label': 'AZE', 'title': 'Azərbaycan dilində Müqəddəs Kitab',
                   'credit': 'Azərbaycan dilində Müqəddəs Kitab. Copyright © 2008 Müqəddəs Kitab Sirkəti. Tərcümə: Institute for Bible Translation; Azərbaycan Müqəddəs Kitab Cəmiyyəti. CC BY-NC-ND 4.0 lisenziyası ilə, mətn dəyişdirilmədən verilir. Mənbə: eBible.org.',
                   'license': 'https://creativecommons.org/licenses/by-nc-nd/4.0/', 'source': 'https://ebible.org/details.php?id=azb'},
            'en': {'label': 'BSB', 'title': 'Berean Standard Bible',
                   'credit': 'The Holy Bible, Berean Standard Bible (BSB). Public domain. Source: eBible.org.',
                   'source': 'https://berean.bible/'},
        },
        'books': books,
    }
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    verses = sum(len(ch['en']) for b in books for ch in b['chapters'])
    print(f'{out}: {len(books)} books, {sum(len(b["chapters"]) for b in books)} chapters, {verses} English verses')


if __name__ == '__main__':
    main()
