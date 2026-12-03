"""Build local teaching estimates, source-specific frequency estimates and phrase cards.

Supply directories with the named interview and book files. --download-books fetches the
pinned book files into the first directory. Only counts and authored teaching material ship.
"""
import argparse
import bisect
from collections import Counter, defaultdict
import csv
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
from urllib.request import urlopen

from build_interview_usage import lower, TOKEN

CAPTION = re.compile(r"^\s*(\d{1,2}:(?:\d{2}:)?\d{2})\s*(?:\d+\s+(?:hours?|minutes?|seconds?)[, ]*)*",re.I)

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'scripts/content/frequency'
DIST = ROOT / 'dist'
LEVELS = ['A1','A2','B1','B2','C1','C2']
EDGES = [500, 1500, 3500, 7000, 15000]
BANDS = [1000, 3000, 10000, 25000]
def summarize(inputs, download):
    core = json.loads((DIST/'soz-core.json').read_text())
    words = core['nodes']['cols']['w']['values']
    ranks = dict(zip(words,core['frequency']))
    sources = json.loads((DATA/'usage-sources.json').read_text())
    phrases = list(csv.DictReader((DATA/'common-phrases.tsv').read_text().splitlines(),delimiter='\t'))
    chat = json.loads((DATA/'chat-counts.json').read_text())
    with (DATA/'chat-phrases.tsv').open() as stream:
        phrases.extend(csv.DictReader(stream, delimiter='\t'))
    excerpts=list(csv.DictReader((DATA/'spoken-examples.tsv').read_text().splitlines(),delimiter='\t'))
    verified={}
    spell = defaultdict(dict)
    included = {w for w in words if w == lower(w) and len(w)>1}
    phrase_surfaces = {tuple(p['phrase'].split()): p['phrase'] for p in phrases}
    for w in sorted(included | set(phrase_surfaces.values())):
        parts = w.split()
        spell[parts[0]][tuple(parts)] = w
    # Ambiguous inflections are omitted by the conjugator; exact headwords win.
    lengths = {w:{len(k) for k in entries} for w,entries in spell.items()}
    forms = subprocess.check_output(['node',str(ROOT/'scripts/usage_compound_forms.cjs')],text=True)
    for line in forms.splitlines():
        surface,word=line.split('\t')
        if word not in included:continue
        key=tuple(surface.split())
        if len(key)<2:continue
        # An attested teaching phrase can also be an inflection of a dictionary headword.
        # Preserve both observations; a literal dictionary entry still takes precedence.
        if spell[key[0]].get(key) not in included:
            spell[key[0]][key]=word
        lengths.setdefault(key[0],set()).add(len(key))
    totals = defaultdict(dict)
    for i,source in enumerate(sources):
        filename = source['file']
        path = next((p for base in inputs for p in base.rglob(filename)), None)
        if not path and download and source['genre']=='book':
            path=inputs[0]/filename
            address=source['url'].replace('github.com/','raw.githubusercontent.com/').replace('/blob/','/')
            path.write_bytes(urlopen(address,timeout=45).read())
        if not path: raise ValueError('Missing input: '+filename)
        raw=path.read_bytes()
        if source.get('sha256') and hashlib.sha256(raw).hexdigest()!=source['sha256']:
            raise ValueError('Source checksum mismatch: '+filename)
        samples={e['time']:e for e in excerpts if e['file']==filename}
        counts=Counter(); token_count=0
        for line in raw.decode('utf-8-sig').splitlines():
            if source['genre']=='spoken':
                match=CAPTION.match(line)
                if match:
                    line=line[match.end():]
                    cue=samples.get(match[1])
                    if cue and cue['quote'] in line and cue['phrase'] in lower(cue['quote']):
                        verified[cue['phrase']]=[i,match[1],cue['quote'],cue['english']]
            if source['genre']=='interview':line=re.sub(r'^.{1,70}?:\s+', '',line,count=1)
            for clause in re.split(r'[^\w\s’\'-]+|[\d_]+',lower(line)):
                tokens=TOKEN.findall(clause)
                token_count+=len(tokens)
                for start,t in enumerate(tokens):
                    for size in lengths.get(t,()):
                        surface=tuple(tokens[start:start+size])
                        if len(surface)!=size:continue
                        word=spell[t].get(surface)
                        if word:counts[word]+=1
                        phrase = phrase_surfaces.get(surface)
                        if phrase and phrase != word:counts[phrase]+=1
        source['tokens']=token_count
        for word,count in counts.items():totals[word][i]=count
    # Peers with similar printed counts and dispersion calibrate the additional
    # five-point bands. The main corpus ranks and its top-N lists stay comparable.
    def bucket(hits):
        return (int(math.log2(sum(hits.values()))),min(3,int(math.log2(len(hits)))))
    def band(r):return 5-bisect.bisect_left(BANDS,r)
    def level(r):return LEVELS[bisect.bisect_left(EDGES,r)]
    calibration=defaultdict(list)
    for w,hits in totals.items():
        if ranks.get(w) and ' ' not in w:calibration[bucket(hits)].append(ranks[w])
    extra={}
    for w,hits in sorted(totals.items()):
        if ranks.get(w) or w not in included or sum(hits.values())<5 or len(hits)<2:continue
        peers=sorted(calibration[bucket(hits)])
        if len(peers)<25:continue
        mid=peers[len(peers)//2]
        # Do not infer how hard a whole idiom is from frequency, or equate a rare
        # printed spelling with C2. The teaching list handles those cases directly.
        estimated=None
        if ' ' not in w and len(hits)>=3 and level(mid)!='C2':
            if sum(level(r)==level(mid) for r in peers)/len(peers)>=0.40:estimated=level(mid)
        extra[w]=[band(mid),estimated,sum(hits.values()),hits]
    teaching={}
    for line in (DATA/'teaching-levels.tsv').read_text().splitlines():
        if not line or line.startswith('#'):continue
        lvl,*entries=line.split('\t')
        for w in entries:
            if w in ranks:teaching[w]=lvl
    if len(verified)!=len(excerpts):raise ValueError('Unverified caption excerpt: '+str({x['phrase'] for x in excerpts}-verified.keys()))
    for p in phrases:
        w=p['phrase']
        if p['anchor'] not in ranks or w not in lower(p['example']):raise ValueError('Invalid phrase card: '+w)
        if w in verified:p['quote']=verified[w]
        hits=dict(totals.get(w, {}))
        variants=chat['forms'].get(w, {})
        for i in range(len(chat['tokens'])):
            count=sum(counts[i] for counts in variants.values())
            if count:
                hits[len(sources)+i]=count
        if variants:
            p['textings']=sorted((v for v in variants if v != w), key=lambda v: (-sum(variants[v]), v))
        if sum(hits.values())<2 or len(hits)<2:raise ValueError('Insufficient phrase evidence: '+w)
        p['sources']=hits
        if w in ranks:teaching[w]=p['level']
    visible=[{k:s[k] for k in ('title','genre','url','video','tokens') if k in s} for s in sources]
    visible.extend({'title':title, 'genre':'chat', 'tokens':total}
                   for title,total in zip(chat['sources'],chat['tokens'],strict=True))
    chat_spellings={form:word for word in chat['headwords'] for form in chat['forms'].get(word,{}) if form != word}
    return {'words':extra,'levels':teaching,'sources':visible,'phrases':phrases,'chatSpellings':chat_spellings}
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directories',nargs='+',type=Path)
    cli.add_argument('--download-books',action='store_true')
    args=cli.parse_args()
    data=summarize(args.directories,args.download_books)
    body=json.dumps(data,ensure_ascii=False,separators=(',',':'))
    (DIST/'usage-evidence.js').write_text('/* Generated by scripts/build_usage_sample.py. */\n(function(root){const data='+body+";if(typeof module==='object'&&module.exports)module.exports=data;else root.SozUsageEvidence=data;})(typeof window==='undefined'?globalThis:window);\n")
    print(len(data['words']),'additional bands;',sum(bool(v[1]) for v in data['words'].values()),'sample-based level estimates;',len(data['levels']),'teaching levels;',len(data['phrases']),'phrases;',sum(s['tokens'] for s in data['sources']),'tokens')
