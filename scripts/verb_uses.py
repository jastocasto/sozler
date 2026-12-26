"""Build dictionary, relationship and case records from the same editorial rows."""
import json
from pathlib import Path

DIRECTORY = Path(__file__).parent / 'content/verification'

def rows(directory=DIRECTORY, name='verb-uses'):
    for line in (directory / (name+'.tsv')).read_text().splitlines():
        if line and not line.startswith('#'):
            yield line.split('|')

def references(directory=DIRECTORY):
    sources = json.loads((directory/'ranked-sources.json').read_text())
    extraction = json.loads((directory/'print-source-summary.json').read_text())
    refs = {}
    for _, _, code, *_ in rows(directory):
        key, location = code.split(':')
        if key.startswith('az'):
            title = f'İzahlı lüğət · {key[2:]}, s. {location}'
            url = extraction['research_extraction']
        else:
            source = sources[key]
            title = source['title']
            url = source['url'] + '#L' + location.replace('-', '-L')
        refs[code] = {'title':title, 'url':url}
    return refs

def extend(layer, directory):
    refs = references(directory)
    records = {}
    def link(word, kind, other, az, en):
        layer['connections'].append(dict(a=word,b=other,type=kind,sense_az=az,
                                         sense_en=en,sources=records[word]['sources']))
    for word, component, ref, _, az, en, marked, translation in rows(directory):
        pair = dict(az=az, en=en, example=[marked.replace('[','').replace(']',''), translation])
        if component.startswith('@'):
            records[word]['senses'].append(dict(pair,id=component[1:],refs=[refs[ref]]))
            continue
        if word in records:
            raise ValueError('Duplicate headword '+word)
        entry = dict(pair,word=word,pos='verb',senses=[],sources=[refs[ref]])
        records[word] = entry
        if component == '-':
            layer['revisions'].append(entry)
            continue
        layer['entries'].append(entry)
        # Explicit base nouns avoid guessing at e.g. işə, sözünü or şəklini.
        for base in (component,word.rsplit(' ',1)[1]):
            link(word,'root',base, f'«{word}» ifadəsində «{base}» sözü işlənir.',
                 f'The expression {word} uses {base}.')
    for row in rows(directory,'verb-links'):
        link(*row)
