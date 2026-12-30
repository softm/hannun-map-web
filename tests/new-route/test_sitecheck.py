"""Negative controls. These run with the common map PR's existing Node matrix."""
import tempfile
import unittest
from pathlib import Path
from sitecheck import Document, Site, old_worker
from urllib.parse import urljoin


class Contract(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root/'new').mkdir()
        for name in ('index.html', 'new/index.html', 'new/privacy.html', 'app.js'):
            (self.root/name).write_text('content')
        self.site = Site('hydrogenstation', self.root)

    def test_crossing_the_base_or_going_to_a_real_legacy_page_fails(self):
        for path in ('','index.html','new/../index.html','new/%2e%2e/index.html','/new/index.html'):
            with self.subTest(path=path), self.assertRaises(AssertionError):
                self.site.check(urljoin(self.site.public, path))

    def test_valid_navigation_and_root_asset(self):
        for path in ('new/','new/privacy.html?source=menu#return'):
            self.site.check(self.site.public+path)
        self.site.check(self.site.public+'app.js?v=1',False)

    def test_html_base_does_not_turn_old_home_into_a_new_link(self):
        doc = Document(self.site.public+'new/index.html')
        doc.feed('<base href="../"><a href="./">Home</a><script src="app.js"></script>')
        self.assertEqual(doc.refs,[(True,'./'), (False,'app.js')])
        with self.assertRaisesRegex(AssertionError,'old route'):
            self.site.check(urljoin(doc.base,doc.refs[0][1]))

    def test_missing_asset_has_no_home_fallback(self):
        for path in ('new/deleted.html','new/missing.js','data/highway.json.gz'):
            with self.assertRaisesRegex(AssertionError,'404'):
                self.site.check(self.site.public+path, False)

    def test_shell_fixture_preserves_the_cleanup_prefix_and_body(self):
        script = b"const CACHE_NAME='a-shell-123'+revision;\nactivate();"
        self.assertEqual(old_worker(script),script.replace(b'123',b'123-previous-ci'))
        with self.assertRaises(AssertionError):
            old_worker(b'// no cache')


if __name__ == '__main__':
    unittest.main()
