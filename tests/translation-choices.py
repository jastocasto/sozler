"""Development-only choice diagnostics must not expose references to ranking."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "choices", Path(__file__).resolve().parents[1] / "scripts/local-decoder/choices.py")
choices = importlib.util.module_from_spec(spec)
spec.loader.exec_module(choices)


class ChoiceTests(unittest.TestCase):
    def test_width_and_split(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'examples.jsonl'
            rows = [
                dict(split='dev', source='Salam!', reference='Hello, friend!',
                     candidates=['Hello!', 'Hello!']),
                dict(split='dev', source='Hara gedirsən?', reference='Where are you going tomorrow?',
                     candidates=['Hello again.', 'Where are you going?']),
            ]
            path.write_text('\n'.join(map(json.dumps, rows)))
            with patch.object(choices.subprocess, 'run') as run:
                run.return_value.stdout = '[0,0]'
                result = choices.compare('az', path)
                payload = json.loads(run.call_args.kwargs['input'])
                self.assertEqual(payload, [[row['source'], row['candidates']] for row in rows])
                self.assertEqual(result['distinct_candidates'], {
                    1: dict(groups=1, higher_overlap_available=0),
                    2: dict(groups=1, higher_overlap_available=1),
                })
                for split in ['sample', 'test', 'holdout', 'train']:
                    path.write_text(json.dumps({**rows[0], 'split': split}))
                    with self.assertRaisesRegex(ValueError, 'development'):
                        choices.compare('az', path)
                run.assert_called_once()


if __name__ == '__main__':
    unittest.main()
