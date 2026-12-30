import tempfile
import unittest
from pathlib import Path

from finish_export import finish, without_app

APP = '<script defer src="/heydeepak.js"></script>'
BOOT = "<script>if (!location.search.includes('_kobwebIsExporting')) { setTimeout(() => drop('js'), 3000) }</script>"
FILM_HEAD = f'<link href="/film/film.css" rel="stylesheet">{BOOT}<script type="module" src="/film/home.js"></script>'


class FinishExportTest(unittest.TestCase):
    def _site(self, folder, script="say('hi')", app="run()"):
        site = Path(folder)
        (site / "heydeepak.js").write_text(app, encoding="utf-8")
        (site / "site.css").write_text("body {}", encoding="utf-8")
        (site / "film").mkdir(parents=True)
        (site / "film" / "home.js").write_text(script, encoding="utf-8")
        (site / "index.html").write_text(f"<head>{FILM_HEAD}</head><body>Hi{APP}</body>", encoding="utf-8")
        (site / "terminal.html").write_text(f'<head><link href="/site.css" rel="stylesheet">{BOOT}</head><body>$ {APP}</body>', encoding="utf-8")
        return site

    def test_only_film_pages_lose_the_app(self):
        with tempfile.TemporaryDirectory() as d:
            site = self._site(d)
            self.assertEqual(finish(site), 1)
            home = (site / "index.html").read_text(encoding="utf-8")
            self.assertNotIn("heydeepak.js", home)
            self.assertNotIn("_kobwebIsExporting", home)
            self.assertIn("Hi", home)
            terminal = (site / "terminal.html").read_text(encoding="utf-8")
            self.assertIn("_kobwebIsExporting", terminal)
            self.assertRegex(terminal, r'src="/heydeepak\.js\?v=[0-9a-f]{8}"')
            self.assertRegex(terminal, r'href="/site\.css\?v=[0-9a-f]{8}"')

    def test_a_new_app_gets_a_new_address(self):
        pages = []
        for app in ("run()", "run()", "run('new')"):
            with tempfile.TemporaryDirectory() as d:
                site = self._site(d, app=app)
                finish(site)
                pages.append((site / "terminal.html").read_text(encoding="utf-8"))
        self.assertEqual(pages[0], pages[1])
        self.assertNotEqual(pages[0], pages[2])

    def test_the_folder_name_follows_the_content(self):
        names = []
        for script in ("say('hi')", "say('hi')", "say('hello')"):
            with tempfile.TemporaryDirectory() as d:
                site = self._site(d, script)
                finish(site)
                [folder] = site.glob("film*")
                self.assertEqual((site / "index.html").read_text(encoding="utf-8").count(f'"/{folder.name}/'), 2)
                self.assertTrue((folder / "home.js").is_file())
                names.append(folder.name)
        self.assertEqual(names[0], names[1])
        self.assertNotEqual(names[0], names[2])

    def test_a_changed_export_is_an_error(self):
        with self.assertRaises(ValueError):
            without_app("<head></head><body>no app here</body>")


if __name__ == "__main__":
    unittest.main()
