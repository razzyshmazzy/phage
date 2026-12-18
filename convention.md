# Post Conventions

Conventions for adding posts to this Jekyll blog.

## Location

- Published posts live in `_posts/`.
- Draft/raw posts can be staged in `new/` and moved into `_posts/` once formatted.
- Post images live in `assets/img/`.

## Filename

```
YYYY-MM-DD-name-of-work.md
```

- Date prefix is the publish date in ISO order.
- Name of work is the title, lowercased, with spaces replaced by hyphens and articles kept (e.g. `the-prince-and-the-pauper`).

Examples:
- `2024-09-10-the-prince-and-the-pauper.md`
- `2026-11-27-you-are-absolutely-right.md`

## Front matter

Every post starts with a YAML front matter block:

```yaml
---
title: "Title Case Title"
date: YYYY-MM-DD
image: /assets/img/<name>.png
---
```

- `title` — in quotes, Title Case.
- `date` — ISO format (`YYYY-MM-DD`).
- `image` — absolute path from the site root, pointing into `assets/img/`.

## Body

- Do not repeat the title as a heading in the body; it is rendered from front matter.
- The body begins directly after the front matter.
- Prose posts: paragraphs separated by a blank line.
- Poetry posts: use two trailing spaces at the end of a line to force a line break within a stanza; separate stanzas with a blank line.

## Images

- Place the image file in `assets/img/`.
- Reference it from the post's `image:` front matter field as `/assets/img/<name>.png`.
