"""Compile pinpoint references for the dictionary gap review without external services."""
from collections import defaultdict
from urllib.parse import quote_plus
from build_ranked_review import compile_review
from build_print_definitions import GRAMMAR, print_source

GREETINGS = {'title':'Azerbaijani Language Learning · Greetings', 'url':'https://azerbaijani.edu.az/pages/greeting'}
AZLEKS = 'https://azleks.az/dictionary/'
CONSTITUTION = {'title':'Azərbaycan Respublikasının Konstitusiyası, maddələr 103¹, 105',
                'url':'https://president.az/az/pages/view/azerbaijan/constitution'}
CLDR = 'https://github.com/unicode-org/cldr/blob/acd6d88ae493633240e19a87a721076a8a75c310/common/annotations/az.xml'
TALYSH = 'https://github.com/yusifmov/talysh-dataset/blob/36dcfb71f346c59489296216ecc9a460b28825fd/talysh_dictionary.json'


def source(code):
    if code == 'grammar':
        return GRAMMAR
    if code.startswith('wn:'):
        term = code.removeprefix('wn:')
        return {'title': 'Princeton WordNet · English sense of ' + term,
                'url': 'https://wordnetweb.princeton.edu/perl/webwn?s=' + quote_plus(term)}
    if code == 'greetings':
        return GREETINGS
    if code == 'constitution':
        return CONSTITUTION
    specific = {
        'm49': ('UN Statistics Division · M49 geographic regions', 'https://unstats.un.org/unsd/methodology/m49/'),
        'katal': ('BIPM · SI unit of catalytic activity', 'https://www.bipm.org/en/-/resolution-cgpm-21-12'),
        'itis': ('ITIS · Bos, Taxonomic Serial No. 183837', 'https://www.itis.gov/servlet/SingleRpt/SingleRpt?search_topic=TSN&search_value=183837'),
        'ron': ('Eurostat · ISO currency codes', 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Tutorial:Symbols_and_abbreviations'),
        'ilim': ('Azərbaycan dilinin frazeologiya lüğəti · ilim-ilim itmək', 'https://azleks.az/en/dictionary/ilim-ilim-itmek'),
        'tak': ('Teymur Elçin · tak-tak', 'https://clb.az/elektron/ANA_VETEN/kitab/Teymur_Elcin-Konlum_Qarabagdadir.pdf#page=136'),
        'child': ('Wiktionary · Azerbaijani usage and register', 'https://en.wiktionary.org/wiki/Thesaurus:penis#Azerbaijani'),
        'thorium': ('Royal Society of Chemistry · thorium (Th)', 'https://periodic-table.rsc.org/element/90/thorium'),
        'falcon': ('Azərbaycan dilinin izahlı lüğəti · şahin', 'https://azleks.az/az/dictionary/sahin'),
        'slang': ('Wiktionary · aq, Turkish internet slang', 'https://en.wiktionary.org/wiki/aq#Turkish'),
        'achaemenid': ('Encyclopaedia Iranica · Achaemenid dynasty', 'https://www.iranicaonline.org/articles/achaemenid-dynasty/'),
        'evezine': ('AZLEKS · əvəzinə', 'https://azleks.az/en/dictionary/evezine'),
        'sebet': ('Azərbaycan dilinin izahlı lüğəti · səbət', 'https://azleks.az/en/dictionary/sebet'),
        'yayim': ('Nitqin elmi üslubu · jurnalistika', 'https://azlib.org/media/books/Nitqin_elmi_uslubu_jurnalistika_temayulu.pdf#page=44'),
        'hesabina': ('Wiktionary · hesabına · cited usage', 'https://en.wiktionary.org/wiki/hesab%C4%B1na'),
        'expense': ('K. Məmmədzadə · İngiliscə–azərbaycanca–rusca frazeoloji lüğət',
                    'https://kitabxana.nmi.edu.az/wp-content/uploads/2020/09/Az%C9%99rbaycanca-Ingilisc%C9%99-Frazeoloji-Lug%C9%99t-e-book-az.pdf#page=13'),
        'virus': ('NHGRI · Virus', 'https://www.genome.gov/genetics-glossary/Virus'),
    }
    if code in specific:
        title,url = specific[code]
        return {'title':title, 'url':url}
    if code in ('menecer','infrastruktur','makiyaj'):
        return {'title':'AZLEKS · '+code, 'url':AZLEKS+code}
    volume, page = map(int, code.split('.'))
    if volume not in range(1,5) or page <= 0:
        raise ValueError('Invalid print citation: '+code)
    return print_source(volume, page)


def records(path):
    for line in path.read_text().splitlines():
        if line and not line.startswith('#'):
            yield line.split('|')


def gap_review(directory):
    entries, evidence = {}, defaultdict(list)
    def edge(a,b,kind,az,en,ref,editorial=False):
        if not a or not b or a == b or kind not in ('topic','syn','ant','root') or not az or not en:
            raise ValueError(f'Invalid gap relation: {a}, {b}')
        # Keep the directed explanation even though the link can be followed in both directions.
        key = (*sorted((a,b)),kind)
        proof = {'from':a,'scope':'sense','senseAz':az,'senseEn':en,'refs':[ref] if ref else []}
        if editorial:
            proof['editorial'] = True
        if proof not in evidence[key]:
            evidence[key].append(proof)
    for word,code,pos,az,en,links in records(directory/'gap-senses.tsv'):
        refs = [source(c) for c in code.split('+')]
        if not az or not en:
            raise ValueError('Incomplete bilingual reading: '+word)
        item = entries.setdefault(word, {'word':word,'pos':pos,'senses':[],'sources':[]})
        if pos != item['pos'] or any(s['az'] == az and s['en'] == en for s in item['senses']):
            raise ValueError('Duplicate or conflicting reading: '+word)
        item['senses'].append({'az':az,'en':en,'refs':refs})
        for ref in refs:
            if ref not in item['sources']:
                item['sources'].append(ref)
        for link in filter(None,links.split(',')):
            kind,to = link.split('=')
            for ref in refs:
                edge(word,to,kind,word+' — '+az,word+' — '+en,ref)
    for a,b,kind,collection,line,entry,az,en in records(directory/'gap-relationships.tsv'):
        if collection == 'cldr' and kind == 'topic':
            ref = {'title':'Unicode CLDR 48 · '+a, 'url':CLDR+'#L'+str(int(line))}
            az = f'CLDR «{a}» işarəsinin axtarış sözləri arasında «{b}» sözünü göstərir.'
            en = f'Unicode lists {b} as a search term for the {entry} symbol labelled {a} in Azerbaijani.'
        elif collection == 'talysh' and kind == 'syn' and az and en:
            ref = {'title':'Talışca–azərbaycanca lüğət (2013) · '+entry, 'url':TALYSH+'#L'+str(int(line))}
            az += f' Lüğətdə «{entry}» üçün həm «{a}», həm də «{b}» verilir.'
            en += f' The dictionary gives both {a} and {b} for Talysh {entry} in this sense.'
        else:
            raise ValueError('Unsupported evidence: '+collection)
        edge(a,b,kind,az,en,ref)
    for word,pos,code,az,en in records(directory/'ranked-readings.tsv'):
        if word in entries or not all((word, pos, az.strip(), en.strip())):
            raise ValueError('Duplicate or incomplete ranked reading: '+word)
        refs = [] if code == '-' else [source(code)]
        # A grammar or English concept reference doesn't independently verify the Azerbaijani sense.
        editorial = not refs or code == 'grammar' or code.startswith('wn:')
        entries[word] = {'word':word, 'pos':pos, 'senses':[{'az':az, 'en':en, 'refs':refs}],
                         'sources':refs, 'editorial':editorial}
    for word,kind,other,code,az,en in records(directory/'ranked-connections.tsv'):
        edge(word,other,kind,az,en,None if code == '-' else source(code),editorial=True)
    actions = []
    for line in (directory/'print-gap-evidence.tsv').read_text().splitlines():
        a,b,rule,volume,page = line.split('\t')
        if rule == 'action':
            if b[:-1] != a or not b.endswith(('maq','mək')):
                raise ValueError('Invalid action-noun evidence: '+a)
            actions.append([a,b,int(volume),int(page)])
            continue
        if rule == 'field':
            az = f'İzahlı lüğətdə «{a}» sözü «{b}» sahəsinə aid termin kimi verilir.'
            en = f'The print dictionary marks the entry for {a} with the subject label {b}.'
        elif rule == 'class':
            az = f'Lüğətdə «{a}» sözü «{b}» növü kimi izah edilir.'
            en = f'The definition classifies {a} as a kind of {b}.'
        elif rule in ('see','equivalent'):
            az = f'Lüğətdə «{a}» sözünün bir mənası «{b}» sözü ilə izah olunur.'
            en = f'The dictionary gives {b} as an equivalent for one reading of {a}.'
        else:
            raise ValueError('Unknown print relationship '+rule)
        edge(a,b,'syn' if rule in ('see','equivalent') else 'topic',az,en,source(volume+'.'+page))
    # These are authored teaching readings. Never assign a source review flag
    # from a previous gloss to a new reading of the same spelling.
    contexts = defaultdict(list)
    for word,key,az,en,example,translation in records(directory/'context-readings.tsv'):
        key, _, pos = key.partition('@')
        rows = contexts[word]
        if not all(v.strip() for v in (word,key,az,en,example,translation)) or any(s['id']==key for s in rows):
            raise ValueError('Incomplete or duplicate context reading: '+word+' / '+key)
        rows.append({'id':key, 'az':az, 'en':en, 'example':[example,translation], 'refs':[]})
        if pos:
            rows[-1]['pos'] = pos
    return {'ranked':compile_review(directory, records, source, contexts),
            'revisions':list(entries.values()),'actions':actions, 'contexts':dict(contexts),
            'links':[[a,b,kind,proofs] for (a,b,kind),proofs in sorted(evidence.items())]}
