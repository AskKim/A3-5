SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix tasks status words state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/fix-tasks-status-words-2026-12-15.md`](../state/fix-tasks-status-words-2026-12-15.md)
on fresh `origin/main` `7a35e65e9` (`7a35e65e9c5ed0700542fbf20df5cf330316afba`),
fetched on 2026-12-17. All 90 lines (78 non-blank; 5,838 bytes) were read in one pass;
no part was skipped. Every path, line reference, commit, check, proof quote, screenshot
claim and README row was checked against the current tree, git history and the existing
README rows. The reusable look/measure shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`
was read (HTTP 200, 13,510 bytes; 123 lines). No findings page existed for this state page
before this one, and no plan file or claim names it. The source page was not edited; docs
only. No code, copy, gate, script, test or workflow file changed.

**Result: 3 breaks; all 3 fixed, docs only — `3dc6b0d76`.** The Tasks screen does not use the hub's exact words for today and
done rows, `todayDateIso()` is called twice on a render rather than once, and the proof
counts are the 2026-12-15 measurements rather than current outputs.

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 14, 17-23 | The words `Overdue`, `Today` and `Completed` appeared on "the hub or Home agenda", and the Tasks rows use "the hub's words" with done rows showing `Completed`. | `src/components/speciesDashboard/TaskRowChrome.tsx:80-84` shows `Overdue: `, `Due ` and `No due date` on the hub, and its completed span says `Done`; Home agenda (`src/components/HomeSpeciesScreen.tsx:644-647`) shows `(Overdue)` and `(Today)`. The Tasks screen uses `Today: ` and a `Completed` badge, so only `Overdue: ` and `Due ` match the hub exactly. | Say the row follows the hub's `Overdue: ` and `Due ` strings, Home agenda's Today wording, and uses a `Completed` badge where the hub says `Done`; or drop "using the hub's words". | Fixed, docs only — `3dc6b0d76`. |
| 61 | "`todayDateIso()` is read once per render." | `src/components/TasksScreen.tsx:91` calls it for `todayIso`, but line 128 passes `todayDateIso()` to `useState(todayDateIso())`, which is evaluated on every render, and line 286 calls it again on save. The same three calls are at `47fb0cd99` lines 87, 97 and 139. Only the status day is read once per render. | Say the status day `todayIso` is read once per render; `todayDateIso()` is also called for the new-chore default and reset. | Fixed, docs only — `3dc6b0d76`. |
| 74-83 | Focused suites passed "48 tests"; build precache "128 entries / 4408.46 KiB"; `verify:chunks` had 620 static edges, largest 372 KiB (`index-BikwPVaz.js`), precache 128 / 4411 KiB, boot 1203 KiB; `audit:docs` scanned "2833 files, 68 READMEs". | On fresh main the same three focused files pass **75 tests** (at `47fb0cd99` they held 48: 7 + 14 + 27), build exits 0 with **129 entries / 4567.68 KiB**, `verify:chunks` exits 0 with **108 chunks, 630 static edges, 0 cycles, largest 371 KiB (`index-BN3xA4r2.js`), precache 129 entries / 4570 KiB, boot 25 chunks / 1213 KiB**, and `audit:docs -- --check` reports **4,818 files, 72 READMEs, 0 findings** before this page (4,819 with this page). | Label the quoted counts as the 2026-12-15 measurements, or refresh them to current counts; keep exit 0 and PASS. | Fixed, docs only — `3dc6b0d76`. |

### What matched

- **Shape and history:** SPDX header, title, `Last-Edited Timestamp: 2026-12-15`, both PART
  headings, 90 lines (78 non-blank; 5,838 bytes), blob
  `207f9169ecf9a625e89d859220ff304356db1694`. Its only commit is
  `ef6d5bd38` (2026-12-15T09:52:54Z), parent `47fb0cd99`. The fix commit `47fb0cd99`
  (2026-12-15T09:44:10Z) has parent `04e6b4cc1`.
- **Branch and landing:** chat branch `freebuff/1cbba776c6b896609b4b30cf` still exists on
  origin at `97ccfffcc` (2026-12-15T10:29:00Z), which contains `47fb0cd99` and
  `ef6d5bd38`. The work landed in `0cf29a9c8` (2026-12-15T10:39:08Z, parents `d0f395818`
  and `97ccfffcc`) through queue `queue-1797330970866-97ccfff`. The landing diff has 12
  files: the 3 in `47fb0cd99` (fix, test, KB) plus the 11 in `ef6d5bd38`, with
  `KNOWLEDGE_BASE.md` and the wire files shared across the chain.
- **Chat, plan and finding page:** no `docs/plans/` file or claim names this job in
  history, matching the direct `AR:` statement. `docs/agent/team/wire/bo.md:809-810`
  records the same branch, commit and tests. `docs/agent/findings/KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md:118-124`
  marks finding 3 fixed in `47fb0cd99`.
- **Code and test:** `src/components/TasksScreen.tsx` has the stated `dueTone`,
  `dueLabel` and `statusWordFor` functions; `dueLabel` returns `Overdue: …`, `Today: …`,
  `Due …`, `No due date` or the plain completed date; `statusWordFor` returns `Completed`,
  `Overdue`, `Today` or empty. The tick button uses the quoted `aria-label` template; a
  completed row shows the `Completed` badge beside the muted date and line-through title.
  The new test has the quoted name, renders the four rows, switches to `All`, and asserts
  the four visible strings and three accessible names. At `47fb0cd99` the suite has 7
  tests; current main has 16 tests in that file.
- **Screenshots:** all four files exist at the stated sizes: 390 × 844 for the two `390`
  images and 1280 × 900 for the two `1280` images. They show the `All` list with `Order
  feed` (`Overdue: Dec 10, 2026`), `Feed Briar` (`Today: Dec 15, 2026`), `Check first aid
  kit` (`No due date`), and `Groom Briar` with the `Completed` badge and strike-through;
  the `Done` images show `Groom Briar` with `Completed`. The 390 image stays inside its
  390 px frame; the exact `scrollWidth 380 = clientWidth 380` metric was not re-measured.
- **Register, KB and rows:** `copy-tasks-status-words` was at
  `src/domain/humanAttentionRegister.ts:567` before `47fb0cd99^` and is gone from the
  current register and `KNOWLEDGE_BASE.md`; `ef6d5bd38` deletes the 20-line register row
  and updates `KNOWLEDGE_BASE.md`. The source page row exists at `docs/README.md:336` and
  `docs/agent/README.md:253` (the page names only `docs/README.md`).
- **Preview note and scope:** `FREEBUFF.md:56-63` names the same two preview-tunnel console
  faults (first `manifest.webmanifest` 403 and the blocked Cloudflare beacon). The live
  browser console was not recaptured. The source page, code and tests support no real
  screen-reader or real-phone check.
- **Checks on current main:** `npx tsc --noEmit` exits 0, the three focused files pass 75
  tests, `npm run build` exits 0, `npm run verify:chunks` passes, and
  `npm run verify:gates` passes. Current counts are listed in break 3.

### Notes (not counted as breaks)

- **Merged branch still on origin (deletion candidate):** `freebuff/1cbba776c6b896609b4b30cf`
  still points at `97ccfffcc` on origin although its work is in main through `0cf29a9c8`.
  The source page names the branch but does not claim it was deleted; this is a
  housekeeping deletion candidate for a cleanup pass, not a page break. This docs-only fix
  did not delete the branch.
- **Extra README row:** `docs/agent/README.md:253` holds a row for this state page though
  the source page lists only `docs/README.md`; the row is accurate and the omission is not
  counted.
- **Existing keeper-walk wording:** the older findings page repeats "hub or Home agenda"
  in finding 3; this job did not edit that page. The wording in this state page is break 1.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `7a35e65e9c5ed0700542fbf20df5cf330316afba` (`7a35e65e9`),
fetched 2026-12-18T01:30:14Z (still 2026-12-17 Central). Source page 90 lines (78
non-blank; 5,838 bytes), blob `207f9169ecf9a625e89d859220ff304356db1694`; only commit
`ef6d5bd38` (2026-12-15T09:52:54Z), parent
`47fb0cd9966754e4e70f1a4f9e333dfc57924390`; parent of `47fb0cd99` is
`04e6b4cc100db541607ad447024ea4193b413202`. Read-only on the source page. Changed files
for this job: this findings page and one row in each of `docs/README.md` and
`docs/agent/README.md`. No source page, code, copy, gate, script, test or workflow changed.
No findings page existed for this state page before this one, and no plan file or claim
names it.

**Evidence read.** `docs/agent/state/fix-tasks-status-words-2026-12-15.md`;
`src/components/TasksScreen.tsx`; `src/components/__tests__/tasksScreen.render.test.tsx`;
`src/components/speciesDashboard/TaskRowChrome.tsx`; `src/components/HomeSpeciesScreen.tsx`;
`src/components/SpeciesHubBlocks.tsx`; `src/domain/humanAttentionRegister.ts`;
`KNOWLEDGE_BASE.md`; `docs/agent/findings/KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md`;
`docs/agent/team/wire/bo.md`; `docs/README.md`; `docs/agent/README.md`; `FREEBUFF.md`;
commits `47fb0cd99`, `ef6d5bd38`, `97ccfffcc`, `0cf29a9c8`; the reusable shape at
`https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| Work shape fetch | HTTP 200, 13,510 bytes (123 lines) |
| Source page stats | `wc -l -c`: 90 lines, 5,838 bytes; 78 non-blank; blob `207f9169ecf9a625e89d859220ff304356db1694` |
| Source page history | `git log`: only `ef6d5bd38` (2026-12-15T09:52:54Z), parent `47fb0cd99` |
| Fix commit probe | `git show 47fb0cd99`: 3 files (`KNOWLEDGE_BASE.md`, `TasksScreen.tsx`, task test), 7 tests in the task test at that commit |
| State commit probe | `git show ef6d5bd38`: 11 files including the state page, four screenshots, register row deletion, wire `bo.md`/`INDEX.md`, README row, KB and finding-3 update |
| Branch and landing probe | `git ls-remote origin refs/heads/freebuff/1cbba776c6b896609b4b30cf` returns `97ccfffcc`; landing merge `0cf29a9c8` (2026-12-15T10:39:08Z), queue `queue-1797330970866-97ccfff`, parents `d0f395818` + `97ccfffcc`; landing diff 12 files |
| Plan and claim probe | No `docs/plans/` path or current claim names the job; `git log --all -- docs/plans/` has no matching task-status plan path |
| Hub wording probe | `TaskRowChrome.tsx:80-84` uses `Overdue: `, `Due `, `No due date`; its completed span says `Done`; `HomeSpeciesScreen.tsx:644-647` shows `(Overdue)` / `(Today)` |
| Date-call probe | `TasksScreen.tsx:91,128,286`; at `47fb0cd99` lines 87, 97, 139 |
| Test probe | `npx vitest run` on the three stated files: 3 files passed, 75 tests passed; at `47fb0cd99` counts are 7 + 14 + 27 = 48 |
| Screenshot probe | `file`: 390-all and 390-done are 390 × 844; 1280-all and 1280-done are 1280 × 900; images viewed |
| Register/KB/finding/README probe | No `copy-tasks-status-words` in current register or KB; row was at register line 567 before `47fb0cd99^`; finding 3 fixed at KEEPER page line 118; rows at `docs/README.md:336` and `docs/agent/README.md:253` |
| FREEBUFF probe | `FREEBUFF.md:56-63` names `manifest.webmanifest → 403` and the blocked Cloudflare beacon |
| Current check probes | `npx tsc --noEmit` exit 0; `npm run build` exit 0 with PWA precache 129 entries (4567.68 KiB); `npm run verify:chunks` PASS (108 chunks, 630 static edges, 0 cycles, largest 371 KiB `index-BN3xA4r2.js`, precache 129 entries / 4570 KiB, boot 25 chunks / 1213 KiB); `npm run verify:gates` PASS |
| Audit and links probe | With this page and rows: `npm run audit:docs -- --check` 4,819 files, 72 READMEs, 0 findings (4,818 files before this page); `npm run verify:agent-doc-links` PASS 3,860 links / 625 files / 142 fragments |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX, title, Last-Edited date | Match; no break |
| 8-11 | PART 1 intro, finding 3 fixed, colour and line-through as second signal | Code, test and screenshots match; no break |
| 13-16 | What was wrong: colour-only states and tick button text | Historical defect matches parent and finding page; hub/Home wording begins break 1 at line 14; no other break |
| 17-23 | What changed: state words and hub wording | Labels, colours, badge and dates match; hub/Home wording is break 1 |
| 24-26 | Accessible labels and visible-word agreement | Code template and test's three names match; no break |
| 27-28 | Narrow row at 390 px | Screenshot is 390 × 844 and shows rows inside the frame; exact scrollWidth not re-measured; no break |
| 29-37 | Four screenshots and their descriptions | Files, dimensions and shown words match; no break |
| 38-39 | Register row deleted | Row existed before fix commit and is absent now; no break |
| 40-42 | Nothing waits on Kim; preview console errors | FREEBUFF lists both faults; console not recaptured; no break |
| 43-44 | Not checked: real screen reader and phone | Test asserts accessible names by role and DOM; no contradiction |
| 46-51 | PART 2 branch, fix commit, direct `AR:` brief, no plan, finding page | Branch and commits match history; no plan or claim; finding 3 fixed; no break |
| 53-61 | Code functions, aria-label, badge, date read | Functions and labels match; date read is break 2 at line 61 |
| 62-66 | New test, rows, assertions, red/green counts | Test name, rows and assertions match; 7 tests at fix commit; red-first count aligns with wire entry and was not rerun; no break |
| 67-68 | Register deletion and KB regeneration | Register row gone; KB changed in both commits; no break |
| 69-70 | Finding 3 marked fixed; `docs/README.md` row | Both present; no break |
| 72-83 | Proof command results | tsc, gates and PASS status match; focused, build, chunks and audit counts are stale (break 3) |
| 85-90 | Browser look, workspace and filter result | Screenshots match the four rows and filters; preview was not rerun; no break |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, and `git diff --check` run on this branch before landing;
results are in the landing report. Only this findings page and the two README rows were
added; the source state page, code, copy, gates, scripts and workflows were not edited.
