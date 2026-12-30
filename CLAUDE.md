# CLAUDE.md

Personal site heydeepak.dev. Public repo: never commit secrets (see SECURITY.md).

## Stack

Kotlin 2.4.10, Kobweb 0.25.1 (Compose HTML), static export. Design: Buddy "Terminal Warmth" (dark, amber, teal), as art:
every picture is made of letters.

Two kinds of pages:
- **Film pages** (`/`, `/work`, `/articles/…`, `404.html`): Kotlin writes the HTML, and the small scripts in `public/film/`
  add the moving letters, Buddy and the field to ask in. All text must be there without the scripts.
  They don't load the app: `scripts/finish_export.py` takes it out and names the film folder after its content.
- **App pages** (`/terminal`, `/heybuddy/`): the Compose app with `public/site.css`. `/terminal` is the home page from before the film.
  Browsers keep both files for 4 hours, so the same script puts a stamp of their content into their address.

## Commands

- Export: `./scripts/export.sh` (output in `site/.kobweb/site`)
- Preview: `python3 scripts/preview.py` (http://127.0.0.1:8100)
- Dev server: `./gradlew :site:kobwebStart -t`, stop with `./gradlew :site:kobwebStop`
- Checks: `python3 scripts/check_site.py site/.kobweb/site` (add `--links` to check external links)
- Unit tests: `python3 -m unittest discover -s scripts`

Kotlin root: `site/src/jsMain/kotlin/dev/heydeepak/site/`. Static files: `site/src/jsMain/resources/public/`.
`<title>` comes from `site.title` in `site/.kobweb/conf.yaml`, which must equal `SiteMeta.TITLE` in
`site/build.gradle.kts` (the check fails otherwise).

## Content rules

- Page text says only what the resume says. One fact is newer: six client SDKs, four of them on the shared core.
- The home page may repeat numbers from an article (`OneNight`).
- Never put on the page: a phone number, pay/CTC, job-seeking wording, unreleased work, or an address beyond "India".
- No invented hashes, metrics or dates.
- Every number on the page must appear in the resume text.
- No employer detail beyond the resume.
- Wording follows resume v9: "one shared core"; Rust never goes in a title or the headline.
- Unreleased work means things like the 4.x API.
- Articles (`/articles/`) are the exception to "only what the resume says": they stand on his own finished, measured work.
  Every other rule here holds for them too.
- The resume PDF is never committed (`*.pdf` is gitignored); it is served from a GitHub Release asset.

## Film pages

- A page is a talk: an `Opening` (its picture, what Buddy says, the questions offered at once), its `Point`s (a question and
  Buddy's short answer), and one `Answer(id) { … }` for each point. `AskPage` in `components/Talk.kt` makes the map and the
  list beside the text from them.
- Pictures are drawn in `public/film/pictures.js`; the home page's scenes are in `public/film/home.js`.
- Readers ask in their own words, and `public/film/ask.js` finds the best line by counting words, with no server and no AI.
  When a fair question lands wrong, add the missing word to that point's `also` and the question to `scripts/ask.test.mjs`.
- The film stands still for `prefers-reduced-motion`, and without WebGL a still picture takes its place.

## Articles

- One article is one entry in `Posts.kt` (newest first), one page `pages/articles/<Name>.kt`, and one item each in
  `sitemap.xml` and `feed.xml`. The file name gives the route (`SelfRepair` → `/articles/self-repair`) and must equal `slug`.
- It is a talk like every film page: 7 to 9 questions a reader would ask, in the order of the story. Buddy answers each in a
  line or two, then come Deepak's own words. Somebody who reads only the map must know the whole story.
- No byline, no "write to me" and no line about RSS on the page.
- Pictures go in `public/articles/img/<slug>-<name>.webp`, never in `public/articles/<slug>/`: a folder with a page's name
  hides that page on GitHub Pages. Each article has a share picture, `<slug>-share.jpg`, 1200x630,
  and a `cover`, which the terminal shows while that article is the newest.
- The parts to write with are in `components/Article.kt`. Preview with `python3 scripts/preview.py`: a plain file server
  doesn't find pages without `.html`, GitHub Pages does.

## Updating the site (every change follows this loop)

The request may come as "update my website", `/website ...` or a Buddy-launched session.

1. **Edit.** Dispatch the `website-builder` subagent with the job: Audit, Sync, Add a case study, Article, Design pass, or the specific edit.
   - It edits only the working tree and returns its changes, the check output and any decisions.
   - Put each decision to the user, one at a time.
2. **Preview.** Run `./scripts/export.sh`, serve the site on 8100, and screenshot it at 1440 and 375 px wide. Show the user.
3. **Ship, on the user's OK.**
   1. Branch from an up-to-date `main` (`site/<topic>`).
   2. Show the diffstat and the commit message, then commit.
   3. Push and open a PR.
4. **Wait for CI's `build` job** (export, unit tests, checks with the resume PDF). Fix any failure on the branch.
5. **Merge, on the user's OK.** The `deploy` job publishes the site; watch it with `gh run watch`.
6. **Live check.**
   1. Fetch every page in the sitemap, `404.html`, `robots.txt`, `sitemap.xml`, `feed.xml`, `og.png`, `apple-touch-icon.png` and `resume.pdf` into a temp dir.
   2. Run `check_site.py <dir> --require-file resume.pdf --pdf <dir>/resume.pdf`.
   3. Tell the user the result and the link.

Also:
- Keep `LAST_UPDATED` and the sitemap's `<lastmod>` equal.
- `scripts/required/<page>.txt` lists what a page must say, one text a line. Change it together with the page.
- After a change to the headline, a role or a proof number, run `./scripts/og/render.sh` (the share pictures).

## Updating the resume

`gh release upload resume resume.pdf --clobber`, then `gh workflow run "Deploy site"`. Uploading alone doesn't
redeploy.

## Hosting

- **GitHub Pages:** published by Actions, custom domain `heydeepak.dev`, repo `Hey-Deepak/heydeepak.dev`.
- **GitHub account:** run every `gh` call and push as Hey-Deepak, with a per-command token, and don't switch the machine's active `gh` account:
  - `export GH_TOKEN=$(gh auth token --user Hey-Deepak)`
  - `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push ...`
- **Cloudflare DNS:**
  - Records are Proxied, with SSL/TLS mode Full. Cloudflare's edge certificate serves HTTPS, because GitHub's own certificate never issued.
  - Keep "Email Address Obfuscation" off: it replaces the contact email with "[email protected]".
  - Dashboard changes need the user signed in.
- **Old address:** `heydeepakdev.vercel.app` redirects here via `vercel.json`. The Vercel project still builds `main`, so keep that file.
- **Stale DNS after a change:** a Mac may hold old DNS for 5 minutes. Test Cloudflare's edge directly with `curl --resolve heydeepak.dev:443:<ip>`.
- **Speed:** judge Lighthouse performance on the live URL. The local preview server sends no gzip and scores about 15 points lower (2026-10-28: local 80, live 95).

## Git

- Never commit without the user's OK.
- Work on a feature branch; merge to `main` through a PR. A push to `main` deploys.
- No AI or Claude attribution in commits or files.
