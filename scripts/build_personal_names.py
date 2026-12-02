"""Rebuild the attested name spellings from the 2011 dictionary transcription."""
import json
from pathlib import Path
from urllib.request import urlopen

REVISION = '29abcf0865a99283500d87b5b7d7a607858a61de'
BASE = f'https://raw.githubusercontent.com/aznlp/names/{REVISION}/'
names = {}
for filename in ('female.txt', 'male.txt'):
    with urlopen(BASE + filename, timeout=30) as response:
        rows = response.read().decode('utf-8-sig').splitlines()
    if not rows or any(not name.strip().isalpha() for name in rows):
        raise ValueError(f'Unexpected name data in {filename}')
    names[filename.split('.')[0]] = ' '.join(rows)
target = Path(__file__).resolve().parents[1] / 'dist/name-spellings.js'
target.write_text('// Paşayev & Bəşirova (2011), via aznlp/names at '+REVISION+'\nwindow.SozNameSpellings='+json.dumps(names,ensure_ascii=False)+';\n')
