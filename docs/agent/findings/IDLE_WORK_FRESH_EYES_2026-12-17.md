SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Idle work fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/state/IDLE_WORK.md`](../state/IDLE_WORK.md) on fresh
`origin/main` `63cd7d176` (`63cd7d17668ec06ecba7bbf15f6bee242a26da6a`). All 246 lines (126 non-blank)
were read word for word. Every named file, path, directory, job, commit, count, quoted check and
landed-fix claim was checked against the tree, the linked findings and state pages, the test files,
`docs/decisions/decisions.json`, `package.json` and git history. The source page was not edited; no
code or copy changed.

**Result: 18 breaks.**

**Fix status (2026-12-17, commit `0e5349f66`):** all 18 breaks are fixed in
[`docs/agent/state/IDLE_WORK.md`](../state/IDLE_WORK.md) in `0e5349f66`; none was moot and none is left
open. The fix also updates job 41's next-job line for job 42, which was marked Done 2026-12-17 after
this read. The read below is kept as written.

**Fix status by break (2026-12-17, commit `0e5349f66`, fresh `origin/main` `f6421636d`).**

| Break | Lines | Status | Commit |
| --- | --- | --- | --- |
| 1 | 24 | fixed | `0e5349f66` |
| 2 | 44 | fixed | `0e5349f66` |
| 3 | 92 | fixed | `0e5349f66` |
| 4 | 96 | fixed | `0e5349f66` |
| 5 | 96 | fixed | `0e5349f66` |
| 6 | 102 | fixed | `0e5349f66` |
| 7 | 112 | fixed | `0e5349f66` |
| 8 | 122 | fixed | `0e5349f66` |
| 9 | 142 | fixed | `0e5349f66` |
| 10 | 146, 246 | fixed | `0e5349f66` |
| 11 | 148 | fixed | `0e5349f66` |
| 12 | 150 | fixed | `0e5349f66` |
| 13 | 152 | fixed | `0e5349f66` |
| 14 | 160 | fixed | `0e5349f66` |
| 15 | 164 | fixed | `0e5349f66` |
| 16 | 164 | fixed | `0e5349f66` |
| 17 | 166 | fixed | `0e5349f66` |
| 18 | 246 | fixed | `0e5349f66` |

- Fresh main moved past the read basis: job 42 is now **Done 2026-12-17**, so the page has 40 Done
  marks (9 / 5 / 15 / 11) and 30 open jobs. The date note adds 2026-12-17 (break 1), and job 41's
  "Next job: job 42 remains open." became "Next job: job 42 was done 2026-12-17." in the same
  commit. Job 42's "Next job revealed: none named; job 43 remains open." still holds.
- Break 7 now says the badge decision is applied at `src/components/pedigree/PedigreeCanvas.tsx:195`
  in `29566336e`, pinned by `names what the chart badge count counts and never shows bare ARBA Reg (15)`
  in `src/components/__tests__/pedigreeScreenModes.render.test.tsx:446`. Break 12 now says the
  same-animal save is refused (`604c71fc9`) and quotes the adapter-only check at
  `crossTabLockAndReload.test.ts:415`; `TWO_TABS.md:25,96,174` were re-read to confirm both.
- Only `docs/agent/state/IDLE_WORK.md` changed in the fix commit; no app code, copy, test, decision
  row or other rules page changed.
- Checks after the fix: `npm run audit:docs -- --check` PASS (4,663 files, 70 READMEs, 0 findings);
  `npm run verify:agent-doc-links` PASS (3,312 links across 518 files, 140 fragments);
  `git diff --check` PASS.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 24 | "dated on each mark (2026-12-14, 2026-12-15 and 2026-12-16)" | 10 Done marks are dated 2026-12-17 (jobs 1, 2, 7, 18, 27, 36, 38, 39, 40, 41); the 39 Done marks split 9 / 5 / 15 / 10 across 2026-12-14 to 2026-12-17. | Add 2026-12-17: "(2026-12-14, 2026-12-15, 2026-12-16 and 2026-12-17)". |
| 44 | "That is six rules." | Pass three has seven rule paragraphs (lines 46, 48, 50, 52, 54, 56, 58), the seventh being "If a job cannot be finished inside one chat turn, it stops at a written stopping point...". | Change to "That is seven rules." (or "six rules and one stopping-point rule"). |
| 92 (job 9) | "28 screenshots under `docs/agent/state/messy-data-2026-12-16/`" | The directory holds 30 PNGs and `MESSY_DATA_2026-12-16.md` links all 30; `7c479548c` added the two fix screenshots after the job. | Say "30 screenshots". |
| 96 (job 11) | "with a field table and 34 screenshots naming nine seams" | `docs/agent/state/module-seams-2026-12-16/` holds 50 PNGs and `MODULE_SEAMS_2026-12-16.md` links 50; `79dd7be89` added 16 fix screenshots for `SEAM-11-1` and `SEAM-11-2`. | Say "50 screenshots" (34 from the walk plus 16 fix shots). |
| 96 (job 11) | "Next job revealed: idle-work job 13 (the QR handoff), still open." | Job 13 at line 100 is **Done 2026-12-16**; the `QR_HANDOFF_2026-12-16.md` page is on main (`62d646e96`). | Change "still open" to "done 2026-12-16". |
| 102 (job 14) | "35 screenshots." | `docs/agent/state/offline-inventory-2026-12-16/` holds 36 PNGs and `OFFLINE_INVENTORY_2026-12-16.md` links 36. | Say "36 screenshots". |
| 112 (job 19) | "1 is still hittable (`ARBA Reg (15)` on the Pedigree chart toolbar — the wording decision row `2026-12-14-arba-reg-badge-names-the-thing` is not applied in `PedigreeCanvas.tsx:193`)" | `decisions.json:1431` holds the active row with `where` = `src/components/pedigree/PedigreeCanvas.tsx`; that file moved under `pedigree/` and at lines 193-195 shows `${count} things to fix in the 3-gen tree` (or plain `ARBA Reg`), never bare `ARBA Reg (15)`. Applied in `29566336e`, pinned by `names what the chart badge count counts and never shows bare ARBA Reg (15)` at `src/components/__tests__/pedigreeScreenModes.render.test.tsx:446`. | Say the badge decision is applied in `src/components/pedigree/PedigreeCanvas.tsx:195` (`29566336e`; check `names what the chart badge count counts and never shows bare ARBA Reg (15)`), not still hittable at `PedigreeCanvas.tsx:193`. |
| 122 (job 22) | "46 screenshots." | `docs/agent/state/one-animal-among-2000-2026-12-16/` holds 22 PNGs and `ONE_ANIMAL_AMONG_2000_2026-12-16.md` links 22; `cba13e83d` deleted 24 unreferenced shots from the 46-file set. | Say "22 screenshots" (24 of the 46 were deleted as unreferenced in `cba13e83d`). |
| 142 (job 29) | "13 rows over 7 stored fields dropped on restore (defect `DD-RESTORE-1`, not fixed in this branch)" | Fixed 2026-12-16 in `347d42592` (`fix(restore): carry the seven DD-RESTORE-1 fields through restore`); `DATA_DICTIONARY_2026-12-16.md` marks the defect fixed. | Change "not fixed in this branch" to "fixed in `347d42592`". |
| 146, 246 | "harness ... (18 checks)" (line 146); "page holds six numbered defects and 18 checks" (line 246) | `src/storage/__tests__/durabilityKillPoints.test.ts` holds 19 `it` tests; `DURABILITY_KILL_POINTS.md:23` says "19 checks; the last one was added by the full-disk job, 31"; `bfc85157b` added the full-disk check. | Change 18 to 19 in both places. |
| 148 (job 31) | "The check is `the full disk — refuses the save, keeps the complete old herd, and saves the same animal once there is room`" | No test has that title: the describe block at line 247 is `the full disk — an animal added when the device has no room (job 31)` and the `it` at line 248 is `refuses the save, keeps the complete old herd, and saves the same animal once there is room`. | Quote the `it` title `refuses the save, keeps the complete old herd, and saves the same animal once there is room` (without the describe label). |
| 150 (job 32) | "the same animal edited in both ends as the later save's version — a silent whole-record win, now pinned by `shows a silent last-write win when the same animal is edited in two tabs` in `src/storage/__tests__/crossTabLockAndReload.test.ts`" | `TWO_TABS.md:25` now says the second same-animal save stops, and line 96 records the silent whole-record win closed in `604c71fc9` (2026-12-14); `crossTabLockAndReload.test.ts:415` is `stores the later write when two tabs edit the same animal directly at the adapter` (adapter-only; its comment says the version refusal lives in the store save). The quoted check does not exist. | Replace with: the same animal edited in both is refused (`604c71fc9`), while the adapter-only later write is pinned by `stores the later write when two tabs edit the same animal directly at the adapter`. |
| 152 (job 33) | "`keeps one row when Save is pressed twice quickly`" | The `it` title at `durabilityKillPoints.test.ts:199` is `keeps one row when Save is pressed twice quickly with the same record`; the second quoted title is exact. | Add "with the same record". |
| 160 (job 37) | "the check `a backup file missing one byte — refuses a byte cut from the end, and a byte cut from the middle`" | The `it` title at `durabilityKillPoints.test.ts:509` is `refuses a byte cut from the end, and a byte cut from the middle, without touching the herd`; its describe block at line 508 is `a backup file missing one byte`. | Quote the full `it` title `refuses a byte cut from the end, and a byte cut from the middle, without touching the herd` (or add "without touching the herd"). |
| 164 (job 39) | "**Done 2026-12-17 — done condition NOT met as a general guarantee.** An app update arriving during a save. Proved by ..." — the entry has no done-when clause. | Pass one line 30 says every entry says what must be true at the end; `APP_UPDATE_DURING_SAVE_2026-12-17.md:10` quotes the missing clause: "Done when nothing is lost and no update lands mid-write."; `10ba042ab` rewrote job 39's line and dropped it. | Restore "Done when nothing is lost and no update lands mid-write." after "An app update arriving during a save." |
| 164 (job 39) | "Next job revealed: none named; job 40 remains open." | Job 40 at line 166 is **Done 2026-12-17** (`85543d17f`). | Change "remains open" to "was done 2026-12-17". |
| 166 (job 40) | "Next job revealed: none named; job 41 remains open." | Job 41 at line 168 is **Done 2026-12-17** (`30d940102`). | Change "remains open" to "was done 2026-12-17". |
| 246 (DUR-3) | "the next durability job it revealed is job 31, the full disk, which is still open." | Job 31 at line 148 is **Done 2026-12-14**; the full-disk check landed in `bfc85157b`. | Change "which is still open" to "done 2026-12-14". |

**What matched.**

- Fresh tip at read start: `origin/main` = `63cd7d17668ec06ecba7bbf15f6bee242a26da6a`, moved past
  `fca73c581`. `IDLE_WORK.md` is 246 lines, 49,887 B, 126 non-blank; last changed in `30d940102`
  (2026-12-17T12:31:08Z, job 41). The Last-Edited timestamp 2026-12-17 matches.
- The list has 70 numbered jobs, numbered 1–70 with no gaps; 39 are marked Done (9 on 2026-12-14,
  5 on 2026-12-15, 15 on 2026-12-16, 10 on 2026-12-17) and 31 are open. Jobs 26, 28, 42–70 are open.
- `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` exists (checked on GitHub, HTTP 200); it is external to
  this repository. `docs/agent/state/MODULE_KEEP_OFF.md` and the `verify:keep-off` script in
  `package.json:35` exist.
- Every named findings/state page exists, including the 41 job proof pages, the fixture directory
  `docs/fixtures/import-samples/messy-2026-12-16/`, `docs/fixtures/import-samples/README.md`,
  `docs/agent/rules/MEASURING.md`, `src/storage/storageProtection.ts`,
  `src/components/CrashErrorBoundary.tsx`, `src/domain/supportBundle.ts`,
  `src/storage/__tests__/supportBundleRedaction.test.ts`,
  `src/domain/__tests__/schemaStampGuard.test.ts`,
  `src/domain/syncAndExports/thermalCageCard.ts`, `src/domain/batchPrint.ts`,
  `src/domain/shareablePedigreeCard.ts`, `src/domain/pedigreeDepthRules.ts`,
  `src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx` and the screenshot directories. The only
  moved/missing path is `PedigreeCanvas.tsx` at the old root (break at line 112; now
  `src/components/pedigree/PedigreeCanvas.tsx`).
- Every named commit hash exists and is an ancestor of `main`.
- The quoted check names that exist exact: both `schemaStampGuard.test.ts` tests (lines 180, 188);
  `keeps one breeding row when the same submission is written twice`; the pause-reporting check
  `says the device is full when an animal cannot be saved, and gives a way out`
  (`pauseReportingAndHeapCeiling.test.tsx:138`); `names the local animals a replace would drop, and
  the safety backup, before it acts` (`importExportHubBackupRestore.render.test.tsx:472`); both DUR-3
  checks (`keeps the keeper’s own herd when a later save follows a refused import` and
  `keeps the first import’s animals when a second import fails part way`, lines 320 and 383); and the
  job 31/32/33/37 check-name breaks are listed above.
- Linked pages and their measurements match the page where checked: jobs 1–8 (screen walks, zoom,
  phone print, empty states, error messages, tab order, first-ten-minutes with 18 numbered stopping
  points, network/full-storage); jobs 10–18 (delete/restore steps 1–7, module seams, stress counts,
  QR cards 14/38/45 ancestors and `PEDIGREE_QR_GENERATIONS = 3`, offline 13 of 16 routes, standing
  check costs, 32/32 calendar test, repeat questions, 95 focused tests); jobs 20–27 (310 controls /
  2 letter controls / 7 defects, tap targets 246/269/17, 5,000-animal timings, 23 pairs / 17 screens /
  34 screenshots / 9 harmless / 14 misleading, crash-screen `Download .ZIP` / `Logs Only (.TXT)` and
  mail draft, 24-table data dictionary figures); jobs 34–36, 38 and 40–41.
- Job 41 matches `FIRE_DRILL_BACKUP_WIPE_RESTORE_2026-12-17.md`: 293 animals (11 active / 282
  archived), 3 breedings, 2 litters, 8/293 weights (301), 8 care logs, 7 tasks, 1 photo (313 B), 327
  records, DB 520,192 → 528,384 B (+8,192 B, 127 → 129 pages), schema 18, 323,584 B empty DB,
  593,699 B JSON, 29,718 B ZIP with 5 entries, 22 non-settings table digests, entry sha256
  `10bf9749…`, host `yoh4qov0c9`, 8,321,658,880 B RAM, loopback 43157, done condition MET, and "Next
  job: job 42 remains open" is true. Job 39 and job 40 proof-page counts match their entries.
- The page has no Markdown links; every path is inline code, so `verify:agent-doc-links` has no link
  from this page to resolve. Every named inline path exists except the moved `PedigreeCanvas.tsx`.

**Notes and what could not be verified.**

- The source page was left unchanged as required; the fix status is "not fixed in this turn".
- Some linked pages still carry older figures themselves (outside this page's breaks):
  `DURABILITY_KILL_POINTS.md:240` says "Harness: 18 checks" while its line 23 says 19;
  `MODULE_SEAMS_2026-12-16.md:72` says 34 PNGs while the page links 50 and the folder holds 50;
  `OFFLINE_INVENTORY_2026-12-16.md:30` says 35 PNGs while the page links 36 and the folder holds 36;
  `ONE_ANIMAL_AMONG_2000_2026-12-16.md:14,271,357` still says 46 files/screenshots while the folder
  holds 22 after `cba13e83d`; `DONE_WITHOUT_CHECK_2026-12-16.md:30-32` still says
  `PedigreeCanvas.tsx:193` renders bare `ARBA Reg (15)` although the current code and test forbid it.
- Job 41 marks its done condition MET while its proof page notes "no physical phone tested" and names
  a shared cloud Linux host as the tested device; the page reads "the phone" as the named tested
  device. Not counted as a break.
- Pass five says "Every job ends with one line: the next job it revealed", but 15 Done entries have no
  next-job line (jobs 9, 12, 14, 17, 20, 24, 25, 29–35, 37). It reads as a rule for new entries, not
  a claim that every existing entry has one; not counted as a separate break.
- The measurements in the linked walk pages were checked against those pages and their build stamps,
  not re-run in a browser. No physical phone or installed PWA run was in those pages unless their
  own limits say so.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `63cd7d17668ec06ecba7bbf15f6bee242a26da6a` (`63cd7d176`), fetched at
the start of the read. `docs/agent/state/IDLE_WORK.md` is 246 lines, 49,887 B, 126 non-blank, last
changed in `30d940102` (2026-12-17T12:31:08Z, job 41). Source page not edited; only this findings
page and the two README rows were added.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md` |
| `npm run plans:sync` | PASS at start boundary |
| `git fetch origin main`, `git rev-parse FETCH_HEAD` | `63cd7d17668ec06ecba7bbf15f6bee242a26da6a` at read start |
| `wc -l -c`, non-blank count and `git log -1` on target | 246 lines, 49,887 B, 126 non-blank; `30d940102` 2026-12-17T12:31:08+00:00; 70 numbered jobs, 39 Done, 31 open; Done dates 9 / 5 / 15 / 10 |
| Named file/path probe | Every named repo path exists, including `src/components/pedigree/PedigreeCanvas.tsx`, `src/storage/storageProtection.ts`, `src/components/CrashErrorBoundary.tsx`, `src/domain/supportBundle.ts`, `src/domain/syncAndExports/thermalCageCard.ts`, `src/domain/batchPrint.ts`, `src/domain/shareablePedigreeCard.ts`, `src/domain/pedigreeDepthRules.ts`, `docs/agent/state/MODULE_KEEP_OFF.md`; root `PedigreeCanvas.tsx` does not exist |
| Named commits probe | Every named commit exists and is an ancestor of `main`; `git show` checked `29566336e`, `347d42592`, `604c71fc9`, `bfc85157b`, `7c479548c`, `79dd7be89`, `cba13e83d`, `30d940102`, `85543d17f`, `10ba042ab` |
| Screenshot directory counts | `messy-data-2026-12-16` 30 PNGs (page links 30); `module-seams-2026-12-16` 50 PNGs (page links 50); `offline-inventory-2026-12-16` 36 PNGs (page links 36); `one-animal-among-2000-2026-12-16` 22 PNGs after `cba13e83d` (page links 22; 46 before); `one-thing-two-names-2026-12-16` 34 PNGs; `screen-reader-flow-2026-12-16` 10 PNGs |
| `grep -c "it("` in `durabilityKillPoints.test.ts` | 19 tests; counts `npx vitest` uses 19 checks (DUR page line 23 confirms 19; line 240 still says 18 — outside this page) |
| Test-title and symbol probes | `crossTabLockAndReload.test.ts:415` `stores the later write when two tabs edit the same animal directly at the adapter`; `durabilityKillPoints.test.ts:199,214,248,509`; `pauseReportingAndHeapCeiling.test.tsx:138`; `pedigreeScreenModes.render.test.tsx:446,466`; `schemaStampGuard.test.ts:180,188`; `importExportHubBackupRestore.render.test.tsx:472`; `OLDEST_READABLE_BACKUP_SCHEMA_VERSION = 3`; `PEDIGREE_QR_GENERATIONS = 3`; `buildAnimalProfileDeepLink` imports in both QR modules |
| `docs/decisions/decisions.json` | `2026-12-14-arba-reg-badge-names-the-thing` at line 1431, status `active`, `where` `src/components/pedigree/PedigreeCanvas.tsx`; `PedigreeCanvas.tsx:193-195` renders `things to fix in the 3-gen tree` / `ARBA Reg` |
| Read target and linked pages | Full 246 lines read; 41 job pages, state pages, `TWO_TABS.md`, `DURABILITY_KILL_POINTS.md`, `DATA_DICTIONARY_2026-12-16.md`, `APP_UPDATE_DURING_SAVE_2026-12-17.md`, `FIRE_DRILL_BACKUP_WIPE_RESTORE_2026-12-17.md` and others checked line by line for the claims listed |
| `git show 10ba042ab -- docs/agent/state/IDLE_WORK.md` | Confirms job 39's line replaced the original "Done when nothing is lost and no update lands mid-write." with the Done marker and dropped the clause |
| `npm run audit:docs -- --check` | PASS: 4,638 files scanned, 70 READMEs, 0 findings |
| `npm run verify:agent-doc-links` | PASS: 3,262 Markdown links across 505 files and 140 fragments |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1–7 | SPDX header, title, Last-Edited Timestamp | match; timestamp 2026-12-17 matches last commit date |
| 8–15 | Part 1 intro, reusable shapes page in `AskKim/buffy`, Kim quote, "seventy jobs" | 70 numbered jobs; shapes page exists externally; no break |
| 16–25 | How-to-use bullets and Done date list | break 1 at 24; four usage bullets match |
| 26–41 | Part 2 Pass one/Pass two, tiers | match; job 39 lacks its done-when (break at 164) |
| 42–59 | Pass three rules | break 2 at 44 ("six rules" vs seven rule paragraphs); other rule text matches |
| 60–73 | Pass four/Pass five/Pass six rules | match; Pass five "every job ends..." noted, not counted |
| 74–90 | Tier A heading and jobs 1–8 | pages, build stamps, commits and checked counts match |
| 92, 94 | Jobs 9 and 10 | break 3 at 92 (28 vs 30 screenshots); job 10 seven steps and counts match |
| 96, 98, 100 | Jobs 11, 12, 13 | breaks 4 and 5 at 96; job 11 other seams/commits, job 12 counts, job 13 QR values match |
| 102, 104, 106, 108, 110, 112 | Jobs 14–19 | break 6 at 102 (35 vs 36 screenshots); break 7 at 112 (ARBA badge applied/moved); jobs 15–18 match |
| 114–124 | Disability/touch heading, jobs 20–23, Finding things heading | job 20 counts, job 21 counts/commits, job 22 break 8 (46 vs 22 screenshots), job 23 counts match |
| 126–132 | When it goes wrong heading, jobs 24–26 | job 24 check names and schema version match; job 25 files/labels match; job 26 open |
| 134–142 | At real size, Where things live headings, jobs 27–29 | job 27 timings/counts match; job 28 open; job 29 break 9 (`DD-RESTORE-1` fixed in `347d42592`) |
| 144–152 | Durability heading, jobs 30–33 | break 10 at 146 (18 vs 19 checks); break 11 at 148 (check title); break 12 at 150 (silent-win claim and check title); break 13 at 152 (truncated check title) |
| 154–160 | Jobs 34–37 | jobs 34–36 match their proof pages and checks; break 14 at 160 (truncated check title) |
| 162–168 | Jobs 38–41 | job 38 and 41 match; breaks 15 and 16 at 164 (missing done-when; job 40 finished); break 17 at 166 (job 41 finished) |
| 170–186 | Job 42, The network drop heading/text, jobs 43–48 | all open; page text and `storageProtection.ts` match; no breaks |
| 188–225 | Reusability heading, jobs 49–66 | all open; no file/path/check claims outside job text; no breaks |
| 226–235 | Module charts heading, jobs 67–70 | all open; job 70 `npm run verify:keep-off` and keep-off page exist; no breaks |
| 236–239 | Where to stop | match; no named paths or counts |
| 240–246 | Found by the durability job: DUR-1, DUR-2, DUR-3 | DUR-1/DUR-2 text and DUR-3 check names match; break 10 at 246 (18 vs 19 checks); break 18 at 246 (job 31 still open) |
