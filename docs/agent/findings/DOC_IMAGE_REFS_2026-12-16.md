SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc image references after the screenshot cleanup (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `docs/missing-image-refs-2026-12-16`
**Base:** fresh `origin/main` at `799aa9f99` (checked out for this job)

## PART 1 — FOR HUMANS

**Nothing is broken.** Every image reference under `docs/` resolves to a file on fresh
`origin/main`.

- **Pages checked:** 457 Markdown pages under `docs/` (`.md` and `.markdown`).
- **Image references checked:** **1,036** references across 63 pages — 60 Markdown image
  syntax references (`![...](...)`) and 976 Markdown links (`[...](...)`) ending in `.png`,
  `.jpg`, `.jpeg`, `.webp` or `.gif`. They point at 911 distinct existing targets.
- **References pointing at missing files:** **0**.
- **Broken pages:** **0**. There are no broken pages to list and no missing target paths.
- **Other forms:** reference-style Markdown images/links with definitions are included in the
  1,036; HTML `<img>` tags in Markdown: 0; image-like references inside fenced code blocks: 0.

No current rules page or team page needed a fix. No dated state page or findings page has a
missing image target, so the dated-record list is empty and no dated page was edited. No page
under `docs/` was changed for this finding; the only additions are this page, its two README
index rows and the `LANDED.md` line.

### What was checked

All Markdown pages under `docs/` were read from a fresh checkout of `origin/main` `799aa9f99`
and scanned for:

1. Markdown image syntax (`![alt](target)`);
2. Markdown links whose target ends in `.png`, `.jpg`, `.jpeg`, `.webp` or `.gif`
   (case-insensitive), after dropping `#fragment` and `?query`;
3. Markdown reference-style uses with `[id]: target` definitions.

Targets were percent-decoded, resolved from the page's own folder (or from the repo root for a
leading `/`), and checked case-sensitively with a file-exists test. `http(s):`, `mailto:`,
`tel:`, `data:` and plain `#anchor` targets were skipped. The same pass looked for HTML
`<img src>` in Markdown and found none.

## PART 2 — FOR AI / DEVELOPERS

- **Tree checked:** fresh branch `docs/missing-image-refs-2026-12-16` cut from `origin/main`
  `799aa9f99`; no local edits before the scan.
- **Corpus:** 457 `.md`/`.markdown` files found by walking `docs/` recursively (including
  `docs/archive/`, `docs/plans/`, `docs/agent/state/` and `docs/agent/findings/`).
- **Matcher:** inline Markdown images/links with optional `<...>` angle target and optional
  quoted title; reference-style uses resolved from same-file `[id]: target` definitions;
  HTML `<img src="...">` checked separately (0 hits). Extensions checked: `.png`, `.jpg`,
  `.jpeg`, `.webp`, `.gif`. Fenced code blocks (``` / ~~~) were excluded (0 hits).
- **Counts:** `refs=1036` (`images=60`, `links=976`), `distinct_targets=911`,
  `pages_with_refs=63`, `missing=0`, `broken_pages=0`, `html_img=0`, `fenced_refs=0`.
- **Context:** the 2026-12-16 screenshot cleanup deleted 437 unreferenced images; this scan
  confirms no page under `docs/` still points at any deleted or otherwise missing image file.
- **Files changed:** `docs/agent/findings/DOC_IMAGE_REFS_2026-12-16.md`, rows in
  `docs/README.md` and `docs/agent/README.md`, and a `docs/agent/team/LANDED.md` line. No app
  code, test, gate, screenshot, deploy file, workflow, prompt, budget, ceiling, decision row
  or keeper data changed; no wire entry signed.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run check:doc-claims`, `npm run verify:gates` and `git diff --check` run on this branch.
- **Next exact step:** none for this check; nothing broken, nothing to restore.
