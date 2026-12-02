"""Regression checks for the corpus coverage gate used by the atlas build."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from audit_definition_coverage import audit_graph, ranked_coverage


class RankedCoverageTest(unittest.TestCase):
    def test_rank_order_ignores_unranked_nodes_and_checks_both_edge_ends(self):
        edges = {'flat': [0, 1, 0, 0, 1, 2, 1, 0], 'types': ['ending', 'root'], 'notes': ['']}
        graph, meaningful = audit_graph(3, edges)
        self.assertEqual(graph['unlinked'], 0)
        counts, missing, isolated = ranked_coverage(['ev', 'öz', 'özümlə'], [2, 0, 1],
            ['Yaşayış yeri.', '', 'Öz yanımda.'], ['a house', '', 'with me'], meaningful, limit=2)
        self.assertEqual(counts['ranked-bilingual'], 2)
        self.assertEqual(missing, [])
        self.assertEqual(isolated, [(2, 'ev')])

    def test_plain_meanings_required_in_both_languages(self):
        words = ['sənsən', 'genom', 'oksid', 'qavrama', 'xətər']
        _, missing, _ = ranked_coverage(words, [1, 2, 3, 4, 5],
            ['Söhbət səndən gedir.', 'biol. genom', 'Oksigenlə birləşmədən alınan maddə.', 'Anlama.', ''],
            ['copular of sən', 'genome', 'compound of oxygen and another element', 'verbal noun of qavramaq', 'peril'],
            set(range(5)), limit=5)
        self.assertEqual([w for _, w in missing], ['sənsən', 'genom', 'qavrama', 'xətər'])

    def test_missing_rank_or_repeated_headword_cannot_pass(self):
        for ranks, words in [([1, 1], ['bir', 'iki']), ([1, 3], ['bir', 'iki']), ([1, 2], ['bir', 'bir'])]:
            with self.assertRaises(ValueError):
                ranked_coverage(words, ranks, ['', ''], ['', ''], set(), limit=2)


if __name__ == '__main__':
    unittest.main()
