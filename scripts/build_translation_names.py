"""Derive conventional AZ/EN name spellings from interlanguage links only.
Usage: python3 scripts/build_translation_names.py PATH_TO_DUMPS
The source directory contains the azwiki page, langlinks, geo_tags,
linktarget and categorylinks SQL dumps (.sql.gz) from the same release.
No article text, user data, benchmark files or translation outputs are inputs.
"""
import collections
import gzip
import hashlib
import re
import sys
from pathlib import Path

source = Path(sys.argv[1])
digests = {
    'geo_tags': '019d4ef5faa67f38766f314044620da8a29f8e7dd1eebbd892082d91d8ee5b3c',
    'categorylinks': '7d6c988012059b3f81dbc296ba036b53792bd4e8b9ecdc2836d5119ef20946d6',
    'linktarget': 'ae957df5369119a2b90ad373c979a8dd351bb5057c258323ab4ee025cbb112ac',
    'page': '59abf31f5298f2918537eac7f4aca663cf6f071cfe59b292e3a45cbecba2094a',
    'langlinks': '5ffe8035cd2c17f6cd54571f877e99792a2846fdabfa52cf7d8a301783a7cea9',
}


def rows(name, pattern):
    file = source / (name + '.sql.gz')
    if hashlib.sha256(file.read_bytes()).hexdigest() != digests[name]:
        raise ValueError('Unexpected azwiki dump: ' + name)
    match = re.compile(pattern).match
    with gzip.open(file, 'rb') as stream:
        for line in stream:
            hit = match(line)
            if hit:
                yield int(hit[1]), hit[2].decode('utf-8').replace('_', ' ')


pages = dict(rows('page', rb"\((\d+),0,'([^'\\]+)',0,"))
linked = collections.Counter()
pairs = {}
for key, lang in rows('langlinks', rb"\((\d+),'([a-z-]+)',"):
    if key in pages:
        linked[key] += 1
for key, title in rows('langlinks', rb"\((\d+),'en','([^'\\]+)'\)"):
    if key in pages:
        pairs[key] = (pages[key], title)

# Main Earth coordinates qualify a place. Require a biographical category
# to count a word in a multiword title as evidence for a personal name.
geo = {key for key,_ in rows('geo_tags', rb"\(\d+,(\d+),'(earth)',1,")}
biography = {key for key,label in rows('linktarget',rb"\((\d+),14,'([^'\\]+)'\)")
             if label.endswith((' doğulanlar',' vəfat edənlər'))}
people = {key for key,cat in rows('categorylinks',rb"\((\d+),.*,'page',\d+,(\d+)\)")
          if int(cat) in biography}


# Titles are evidence only for capitalized words shared across multiple
# entries or well-attested single names. Reject competing alignments.
letters = str.maketrans('əıöüğşçcxq', 'eiougsckhg')
def fold(word):
    word = word.lower().replace('i\u0307','i').translate(letters)
    for a,b in [('sch','s'),('shch','s'),('qu','kv'),('ge','ce'),('ca','ka'),('co','ko'),('cu','ku'),('cl','kl'),('ch','c'),('sh','s'),('ph','f'),('kh','h'),('th','t'),('ou','u'),('oo','u'),('ck','k'),('ee','i'),('w','v'),('j','c'),('y','i')]:
        word = word.replace(a,b)
    return re.sub(r'(.)\1+',r'\1',word)


def close(a,b):
    # Do not learn translated titles, professions or nationalities.
    a,b = fold(a),fold(b)
    if not a or not b or a[0] != b[0] or abs(len(a)-len(b))>3:
        return False
    previous = list(range(len(a)+1))
    for j,y in enumerate(b,1):
        row = [j]
        for i,x in enumerate(a,1):
            row.append(min(row[-1]+1,previous[i]+1,previous[i-1]+(x!=y)))
        previous = row
    return previous[-1] <= max(1,max(len(a),len(b))//3)


support = collections.Counter()
popularity = {}
direct = set()
for key,(az,en) in pairs.items():
    if key not in people and key not in geo:
        continue
    x,y = az.split(),en.split()
    if len(x)!=len(y) or not (key in geo and len(x)==1 or key in people and 2<=len(x)<=3):
        continue
    if not all(w.istitle() and w.isalpha() for w in x+y):
        continue
    for a,b in zip(x,y):
        if not (re.fullmatch('[A-ZƏÇĞİÖŞÜ][a-zəçğıöşü]{3,21}',a) and re.fullmatch('[A-Z][a-z]{3,21}',b)):
            continue
        support[a,b] += 1
        popularity[a,b] = max(popularity.get((a,b),0), linked[key])
        if len(x)==1:
            direct.add((a,b))

votes = collections.Counter()
for (a,b),n in support.items():
    votes['az',a] += n
    votes['en',b] += n
blocked = set("""
Able Adams Alpha Amber April Army Artist August Autumn Baker Banks Base Black Block Blue
Book Brown Bush Canada Capital Card Catholic Center Centre Century Chase Church City Club
College Company Corner Count Court Crown Daily Dance Department Doctor East English First
Forest Fort Fox Free French General Gold Good Grace Grant Great Green Hall Harbour Hill Home
House Island Jack Just King Lake Land Left Little Long Lord Love March Market Mayor Middle
Moon Morning Mountain National News North Open Orange Park President Prince Queen River
Royal Saint School Sea Silver Smith South Spring State Station Stone Street Summer Sunday
Taylor Team Tower Union United University West White Winter Wood World Young
""".split())
accepted = []
for (a,b),n in support.items():
    if a==b or n*5 < max(votes['az',a],votes['en',b])*4:
        continue
    popular = popularity[a,b]
    if n<2 and popular < (15 if (a,b) in direct else 34):
        continue
    if not close(a,b) or b.endswith(('ian','ese')):
        continue
    accepted.append((a,b,'context' if b in blocked else 'place' if (a,b) in direct else 'person'))
accepted.sort()


output = Path(__file__).resolve().parents[1] / 'dist/translator/name-forms.js'
with output.open('w', encoding='utf-8') as file:
    file.write("""// Generated by scripts/build_translation_names.py, 2026-12-01 azwiki.
// Matching proper names and geographic titles from Wikipedia contributors.
// https://dumps.wikimedia.org/azwiki/20261201/ · CC BY-SA 4.0
// https://creativecommons.org/licenses/by-sa/4.0/
// Only conventional name spellings are included. Never use this as a dictionary.
export const spellings=[
""")
    for a,b,kind in accepted:
        file.write(f" ['{a}','{b}',{1 if kind=='place' else 2 if kind=='context' else 0}],\n")
    file.write('];\n')
print(f'{len(accepted)} paired spellings')
