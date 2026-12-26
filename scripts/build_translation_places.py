"""Compile single-stem place names from Unicode CLDR. No requests at runtime."""
from pathlib import Path
import json
import re
import sys

# Pass a directory containing the four files described below. CLDR 47.0.0,
# https://github.com/unicode-org/cldr-json/tree/47.0.0/cldr-json
root = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'dist' / 'translator' / 'world-places.js'


def read(which, lang):
    return json.loads((root / f'{which}-{lang}.json').read_text())['main'][lang]


def cities(tree, prefix=''):
    for key, value in tree.items():
        if not isinstance(value, dict):
            continue
        if value.get('_type') == 'zone':
            yield prefix + key, value.get('exemplarCity')
        else:
            yield from cities(value, prefix + key + '/')


def single(stem):
    return re.fullmatch('[A-ZƏĞÜÖİŞÇ][a-zəğıüşöç]{2,}', stem) and re.search('[aəeıioöuü]', stem)


# cldr-localenames-full/main/{lang}/territories.json
az, en = (read('territories', lang)['localeDisplayNames']['territories'] for lang in ('az', 'en'))
places = {}
for key, word in az.items():
    target = en.get(key)
    # A compound ending in a possessive needs a different case paradigm.
    if len(key) != 2 or not single(word) or not target or '(' in target or key in {'ZZ', 'EU', 'UN', 'QO', 'XA', 'XB'}:
        continue
    if key in {'NL', 'PH', 'GM', 'MV', 'SC'}:
        target = 'the ' + target
    places[word] = target

# cldr-dates-full/main/{lang}/timeZoneNames.json. Use only explicit
# Azerbaijani exemplar city names. A timezone identifier alone is not evidence.
az, en = (dict(cities(read('cities', lang)['dates']['timeZoneNames']['zone'])) for lang in ('az', 'en'))
for path, word in az.items():
    if not word or not single(word) or not path.startswith(('Europe/', 'Asia/', 'Africa/', 'America/', 'Australia/', 'Pacific/')):
        continue
    target = en.get(path) or path.split('/')[-1].replace('_', ' ')
    if not re.fullmatch(r"[A-Z][\w'-]*(?: [\w'-]+)*", target) or '(' in target or target in places.values():
        continue
    places.setdefault(word, target)
rows = sorted(places.items())
out.write_text('// Unicode CLDR 47.0.0 · Unicode-3.0 · see UNICODE-LICENSE.txt\n'
               '// Generated with scripts/build_translation_places.py\n'
               'export const worldPlaces=' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(rows), 'CLDR place pairs')
