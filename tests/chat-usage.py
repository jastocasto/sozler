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
    def test_telegram_pages_are_one_source_with_unique_sender_text(self):
        def item(i, body):
            return f'<div class="message default clearfix joined" id="message{i}"><div class="body">{body}</div></div>'

        def body(content):
            return f'<div class="text">{content}</div>'

        with TemporaryDirectory() as folder:
            first, second = (Path(folder)/name for name in ('messages.html','messages2.html'))
            first.write_text(item(1, '<div class="from_name">yaxwi</div>' + body('zehmet <b>olmasa</b>')) +
                             item(2, body('baş')) +
                             item(3, '<div class="forwarded body">'+body('yaxwi')+'</div>'))
            second.write_text(item(1,body('zehmet olmasa')) + item(4,body('üstə')) +
                              item(5,body('baş<br>üstə @yaxwi #yaxwi <a href="x">yaxwi</a>')) +
                              item(6,body('baş<blockquote>yaxwi</blockquote>üstə')) +
                              item(7,'<div class="reply_to details">yaxwi</div>'+body('yaxwiyam')))
            result = scan([], [[first,second]])
        self.assertEqual(result['sources'], ['Telegram yazışması'])
        self.assertEqual(result['forms'], {'zəhmət olmasa':{'zehmet olmasa':[1]}, 'yaxşıyam':{'yaxwiyam':[1]}})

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
