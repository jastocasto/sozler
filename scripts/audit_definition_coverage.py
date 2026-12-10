#!/usr/bin/env python3
"""Count bilingual definition coverage and export outstanding entries from the built atlas."""
import argparse
import csv
import gzip
import hashlib
from html import escape
import json
import re
import sqlite3
import subprocess
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import quote

from build_print_definitions import FORMATION_ONLY, ROOT, key, print_source

STATES = ('missing', 'formation-only', 'needs-review', 'other-bilingual')


def repeats_headword(word, definition):
    head = re.findall(r'[^\W_]+', key(word))
    gloss = re.findall(r'[^\W_]+', key(definition))
    return bool(head and gloss) and gloss == head * (len(gloss) // len(head))


def print_candidates(archive):
    """Headword matches are leads for a reader to check against the intended sense."""
    source = json.loads((ROOT / 'scripts/content/verification/print-source-summary.json').read_text())
    raw = archive.read_bytes()
    if hashlib.sha256(raw).hexdigest() != source['extraction_sha256']:
        raise ValueError('Dictionary archive does not match the recorded edition')
    db = sqlite3.connect(':memory:')
    try:
        db.deserialize(gzip.decompress(raw))
        pages = defaultdict(list)
        for head, volume, page in db.execute('SELECT headword, volume, start_page FROM entries ORDER BY id'):
            url = print_source(volume, page)['url']
            for spelling in head.split(', '):
                matches = pages[key(spelling)]
                if url not in matches:
                    matches.append(url)
        return pages
    finally:
        db.close()


def audit_graph(nodes, edges):
    flat, types, notes = edges['flat'], edges['types'], edges['notes']
    if len(flat) % 4:
        raise ValueError('Incomplete relationship record')
    connected, meaningful, links = set(), set(), set()
    for i in range(0, len(flat), 4):
        a, b, kind, note = flat[i:i + 4]
        if not (0 <= a < nodes and 0 <= b < nodes and 0 <= kind < len(types) and 0 <= note < len(notes)):
            raise ValueError(f'Invalid relationship endpoint or metadata at row {i // 4}')
        pair = (min(a, b), max(a, b), kind)
        if a == b or pair in links:
            raise ValueError(f'Self-link or duplicate relationship at row {i // 4}')
        connected.update((a, b))
        if types[kind] in {'root', 'syn', 'ant', 'topic'}:
            meaningful.update((a, b))
        links.add(pair)
    return {'relationships': len(links), 'unlinked': nodes - len(connected)}, meaningful


# Formation-only translations, as distinct from subject definitions such as “a compound of oxygen and iron”.
FORM_GLOSS = re.compile(r'^(?:(?:first|second|third)[- ]person |present |past |singular |plural )*'
                        r'(?:copular?|verbal noun|imperative|inflection|agent noun|alternative form|'
                        r'(?:passive|recessive|causative|reciprocal|imperative|reflexive) form|'
                        r'misspelling|dative|genitive|singular|plural) of\b|^compound of [“«"]', re.I)
DOMAIN_PREFIX = re.compile(r'^(?:[\w-]+\.\s+)+')
COMPONENT_POINTER = re.compile(
    r'(?:^|;\s*)(?:used other than figuratively or idiomatically\s*:\s*see\s|'
    r'məcazi və ya idiomatik mənadan başqa işlənir\s*:\s*bax\s)', re.I)

def ranked_coverage(words, ranks, az, en, meaningful, limit=10_000):
    ranked = sorted((rank, i) for i, rank in enumerate(ranks) if 0 < rank <= limit)
    if [rank for rank, _ in ranked] != list(range(1, limit + 1)) or len({words[i] for _, i in ranked}) != limit:
        raise ValueError(f'Expected one distinct headword at each usage rank from 1 through {limit}')
    missing, isolated = [], []
    for rank, i in ranked:
        native, english = (az[i] or '').strip(), (en[i] or '').strip()
        if (not native or not english or FORMATION_ONLY.search(native) or FORM_GLOSS.search(english)
                or COMPONENT_POINTER.search(native) or COMPONENT_POINTER.search(english)
                or repeats_headword(words[i], DOMAIN_PREFIX.sub('', native))
                or repeats_headword(native, english)):
            missing.append((rank, words[i]))
        if i not in meaningful:
            isolated.append((rank, words[i]))
    return {'ranked-limit': limit, 'ranked-bilingual': limit - len(missing),
            'ranked-connected': limit - len(isolated)}, missing, isolated


def optional_node_column(nodes, field):
    if field in nodes['cols']:
        column = nodes['cols'][field]
        values = column['values']
        codes = column.get('dict')
        return values if codes is None else [codes[i] if i is not None else None for i in values]
    sparse = nodes['sparse'].get(field, {})
    return [sparse.get(str(i)) for i in range(nodes['count'])]


def audit(dist, output=None, candidates=None, require_ranked=False):
    core = json.loads((dist / 'soz-core.json').read_text())
    raw = (dist / core['text']['file']).read_bytes()
    if hashlib.sha256(raw).hexdigest()[:16] != core['text']['hash']:
        raise ValueError('The headword index and definition text are from different builds')
    text = json.loads(raw)
    nodes, cols = core['nodes'], text['cols']
    words = nodes['cols']['w']['values']
    methods = nodes['cols']['definitionMethod']
    az, en = cols['az']['values'], cols['en']['values']
    flags, confidence = (optional_node_column(nodes, field) for field in ('definitionAuditStatus', 'definitionConfidence'))
    ranks = core['frequency'] or [0] * len(words)
    if any(len(c) != nodes['count'] for c in (words, az, en, flags, confidence, methods['values'], ranks, cols['definitionSources']['values'])):
        raise ValueError('Incomplete headword or definition column')

    counts, queue = Counter(), []
    for i, word in enumerate(words):
        code = methods['values'][i]
        method = methods['dict'][code] if code is not None else ''
        status, reason = 'other-bilingual', ''
        if not (az[i] or '').strip() or not (en[i] or '').strip():
            status, reason = 'missing', 'Azerbaijani or English text missing'
        elif COMPONENT_POINTER.search(az[i]) or COMPONENT_POINTER.search(en[i]):
            status, reason = 'formation-only', 'literal-sense template points to the component words'
        elif method == 'rule' and FORMATION_ONLY.search(az[i]):
            status, reason = 'formation-only', 'rule explains how the word is formed'
        elif repeats_headword(word, az[i]):
            status, reason = 'needs-review', 'Azerbaijani definition repeats the headword'
        elif method == 'rule':
            status, reason = 'needs-review', 'rule-based meaning pending dictionary comparison'
        elif method in ('meaning', 'authored'):
            status, reason = 'needs-review', 'AI-written meaning pending review'
        elif confidence[i] == 'low' or flags[i] == 'needs-review':
            status, reason = 'needs-review', 'low confidence or flagged sense'
        counts[status] += 1
        if status == 'needs-review' and 0 < (ranks[i] or 0) <= 10_000:
            counts['ranked-needs-review'] += 1
        if output and status != 'other-bilingual':
            refs = [text['refs'][j]['url'] for j in (cols['definitionSources']['values'][i] or [])]
            row = (status, word, reason, az[i], en[i], method, ranks[i] or '', ' '.join(refs))
            if candidates is not None:
                row += (' '.join(candidates.get(key(word), ())),)
            queue.append(row)
    if output:
        queue.sort(key=lambda row: (STATES.index(row[0]), row[6] or float('inf'), row[1]))
        with output.open('w', encoding='utf-8', newline='') as f:
            writer = csv.writer(f)
            header = ['status', 'headword', 'reason', 'Azerbaijani', 'English', 'method', 'frequency_rank', 'source_urls']
            if candidates is not None:
                header.append('unverified_dictionary_headword_matches')
            writer.writerow(header)
            writer.writerows(queue)
    graph, meaningful = audit_graph(len(words), core['edges'])
    coverage, missing, isolated = ranked_coverage(words, ranks, az, en, meaningful)
    if require_ranked and (missing or isolated):
        raise ValueError(f'Ranked words needing definitions ({len(missing)}): {missing[:25]}. '
                         f'Ranked words needing connections ({len(isolated)}): {isolated[:25]}')
    return {'headwords': len(words), **graph, **coverage, 'ranked-needs-review': counts['ranked-needs-review'],
            **{state: counts[state] for state in STATES}}


def word_list(words):
    items = (f'<li><a href="./#w={quote(word, safe="")}">{escape(word)}</a></li>' for word in words)
    return '<ul>\n' + '\n'.join(items) + '\n</ul>\n'


def update_report(dist, counts):
    report = dist / 'verification-report.html'
    html = report.read_text()
    name_audit = subprocess.run(['node', ROOT / 'scripts/audit_names.cjs', dist], check=True, capture_output=True, text=True)
    counts.update(json.loads(name_audit.stdout))
    for state in ('names', 'bilingual-names', 'shared-names', 'headwords', 'missing', 'formation-only', 'needs-review', 'relationships', 'unlinked'):
        pattern = rf'(<strong data-coverage="{state}">)[^<]*(</strong>)'
        html, matches = re.subn(pattern, lambda m: m[1] + f'{counts[state]:,}'.replace(',', ' ') + m[2], html)
        if matches != 1:
            raise ValueError(f'Missing or duplicate report field: {state}')
    releases = json.loads((dist / 'print-definitions-attribution.json').read_text()).get('supplements', {})
    latest = ''
    if releases:
        name = next(reversed(releases))
        raw = (ROOT / 'scripts/content/print-definitions/meanings' / name).read_bytes()
        if hashlib.sha256(raw).hexdigest() != releases[name]:
            raise ValueError(f'Published definitions differ from {name}')
        latest = (
            '<section id="latest-words" class="word-lists" aria-labelledby="latest-heading">\n'
            '<h2 id="latest-heading">Son əlavə olunan izahlar · <span lang="en">Latest definitions</span></h2>\n'
            + word_list(json.loads(raw)) + '</section>\n'
        )
        edition_file = ROOT / 'scripts/content/verification/dictionary-edition.json'
        if edition_file.is_file():
            raw_edition = edition_file.read_bytes()
            edition = json.loads(raw_edition)
            if edition.get('supplement') == name:
                published = json.loads((dist / 'verification-attribution.json').read_text())['dictionary_edition']
                if published['source_sha256'] != hashlib.sha256(raw_edition).hexdigest():
                    raise ValueError('The reviewed dictionary edition differs from the published source')
                latest += (
                    '<section id="edition-words" class="word-lists" aria-labelledby="edition-heading">\n'
                    f'<h2 id="edition-heading">{escape(edition["titleAz"])} · '
                    f'<span lang="en">{escape(edition["titleEn"])}</span></h2>\n'
                    '<h3>Yeni sözlər və ifadələr</h3>\n' + word_list(row['word'] for row in edition['entries'])
                    + '<h3>Yenilənmiş izahlar</h3>\n' + word_list(row['word'] for row in edition['revisions'])
                    + '</section>\n'
                )
    attribution = json.loads((dist / 'verification-attribution.json').read_text())
    usage = attribution.get('usage_edition')
    if usage:
        raw = (ROOT / 'scripts/content/verification/usage-edition.json').read_bytes()
        if hashlib.sha256(raw).hexdigest() != usage['source_sha256']:
            raise ValueError('The usage review differs from the published source')
        edition = json.loads(raw)
        sources = ' · '.join(
            f'<a href="{escape(ref["url"], quote=True)}">{escape(ref["title"])}</a>'
            for ref in edition['review']['sources']
        )
        latest = (
            '<section id="usage-edition" class="word-lists" aria-labelledby="usage-heading">\n'
            f'<h2 id="usage-heading">{escape(edition["titleAz"])} · '
            f'<span lang="en">{escape(edition["titleEn"])}</span></h2>\n'
            '<p>Açıq LocalDoc korpusundan seçilmiş mətnlər, Azərbaycan dili lüğətləri, folklor və danışıq nümunələri '
            'əsasında bu bölmədəki mənalar yoxlanılıb.</p>\n'
            '<p lang="en">Public LocalDoc corpus samples, native dictionaries, and examples of spoken usage '
            'and dialogue support the definitions in this edition.</p>\n'
            + '<h3>Yeni sözlər və ifadələr</h3>\n' + word_list(row['word'] for row in edition['entries'])
            + '<h3>Yenilənmiş izahlar</h3>\n' + word_list(row['word'] for row in edition['revisions'])
            + f'<p>{sources}</p>\n</section>\n' + latest
        )
    common = attribution.get('common_words')
    if common:
        raw = (ROOT / 'scripts/content/verification/common-words.json').read_bytes()
        if hashlib.sha256(raw).hexdigest() != common['source_sha256']:
            raise ValueError('The everyday-word review differs from the published source')
        reviewed_words = (row['word'] for row in json.loads(raw)['revisions'])
        latest = (
            '<section id="common-words" class="word-lists" aria-labelledby="common-heading">\n'
            '<h2 id="common-heading">Gündəlik sözlərin izahları · <span lang="en">Everyday word definitions</span></h2>\n'
            + word_list(reviewed_words) + '</section>\n' + latest
        )
    gap_file = ROOT / 'scripts/content/verification/gap-senses.tsv'
    if gap_file.exists():
        items = [line.split('|')[0] for line in gap_file.read_text().splitlines() if line and not line.startswith('#')]
        latest = (
            '<section class="word-lists" id="gap-sources"><h2>Mənbəli izahlar və əlaqələr · '
            '<span lang="en">Sourced meanings and connections</span></h2>\n'
            '<p>«Mil» və «udmaq» kimi çoxmənalı sözlərin ayrı-ayrı izahlarını və onlara aid mənbələri söz kartında oxuya bilərsiniz.</p>\n'
            '<p lang="en">Each reading has an Azerbaijani explanation and an English gloss. '
            'The connections identify dictionary equivalents, word families or related topics. '
            'Unicode search terms appear as topic links.</p>\n'
            + word_list(dict.fromkeys(items))
            + '</section>\n' + latest
        )
    latest = (
        '<section id="frequent-words"><h2>Ən işlək 10 000 söz · <span lang="en">Top 10,000 words</span></h2>'
        f'<p>{counts["ranked-bilingual"]:,} sözün azərbaycanca və ingiliscə izahı, '
        f'{counts["ranked-connected"]:,} sözün isə kainatda məna və ya kök əlaqəsi var.</p>'
        f'<p lang="en">Of the first {counts["ranked-limit"]:,} headwords in the '
        f'<a href="./frequency-attribution.json">corpus ranking</a>, {counts["ranked-bilingual"]:,} have '
        f'meanings in both languages and {counts["ranked-connected"]:,} have a synonym, antonym, '
        'word-family or topic connection. The check runs on the published dictionary data.</p></section>\n'
        + latest
    )
    start = '<!-- latest definitions -->'
    end = '<!-- end latest definitions -->'
    if html.count(start) != 1 or html.count(end) != 1 or html.index(start) > html.index(end):
        raise ValueError('Missing or misplaced latest definitions section')
    report.write_text(html[:html.index(start)] + start + '\n' + latest + html[html.index(end):])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--csv', type=Path, help='write all missing, formation-only and flagged entries')
    parser.add_argument('--require-ranked', action='store_true', help='fail when a top-10,000 word lacks a meaning or semantic connection')
    parser.add_argument('--update-report', action='store_true', help='refresh coverage shown on the verification page')
    parser.add_argument('--dictionary-gzip', type=Path, help='include candidate print pages from the recorded dict-1.sqlite.gz extraction in the CSV')
    args = parser.parse_args()
    if args.dictionary_gzip and not args.csv:
        parser.error('--dictionary-gzip requires --csv')
    counts = audit(args.dist, args.csv, print_candidates(args.dictionary_gzip) if args.dictionary_gzip else None, args.require_ranked)
    if args.update_report:
        update_report(args.dist, counts)
    print(json.dumps(counts, indent=2))
