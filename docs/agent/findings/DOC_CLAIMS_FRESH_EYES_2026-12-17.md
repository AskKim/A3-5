SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc claims fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/DOC_CLAIMS.md`](../rules/DOC_CLAIMS.md) on fresh
`origin/main` `7da411ad2` (`7da411ad28d0b1be130c57de3f0a8a47340ef588`), fetched at the start of the
read on 2026-12-17 11:09 UTC (05:09 CST). All 79 lines (61 non-blank) were read word for word. Every
named path, command, skip, count and commit was checked against the tree, `scripts/check-doc-claims.ts`,
`scripts/lib/doc-claims.ts`, `src/app/__tests__/docClaims.test.ts`, `scripts/gates.json`, git history
and GitHub pull requests. The source page was not edited; no code or copy changed.

**Result: 7 breaks.**

**Fix status (2026-12-17):** all 7 breaks fixed in `8fddbb3fa`; none left open. The notes stay notes.

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 5-7 | After the 2026-12-13 story of the three promises: "That page lives only in an unmerged pull request." | The old promise is real: before `afdcfe989` (2026-12-13 10:37 UTC) the decisions ledger at `docs/decisions/decisions.json:1343`, the `src/app/moduleHiderIds.ts:12` header and the `scripts/verify-dev-preview-admin.ts:281` PASS line named the Storage Stress page, and `afdcfe989` corrected all three. But PR #27 "Add the Admin Storage Stress tool" merged on 2026-12-13 at 18:55:45 UTC. `src/components/StorageStressPage.tsx` is in the tree (`2d6b1c51d`, 2026-12-13); `docs/decisions/decisions.json:1345` now says "The Storage Stress page now lives in `src/components/StorageStressPage.tsx` and opens from the Admin room"; `src/app/moduleHiderIds.ts:12` says the same; `scripts/verify-dev-preview-admin.ts:281` names Storage Stress again in its PASS line. | "That page was in an unmerged pull request at the time (PR #27); it landed on 2026-12-13 in `src/components/StorageStressPage.tsx` and opens from the Admin room." |
| 17-20 | "On the tree that added this command it finds two, and both are true: `docs/agent/rules/COVERAGE.md` still names `src/domain/importers/pedigreeImportCore.ts` ... `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` tells a reader to run `npm run regen:entries` ... They are plan rows, not fixes here." | At `9acc93e11` (2026-12-13 11:05 UTC, which added the command at `docs/agent/DOC_CLAIMS.md`) the two flagged pages had their old names: `docs/agent/COVERAGE_DARK_LINES.md` (lines 215, 221-222 named the removed `src/domain/importers/pedigreeImportCore.ts`) and `docs/agent/SWEEP_ALREADY_RULED_OUT.md` (line 751 said to run `npm run regen:entries`). The `docs/agent/rules/` names and merged pages arrived later, in `9f4861165` and `ad82a13d3` on 2026-12-14. `517c906d1` (2026-12-13 11:16 UTC) fixed both claims: `docs/agent/rules/COVERAGE.md:257` says `pedigreeImportEngine.ts` "(then named `pedigreeImportCore.ts`; the cold-store rename renamed the file, not the code)", and `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md:795` says the ledger and its `npm run regen:entries` script "are gone from this tree". `docs/plans/workorder-stale-doc-claims.yaml` was deleted in `517c906d1`, so no plan row remains. The current report does not list either path. | "On the tree that added this command (2026-12-13 `9acc93e11`) it found two, and both were true: the then-named `docs/agent/COVERAGE_DARK_LINES.md` dated the removed `src/domain/importers/pedigreeImportCore.ts`, and the then-named `docs/agent/SWEEP_ALREADY_RULED_OUT.md` told a reader to run `npm run regen:entries`, which `package.json` does not define. Both were fixed the same day in `517c906d1`; the pages now live at `docs/agent/rules/COVERAGE.md` and `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`." |
| 72-73 | "Proof in both directions: on a scratch copy of the tree with one invented sentence added, it fails with all four shapes named; on the real tree it reports only the two true findings above." | On the 2026-12-17 tree, `npm run check:doc-claims` exits 1 with `FAIL — 27 claim(s) in 1389 source(s) name something the tree does not have`. All 27 are path claims in three pages: `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md:78,99` (the moved `docs/agent/team/RECAP_TEMPLATE.md`), `docs/agent/state/docs-move-batch-3-2026-12-17.md:19-41,66-67` (24 moved archive paths) and `docs/agent/team/LANDED.md:239` (the moved `docs/agent/team/CROSS_TALK_FINDINGS.md`). The scratch-copy run is not recorded in the tree; `src/app/__tests__/docClaims.test.ts` has 17 tests covering each of the four shapes and the skips separately. | "Proof in both directions: `docClaims.test.ts` names all four shapes and the absence, context, archive, output and plan skips. On the tree that added the command it reported the two findings above; on 2026-12-17 it reports 27 path claims in 1389 sources, all left behind by pages that moved out of the tree." |
| 40 | "`docs/**/*.md`, minus `docs/plans/`, `docs/archive/` and the `V4_CONCEPT_*` proposal set" | `scripts/check-doc-claims.ts:58` sets `SKIP_PAGES = [/^docs\/plans\//, /^docs\/archive\//, /^docs\/specs\//]`. The whole `docs/specs/` folder (15 files) is skipped, which also leaves out six current product specs: `ALPHA_TO_BETA_SPEC.md`, `BACKUP_RECOVERY_SPEC.md`, `BARN_UX_SPEC.md`, `LONG_WAY_OFF.md`, `LOSSLESS_IMPORTS_SPEC.md` and `SPECIES_AND_SHARING_SPEC.md`. Only the nine `V4_CONCEPT_*` files are the proposal set. | "`docs/**/*.md`, minus `docs/plans/`, `docs/archive/` and all of `docs/specs/` (the `V4_CONCEPT_*` proposals and the product specs)" and, in the Why column, "a spec page states a proposal or a product plan, not a current promise". |
| 10-11, 43 | "This command asks that question of the docs and of the checks' own pass lines" / "Every `console.log(` line in `scripts/` and `src/` | That is where the `verify-dev-preview-admin` lie was printed." | For code files the check reads only lines whose text includes the literal `console.log(` (`scripts/check-doc-claims.ts:150`), never the next line. The `verify-dev-preview-admin` PASS text that named Storage Stress is on `scripts/verify-dev-preview-admin.ts:281`, after `console.log(` on line 280; it had the same two-line shape at `afdcfe989^` and at `9acc93e11`. So that pass line's text is not read. `scripts/` and `src/` hold 289 `console.log(` matches, and the multi-line calls are the common shape. | "This command asks that question of the docs and of the lines containing `console.log(` in the checks." Row 43: "Every line containing `console.log(` in `scripts/` and `src/` (only that line is read; a message on the next line of a multi-line call is not, and the `verify-dev-preview-admin` PASS text sits there today)." |
| 42 | "The header comment of every `scripts/**` and `src/**` code file | That is where the `moduleHiderIds` lie was written." | `scripts/check-doc-claims.ts:60` sets `HEADER_LINES = 40`, and line 150 reads `index < HEADER_LINES` plus the `console.log(` lines. The source walk reads only `.ts` and `.tsx` files and skips test files (`scripts/check-doc-claims.ts:142-146`). Header comments run past line 40, for example `scripts/verify-reflow-browser.ts:41-45`, `scripts/pre-merge-check.ts:41-45` and `scripts/verify-sweep-parity.ts:41-45`; those lines are not read. | "The first 40 lines of every `scripts/**` and `src/**` `.ts`/`.tsx` code file (test files skipped)". |
| 53 | "\"the `<Name>` page/screen/tab/panel/tool/view\" | `src/` never mentions the name, outside the sentences that say it is absent." | `pageExists` in `scripts/lib/doc-claims.ts:230-239` passes a name when it is a single word in `GENERIC_PAGE_WORDS` (41 entries including home, admin, settings, storage, build and release) without any `src/` match, or when the first two words of a multi-word name occur in `srcText` (`words.slice(0, 2)`). So "the Storage Stress Detonator page" passes if `src/` mentions "storage stress" and never the full name. The absence-line filter in `scripts/check-doc-claims.ts:100-106` matches the page. | "`src/` never mentions the name (or the name is a single generic page word such as Admin, Settings or Storage, or its first two words appear in `src/`), outside the sentences that say it is absent." |

### What matched

- Page shape: the title `Doc claims — a page that names something the tree does not have`, both halves
  (PART 1 and PART 2) and the 79 lines (61 non-blank) match the docs contract. The page is already
  indexed at `docs/README.md:218` and `:529` and `docs/agent/README.md:140`. It has no Markdown links.
- Command and paths: `package.json:97` defines `"check:doc-claims": "tsx scripts/check-doc-claims.ts"`;
  `scripts/check-doc-claims.ts`, `scripts/lib/doc-claims.ts` and
  `src/app/__tests__/docClaims.test.ts` all exist. The test has 17 cases.
- Output and exit: `renderClaim` prints `file:line — kind claim "named": why`
  (`scripts/lib/doc-claims.ts:324-327`) and `summary` builds the PASS and FAIL lines (`:329-343`).
  `scripts/check-doc-claims.ts:187-190` prints one line per claim and calls
  `process.exit(result.ok ? 0 : 1)`. The observed run printed 27 claim lines and one FAIL line and
  exited 1.
- Not in the gates: `scripts/gates.json` has 57 entries and no `check:doc-claims` entry; the page's
  reason repeats the header comment in `scripts/check-doc-claims.ts:30-36`.
- Four shapes: the checked roots in `scripts/lib/doc-claims.ts:126-134` are exactly `docs/`, `src/`,
  `scripts/`, `public/`, `prompts/`, `android-wrapper/` and `.github/`; a path resolves from the
  citing folder, the root, or by file name (`pathExists`, `baseNames`); `npm run <name>` resolves an
  exact script or an unambiguous prefix (`scriptExists`); the `?route=` reachability check uses
  `REACHABILITY` (`:247`) and route names come from `DEEP_LINKABLE_ROUTE_NAMES` and
  `ROUTE_PATH_SLUGS` (`scripts/check-doc-claims.ts:81-84`); page names are matched with
  `PAGE_TOKEN` (`scripts/lib/doc-claims.ts:192-193`) for page, screen, tab, panel, tool and view.
- Skips: an absent sentence on the line or in the surrounding block skips the line (`:263-264`); an
  output or scratch path outside the checked roots is skipped (`checkablePath`, `:136-139`); a
  `docs/plans/` path is skipped (`:270-271`); test files are skipped
  (`scripts/check-doc-claims.ts:146`); the lines that say a thing is absent are removed from the
  `src/` evidence (`:100-106`); fenced blocks are toggled off (`:128-140`). Archived pages stay in
  the file set while their prose is not read (`CLAIM_FILE_SKIP_DIRS` vs `DOC_SOURCE_SKIP_DIRS`,
  `scripts/lib/doc-claims.ts:59-85`), and the test covers a true claim to an archived page.
- "What it cannot see": the check reads text only and tests existence, a script name, a route name
  and a `src/` mention, so the listed blind spots (external files, wrong-screen routes, empty
  pages, promises without one of the four shapes) match the code.
- 2026-12-13 history: at `afdcfe989^` the three named places did promise a Storage Stress page, and
  PR #27 "Add the Admin Storage Stress tool" was created on 2026-12-13 03:05:27 UTC and merged at
  18:55:45 UTC. The `9acc93e11` command addition and the `517c906d1` fixes both landed on 2026-12-13.
- `docs/README.md`, `AGENTS.md` and `ROADMAP.md` are top-level `*.md` files, matching the second
  table row.

### Notes (not counted as breaks)

- The skip regex is wider than the absence examples on lines 57-59: `ABSENCE`
  (`scripts/lib/doc-claims.ts:94-117`) also skips sentences with "will", "would", "should", "may",
  "might", "could", "must", "once", "moved", "renamed", "replaced", "split", "came from", "work
  order", "creation target", "template/other/another repository" and "pull request"/"PR #". The
  page's dash list reads as examples; left as a note because the stated aim is fewer false alarms.
- The context around a line is the whole blank-line-separated block (`blocksOf`,
  `scripts/check-doc-claims.ts:154-165`). A Markdown table without blank lines is one block, so a
  correction in any row skips every row, not one table row. Not counted.
- The `src/` evidence set is `src/` files ending `.ts`, `.tsx`, `.md` or `.json`
  (`scripts/check-doc-claims.ts:100-106`); one `src/**/*.css` file is not read. The page says "all of
  `src/`". Not counted.
- `PAGE_TOKEN` accepts "the", "a", "an", "this" or "that" before up to four capitalised words, while
  the page writes "the `<Name>`". Not counted.
- The page has no SPDX header and no `**Last-Edited Timestamp:**` line; `npm run audit:docs -- --check`
  passes on the page, and other rules pages carry SPDX. Not counted.
- The scratch-copy proof is not kept in the tree; `docClaims.test.ts` is the record that covers the
  four shapes and the skips.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `7da411ad28d0b1be130c57de3f0a8a47340ef588` (`7da411ad2`), fetched at
the start of the read on 2026-12-17 11:09 UTC. `docs/agent/rules/DOC_CLAIMS.md` is 79 lines (61
non-blank). It was created in `9acc93e11` on 2026-12-13 11:05:45 UTC at `docs/agent/DOC_CLAIMS.md`
and last changed in `ad82a13d3` on 2026-12-14 16:24:22 UTC ("docs: sort `docs/agent/` into state,
rules, findings and reports"); the page history also has `9f4861165` on 2026-12-14. The read was
docs only and left the source page untouched.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin main`, `git rev-parse origin/main` | `7da411ad28d0b1be130c57de3f0a8a47340ef588` at read start |
| `wc -l` and non-blank count on `DOC_CLAIMS.md` | 79 lines, 61 non-blank |
| `git log` on `docs/agent/rules/DOC_CLAIMS.md` | `9acc93e11` 2026-12-13 11:05:45 UTC, `9f4861165` 2026-12-14, `ad82a13d3` 2026-12-14 16:24:22 UTC; `git show 9acc93e11:docs/agent/DOC_CLAIMS.md` has the page at `docs/agent/DOC_CLAIMS.md` |
| `npm run check:doc-claims` | exit 1; `FAIL — 27 claim(s) in 1389 source(s)`; 27 path claims in `RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md` (2), `docs/agent/state/docs-move-batch-3-2026-12-17.md` (24) and `docs/agent/team/LANDED.md` (1) |
| `package.json`, `scripts/gates.json` | `check:doc-claims` at `package.json:97`; 57 gate entries, no `check:doc-claims` entry |
| `scripts/check-doc-claims.ts` probes | `SKIP_PAGES` line 58 includes `/^docs\/specs\//`; `HEADER_LINES = 40` line 60; source read condition `index < HEADER_LINES \|\| text.includes('console.log(')` line 150; test skip line 146; `process.exit(result.ok ? 0 : 1)` line 190 |
| `scripts/lib/doc-claims.ts` probes | `ABSENCE` lines 94-117; `CHECKED_ROOTS` lines 126-134; `GENERIC_PAGE_WORDS` lines 151-182; `pageExists` lines 230-239; `REACHABILITY` line 247; `renderClaim` lines 324-327; `summary` lines 329-343 |
| `src/app/__tests__/docClaims.test.ts` | 17 `it(` cases covering the four shapes, absence and context, archived path, output path, plan path, report shape and summary |
| Git history probes | `afdcfe989^` names Storage Stress at `decisions.json:1343`, `moduleHiderIds.ts:12` and `verify-dev-preview-admin.ts:281`; `afdcfe989` (2026-12-13 10:37 UTC) corrects them; `2d6b1c51d` adds `src/components/StorageStressPage.tsx` on 2026-12-13; `517c906d1` (2026-12-13 11:16 UTC) fixes the two claims and deletes the stale-doc-claims plan file; `9f4861165` and `ad82a13d3` rename and sort the pages |
| GitHub PR listing (`AskKim/A3-5`, query "Storage Stress") | PR #27 "Add the Admin Storage Stress tool": created 2026-12-13T03:05:27Z, merged 2026-12-13T18:55:45Z; PR #34 "Keep Admin on in the owner's dev build": merged 2026-12-13T07:49:01Z |
| Current-tree probes | `src/components/StorageStressPage.tsx` exists; `docs/decisions/decisions.json:1345` says the page "now lives in `src/components/StorageStressPage.tsx`"; `src/app/moduleHiderIds.ts:12` says the same; `scripts/verify-dev-preview-admin.ts:281` names Storage Stress; `docs/specs/` has 15 files (9 `V4_CONCEPT_*`, 6 other specs) |
| `grep` counts | 289 `console.log(` matches in `scripts/` and `src/`; 3 files account for the 27 report claims |
| Doc and code reads | `DOC_CLAIMS.md`, `scripts/check-doc-claims.ts`, `scripts/lib/doc-claims.ts`, `src/app/__tests__/docClaims.test.ts`, `docs/agent/rules/COVERAGE.md`, `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`, `docs/decisions/decisions.json`, `src/app/moduleHiderIds.ts`, `scripts/verify-dev-preview-admin.ts`, `docs/agent/state/docs-move-batch-3-2026-12-17.md`, `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md`, `docs/agent/team/LANDED.md` |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-3 | Title and PART 1 heading | match |
| 5-8 | 2026-12-13 Storage Stress promises and unmerged pull request | break at 6-7: page is now in the tree and PR #27 merged 2026-12-13 |
| 10-11 | The command asks the question of docs and checks' pass lines | break at 10-11: multi-line `console.log(` messages are not read |
| 12-14 | Command block `npm run check:doc-claims` | match; script exists |
| 16-17 | One line per claim, non-zero exit | match |
| 17-20 | Tree that added command found two true findings | break: wrong page names for that tree; both claims fixed in `517c906d1`; plan row gone |
| 22-25 | Not in gates and why | match; no gate entry, header repeats the reason |
| 27-31 | What it cannot see | match to the text and existence checks |
| 33-36 | PART 2 heading, script, rules and test paths | match; all three files exist |
| 38-44 | It reads table | break at 40 (all of `docs/specs/` skipped), 42 (first 40 lines only), 43 (line-only `console.log(` read); row 44 noted |
| 46-53 | Four claim shapes | match except break at 53 (generic word and two-word head passes) |
| 55-67 | Skip list | match on absence, context, output/scratch, plans, test files, absence lines in evidence; notes on regex breadth and block size |
| 69-70 | Fenced code block skipped | match; toggle in `scripts/check-doc-claims.ts:128-140` |
| 72-73 | Proof in both directions | break: current report has 27 claims in 1389 sources, not two; scratch-copy run is not recorded |
| 75-77 | Fenced example sentence | match; fenced and skipped, and it names all four shapes |
| 79 | When to run it | advice only |

**Checks for this findings page.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`
and `git diff --check` run on this branch before landing; results are in the landing report. No page
edit, code or copy change was made in this read.
