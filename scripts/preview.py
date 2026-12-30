#!/usr/bin/env python3
"""Serves the exported site on http://127.0.0.1:8100 the way GitHub Pages does: /articles/x opens articles/x.html."""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site" / ".kobweb" / "site"
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8100


class PagesHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    def translate_path(self, path):
        file = Path(super().translate_path(path))
        page = file.with_name(file.name + ".html")
        return str(page if not file.exists() and page.is_file() else file)


class PagesServer(ThreadingHTTPServer):
    request_queue_size = 64  # with the default 5, a page that loads many files at once gets refused some of them


if __name__ == "__main__":
    PagesServer(("127.0.0.1", PORT), PagesHandler).serve_forever()
