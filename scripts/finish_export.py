#!/usr/bin/env python3
"""The export's last step. A page of the film is plain HTML with a small script of its own, so the app goes out of it.
And the film's folder and the app's files get an address made from their content, so that after a deploy no browser mixes
old and new files."""
from __future__ import annotations

import hashlib
import re
import sys
from pathlib import Path

FILM = "film"
# Browsers keep these for hours, and an old app shows a new page as one that doesn't exist.
APP_FILES = ("heydeepak.js", "site.css")
APP = re.compile(r'\s*<script\b[^>]*\bsrc="/heydeepak\.js"[^>]*></script>')
# The app's boot script hides text until the app takes over, which it never does on these pages.
BOOT = re.compile(r"\s*<script>if \(!location\.search\.includes\('_kobwebIsExporting'\)\).*?</script>", re.DOTALL)


def is_film_page(html: str) -> bool:
    return f'href="/{FILM}/film.css"' in html


def without_app(html: str) -> str:
    """The page without the app and its boot script; an error when they aren't there, because then the export has changed."""
    for part, name in ((APP, "app"), (BOOT, "boot script")):
        html, count = part.subn("", html)
        if count != 1:
            raise ValueError(f"expected one {name} in a film page, found {count}")
    return html


def with_stamps(html: str, site: Path) -> str:
    for name in APP_FILES:
        html = html.replace(f'"/{name}"', f'"/{name}?v={stamp(site / name)}"')
    return html


def stamp(*files: Path) -> str:
    digest = hashlib.sha256()
    for file in sorted(files):
        digest.update(file.name.encode() + b"\0" + file.read_bytes())
    return digest.hexdigest()[:8]


def finish(site: Path) -> int:
    """Finishes the exported [site] in place; returns how many pages of the film there are."""
    folder = site / FILM
    if not folder.is_dir():
        raise ValueError(f"{folder} is missing; export the site first")
    name = f"{FILM}-{stamp(*folder.iterdir())}"
    film_pages = 0
    for page in site.rglob("*.html"):
        html = page.read_text(encoding="utf-8")
        if is_film_page(html):
            film_pages += 1
            html = without_app(html).replace(f'"/{FILM}/', f'"/{name}/')
        else:
            html = with_stamps(html, site)
        page.write_text(html, encoding="utf-8")
    folder.rename(site / name)
    return film_pages


if __name__ == "__main__":
    print(f"{finish(Path(sys.argv[1]))} film pages finished")
