#!/usr/bin/env python3
"""Convert Contentlayer MDX under data/ into Zola Markdown under zola/content/.

Spike-only. data/ stays the source of truth; zola/content/ is wiped and
regenerated on every run, so never hand-edit the output.

Requires PyYAML. Run from anywhere: python3 zola/scripts/convert_content.py
"""
import json
import re
import shutil
import sys
from datetime import date, datetime
from pathlib import Path

import yaml

REPO = Path(__file__).resolve().parents[2]
DATA = REPO / "data"
CONTENT = REPO / "zola" / "content"

TOC_MARKER = "<!-- toc -->"
ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:\d{2})?)?$")


def main():
    warnings = []
    if CONTENT.exists():
        shutil.rmtree(CONTENT)

    blog_count = convert_blog(warnings)
    project_count = convert_projects(warnings)
    convert_about(warnings)

    print(f"converted {blog_count} posts, {project_count} projects, 1 about page")
    for warning in warnings:
        print(f"WARN {warning}", file=sys.stderr)
    return 1 if warnings else 0


def convert_blog(warnings):
    write_section(
        CONTENT / "blog",
        {
            "title": "Blog",
            "sort_by": "date",
            "paginate_by": 5,
            "paginate_path": "page",
            "template": "blog.html",
            "page_template": "post.html",
        },
    )
    sources = sorted((DATA / "blog").rglob("*.mdx"))
    for source in sources:
        meta, body = read_mdx(source)
        relative = source.relative_to(DATA / "blog").with_suffix(".md")
        if meta.get("layout") not in (None, "PostLayoutReduced"):
            warnings.append(f"{source}: layout {meta['layout']} has no Zola template")

        body, toc = convert_body(body, source, warnings)
        extra = {"images": meta.get("images"), "canonical_url": meta.get("canonicalUrl"), "toc": toc}
        front = {
            "title": meta["title"],
            "date": meta["date"],
            "updated": meta.get("lastmod"),
            "draft": meta.get("draft"),
            "description": meta.get("summary"),
        }
        write_page(CONTENT / "blog" / relative, front, {"tags": meta.get("tags")}, extra, body)

    write_transparent_subsections(CONTENT / "blog")
    return len(sources)


def convert_projects(warnings):
    write_section(
        CONTENT / "projects",
        {"title": "Projects", "template": "projects.html", "page_template": "project.html"},
    )
    sources = sorted((DATA / "projects").rglob("*.mdx"))
    for source in sources:
        meta, body = read_mdx(source)
        relative = source.relative_to(DATA / "projects").with_suffix(".md")
        body, _ = convert_body(body, source, warnings)
        extra = {
            "card_img": meta.get("cardImg"),
            "card_sort_order": meta["cardSortOrder"],
            "initial_demo": meta.get("initialDemo"),
            "current_demo": meta.get("currentDemo"),
            "images": meta.get("images"),
            "notes": meta.get("notes"),
        }
        front = {"title": meta["title"], "date": meta["date"], "description": meta.get("summary")}
        write_page(CONTENT / "projects" / relative, front, {}, extra, body)
    return len(sources)


def convert_about(warnings):
    source = DATA / "authors" / "default.mdx"
    meta, body = read_mdx(source)
    body, _ = convert_body(body, source, warnings)
    front = {"title": "About", "template": "about.html"}
    write_page(CONTENT / "about.md", front, {}, meta, body)


def read_mdx(path):
    _, front, body = path.read_text(encoding="utf-8").split("---", 2)
    return yaml.safe_load(front) or {}, body.lstrip("\n")


def convert_body(body, source, warnings):
    """Replace the two JSX components in use with a Tera component call and a TOC marker."""
    toc = None

    def replace_toc(match):
        nonlocal toc
        toc = parse_toc_props(match.group(1))
        return TOC_MARKER

    body = re.sub(r"<TOCInline\b(.*?)/>", replace_toc, body, flags=re.S)
    body = re.sub(r"<Image\b(.*?)/>", lambda m: image_component(m.group(1), source, warnings), body, flags=re.S)
    body = re.sub(r"^```(\w+)(?::(\S+))?(?: \{([\d,\- ]+)\})?$", code_fence, body, flags=re.M)
    warn_on_unconverted_syntax(body, source, warnings)
    return body, toc


def parse_toc_props(props):
    to_heading = re.search(r"toHeading=\{(\d+)\}", props)
    exclude = re.search(r"exclude=\{?['\"](.*?)['\"]\}?", props)
    return {
        "to_heading": int(to_heading.group(1)) if to_heading else 6,
        "exclude": exclude.group(1) if exclude else "",
        "collapse": bool(re.search(r"\bcollapse\b", props)),
    }


def image_component(props, source, warnings):
    """Zola 0.23 templates Markdown with Tera, whose component calls are JSX-like.

    <Image src="a" width={1} /> becomes {{ <image src="a" width={1} /> }}.
    """
    props = " ".join(props.split())
    if 'src="' not in props:
        warnings.append(f"{source}: <Image> without a src")
    return "{{ <image " + props + " /> }}"


def code_fence(match):
    """rehype-prism-plus `js:file.html {5-6,9}` becomes Zola `js,name=file.html,hl_lines=5-6 9`."""
    language, name, highlighted = match.groups()
    info = language
    if name:
        info += f",name={name}"
    if highlighted:
        info += ",hl_lines=" + " ".join(highlighted.replace(",", " ").split())
    return "```" + info


def warn_on_unconverted_syntax(body, source, warnings):
    prose = re.sub(r"```.*?```", "", body, flags=re.S)
    if re.search(r"<[A-Z]\w*", prose):
        warnings.append(f"{source}: JSX component left unconverted")
    if re.search(r"^(import|export) ", prose, flags=re.M):
        warnings.append(f"{source}: MDX import/export statement")
    # Zola renders content through Tera first, code fences included.
    if re.search(r"\{%|\{#|\{\{(?! <image )", body):
        warnings.append(f"{source}: Tera delimiter in content needs {{% raw %}}")


def write_transparent_subsections(root):
    """Nested directories pass their pages up to /blog and render no index of their own.

    Without an _index.md Zola treats pages in a subdirectory as orphans, which
    drops them from the blog listing; `render = false` keeps /blog/projects/
    a 404 like it is today.
    """
    for directory in sorted(p for p in root.rglob("*") if p.is_dir()):
        write_section(directory, {"transparent": True, "render": False})


def write_section(directory, front):
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "_index.md").write_text(front_matter(front, {}, {}), encoding="utf-8")


def write_page(path, front, taxonomies, extra, body):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(front_matter(front, taxonomies, extra) + "\n" + body, encoding="utf-8")


def front_matter(front, taxonomies, extra):
    lines = ["+++"]
    lines += toml_pairs(front)
    for table, values in (("taxonomies", taxonomies), ("extra", extra)):
        pairs = toml_pairs(values)
        if pairs:
            lines += ["", f"[{table}]"] + pairs
    lines.append("+++")
    return "\n".join(lines) + "\n"


def toml_pairs(values):
    return [f"{key} = {toml_value(value)}" for key, value in values.items() if value not in (None, "", [])]


def toml_value(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, str):
        if ISO_DATE.match(value):
            # Bare TOML datetimes let Zola sort and format them. The dates are the
            # author's local clock time; the source's `Z` wrongly labels them UTC,
            # so it is dropped rather than converted.
            return value.removesuffix("Z")
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, list):
        return "[" + ", ".join(toml_value(item) for item in value) + "]"
    if isinstance(value, dict):
        return "{ " + ", ".join(toml_pairs(value)) + " }"
    raise TypeError(f"no TOML mapping for {type(value).__name__}")


if __name__ == "__main__":
    sys.exit(main())
