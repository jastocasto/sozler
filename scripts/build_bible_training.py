#!/usr/bin/env python3
"""Write .cache/bible-train.json: extra verse pairs that only teach scripts/build_bible_links.cjs
which Azerbaijani words translate which Greek and Hebrew words. Nothing from this file is shipped:
it pairs the 2008 IBT text of Acts to Revelation and Genesis to Deuteronomy with the Strong keys
of the Greek (TAGNT) and Hebrew (TAHOT) words of the same verse. The books and chapters shown in
the app are left out, since the links builder already reads them from dist/.

Usage: python3 -I scripts/build_bible_training.py VREF AZB TAGNT TBESG TAHOT TBESH [OUT]
"""
import importlib.util, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, HERE / f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


greek, hebrew = load('build_bible_greek'), load('build_bible_hebrew')
SHOWN = {('GAL', None), ('EPH', None), ('PHP', None), ('COL', None), ('GEN', 1), ('GEN', 2), ('GEN', 3)}
NT = '1Co 1Jn 1Pe 1Th 1Ti 2Co 2Jn 2Pe 2Th 2Ti 3Jn Act Heb Jas Jud Phm Rev Rom Tit Gal Eph Php Col'.split()
OT = 'Gen Exo Lev Num Deu'.split()


def shown(book, chapter):
    return (book, None) in SHOWN or (book, chapter) in SHOWN


def main():
    vref, azb, tagnt, tbesg, tahot, tbesh = sys.argv[1:7]
    out = Path(sys.argv[7]) if len(sys.argv) > 7 else HERE.parent / '.cache' / 'bible-train.json'
    refs = Path(vref).read_text(encoding='utf-8').split('\n')
    lines = Path(azb).read_text(encoding='utf-8').split('\n')
    az = {r: t for r, t in zip(refs, lines) if t.strip() and t.strip() != '<range>'}
    greek.BOOKS = {b: b.upper() for b in NT}
    gk_lex, he_lex = greek.read_lexicon(tbesg), greek.read_lexicon(tbesh, 'H')
    for k in list(he_lex):
        he_lex.setdefault(k[:5] + k[5:].upper(), None)
    words = {}
    for (book, c, v), ws in greek.read_greek(tagnt).items():
        words[(book, c, v)] = [w['strong'] if w['strong'] in gk_lex else w['strong'][:5] for w in ws if not w['code'].startswith('T-')]
    for (book, c, v), ws in hebrew.read_hebrew(tahot, {b: b.upper() for b in OT}).items():
        words[(book, c, v)] = [w['strong'] if w['strong'] in he_lex else w['strong'][:5] for w in ws if w['strong'] != 'H0853']
    units = []
    for (book, c, v), keys in sorted(words.items()):
        text = az.get(f'{book} {c}:{v}')
        if text and keys and not shown(book, c):
            units.append([text, keys])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(units, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{out}: {len(units)} verses')


if __name__ == '__main__':
    main()
