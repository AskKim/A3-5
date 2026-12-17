SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Misc bridge fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/team/MISC_BRIDGE.md`](../team/MISC_BRIDGE.md) on fresh
`origin/main` `d72f3fa42` (`d72f3fa42bc7d765d853de556731033b02e2c375`). All 145 lines (112 non-blank)
were read. Each repo name, path and rule was checked against `AskKim/Misc`, `AskKim/buffy`,
`AskKim/pedigree-private`, the memory jogger and the Dev Chat Box artifact (revision 224). The page
was not edited; no code or copy changed.

**Result: 4 breaks.**

**Fix status (2026-12-17, commit `aef3784ad`).** All four breaks are fixed in [`MISC_BRIDGE.md`](../team/MISC_BRIDGE.md) in `aef3784ad`; the read below is kept as written. No code or copy changed.

| Line | What the page says | What the tree and box show | Fix in one sentence |
| --- | --- | --- | --- |
| 17-20 (also 71-72, 89-90, 135) | Living, non-load-bearing docs and ideas go in `AskKim/buffy`; every assistant may add and edit pages there; the old `kim/` folder is gone. | The Dev Chat Box artifact (revision 224), entry 2026-12-16 19:44 by Bea from Kim, says `AskKim/buffy` carries non-structural docs, **the wire (free for assistants to write) and each assistant's chat logs**, public and sanitized. The `AskKim/buffy` README instead lists living docs, ideas, agent working docs and audit reports; its tree has no wire or chat-log folder, and `docs/agent/team/wire/` is still in A3-5. Decision `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later` calls the wire and ask move a plan, not done. The old `kim/` folder is gone from both repos (`AskKim/Misc` commit `8c784c005`). | Name the full `AskKim/buffy` role the README has (living docs, ideas, agent working docs, audits) and mark the box's wire and chat-log move as pending until the tree has it, or correct the box line with Kim. |
| 24-27, 63-65, 104-114 | Each job has one `MANIFEST.md` with one row per file. Every row names exactly three things: the exact bridge source path `staging/<job>/<file>`, the exact A3-5 destination path, and the small edits written out in that row. | All four live manifests (`staging/after-tag-tidy-2026-12-15/MANIFEST.md`, `staging/cold-start-page-2026-12-15/MANIFEST.md`, `staging/jogger-lines-2026-12-15/MANIFEST.md`, `staging/windows-workorder-rebuild-2026-12-15/MANIFEST.md`) use a two-column table with the source file name only (`START_FAST.md`, `MEMORY_JOGGER.md`, `workorder-...yaml`) and destination notes like `(new)` or `(overwrite)`. Small edits sit in prose sections below or beside the table (cold-start steps, windows section 2, jogger before/after); after-tag says `No other file changes`. None has a third column or the full `staging/<job>/...` source path. The updated `staging/README.md` says only that the manifest lists source path, destination path and any small exact edits. | Describe the live two-column manifest shape with edits in prose, or enforce the three-column shape on the shelf and write each manifest that way. |
| 24, 91-92 | `staging/<job>/` holds one job's files plus one `MANIFEST.md`; `staging/README.md` states the same rule. | `AskKim/Misc` has five job folders. Four hold a `MANIFEST.md`. `staging/resume-briefs-2026-12-16/` holds only `RESUME.md` and no `MANIFEST.md` (added in `402af3452`). `staging/README.md` also says every job folder holds one `MANIFEST.md`, but the live shelf does not. | Say every job should have one `MANIFEST.md` and add or name the exception for `staging/resume-briefs-2026-12-16/`, or state what a manifest-less brief folder is. |
| 27-29, 42-43, 92, 98-101 | A chat's brief comes down to: open the manifest, copy files, apply written edits, run checks and land; the page says `staging/README.md` states the same rule. | `AskKim/Misc` `staging/README.md` was updated in `4f48f6e33` (2026-12-17 02:02 UTC; box entry 20:19 names it) and now says: "Staging works best with a `WO:` brief. The work-order reply names the work order and says complete, and the landing chat then places the files." `WORKING_TOGETHER.md` rule 3 also says pre-staged batches use `WO:`. The page does not mention the `WO:` brief or its reply. | Add that staging works best with a `WO:` brief whose reply names the work order and says complete before the landing chat places the files. |

**Fix status by row (2026-12-17).** Each break is fixed in `aef3784ad`:

- Lines 17-20 (also 71-72, 89-90, 135) — fixed in `aef3784ad`: the page now names the `AskKim/buffy` rename from `AskKim/Docs`, what the buffy README and tree hold today (living docs, ideas, agent working docs and audit reports), and that the wire and ask line stay in A3-5 while their move to buffy is a plan, not done.
- Lines 24-27, 63-65, 104-114 — fixed in `aef3784ad`: the page now describes the live two-column manifest table with the source file name only, `(new)` or `(overwrite)` destination notes, and small edits in prose below the table; the chat-side rule lifts files by name and makes only the prose edits.
- Lines 24, 91-92 — fixed in `aef3784ad`: the page now says each job is meant to have one `MANIFEST.md` and names `staging/resume-briefs-2026-12-16/` (only `RESUME.md`) as the live exception.
- Lines 27-29, 42-43, 92, 98-101 — fixed in `aef3784ad`: the page now states that staging works best with a `WO:` brief whose reply names the work order and says complete, and the landing chat then places the files.

### What matched

- All 145 lines (112 non-blank) were read. Every repo name in the page is current and exists:
  `AskKim/Misc` (public), `AskKim/buffy` (public, renamed from `AskKim/Docs` on 2026-12-16; the old
  `AskKim/Docs` URL redirects to the same repo id 1499356397), `AskKim/A3-5`, and
  `AskKim/pedigree-private` (private; connected GitHub shows it created 2026-12-13, description
  private samples). The page writes no old repo name.
- `kim/` is gone from both `AskKim/Misc` and `AskKim/buffy`; `AskKim/Misc` commit `8c784c005` removed
  its `kim/` folder, and the `AskKim/buffy` tree has none. Line 20 sits in the buffy paragraph but
  refers to the removed Misc folder; the fact is true.
- `AskKim/Misc` `staging/README.md` exists. Its three job classes (use, neutral, never), public limit,
  privacy rule and four data-path shelves match the page, except the `WO:` brief rule (break 4). Its
  manifest guidance does not require the three-column shape the page describes (break 2).
- `todo/README.md`, `todo/bea.md`, `todo/bo.md` and `todo/casey.md` exist. The README and the page
  agree on one pad per assistant (`bea`, `bo`, `casey`), owner-only writes, working memory and not the
  record. `MEMORY_JOGGER.md` lines 41-42 and the box entries agree.
- `logs/README.md`, `logs/check.mjs`, `logs/bea/2026-W51.md`, `logs/bo/2026-W51.md` and
  `logs/casey/2026-W51.md` exist. In a temporary copy, `logs/check.mjs` passed on all three weekly
  files. The README and the page agree on one folder per assistant (`bea`, `bo`, `casey`), four weekly
  files first in first out, append-only, and recovery-only with no routine poll read.
- The memory jogger (`docs/agent/MEMORY_JOGGER.md` lines 39-42) agrees with the page on living docs
  and ideas in `AskKim/buffy`, waiting files in `AskKim/Misc` `staging/<job>/`, scratch pads at
  `todo/<assistant>.md` (`bea`, `bo`, `casey`), and recovery logs at `logs/<assistant>/` (`bo`,
  `bea`, `casey`). It agrees with the page, not with the box, on the wire and chat logs.
- The job-class table and the three-class list match `staging/README.md`. The public limits and the
  private rule "in is free, out is her word" match `staging/README.md`, `START_AS_A_NEW_ASSISTANT.md`
  and `START_FAST.md`. Both public repos are public and the private repo is private.
- The build-cache section matches the tree: `.gitignore:9` ignores `tsconfig.tsbuildinfo`, and
  `git ls-files` shows it untracked. The local cache file in this workspace is 82,435 bytes and holds
  `evansPedigreeImporter` once and `pedigreeImportRouting` twice, as lines 142-145 say.

### Notes (not counted as breaks)

- `MISC_BRIDGE.md` was last changed in `a1df5e1c0` at 2026-12-16 16:24 UTC. `AskKim/Misc`
  `staging/README.md` was rewritten later, in `4f48f6e33` at 2026-12-17 02:02 UTC. The page's
  `Last-Edited` date and its line 92 point at the older rule text.
- `AskKim/Misc` also holds `bridge-write-test.md` at its root and `staging/README.md` inside
  `staging/`; the page does not name either file, which is not wrong.
- The build cache is not tracked, so a fresh clone has no `tsconfig.tsbuildinfo` until a TypeScript
  build writes one. The three-string count is true of the ignored local file in this workspace, not
  of the repo.
- If the page is changed to match the box's wire and chat-log line, `MEMORY_JOGGER.md` lines 39-40
  will need the same change, unless Kim corrects the box line instead.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `d72f3fa42bc7d765d853de556731033b02e2c375` (`d72f3fa42`), fetched at
the start of the read. `docs/agent/team/MISC_BRIDGE.md` is 145 lines (112 non-blank) and was last
changed in `a1df5e1c065998c0a80560fddd150a1a0afda978` on 2026-12-16 16:24:23 UTC. External snapshots:
`AskKim/Misc` `main` at `4f48f6e33b0d4a2a1b3b434d3e6782a507413e62` (latest commit `4f48f6e33`,
2026-12-17 02:02:15 UTC); `AskKim/buffy` `main` at
`8d653ae4a15c900ef12215c32e925f00319c4942` (latest commit `8d653ae4a`, 2026-12-17 04:34:39 UTC);
Dev Chat Box artifact `01a270b8-36f0-795a-962c-6d5382f430b9`, revision 224, updated 2026-12-17
04:24:56 UTC. Read-only on `MISC_BRIDGE.md`; docs only.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.e3956f0e850f.json` |
| `npm run plans:sync` | PASS; 1 live claim, 1 stale warning (`workorder-android-sign-in-return`) |
| `git fetch origin main` and `git switch -c misc-bridge-fresh-eyes-2026-12-17` | branch at fresh `origin/main` `d72f3fa42` |
| `wc -l` and non-blank count on `MISC_BRIDGE.md` | 145 lines, 112 non-blank |
| GitHub tree and raw reads for `AskKim/Misc` and `AskKim/buffy` | full trees at `4f48f6e33` and `8d653ae4a`; all READMEs, manifests, `logs/check.mjs` and `RESUME.md` read |
| Connected GitHub repo checks | `AskKim/Misc` public; `AskKim/buffy` public; `AskKim/pedigree-private` private, created 2026-12-13 |
| Dev Chat Box artifact read (revision 224), blocks 47-53 | read entries 2026-12-16 19:44, 20:19, 22:06, 22:12 and 22:24 CST |
| Temporary `logs/check.mjs` probe on three `2026-W51.md` files | PASS on `bea`, `bo` and `casey`; exit 0 each; temp folder removed |
| `git ls-files tsconfig.tsbuildinfo`, `git check-ignore -v tsconfig.tsbuildinfo`, local grep | untracked; ignored at `.gitignore:9`; local file 82,435 bytes with `evansPedigreeImporter` once and `pedigreeImportRouting` twice |
| `AskKim/Docs` repository lookup | HTTP redirect to repo id 1499356397, the current `AskKim/buffy` repo id |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX header, title, `Last-Edited` date | match |
| 8-20 | what the bridge is, buffy home, assistant edit right, old `kim/` gone | break at 17-20 (box says buffy also carries wire and chat logs; page and README list only docs/ideas plus working docs/audits; tree has no wire or chat logs); repo names current; `kim/` gone |
| 22-35 | staging folder and manifest, todo pads, recovery logs | breaks at 24-27 and 104-114 (manifest row shape), 24 and 91-92 (missing manifest); todo and logs paths/rules match |
| 37-51 | three classes of job | matches `staging/README.md`; brief description omits `WO:` (break at 27-29 etc.) |
| 53-59 | public limits and private repo rule | match `staging/README.md`, `START_AS_A_NEW_ASSISTANT.md`; private repo exists |
| 61-65 | chat-side lift, copy, edits and land rule | break at 63-64 (edits written in that row); rest matches |
| 67-76 | data-path shelves | repo names and roles current; buffy role break at 71-72 |
| 78-81 | build cache | `.gitignore:9` ignores it; untracked; no cache re-added |
| 83-102 | Part 2 repo, living docs, staging, todo, logs, landing, chat rule | breaks at 91-92 (missing manifest; staging README rule) and 98-101 (`WO:` brief omitted); other points match |
| 104-114 | `MANIFEST.md` three-column shape | break at 104-114 (live manifests are two-column with prose edits) |
| 116-122 | job classes table | matches `staging/README.md` |
| 124-130 | limits and private repo | match `staging/README.md`; private repo exists |
| 132-138 | data-path shelves | repo names current; buffy role break at 135 |
| 140-145 | build cache | matches `.gitignore` and local ignored cache counts |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No page edit, code or copy change.
