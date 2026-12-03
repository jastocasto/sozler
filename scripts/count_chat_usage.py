"""Count approved spellings in private WhatsApp ZIPs and Telegram Desktop HTML exports.

Pass the pages of one Telegram conversation together after --telegram (requires lxml).
Only aggregate counts and reviewed vocabulary leave this tool.
"""
import argparse
import csv
from collections import Counter
from itertools import product
import json
from pathlib import Path
import re
import unicodedata
from zipfile import ZipFile

DATA = Path(__file__).resolve().parent / 'content/frequency'
HEADER = re.compile(r'^\[\d{1,4}[./-]\d{1,2}[./-]\d{1,4},?\s+[^\]]+\]\s*(.*)')
BIDI = dict.fromkeys(map(ord, '\u200e\u200f\u202a\u202b\u202c\u2066\u2067\u2068\u2069'))
URL = re.compile(r'(?:https?://|www\.)\S+|\S+@\S+|[@#]\w+', re.I)
SYSTEM = re.compile(r'omitted\s*$|this message was deleted|messages and calls are end-to-end encrypted|'
                    r'\b(?:changed (?:the group|their phone)|created (?:the |this )?group|joined using|security code)\b', re.I)
LOWER = str.maketrans({'İ':'i', 'I':'ı'})
KEYS = {'ə':('ə','e'), 'ı':('ı','i'), 'ö':('ö','o'), 'ü':('ü','u'), 'ğ':('ğ','g'),
        'ç':('ç','c','ch'), 'ş':('ş','s','sh','w')}
# Reviewed lexical and inflected forms. Ambiguous conversions such as nece are excluded.
HEADS = ('yaxşı başqa axşam çox üçün çətin inşallah uşaqlar '
         'gəlirəm gəlirsən gəlirik gələcəm gedəcəm gedək görüşək görüşürük göndərdim göndərərəm '
         'yazmışam düşünürəm danışırıq danışaq baxarıq bilmirəm gəlməyəcəm gələk çıxaq başlayaq '
         'çatdım istəyirəm istəyirsən gələcəksən gedirəm gözləyirəm gəlmisən '
         'deyəsən görəsən məsələn mütləq ümumiyyətlə əlbəttə həqiqətən səncə '
         'lazımdır hamısı gördüm görünür alınmır kömək maraqlıdır yaxşıyam').split()
EXTRAS = {'fərqi yoxdur':['fərqi yoxdu'], 'çox sağ ol':['çox sağol'], 'çox sağ olun':['çox sağolun']}


def messages(archive):
    with ZipFile(archive) as z:
        with z.open('_chat.txt') as stream:
            current = None
            for raw in stream:
                line = raw.decode('utf-8-sig').strip().translate(BIDI)
                match = HEADER.match(line)
                if match:
                    if current is not None:
                        yield current
                    _, separator, body = match[1].partition(': ')
                    current = body if separator else None
                elif current is not None:
                    current += '\n' + line
            if current is not None:
                yield current


def spellings(word):
    # Writers mix keyboard conventions even within a word. Only observed forms are retained.
    return {''.join(chars) for chars in product(*(KEYS.get(char, (char,)) for char in word))}


def telegram_messages(pages):
    from lxml import etree

    seen = set()
    for path in pages:
        tree = etree.parse(str(path), etree.HTMLParser(encoding='utf-8', no_network=True))
        for item in tree.xpath('//div[contains(concat(" ", normalize-space(@class), " "), " message ")]'):
            message_id = item.get('id', '')
            if ('default' not in item.get('class', '').split()
                    or not re.fullmatch(r'message\d+', message_id) or message_id in seen):
                continue
            seen.add(message_id)
            for body in item.xpath('./div[@class="body"]/div[@class="text"]'):
                for child in body.xpath('.//br|.//a|.//blockquote|.//pre|.//code'):
                    tail = child.tail or ''
                    child.clear()
                    child.tail = '\n' + tail
                text = ''.join(body.itertext()).strip()
                if text:
                    yield text


def scan(archives, telegram=()):
    cards = []
    for filename in ('common-phrases.tsv', 'chat-phrases.tsv'):
        with (DATA/filename).open() as stream:
            cards.extend(row['phrase'] for row in csv.DictReader(stream, delimiter='\t'))
    by_first = {}
    for term in dict.fromkeys([*cards, *HEADS]):
        for variant in [term, *EXTRAS.get(term, [])]:
            for parts in product(*(spellings(word) for word in variant.split())):
                index = by_first.setdefault(parts[0], {})
                if parts in index and index[parts] != term:
                    raise ValueError(f'Ambiguous teaching spelling: {parts}')
                index[parts] = term
    samples = []
    streams = [messages(path) for path in archives] + [telegram_messages(pages) for pages in telegram]
    for stream in streams:
        counts = Counter()
        tokens = 0
        for message in stream:
            if SYSTEM.search(message):
                continue
            text = re.sub(r'\s*<?this message was edited>?\s*$', '', message, flags=re.I)
            text = unicodedata.normalize('NFC', URL.sub('|', text)).translate(LOWER).lower()
            for clause in re.split(r'[^\w\s]+|[\d_\n]+', text):
                words = clause.split()
                tokens += len(words)
                for i, token in enumerate(words):
                    for parts, term in by_first.get(token, {}).items():
                        if words[i:i + len(parts)] == list(parts):
                            counts[term, ' '.join(parts)] += 1
        samples.append((tokens, counts))
    variants = {}
    for term, form in sorted(set().union(*(counts for _,counts in samples))):
        variants.setdefault(term, {})[form] = [counts[term, form] for _, counts in samples]
    labels = [f'WhatsApp yazışması {i+1}' for i in range(len(archives))]
    labels.extend('Telegram yazışması' if len(telegram)==1 else f'Telegram yazışması {i+1}'
                  for i in range(len(telegram)))
    return {'sources':labels, 'tokens':[tokens for tokens,_ in samples], 'headwords':HEADS, 'forms':variants}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archives', nargs='*', type=Path)
    parser.add_argument('--telegram', nargs='+', action='append', default=[], type=Path,
                        help='All HTML pages from a single Telegram conversation')
    args = parser.parse_args()
    if not (args.archives or args.telegram):
        parser.error('Supply a chat archive or --telegram HTML pages.')
    result = scan(args.archives, args.telegram)
    (DATA/'chat-counts.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
