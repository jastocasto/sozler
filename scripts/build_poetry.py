"""Compile verse annotations, preserving other dictionary senses for shared words."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'


def poetry_payload():
    poems = json.loads((DIST / 'reader-poetry.js').read_text().split('window.SozPoems = ', 1)[1].strip().removesuffix(';'))
    poems = {p['id']: p for p in poems}
    layer = {'entries': [], 'revisions': [], 'edges': []}
    glosses = {}
    for line in (ROOT / 'scripts/content/poetry/terms.tsv').read_text().splitlines():
        if not line or line.startswith('#'):
            continue
        status, word, forms, pos, az, en, anchor, relation, work = line.split('|')
        poem = poems['poem-' + work]
        source = {'title': poem['author'] + ' · ' + poem['title'], 'url': poem['source']}
        if status == 'new':
            layer['entries'].append(dict(word=word, pos=pos, az=az, en=en, senses=[], sources=[source], register='poetic'))
        elif status != 'shared':
            raise ValueError(status)
        proof = dict(scope='reviewed', language='az', head=word, senseAz=az, senseEn=en, refs=[source])
        layer['edges'].append([word, anchor, relation, 'Klassik şeirdə işlənən məna', None, [proof]])
        glosses[word] = dict(az=az, en=en, forms=forms.split(',') if forms else [], poem=poem['id'])
    (DIST / 'poetry-glosses.js').write_text('window.SozPoetryGlosses=' + json.dumps(glosses, ensure_ascii=False, indent=1) + ';\n')
    return layer


if __name__ == '__main__':
    file = DIST / 'verification.js'
    data = json.loads(file.read_text().split('=', 1)[1].strip().removesuffix(';'))
    data['poetry'] = poetry_payload()
    file.write_text('window.WORD_WEB_VERIFICATION=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
