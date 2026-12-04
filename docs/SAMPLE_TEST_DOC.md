SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Sample test doc

**Last-Edited:** 2026-12-04

## PART 1 — FOR HUMANS

This is a deliberately small sample document. It exists to prove the path a documentation change takes
from a working tree to `main`: write the page, add it to the index, run the gates, land it. Nothing in
the application reads it, and it can be deleted once the path is confirmed.

## PART 2 — FOR AI / DEVELOPERS

Purpose: a documentation-only smoke test of the landing flow. It changes no source, no build input and
no runtime behaviour.

What it exercises:

1. **Doc gates** — `audit:docs -- --check` requires both audience halves on a `docs/` page, in this
   order, and requires the page to be listed in `docs/README.md`.
2. **Landing gates** — the same `npm run verify` row a code change runs, so a docs-only landing still
   proves the tree rather than skipping the check.
3. **The landing window** — push a branch, let the two required checks (`preflight`,
   `Validate Workflows, Protected Folders & Architecture`) report green on that sha, then
   fast-forward `main` to the same commit.

Deleting this page means deleting its bullet in `docs/README.md` in the same change; `audit:docs`
fails an index entry that names a page the tree no longer has, and a page the index never names.
