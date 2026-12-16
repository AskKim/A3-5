SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: staging bridge documentation, 2026-12-15

**Last-Edited Timestamp:** 2026-12-16
**Job:** MISC-BRIDGE-DOC-1
**Branch:** `docs/misc-bridge-2026-12-15`
**Base:** fresh `origin/main` at `4601742cf3` (2026-12-16)
**Source:** Bea's two desk-box entries, 2026-12-15 17:03 and 17:04.
**Page:** [`docs/agent/team/MISC_BRIDGE.md`](../team/MISC_BRIDGE.md)

## PART 1 — FOR HUMANS

### The job and what was done

Wrote the staging bridge down for the next assistant in [`MISC_BRIDGE.md`](../team/MISC_BRIDGE.md),
in plain repo voice. It covers the second public repo `AskKim/Misc` and why it is a staging shelf and
not the record of truth; the `kim/` folder for files the owner downloads herself and
`staging/<job>/` with a `MANIFEST.md` naming each file and its destination in A3-5; the three
classes of job — token-bearing uses the bridge, neutral skips it, jobs that need running or seeing
never use it; the public-only limits and the private repo `AskKim/pedigree-private` for Kim's own
records under the rule "In is free, out is her word"; the chat-side rule to lift a file by its path,
copy it in, run the checks and land it, never treating a staged file as tested; and one line each for
the data-path shelves.

It also records the verdict on the tracked `tsconfig.tsbuildinfo`: it is TypeScript build debris and
should not be tracked at all, still holding three stale path strings from the removed reader. The
file was not deleted or changed; the owner calls it.

Linked from [`docs/agent/team/README.md`](../team/README.md) beside the repo and data rules and
indexed in `docs/README.md`; this state page is indexed in both `docs/README.md` and
`docs/agent/README.md`.

### Files touched

- New: `docs/agent/team/MISC_BRIDGE.md`
- New: `docs/agent/state/misc-bridge-doc-2026-12-15.md`
- Edited: `docs/agent/team/README.md` (link beside repo and data rules)
- Edited: `docs/README.md` (page row and state row)
- Edited: `docs/agent/README.md` (state row)
- Edited: `docs/agent/team/LANDED.md` (landing line)

No app code, test, prompt, gate, budget, ceiling or deploy file was touched. `tsconfig.tsbuildinfo`
was left untouched. No wire entry was signed.

### What is in flight and what waits

Nothing is in flight beyond landing this branch through the merge train. The only open call is the
owner's on `tsconfig.tsbuildinfo`: leave it or remove its tracking later.

### Next exact step

Queue `docs/misc-bridge-2026-12-15` through the merge train, confirm the commit is an ancestor of
`origin/main`, and record the landed merge in the report.

## PART 2 — FOR AI / DEVELOPERS

- Page: [`docs/agent/team/MISC_BRIDGE.md`](../team/MISC_BRIDGE.md); link added in
  [`docs/agent/team/README.md`](../team/README.md) PART 1 file list and PART 2 beside the repo rule.
- Index rows: `docs/README.md` (page row beside `team/README.md` and state row at the top of
  `Read this first`) and `docs/agent/README.md` (top of the `state/` table).
- `tsconfig.tsbuildinfo` is tracked on this base and still contains `evansPedigreeImporter` once and
  `pedigreeImportRouting` twice. Verdict: build debris, should not be tracked; left in place.
- Gates on the branch: `npm run audit:docs -- --check` PASS — 3958 files scanned, 69 READMEs, 0 findings; `npm run verify:gates` PASS — every gate in this half is green (coverage floor not run by this command); `npm run verify:agent-doc-links` PASS — 1956 Markdown links across 351 files resolve, 216 fragments match; `npm run check:doc-claims` PASS — 1225 sources read, every claimed path, script, route and page backed by the tree; `git diff --check` clean.
