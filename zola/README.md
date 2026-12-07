# Zola site

The blog, built with [Zola](https://www.getzola.org/). Vercel builds it with
Zola only. **Vercel does not run Tailwind**: it serves `static/css/site.css`
exactly as committed.

## Changing styles

Do this whenever you edit `styles/tailwind.css` **or add a Tailwind class to a
template** that the site has not used before. Skip it and the deploy succeeds
but ships the old stylesheet, so the new class silently does nothing.

1. Make the change.
2. Rebuild the stylesheet:

   ```sh
   zola/scripts/build_css.sh
   ```

3. Check the page locally (see [Local preview](#local-preview)).
4. Commit `static/css/site.css` together with the change that needed it.

To tell whether a rebuild is pending, run step 2 and then `git status`. If
`zola/static/css/site.css` shows as modified, it was stale.

Editing a post's Markdown never needs a rebuild.

### What is scanned

Tailwind only generates classes it finds written out in `templates/` and
`static/js/`. A class name assembled at render time (`"h-" ~ size`) is not
found; spell every class out whole.

## Local preview

Two terminals, both from the repo root:

```sh
zola --root zola serve
```

```sh
zola/scripts/build_css.sh --watch
```

The first serves the site at http://127.0.0.1:1111 and reloads on change. The
second recompiles `site.css` on every save; it is only needed while changing
styles.

## Setup

- **Zola:** the version pinned in `scripts/install_zola.sh` (that script is
  Vercel's install step; locally, put the same release's `zola` binary on your
  `PATH`).
- **Tailwind CLI** (Linux x64), checksum-verified, installed to `~/.local/bin`:

  ```sh
  zola/scripts/install_tailwind.sh
  ```

## Upgrading

Each tool is pinned by version and SHA-256 in its install script. Change both
values together.

- **Zola:** `scripts/install_zola.sh`. Push, and Vercel uses the new version.
- **Tailwind:** `scripts/install_tailwind.sh`. Rerun it, rerun `build_css.sh`,
  and commit the regenerated `site.css`.
