# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

Zola 0.23 (static site generator, Tera v2 templates) · Tailwind CSS v4 via the standalone CLI · a few small hand-written scripts in `static/js/`. Deployed on Vercel.

There is deliberately **no `package.json`, no npm, and no Node tooling**. The site left Next.js to get rid of the npm dependency tree. Do not add a package manifest, an npm-installed tool, or a JavaScript library; reach for a pinned standalone binary or a few lines of hand-written code instead.

`README.md` is the authoring guide (front matter, tables of contents, images, code blocks, alerts). Read it before creating or editing content.

## Commands

- `zola serve` — local preview at http://127.0.0.1:1111 with live reload.
- `zola build` — build into `public/` (ignored). Fails on template errors and on unknown code-block languages.
- `scripts/build_css.sh` — compile `styles/tailwind.css` into `static/css/site.css`. Add `--watch` while editing styles.
- `scripts/lint.sh` — lint and format-check `static/js/`, `styles/`, and the JSON config with Biome. Add `--write` to apply formatting and safe fixes.
- `scripts/install_tailwind.sh`, `scripts/install_biome.sh` — install the pinned tools locally.

There are no automated tests and no CI, by choice. A pre-commit hook (`scripts/pre-commit`, enabled per clone by `scripts/install_hooks.sh`) blocks a commit on two things: a Biome problem in a staged file, and a `static/css/site.css` that does not match what Tailwind builds. It checks nothing else, and only where it has been enabled. So the rest of the gate is manual: `zola build` must succeed, and visual changes get checked in the browser. Biome does not check templates or Markdown.

The hook is a plain script linked into `.git/hooks`, where Git LFS keeps its own hooks. Do not set `core.hooksPath` or add a hook manager; either would displace the LFS hooks.

## The compiled stylesheet is committed

Vercel runs Zola only. It serves `static/css/site.css` exactly as committed and never runs Tailwind.

**After editing `styles/tailwind.css`, or adding a class to a template or to a script in `static/js/`, run `scripts/build_css.sh` and commit `static/css/site.css` in the same commit.** A forgotten rebuild deploys cleanly and silently ships stale styles. The pre-commit hook catches this, but do the rebuild yourself rather than leaning on it: the hook can be bypassed or not installed.

Tailwind scans only `templates/` and `static/js/`, and only finds class names written out whole. A name assembled at render time (`"h-" ~ size`) is not generated.

## Zola 0.23 and Tera v2

Zola 0.23 replaced its template engine. Most Zola themes, tutorials, and recalled syntax predate it and will not build. When unsure, read the docs at the pinned release tag rather than trusting memory.

- No `{% macro %}` or `{% import %}`. Use `{% component name(arg: type = default) %}`, called as `{{ <name arg="text" n={1} /> }}`. Components are global and see only their arguments, never `page` or `config`.
- No shortcodes. Markdown content is rendered through Tera first, so components are called from content with the same syntax, and a literal `{{`, `{%`, or `{#` in a post (code blocks included) needs `{% raw %}`.
- Undefined variables are errors beyond one level. Use `a or b`, `a?.b`, and `x is defined`.
- Slicing is `xs[:5]`; the `slice` filter is gone.
- `page.content | safe` must come before `replace`, and the replacement value needs `| safe` too.
- There is no JSON filter; `json_string` in `templates/components.html` escapes by hand.
- Whitespace in `templates/anchor-link.html` lands in front of heading text. Keep its trimming comment tags.

## Content

- `content/blog/**` — posts. The file path is the URL. Front matter is TOML.
- `content/projects/*.md` — projects, listed on `/projects` by `extra.card_sort_order`, highest first.
- `content/about.md` — the about page; profile fields are its `[extra]` values.

Rules that are easy to get wrong:

- **Every folder under `content/blog/` needs an `_index.md`** containing `transparent = true` and `render = false`. Without it, that folder's posts drop out of the blog list, tag pages, and feed while still building.
- **Dates are the author's local clock time, written with no time zone and no `Z`.** Do not convert them or apply a time zone in templates.
- Drafts (`draft = true`) are not built at all.
- With the blog sorted by date, `page.lower` is the newer post and `page.higher` the older.
- When asked to "add a project," create `content/projects/<slug>.md` with the front matter shown in the README.

## Templates

- `base.html` is the shell; every page template extends it.
- `partials/head_meta.html` produces all titles, descriptions, canonical URLs, Open Graph tags, and structured data. Page templates do not set their own.
- `components.html` and `icons.html` hold the reusable components. Two are called from Markdown content: `image`, and `clip` for short silent videos used in place of GIFs (converted with `scripts/gif_to_mp4.sh`, which needs ffmpeg locally).
- `post.html` rewrites Zola's footnote output (absolute links to in-page links, plus a heading) and fills the `<!-- toc -->` marker. Only posts get this; a footnote elsewhere would be uncorrected.
- `sitemap.xml` replaces Zola's built-in sitemap so its URLs match the canonical links from `head_meta.html` (no trailing slash) and leave out the `/page/1/` redirect stubs. Change the canonical form in both places or neither.
- Link with `page.path`, never `page.permalink`. Permalinks are absolute on the production domain and break Vercel previews.

## Things that must not change casually

- **Feed GUIDs.** `templates/feed.xml` emits item links and GUIDs without a trailing slash. Changing their form makes every feed reader re-announce every post.
- **URLs.** Posts are served at long-published URLs. Renaming one needs a redirect in `vercel.json`. Tag URLs are the exception: a renamed or retired tag is left to 404, with no redirect.
- **`static/static/`.** The doubled name is intentional: Zola copies `static/` to the site root, and assets have always been served under `/static/...`.
- **Security headers** in `vercel.json`. The content security policy allows inline scripts and `unsafe-eval` because the Godot web exports under `/static/games/` need them. `media-src 'self'` is what lets the `clip` component play video from this site; media hosted elsewhere is blocked. `zola serve` sends none of these headers, so a policy change can only be exercised on a Vercel deployment or a local server that adds them.

## Client scripts

`static/js/site.js` is the entry point, loaded with `<script type="module">`. It imports one file per feature (`theme-switch.js`, `mobile-nav.js`, `copy-buttons.js`, `search.js`) and calls each one's `init` function. To add a feature, add a file that exports an `init` function and import it there.

These are native browser modules with no bundler. An import path must be the file's real relative URL with its extension (`./search.js`), and each file is a separate request. Do not add a bundler or a build step for them.

## Search

`zola.toml` builds a JSON index (`fuse_json` format, though no Fuse library is used) that `static/js/search.js` fetches on first open. The index lists a page once per ancestor section and has no dates; the script dedupes by path. Matching is exact substring, not fuzzy.

## Tool versions

Zola, Tailwind, and Biome are each pinned by version and SHA-256 in `scripts/install_zola.sh` (Vercel's install step), `scripts/install_tailwind.sh`, and `scripts/install_biome.sh` (both local only). Change the version and hash together; Biome's version also appears in `biome.json`'s `$schema`.

## Generated / ignored

`public/` is build output and ignored. `static/css/site.css` is generated but committed. Game `.pck` and `.wasm` files are in Git LFS.
