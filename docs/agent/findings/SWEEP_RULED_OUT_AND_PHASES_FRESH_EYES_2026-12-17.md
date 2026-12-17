SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Sweep ruled out and phases fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`](../rules/SWEEP_RULED_OUT_AND_PHASES.md) on fresh
`origin/main` `4aa4db85b` (`4aa4db85bd0102988a074e781cf5f87f0940c27f`), fetched 2026-12-17. All 894
lines (777 non-blank) were read in four passes before judging. Paths, file names, commands, gates,
counts, quoted wording and pointers were checked against the tree, workflows, scripts, tests,
package scripts, the archived sources in `AskKim/buffy`, live commands and probes. The source page
was not edited; no code or copy changed. The page names no bridge repository: its only AskKim text
is the SPDX lines, and its `AskKim/buffy` archive pointers resolve (`archive/agent/` holds both
`SWEEP_ALREADY_RULED_OUT.md` and `FULL_SWEEP_PHASES.md`).

**Result: 7 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 105, 724 | `verify:sweep-parity` counts "36 chained gates"; line 724 repeats "(36 chained gates)" in the re-verify command. | `npm run verify:sweep-parity` prints `PASS — 59 chain gate(s) all run in CI and reachable from the full-sweep table, 67 CI command(s) accounted for, 20 named in the sweep, 8 build-only.` `scripts/gates.json` holds 57 gate entries. The count has grown since the archive tip; the live command already reports the current count. | Say 59 chain gates (or drop the hard count and let `npm run verify:sweep-parity` report it). |
| 113, 181, 715 | "7 open plan files, 0 live claims, 1 quiet claim"; line 715 says `npm run verify:plans` reads "7 plan files … at this tip". | `npm run verify:plans` prints `[verify:plans] PLANS mine=none claimed=0 quiet=1 open=18`, with one quiet claim (`android-sign-in-return`, `c24f845`) and four worked-unclaimed plans named. `docs/plans/*.yaml` has 18 files. The 0 live claims and 1 quiet claim match; the plan count is 18, not 7. | Say 18 open plan files (0 live claims, 1 quiet claim), or remove the count. |
| 152, 218, 221, 776 | Line 152 says `HUMAN_ACK.md` (the page was retired on 2026-12-09) "are now part of `scripts/post-git-merge.sh`"; line 221 says "both renders now live in the merge path"; line 776 expects `grep -c 'human-ack.mjs'` to answer 1. | `HUMAN_ACK.md` and `docs/HUMAN_ACK.md` are absent, `scripts/human-ack.mjs` and `scripts/human-ack.ts` are absent, and `package.json` has no `human-ack` or `verify:human-ack` script. `scripts/post-git-merge.sh` has 0 `human-ack.mjs` matches and renders `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`, the agent primers and the rules receipt instead. The retired-page note contradicts "are now part of". | Keep the IMP-600 row in past tense and remove `HUMAN_ACK.md` from the current render path and tripwire; the merge path now renders the knowledge base and the other current documents, not `human-ack`. |
| 152 | `scripts/pre-merge-check.ts` refuses stale renders "naming the five commands that fix them". | `scripts/pre-merge-check.ts:331-334` prints four commands: `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`, `npm run knowledge:write` and `npm run regen:agent-config`, then "commit the result before pushing." | Say four commands, or let the message name them without a count. |
| 740-742 | "Every path this page names resolves on the landing tip with one deliberate exception the page itself marks as absent: `src/engine/storage/sqliteOpfsVfsAdapter.ts` … treat any other miss as a stale row." | Many paths the page names do not resolve in this tree: `IMPROVEMENTS.md`, `HUMAN_ACK.md`, `PROMPT_CHANGES.md`, `src/domain/improvementRegistry.ts`, `src/domain/improvements/entries/imp-612.ts`, `src/domain/improvements/rationales.ts` and `src/domain/improvements/prose/imp-612.ts` are gone after the 2026-12-04/2026-12-09 retirements; `SWEEP_ALREADY_RULED_OUT.md` and `FULL_SWEEP_PHASES.md` live in `AskKim/buffy` under `archive/agent/`, not this tree. `src/domain/models.ts` exists, but the `addDaysIso` guard the page places there is now in `src/domain/models/helpers.ts:195-197`. | Qualify the sentence to current paths, or name the retired and archived paths as additional deliberate exceptions instead of saying there is only one. |
| 754-781 (and 795) | The tripwire says it reads `origin/main`'s objects directly and gives expected counts, including the improvement-registry entries, rationales, `models.ts` guard and two `post-git-merge.sh` greps. Line 795 then says the ledger and `npm run regen:entries` are gone from this tree. | `git ls-files 'src/domain/improvements/*'` returns 0 files, so all 13 improvement-registry/entries/rationales tripwire commands return 0 or fail (for example `git ls-tree --name-only origin/main src/domain/improvements/entries/ \| grep -cE 'imp-57[5689]'` answers 0, expected 4; `git show origin/main:src/domain/improvements/rationales.ts` fails with `path … does not exist in 'origin/main'`). `git show origin/main:src/domain/models.ts \| grep -c "if (!Number.isFinite(daysOffset)) return '';"` answers 0 (expected 1; the guard is at `src/domain/models/helpers.ts:197`). On `scripts/post-git-merge.sh`, `knowledge:write` matches 3 lines (expected 1) and `human-ack.mjs` matches 0 (expected 1). The other tripwire checks still match their expected counts. | Remove or mark the retired improvement-registry commands and update the `models.ts`, `post-git-merge.sh` and `human-ack` checks to current paths and counts; do not tell readers to inspect objects that line 795 says are gone. |
| 705-707 | `buildMultiSpeciesAgenda` in `src/domain/calendarExport.ts` keeps the shape-only check "around lines 707 and 736". | `buildMultiSpeciesAgenda` begins at `src/domain/calendarExport.ts:788`; the two shape-only `continue` guards are at `:829` (`task.dueDateIso`) and `:864` (`b.expectedDueDateIso`). The behavior it describes (impossible dates still reach the agenda) is still true; the line pointers are stale. | Point at lines 829 and 864, or drop the line numbers and name the two guards. |

**Fix status — fixed in `1453d8aed` (2026-12-17):** on fresh `origin/main` `2258499e5`, all seven
breaks were re-measured or re-read immediately before editing, all seven still reproduced, and the
source page only was fixed in `1453d8aed`. Dated archive figures (475 test files, 4,600 tests, 121
chunks, 152 precache entries, 262 inventory files, 34 workflows, etc.) were left as the dated record.

| Break | Status | What changed in the source page |
| --- | --- | --- |
| 1 — gate count (105, 724) | Fixed in `1453d8aed` | Both lines now say 59 chained gates, matching `npm run verify:sweep-parity` on `2258499e5`. |
| 2 — open plan count (113, 181, 715) | Fixed in `1453d8aed` | Lines 113 and 715 now say 18 open plan files; line 181 drops the stale 7 count while keeping its dated 65-row measurement. |
| 3 — HUMAN_ACK in merge path/tripwire (152, 218, 221, 776) | Fixed in `1453d8aed` | Line 152 now names only `KNOWLEDGE_BASE.md` as the current merge-path render and records `HUMAN_ACK.md` as retired; line 221 says the derived-document render; the `human-ack.mjs` tripwire line is removed. Line 218 stays as the past-tense record. |
| 4 — five commands (152) | Fixed in `1453d8aed` | Lines 152 and 219 now say four commands; line 219 was another live copy of the same count, found on re-read. |
| 5 — every-path claim (740-742) | Fixed in `1453d8aed` | Lines 740-742 now qualify current paths and name the retired/archive-only paths and `sqliteOpfsVfsAdapter.ts` as exceptions; line 160 updates the IMP-588 production path to `src/domain/models/helpers.ts`. |
| 6 — tripwire block stale (754-781, 795) | Fixed in `1453d8aed` | Removed the retired improvement-registry and human-ack tripwire lines and added a short retired note; `models.ts` check now reads `src/domain/models/helpers.ts`; `post-git-merge.sh` `knowledge:write` count is 3; the restore sentence is past tense; the ledger-gone note at 795 stands. All remaining tripwire commands match their expected counts on `2258499e5`. |
| 7 — agenda line pointers (705-707) | Fixed in `1453d8aed` | Lines 706-707 now point at `src/domain/calendarExport.ts` lines 829 and 864. |

No break was moot.

### What matched

- Shape, indexes and pointers: SPDX header on lines 1-2, title on line 4, both wrapper PART
  headings (lines 6 and 20) and inline SPDX pairs for Part A (45-46) and Part B (802-803); 894
  lines, 777 non-blank. The Contents links open `#part-a` and `#part-b`, whose `<a id>` anchors are
  on lines 39 and 798; the only Markdown link, Part B's Phase 2 pointer to
  `./SWEEP_RULED_OUT_AND_PHASES.md#part-a` (line 877), resolves. The source page is indexed in the
  rules tables of `docs/README.md` and `docs/agent/README.md`.
- Archive sources and bridge name: the GitHub API for `AskKim/buffy/contents/archive/agent`
  returned 200 with 21 entries including `SWEEP_ALREADY_RULED_OUT.md` (86,122 bytes) and
  `FULL_SWEEP_PHASES.md` (6,324 bytes). A diff against both archived files shows only the heading
  demotion, the deliberate `HUMAN_ACK` retirement notes and the Part B pointer rewrite described on
  lines 32-34; the wrapper calls the body "verbatim" despite those small edits (noted, not counted
  as a factual break). No `AskKim/Misc` or `AskKim/staging` reference appears; only SPDX `AskKim`
  and the `AskKim/buffy` archive path.
- Dated Part B evidence: commit `fe71eb90` exists; its tree has 34 `.github/workflows/*.yml`
  files, matching line 824's "all 34 workflow files parsed" at that tip. The GitHub API returns
  run `47536229256` as `Build Android APK`, conclusion `success`, created
  `2026-12-05T15:26:38Z`, matching line 27 and Phase 2. Current `.github/workflows` has 49 files;
  the page dates the 34 figure to 2026-12-03, so this is not counted as a break. The referenced
  workflows `ci.yml`, `guardrails.yml`, `preflight.yml`, `security-audit.yml`, `release.yml` and
  `build-android-apk.yml` all exist.
- Current commands and scripts: `npm run verify:decisions` PASS (109 decisions),
  `npm run verify:merge-integrity` PASS (the history leg skips in this shallow clone),
  `npm run verify:inventory` PASS (357 listed files), and `npm run verify:versions` PASS (12
  checks, `0.1.0-alpha.3`) all exist and run. All 21 unique test paths named across the page exist
  (the re-verify block and witness rows), including `mergeIntegrityAudit.test.ts`,
  `calendarImportSettings.test.ts`, `postGitMergeHook.test.ts` and `exportersRegistry.test.ts`.
  `docs/FULL_SWEEP_SKILL.md`, `docs/agent/rules/FULL_SWEEP_RUNBOOK.md` and
  `docs/agent/state/REMAINING_WORK.md` exist; `AGENTS.md` "Full sweep" names the same runbook and
  mirror. `package.json` has `verify:modules`, `verify:android`, `verify:reflow-browser`,
  `verify:merge-integrity`, `pre-merge:check`, `knowledge:write`, `build`, `dev` and `preflight:lint`;
  the Phase 2 file `docs/plans/suggestions-backlog.md` exists. The dev server config sets
  `host: '0.0.0.0'` and default port 3000 (`vite.config.ts:1155-1159`), matching Phase 3.
- Other current checks: `.nvmrc` is `22` and `package.json` `engines.node` is `>=22` (the page says
  "a bare major"; `.nvmrc` is the bare `22`, while `engines.node` is a range that admits 22 —
  wording note, not counted). `git ls-files | grep -c '[^ -~]'` answers 0, matching the rescan
  claim. `src/app/moduleHiderIds.ts:257` still exports `hiddenModuleIdsForBuild` and
  `src/app/__tests__/hiddenAuditBuild.test.ts` exists, matching the `hiddenAuditBuild` note.
  `scripts/post-git-merge.sh` and `scripts/pre-merge-check.ts` exist; `RENDERED_PATHS` and
  `staleRenders` exist in the latter. `src/domain/syncOutbox/merge.ts` exists with
  `mergeDeltaOperations`.
- Dated archive figures (not counted): the "Verified state at this tip" table is measured at the
  archive's old tip and the page itself warns "A later tip invalidates the numbers, not the
  commands." Current figures differ (for example, `verify:inventory` now reports 357 files, not
  262; the suite has 803 test files on disk, not 475; 49 workflows, not 34; and the current gate
  count is 59, not 36). The live claims `0 live claims` and `1 quiet claim` still match
  `verify:plans`; only the stale plan count and the live re-verify count are counted above.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on fresh `origin/main` `4aa4db85bd0102988a074e781cf5f87f0940c27f` at 2026-12-17
20:03 UTC (14:03 CST), before editing this findings page. All 894 lines of
`docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` were read in four chunks; the source page was not
edited. Only this findings page and the two README rows are changed.

**Evidence read.** `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`; `.github/workflows/` (49
files, plus the 34-file tree at `fe71eb90`); `scripts/pre-merge-check.ts`,
`scripts/post-git-merge.sh`, `scripts/verify-sweep-parity.ts`, `scripts/gates.json`,
`scripts/verify-merge-integrity.ts`, `scripts/lib/merge-integrity.ts`,
`scripts/verify-inventory.ts`,
`src/domain/models/helpers.ts`, `src/domain/calendarExport.ts`, `src/app/moduleHiderIds.ts`,
`src/domain/syncOutbox/merge.ts`, `package.json`, `.nvmrc`, `AGENTS.md`,
`docs/FULL_SWEEP_SKILL.md`, `docs/agent/rules/FULL_SWEEP_RUNBOOK.md`,
`docs/agent/state/REMAINING_WORK.md`, and the archived sources in `AskKim/buffy/archive/agent/`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rules loaded and receipt refreshed |
| `git fetch -q origin +refs/heads/main:refs/remotes/origin/main`, `git merge --ff-only origin/main` | fresh tip `4aa4db85b` (`4aa4db85bd0102988a074e781cf5f87f0940c27f`) |
| `wc -l docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`; `grep -c .` | 894 lines, 777 non-blank |
| `npm run verify:sweep-parity` | PASS; 59 chain gates, 67 CI commands, 20 named in sweep, 8 build-only |
| `npm run verify:plans` | `PLANS mine=none claimed=0 quiet=1 open=18`; quiet claim `android-sign-in-return` (`c24f845`, 64h); four worked-unclaimed plans named |
| `npm run verify:inventory`; `npm run verify:decisions`; `npm run verify:versions`; `npm run verify:merge-integrity` | 357 listed files PASS; 109 decisions PASS; 12 checks PASS; merge-integrity PASS with shallow history skip |
| tripwire replay against `origin/main` | all 13 `src/domain/improvements/**` tripwire commands return 0 or fatal; `models.ts` guard grep 0 (expected 1; guard at `models/helpers.ts:197`); post-git-merge `knowledge:write` 3 (expected 1), `human-ack.mjs` 0 (expected 1); the other existing-file tripwire checks still match their expected counts |
| `git ls-files 'src/domain/improvements/*'`; `git ls-files \| grep -c '[^ -~]'` | 0 improvements files; 0 non-ASCII paths |
| HUMAN_ACK checks | `HUMAN_ACK.md`, `docs/HUMAN_ACK.md`, `scripts/human-ack.mjs`, `scripts/human-ack.ts` absent; no `human-ack`/`verify:human-ack` npm script; `post-git-merge.sh` has no human-ack step |
| `scripts/pre-merge-check.ts:331-334` | stale-render message names four commands and "commit the result" |
| `src/domain/calendarExport.ts` agenda lines | function starts at `:788`; shape-only guards at `:829` and `:864` |
| `git show fe71eb90:.github/workflows` count; GitHub run `47536229256`; archive API | 34 workflows at `fe71eb90`; run success `2026-12-05T15:26:38Z`; `AskKim/buffy/archive/agent/` 200 with both source files |
| `git show origin/main:src/app/moduleHiderIds.ts`; `hiddenAuditBuild.test.ts` | `hiddenModuleIdsForBuild` exported at `:257`; test exists |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-44 | Wrapper SPDX, PART headings, part table, archive pointers, Contents and anchors, bridge names | match; both archive files exist in `AskKim/buffy`; no bridge repo name; Contents anchors exist |
| 45-97 | Part A inline SPDX, title, PART headings, project description and layers | match; product/version/scaffold claims align with `package.json` and gates; no bridge name |
| 98-137 | Verified state table and gate/build/proof rows | dated figures match old archive framing; break 1 at lines 105/724 and break 2 at lines 113/181/715; 262 inventory figure is dated, noted not counted |
| 138-223 | Landed fixes, witness table, ruled-out table | witness test paths exist; break 3 at 152/218/221/776 and break 4 at 152; most historical claims are dated records |
| 224-480 | hiddenAudit note, leads, closed red-tip, rescans, merge-integrity forward work | match; export/test paths exist; merge-integrity script/lib exist and PASS |
| 481-638 | Rescans at unfindable ref, bad cutoff, older ref, non-ASCII name, stale-base record loss | match; `mergeIntegrityAudit.test.ts` and related paths exist; non-ASCII count 0; historical tips remain dated |
| 639-718 | Still open, next entry points, plans bullet, agenda, chunk budgets | break 2 at 715; break 7 at 705-707; `syncOutbox/merge.ts`, `REMAINING_WORK.md` and `suggestions-backlog.md` exist; dated plan rows remain archived |
| 719-743 | Re-verify block and every-path sentence | break 1 at 724; break 5 at 740-742; `verify:decisions`, `verify:inventory`, `verify:gates` exist; all 21 unique test paths exist |
| 744-799 | Tripwire block, landing-merge warning, restore advice, ledger-gone note | break 3 at 776 and break 6 at 754-781/795; `scripts/pre-merge-check.ts` and `post-git-merge.sh` exist; deleted improvement-registry paths remain absent |
| 800-894 | Part B inline SPDX, no-root recipe, Phase 2 table, Phase 3 steps | match; `fe71eb90` has 34 workflows; Android run matches; Phase 2 workflows and Phase 3 dev host/port check; `.nvmrc` 22 and `engines.node >=22` (wording note) |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, workflow or copy; only this
findings page and the two README rows were added.
