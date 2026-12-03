"""Private export metadata and message boundaries must never become phrase evidence."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from count_chat_usage import scan


class ChatUsageTest(unittest.TestCase):
    def test_only_message_bodies_contribute(self):
        with TemporaryDirectory() as folder:
            path = Path(folder) / 'sample.zip'
            with ZipFile(path, 'w') as archive:
                archive.writestr('_chat.txt', '\n'.join([
                    '[1/2/25, 09:01:11] Yaxwi: https://example.com/yaxwi',
                    '[1/2/25, 09:02:00] Contact: baş',
                    '[1/2/25, 09:02:01] Contact: üstə',
                    '[1/2/25, 09:02:02] Contact: fərqi yoxdu',
                    'Baş üstə!',
                    '\u200e[1/2/25, 09:04:00] Contact: chox',
                    '[1/2/25, 09:05:00] Contact changed the group description',
                    '[1/2/25, 09:06:00] Contact: image omitted',
                ]))
            result = scan([path])
        self.assertEqual(result['forms']['baş üstə'], {'baş üstə':[1]})
        self.assertEqual(result['forms']['fərqi yoxdur'], {'fərqi yoxdu':[1]})
        self.assertEqual(result['forms']['çox'], {'chox':[1]})
        self.assertNotIn('yaxşı', result['forms'])
        self.assertNotIn('Contact', json.dumps(result))


if __name__ == '__main__':
    unittest.main()
