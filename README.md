# Tomas's Site

The source for <https://www.tomaseychaner.com>: a static blog and project
showcase built with [Zola](https://www.getzola.org/) and styled with
[Tailwind CSS](https://tailwindcss.com/). There is no `package.json` and no
npm; the tools are single binaries pinned by version and checksum.

Vercel builds the site with Zola only. **Vercel does not run Tailwind**: it
serves `static/css/site.css` exactly as committed.

## Layout

| Path | What it holds |
| --- | --- |
| `content/` | Posts, projects, and the about page, as Markdown |
| `templates/` | Page templates ([Tera](https://keats.github.io/tera/)) |
| `styles/tailwind.css` | Stylesheet source: theme, fonts, and hand-written rules |
| `static/css/site.css` | Compiled stylesheet. Generated, but committed |
| `static/js/` | Client-side behavior, one file per feature: theme menu, mobile nav, copy buttons, search. `site.js` loads the rest |
| `static/static/` | Images, clips, favicons, and game demos, served at `/static/...` |
| `scripts/` | Install, build, and lint helpers |
| `biome.json` | Lint and format settings |
| `zola.toml` | Site settings, navigation links, and social links |
| `vercel.json` | Build commands and response headers |
| `public/` | Build output. Ignored by git |

## Local preview

```sh
zola serve
```

Serves the site at http://127.0.0.1:1111 and reloads on change. While changing
styles, also run this in a second terminal:

```sh
scripts/build_css.sh --watch
```

## Writing a post

Create a Markdown file under `content/blog/`. The file's path is its URL:
`content/blog/projects/godot/foo.md` is served at `/blog/projects/godot/foo`.

```toml
+++
title = "Post title"
date = 2026-01-05T19:30:00
description = "One-line summary, shown in lists, search, and the feed"

[taxonomies]
tags = ["godot", "devlog"]
+++
```

- **`date`** is your local clock time, with no time zone and no `Z`. It is
  shown as written.
- **`updated`** (optional) is the last-modified date.
- **`tags`** are shelves a reader would browse, not keywords. Reuse an existing
  tag, and add a new one only if a second post will plausibly share it. Each
  tag gets its own page and feed.
- **`summary`** (optional, under `[extra]`) replaces `description` in search
  results and link previews only. Use it when the description is a teaser:
  the teaser still shows in lists, search, and the feed, while the summary
  says plainly what the post covers, in about 155 characters or fewer.

  ```toml
  [extra]
  summary = "How Godot 3.5 HTML5 exports can share one engine .wasm file"
  ```
- **`draft = true`** keeps a post out of the build entirely.

### A new folder needs an `_index.md`

Every folder under `content/blog/` must contain an `_index.md` with exactly:

```toml
+++
transparent = true
render = false
+++
```

Without it, the posts in that folder still get pages but **vanish from the
blog list, tag pages, and feed**. `transparent` passes them up to `/blog`;
`render = false` keeps the folder from getting a page of its own.

### Table of contents

Put `<!-- toc -->` on its own line where the table should appear, and add its
options to the front matter:

```toml
[extra]
toc = { to_heading = 3, exclude = "Introduction", collapse = true }
```

- `to_heading`: deepest heading level to include (2 is `##`).
- `exclude`: one heading title to leave out. Use `""` for none.
- `collapse`: start closed.

### Images

```
{{ <image src="/static/images/articles/foo/bar.png" alt="Description" title="Hover text" width={825} height={412} /> }}
```

Numbers go in braces; text goes in quotes. Image files live under
`static/static/images/`. Plain Markdown images (`![alt](/static/...)`) work too.

### Clips (in place of GIFs)

A GIF works as an image, but it loops forever and cannot be paused. For
anything animated, convert it to a short silent video, which gets the
browser's own play/pause control and is usually several times smaller:

```sh
scripts/gif_to_mp4.sh recording.gif static/static/videos/post-name/recording.mp4
```

The script prints the clip's width and height. Then, in the post:

```
{{ <clip src="/static/videos/post-name/recording.mp4" alt="What the clip shows" width={600} height={338} /> }}
```

The clip starts paused, loops while playing, and is not downloaded in full
until someone presses play. Add `poster="/static/images/.../still.png"` to
show a still image first; iPhones can otherwise show an empty box until play
is pressed.

The script needs [ffmpeg](https://ffmpeg.org/) (`sudo apt install ffmpeg` on
Ubuntu). Only you run it; Vercel serves the committed `.mp4`.

### Code blocks

````
```gdscript,name=wall_slide.gd,hl_lines=5-6 9
````

`name` shows a file name on the block and `hl_lines` highlights lines; both are
optional. An unknown language fails the build. The color theme is
`[markdown.highlighting] theme` in `zola.toml`.

### Footnotes and alerts

Footnotes use standard Markdown (`[^1]` and `[^1]: text`) and are collected at
the end of the post.

Alerts are blockquotes whose first line is a tag:

```md
> [!TIP]
> Every line needs its own `>` or the alert becomes a plain blockquote.
```

The tags are `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, and `CAUTION`.

### Template syntax in posts

Zola runs every post through its template engine before Markdown, including
code blocks. A literal `{{`, `{%`, or `{#` in a post must be wrapped:

```
{% raw %}{{ this is shown as written }}{% endraw %}
```

## Adding a project

Create `content/projects/<slug>.md`:

```toml
+++
title = "Project name"
date = 2025-09-08T22:00:00
description = "Shown on the project card"

[extra]
card_sort_order = 10
card_img = "/static/images/project-cards/foo.png"
initial_demo = "/static/games/foo-initial/Foo.html"
current_demo = "https://example.com/foo"
images = ["/static/images/screenshots/foo/1.jpg"]
notes = ["Keyboard required"]
+++
```

- `card_sort_order` is required; the highest number is listed first.
- `card_img` should be 16:9.
- Everything else under `[extra]` is optional.

Godot web exports go under `static/static/games/`. Their `.pck` and `.wasm`
files are stored with Git LFS.

## Changing styles

Do this whenever you edit `styles/tailwind.css` **or add a Tailwind class to a
template or to a script in `static/js/`** that the site has not used before. Skip it and the
deploy succeeds but ships the old stylesheet, so the new class silently does
nothing.

1. Make the change.
2. Rebuild the stylesheet:

   ```sh
   scripts/build_css.sh
   ```

3. Check the page locally.
4. Commit `static/css/site.css` together with the change that needed it.

The pre-commit hook backs this up: when a commit stages a template, the
script, or the stylesheet source, it compiles a scratch copy and blocks the
commit if `static/css/site.css` does not match, telling you which of steps 2
and 4 was missed. It only works where the hook is enabled (see
[Setup](#setup)), and `git commit --no-verify` bypasses it.

Editing a post's Markdown never needs a rebuild.

Tailwind only generates classes it finds written out in `templates/` and
`static/js/`. A class name assembled at render time (`"h-" ~ size`) is not
found; spell every class out whole.

## Checking code

The scripts in `static/js/`, `styles/tailwind.css`, and the JSON config files
are linted and format-checked with [Biome](https://biomejs.dev/):

```sh
scripts/lint.sh
```

It exits non-zero if it finds a problem. To apply formatting and safe fixes:

```sh
scripts/lint.sh --write
```

A pre-commit hook runs the same check on staged files and blocks the commit
if it finds a problem. It also blocks a commit that would leave the compiled
stylesheet stale (see [Changing styles](#changing-styles)). A commit that
touches just posts passes straight through. Enable it once per
clone (see [Setup](#setup)); skip it for one commit with
`git commit --no-verify`.

There is no CI. Templates and Markdown are not checked; `zola build` is what
catches a broken template.

## Setup

- **Zola:** put the release pinned in `scripts/install_zola.sh` on your `PATH`
  as `zola`. That script is Vercel's install step and installs to `/tmp`.
- **Tailwind CLI** (Linux x64), checksum-verified, installed to `~/.local/bin`:

  ```sh
  scripts/install_tailwind.sh
  ```

- **Biome** (Linux x64), installed the same way:

  ```sh
  scripts/install_biome.sh
  ```

- **Git LFS**, for the game files: `git lfs install`.
- **Pre-commit hook**, after Biome and Tailwind are installed:

  ```sh
  scripts/install_hooks.sh
  ```

## Upgrading the tools

Each tool is pinned by version and SHA-256 in its install script. Change both
values together.

- **Zola:** `scripts/install_zola.sh`. Push, and Vercel uses the new version.
  Read the release notes first: Zola has made breaking template changes between
  minor versions.
- **Tailwind:** `scripts/install_tailwind.sh`. Rerun it, rerun `build_css.sh`,
  and commit the regenerated `site.css`.
- **Biome:** `scripts/install_biome.sh`, plus the version in `biome.json`'s
  `$schema` line. Rerun the script, then `scripts/lint.sh`; a new version can
  add rules that flag existing code.

## Deployment

Pushing to `master` deploys to production on Vercel; any other branch gets a
preview. `vercel.json` holds the install and build commands and the security
headers sent with every response.
