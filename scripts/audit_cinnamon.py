"""Compare the pinned Azerbaijani Cinnamon catalogue to real dictionary headwords.

Download the .po separately. Report untranslated messages and noisy surface
matches independently. This tool never writes to the dictionary.
"""
import argparse
import ast
from collections import Counter
from hashlib import sha1
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
BLOB = '69020839a9a0e4dd2f52830b5591ef724ad403ec'
TOKEN = re.compile(r'[a-zəıöüşğç]+(?:-[a-zəıöüşğç]+)*')
MARKUP = re.compile(r'<[^>]*>|%([\w]+\$)?[-+.0-9]*[a-zA-Z%]|\{[^{}]*\}')
def normalize(s):
    return unicodedata.normalize('NFC', s).translate(str.maketrans('İI','iı')).lower()

def messages(content):
    # This export separates messages by blank lines, and may have plural forms.
    fields = {}
    lines = content.splitlines() + ['']
    for i,line in enumerate(lines,1):
        if not line:
            if fields.get('msgid'):
                values = [s for k,s in fields.items() if k.startswith('msgstr') and s]
                yield number,fields['msgid'],values
            fields = {}
        elif line.startswith('msg'):
            key,quoted = line.split(' ',1)
            if key == 'msgid':
                number = i
            fields[key] = ast.literal_eval(quoted)
        elif line.startswith('"'):
            fields[key] += ast.literal_eval(line)
        elif not line.startswith('#'):
            raise ValueError(f'Unrecognized catalogue line {i}')

def audit(data,words,out=None):
    blob = sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
    if blob != BLOB:
        raise ValueError('Expected the reviewed Cinnamon .po file at revision 6b57115475')
    forms, phrases = Counter(),Counter()
    total = translated = 0
    for line,source,values in messages(data.decode('utf8')):
        total += 1
        translated += bool(values)
        for value in values:
            text = normalize(MARKUP.sub(' ',value).replace('_','')).strip(' …:!.?')
            if out:
                print(line, source.replace('\n',' '), value.replace('\n',' '), sep='\t', file=out)
            forms.update(TOKEN.findall(text))
            if 2 <= len(text.split()) <= 5 and ' '.join(TOKEN.findall(text)) == text:
                phrases[text] += 1
    print('Messages',total,'with a translation',translated,'empty',total-translated)
    print('Distinct forms',len(forms),'without an exact headword',len(forms.keys()-words))
    print('Distinct short labels',len(phrases),'without an exact headword',len(phrases.keys()-words))
    print('Counts include inflections, brand names and imperfect translations. Review manually.')
    return forms,phrases

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('po',type=Path)
    p.add_argument('--review-tsv',type=argparse.FileType('w',encoding='utf-8'))
    args = p.parse_args()
    words = set(map(normalize,json.loads((ROOT/'dist/soz-core.json').read_text())['nodes']['cols']['w']['values']))
    audit(args.po.read_bytes(),words,args.review_tsv)
