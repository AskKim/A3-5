SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — after-tag tidy archive batch (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `workorder-after-tag-tidy` PHASE A rows `docs/agent/state`, `docs/agent/findings` and `docs/agent/MEMORY_JOGGER.md` (since moved to `AskKim/buffy`). The owner waived the V3 tag start gate for this run.
**Base:** `AskKim/A3-5` branch `freebuff/407605bc7c013502b8314011` on fresh `origin/main` `b1400e276`.

## PART 1 — FOR HUMANS

Four old proof pages moved out of `AskKim/A3-5` into the public archive `AskKim/staging` under
`agent-archive/`. They are finished records of landed work that no rule, gate, open row or current
tag-readiness page reads. The A3-5 copies are gone; each moved page carries one line back to its old
A3-5 path, and both README indexes point at the staging copy.

| Page | Old A3-5 path | New home |
| --- | --- | --- |
| `DOC-CLAIMS-STALE-PATHS-2026-12-20.md` | `docs/agent/state/` | `AskKim/staging` `agent-archive/state/` |
| `google-oauth-redirect-setup-2026-12-19.md` | `docs/agent/state/` | `AskKim/staging` `agent-archive/state/` |
| `KEEPER-ERROR-MESSAGES_2026-12-20.md` | `docs/agent/findings/` | `AskKim/staging` `agent-archive/findings/` |
| `OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md` | `docs/agent/findings/` | `AskKim/staging` `agent-archive/findings/` |

Counts before and after (`git ls-files`):

| Folder | Tracked files before | Tracked files after | Markdown pages before | Markdown pages after |
| --- | ---: | ---: | ---: | ---: |
| `docs/agent/state/` | 244 | 243 | 17 | 16 |
| `docs/agent/findings/` | 68 | 66 | 29 | 27 |

The counts above include this new state page. `docs/agent/state/` holds 243 tracked files after the
move (227 images and 16 Markdown pages including this page, counted at 489a336f2); `docs/agent/findings/`
holds 66 (39 images and 27 Markdown pages).

What stayed in A3-5 and why:

- Keep pages named by a rule, gate or index: `ARCHIVE.md`, `MEMORY_MAP.md`, `MODULE_KEEP_OFF.md`,
  `REMAINING_WORK.md`, `SITE_FIELD_GUIDE.md`, `repeat-questions-2026-12-16.md` and every state page
  listed on `docs/agent/LIVE_DOCS.txt`.
- `w7-duplicate-helpers-2026-12-19.md` stays because the open `workorder-unlanded-branches-2026-12-20`
  rows name it as their home.
- All proof images stay for now. Old pages already archived in `AskKim/buffy` link to them through
  `AskKim/A3-5` blob URLs (65 Markdown pages in `AskKim/buffy` name `docs/agent/state/`), and the
  live findings pages `HERD_KEEPER_WALK_2026-12-19.md` and `CODE_REVIEW_IMAGES_2026-12-20.md` link
  their own image folders. Moving images needs the buffy links updated in the same batch.

`docs/agent/MEMORY_JOGGER.md` (since moved to `AskKim/buffy`) gained one line that names the archive home (`AskKim/staging`
`agent-archive/`), what stays in A3-5, and that nothing in staging lands by itself.

## PART 2 — FOR AI / DEVELOPERS

**Staging commit.** `AskKim/staging` `5a8f842` (archive commit `ef2fe31`) adds `agent-archive/README.md`
and the four pages under `agent-archive/state/` and `agent-archive/findings/`, each with one pointer
line back to its A3-5 path.

**A3-5 files changed.**

- Removed: the four pages in the table above.
- Updated index rows to the staging URLs: `docs/README.md`, `docs/agent/README.md`.
- Added this page's row to `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`.
- Added one archive line to `docs/agent/MEMORY_JOGGER.md`.
- Updated `docs/agent/state/ARCHIVE.md` with the staging archive batch and current counts.

**Selection rule.** A state or findings page was moved only when all of these held: it was tracked
under `docs/agent/state/` or `docs/agent/findings/`; it was not named in `docs/agent/LIVE_DOCS.txt`;
no file under `docs/agent/rules/`, `docs/agent/team/` (other than wire history), `docs/decisions/`,
`scripts/`, `src/`, `prompts/` or `.github/` named it; and no open `AskKim/staging` `plans/` row
named it. The images and the remaining pages did not pass the "no dangling link" rule and stayed.

**Checks.** Run from `AskKim/A3-5` on the change:

- `npm run audit:docs -- --check`
- `npm run verify:agent-doc-links`
- `npm run check:doc-claims` (one pre-existing failure, `docs/agent/state/MEMORY_MAP.md:244`, not from this change)
- `npm run verify:live-docs`
- `npm run verify:gates`
- `git diff --check`
