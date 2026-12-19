SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — readiness base audit, 2026-12-15

**Last-Edited Timestamp:** 2026-12-16

**Chat:** Freebuff, chat folder `76ea3e02d5a6ef96ebe83198`.
**Job:** `READINESS-BASE-AUDIT-1`.
**Branch:** `readiness-base-audit-2026-12-15`, cut from fresh `origin/main` `79eaaa8bf`; fresh `origin/main` moved to `7ff1c8c49`, `7938bb84a` and `799aa9f99` while the job was stopped, and each fresh tip was merged before landing.
**Scope:** docs only. Added dated pointer lines in [`TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md), this state page, and one index row in `docs/README.md` and `docs/agent/README.md`. No verdict was changed. No app code, deploy file, workflow, gate script, `prompts/`, ceiling, budget, decision row, findings page, keeper data or rule page wording was touched. No wire entry was written or signed.

## PART 1 — FOR HUMANS

### Answer first

- **All 117 commit SHAs named in `TAG_READINESS_2026-12-14.md` are ancestors of fresh `origin/main` `799aa9f99`.** Each resolved as a commit and `git merge-base --is-ancestor <sha> origin/main` returned 0. All 38 linked `state/*.md` pages exist on fresh `origin/main`. No closed or passed row names an off-main base, so no row was moved to OPEN for ancestry.
- **Five code commits landed after the truth pass's checked base `b8559e5a2` before this job was queued:** `a4e151aeb` (storage `BASE_URL` so env stays out of boot, landed `ee7190f7b`), `2782073b4` (hidden Evans `.HTM` reader removed, keep-off count 12 to 11), `2947cb347` (calendar date window and clear outdated tasks, landed `bc1ddba4d`), `42b29e2ca` (calendar picker button, landed `1c0f0cc79`) and `4f6ff68a7` (IMP-622 picker staging, landed `945f1f4ae`). `a4e151aeb` and `2782073b4` are already inside proof base `4601742cf`; the calendar and picker commits landed after it.
- **Main moved on while the job waited.** Fresh `origin/main` is now `799aa9f99`, past `b928d77e3` and `79eaaa8bf`. Later landings after `b928d77e3` also touched proof areas: import (`68b4e1574`, `09369cbbe`), calendar (`e0716be9c`, `091aee692`), delete/restore (`c0243aa70`, `347d42592`, `1cf75ff61`), save and bundle (`d2107dbe9`, `dc5d8197e`, `7bda9070d`), Reports (`aa16f449d`, `0fb77bcf3`), a11y (`a88db34c4`), pedigree badge (`29566336e`), vault refresh (`cc882c356`), decision supersede (`923080ae1`), decision pointer wording (`d5cbf4b06`), CSV import clicks (`907b156ea`), stale-sentence fixes (`b595d1e94`), live staged-filename proof (`05d3b595b`) and unit/test-only commits. All of them are ancestors of the fresh tip.

### Pointer lines added to TAG_READINESS

Dated `2026-12-16` pointer lines were added under proof rows and two not-proven bullets. The row's own words and verdict stay as written.

- **Row 1:** base `4601742cf`; later `4f6ff68a7` (picker staging for an empty file beside a good file), `68b4e1574` (species no longer chosen from the filename, MESSY-2) and `09369cbbe` (staged filenames wrap).
- **Row 3:** base `4601742cf`; later `4f6ff68a7` (picker staging, receipt wording unchanged per its state page), `68b4e1574`, `09369cbbe`, `8bcd2b78a` landed `b928d77e3` (fixed the import-receipt state-page header), and `b595d1e94` (fixed this row's stale sentence about the header).
- **Row 5:** base `4601742cf`; later `2947cb347`, `42b29e2ca`, `e0716be9c` (calendar import date window, picker, fetched ISO date-times) and `091aee692` (fixed MESSY-3 untitled and unclosed VEVENTs; `messy-3-calendar-entries-2026-12-16.md`); records the open MESSY-4 and MESSY-6 findings.
- **Row 6:** base `4601742cf`; later `c0243aa70` (delete/restore wording and counts; record moves to Archived without cleared details).
- **Row 7:** base `4601742cf`; later `347d42592` and `1cf75ff61` (seven restore fields kept), `c0243aa70` (restore count sentences split Active and Archived).
- **Row 8:** base `4601742cf`; later `c0243aa70` (restore count sentences); the cleared-workspace screens proof at `66faac30e` was checked and not given a second pointer.
- **Row 10:** base `4601742cf`; later calendar, import, delete/restore, save, vault and bundle landings listed by commit.
- **Row 11:** base `4601742cf`; later build/chunk inputs (including `09369cbbe`, `cc882c356`) and the newer state-page measurements; no fresh build run.
- **Not-proven size-margin bullet:** points at row 11, the later build-input commits and the fact that no fresh build was run.
- **Not-proven keep-off bullet:** records the fresh count of eleven modules after `2782073b4` removed `evans-importer`; the page's own words stay as written.

### Checked and not given a second pointer

These areas already carried a proof at or near the tip when their landing went in. Each base commit is on fresh `main`; no second pointer was added to these rows.

- **Rows 2 and 4 from the walk:** `walk-rows-2-and-4-at-tip-2026-12-15.md` on `12be65e18` (landed `95093e723` / `bbb8bbff3`); row 2 was then updated by `4f6ff68a7`, by `463fdfabf` with browser proof `prove-imp-622-2026-12-15.md` on `945f1f4ae`, and by `09369cbbe` with staged-filename proof `import-file-name-cut-short-2026-12-15.md` on `79eaaa8bf`. `05d3b595b` added live-preview staged-filename proof `import-file-name-live-2026-12-16.md`. Row 4 still names `12be65e18`.
- **The two-tab proof:** `two-tabs-at-tip-2026-12-15.md` on `6375911df`; commit `92c74b579`, landed `66faac30e`; it also corrected `findings/TWO_TABS.md`.
- **The empty-workspace screens:** `findings/empty-workspace-screens-2026-12-15.md` on `66faac30e`; commit `ed802d8eb`, landed `543c476d6`.
- **The calendar window:** `state/calendar-date-window-2026-12-15.md` base `91ac9ebb3`; rows landed `bc1ddba4d` and `1c0f0cc79` (`2947cb347`, `42b29e2ca`); later `e0716be9c` extends the fetched ISO date-time case.
- **The cold-start page claims:** `docs/agent/rules/START_FAST.md` and `state/docs-start-fast-2026-12-15.md`; first landing `189bb3524` (`8cf7ec86f`), four claim corrections `221e9ecd3` (`3fe0308e3`). Docs only; checked against repo sources; no app screen changed.

### OPEN items for Bea — verdicts unchanged

No row was moved to OPEN for an off-main base. These items look wrong or need a taste or evidence call; the verdict text in `TAG_READINESS` stays unchanged.

1. **Row 2 — messy import:** at the audit tip, `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md recorded **MESSY-1** open (two untagged rows named `Echo` merge into one animal, and the receipt says `Left out: 0 rows`) and **MESSY-5** open (a Sex cell containing `3` silently becomes `Unknown`). MESSY-2 was fixed in `68b4e1574`. Row 2 now also carries the near-tip staged-filename proof on `79eaaa8bf` (`09369cbbe`, [`import-file-name-cut-short-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/import-file-name-cut-short-2026-12-15.md)); its "messy keeper spreadsheet no longer breaks the import" verdict is older than the MESSY walk. No pointer was added in that audit because row 2 already carries the near-tip proof; the evidence is here. **Follow-up (2026-12-16, fresh `origin/main` `6cd288c4e`):** MESSY-1 and MESSY-6 are fixed in `93e65e2e6` (landed `6cd288c4e`), MESSY-2 in `68b4e1574`, MESSY-3 in `091aee692`, and MESSY-4 in `7a9b9cde9`. **MESSY-5 is the one still open**; it waits on Bea's choice of wording, with the options in `MESSY-5-WORDING-OPTIONS_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/findings-retirement-landed-2026-12-18.md. A refresh pointer was added under row 2. **Follow-up (2026-12-16, fresh `origin/main` `7f36db353`):** MESSY-5 is fixed in `8d7e279a4` (landed `8adb18b61`) by Bea's Option A: the row is kept as `Unknown` and one warning sentence shows on review and in the toast, receipt unchanged; walked on the live site build `8adb18b6` (`assets/index-Bs57v6Jn.js`, 379,436 B, built `2026-12-16T17:55:11Z`) at 390×844 and 1280×900 with the exact wording and 0 page errors ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-5-live-preview-2026-12-16.md)). Verdict unchanged.
2. **Row 5 — calendar read-back:** **MESSY-3** (an untitled and an unclosed VEVENT vanish from every count) is fixed by `091aee692` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-3-calendar-entries-2026-12-16.md)); at the audit tip, `MESSY_DATA_2026-12-16.md` still recorded **MESSY-4** (a timed UTC entry saves its timestamp as the bred date, `Due Unset`, no chores) and **MESSY-6** (an impossible date is called `date window left out`) open. Row 5's ICS proof is older than that walk; `e0716be9c` fixed fetched ISO date-times. Pointer added; verdict not changed. **Follow-up (2026-12-16, fresh `origin/main` `6cd288c4e`):** MESSY-1 and MESSY-6 are fixed in `93e65e2e6` (landed `6cd288c4e`), MESSY-2 in `68b4e1574`, MESSY-3 in `091aee692`, and MESSY-4 in `7a9b9cde9`. **MESSY-5 is the one still open**; it waits on Bea's choice of wording, with the options in `MESSY-5-WORDING-OPTIONS_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/findings-retirement-landed-2026-12-18.md. A refresh pointer was added under row 5. **Follow-up (2026-12-16, fresh `origin/main` `7f36db353`):** MESSY-5 is fixed in `8d7e279a4` (landed `8adb18b61`) by Bea's Option A: the row is kept as `Unknown` and one warning sentence shows on review and in the toast, receipt unchanged; walked on the live site build `8adb18b6` (`assets/index-Bs57v6Jn.js`, 379,436 B, built `2026-12-16T17:55:11Z`) at 390×844 and 1280×900 with the exact wording and 0 page errors ([live state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/messy-5-live-preview-2026-12-16.md)). Verdict unchanged.
3. **Row 6 — deleted animal comes back whole:** `JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md` — retired 2026-12-18; carried by docs/agent/state/job-10-delete-restore-counts-2026-12-16.md and owner register rows decision-herd-bulk-delete-honesty and decision-herd-archive-restore-controls and [`state/delete-words-tell-the-truth-2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/delete-words-tell-the-truth-2026-12-16.md), code `c0243aa70`, record that delete clears weights, care logs, notes and cage and restore brings back an empty animal record marked Archived; the delete dialog now says the record moves to Archived without its cleared details. That contradicts the row's "comes back whole" verdict and its quoted `gone for good` toast. Pointer added; verdict not changed.
4. **Row 3 — stale sentence resolved on fresh main:** `8bcd2b78a` landed `b928d77e3` corrected the import-receipt state-page header, and `b595d1e94` then corrected this row's sentence that said the header was not landed ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/stale-proof-flags-2026-12-16.md)); no stale wording remains there. Pointer added; verdict not changed.
5. **Row 9 — stale sentence resolved on fresh main:** `92c74b579` landed `66faac30e` corrected `TWO_TABS.md` and added `two-tabs-at-tip-2026-12-15.md`; `b595d1e94` then corrected this row's sentence that still called `TWO_TABS.md` stale ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/stale-proof-flags-2026-12-16.md)). Later save-path refactors `d2107dbe9`, `dc5d8197e` and `7bda9070d` touched the write path without a new two-tab walk. No second pointer; verdict not changed.
6. **Not-proven keep-off count:** the bullet still says "the twelve keep-off modules"; fresh [`MODULE_KEEP_OFF.md`](./MODULE_KEEP_OFF.md) has 11 rows because `2782073b4` removed `evans-importer`, and `V3_TAG.md` was corrected at `b928d77e3`. Pointer added; wording not rewritten.
7. **Decision rows — resolved on fresh main:** `923080ae1` marked `2026-12-12-wool-panel-stays-global-until-its-own-module` and `2026-12-14-herd-chips-are-filters-not-a-breakdown` as `superseded` and added active rows `2026-12-15-wool-panel-moves-into-wool-module` and `2026-12-15-herd-compact-selects-replace-chips` ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/decision-rows-supersede-2026-12-15.md)). `d5cbf4b06` then updated the C9 and herd-chips bullets in `TAG_READINESS` to name the live superseding rows ([state page](https://github.com/AskKim/buffy/blob/main/agent/archive/state/decision-rows-close-open-2026-12-16.md)), so no stale active-row wording remains there. This audit did not edit the decision rows or the verdicts. Fresh `main` also added QR module scope questions in `src/domain/humanAttentionRegister.ts` at `62d646e96`; they are outside `TAG_READINESS`'s 8-row table and this audit does not change that table.
8. **Older base, not a wrong verdict:** rows 10 and 11 are proved at `4601742cf`, which is on main but older than later code on the walked and built areas. Their pointer lines name the later commits and say no full release walk or fresh build was run here.
9. **Rows 1 and 3 — CSV import press and conflict words:** [`findings/CSV_IMPORT_CLICKS_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/CSV_IMPORT_CLICKS_2026-12-16.md) (`907b156ea`) records that on an existing herd with changed values the Merge button is enabled while the preset choices keep the current value, so the expected weight/cage updates do not land without `Use All Incoming`; the screen also shows two one-press stories. The simple CSV import and receipt proofs remain, but this is newer evidence on the same import area; verdicts not changed.

### Row table — every proof, closed and open row

All base SHAs shown below are on fresh `origin/main` `799aa9f99`. "Later commits" means commits after the newest named base that touched the same area; "none" means no later commit in this audit touched that row's area. No verdict is changed by this table.

| Row | Verdict as it stands | Base named | Base on main? | Later commits that touched the same area |
| --- | --- | --- | --- | --- |
| Proof 1 — CSV import lands animals, parent links, weights and pens | proved (PASS) | `4601742cf`; older `84e9bb3a6`, `e09c6fa82`, `3ec5f52e9`, `a494ca57a`/`e8427cc85` | yes | `4f6ff68a7` (landed `945f1f4ae`) import picker staging; `68b4e1574` species filename fix; `09369cbbe` staged filename wrap; `907b156ea` import click findings; pointer added; OPEN item 9 |
| Proof 2 — messy spreadsheet no longer breaks import | proved (PASS) with IMP-622 fixed, browser proof and staged-filename proof | `79eaaa8bf`; earlier `12be65e18`, `945f1f4ae` | yes | `09369cbbe` wrapped staged filenames and updated row 2; `68b4e1574` fixed MESSY-2; MESSY-1 and MESSY-5 open in `MESSY_DATA_2026-12-16.md`; no second pointer; OPEN item 1 |
| Proof 3 — import receipt tells the truth | proved; release walk at 460 | `4601742cf`; also `80caa568d`/`23705c4ce`, `e09c6fa82`, `d3edc0d9a`/`523620bc8` | yes | `4f6ff68a7` staging (receipt wording unchanged); `68b4e1574` import fallback; `09369cbbe` staged filename wrap; `907b156ea` import click findings; `8bcd2b78a`/`b928d77e3` fixed stale header sentence; `b595d1e94` fixed row sentence; pointer added; OPEN item 9 |
| Proof 4 — CSV out writes a real file | proved (PASS) | `12be65e18`; also `a494ca57a`/`e8427cc85` | yes | none touching CSV export; no pointer needed |
| Proof 5 — breeding reads back from month grid | proved (PASS) | `4601742cf`; also `3ec5f52e9`, `a494ca57a`/`e8427cc85` | yes | `2947cb347` (`bc1ddba4d`), `42b29e2ca` (`1c0f0cc79`), `e0716be9c` calendar import; `091aee692` fixed MESSY-3; MESSY-4/6 open; pointer added; OPEN item 2 |
| Proof 6 — deleted animal comes back whole | proved (PASS) at old base | `4601742cf`; older `e09c6fa82` | yes | `c0243aa70` delete/restore truth and counts; pointer added; OPEN item 3 |
| Proof 7 — backup goes out and comes back into empty workspace | proved (PASS) | `4601742cf`; also `3ec5f52e9`, `92d40d360`/`3c367f33b`, `e09c6fa82` | yes | `347d42592`, `1cf75ff61` restore fields; `c0243aa70` restore counts; pointer added |
| Proof 8 — keeper not silently overwritten when main database gone | proved (PASS) | `4601742cf`; also `1be8715ff`/`a9380b8df`, `693e09841`, `7e8735e6a` | yes | `c0243aa70` restore counts; `ed802d8eb` empty-workspace screens proof at `66faac30e` (no second pointer); pointer added for `c0243aa70` |
| Proof 9 — two tabs no longer lose same animal in silence | proved (claim as written) | `2d06dfbb1`; also `993e02db6`, `62380b558`, `ac21514e9` | yes | `92c74b579` (`66faac30e`) two-tabs-at-tip proof at `6375911df` and `TWO_TABS.md` fix; `b595d1e94` fixed row sentence; `d2107dbe9`, `dc5d8197e`, `7bda9070d` save path; no second pointer; OPEN item 5 resolved |
| Proof 10 — whole release walk passes | proved (PASS) | `4601742cf`; older `e09c6fa82`, `3ec5f52e9`, `a494ca57a`/`e8427cc85`, `b8559e5a2` | yes | calendar `2947cb347`, `42b29e2ca`, `e0716be9c`, `091aee692`; import `4f6ff68a7`, `68b4e1574`, `09369cbbe`; delete/restore `c0243aa70`, `347d42592`, `1cf75ff61`; save `d2107dbe9`, `dc5d8197e`, `7bda9070d`; vault `cc882c356`; pointer added |
| Proof 11 — keeper build inside every size ceiling | proved (verify:chunks PASS) at base | `4601742cf`; older `b8559e5a2`, `d1533fa3a` | yes | later build/chunk inputs `2947cb347`, `42b29e2ca`, `e0716be9c`, `091aee692`, `4f6ff68a7`, `68b4e1574`, `09369cbbe`, `c0243aa70`, `aa16f449d`, `0fb77bcf3`, `d2107dbe9`, `dc5d8197e`, `7bda9070d`, `cc882c356`; pointer added |
| C3 — herd age-chip row | closed, fixed and superseded by compact selects | `0f209f9a5`, `adc939376`; measured `dab4ad789` | yes | none touching the filter row |
| C13 — backup banner directions | closed, fixed | `25880e461` | yes | none touching the banner directions |
| C14 — Developer under Quick Launchers | closed, works as intended | `e09c6fa82`, `1beac618c`; measured `dab4ad789` | yes | none |
| Three screens — owner register row | closed, work landed | `05e4a3b15`, `cc1c9ad12` | yes | none |
| Restore refusal | closed, fixed | `25880e461` | yes | restore area later touched by `347d42592`, `1cf75ff61`, `c0243aa70`; refusal sentence not named as changed |
| Breed spelling | settled by decision, warning later landed | `e427e6403`, `f7751df3f` | yes | none |
| Floor register hygiene | closed, notes corrected | `c79eb9eda`, `0f209f9a5`, `adc939376` | yes | none |
| C11 — pedigree tree at phone width | closed, fixed and remeasured | `c1f361c95`, `533a4e076`, `79b4fff7c`, `f425e7e26`, `40cda0e88`, `29fc6d91c`; measured `4601742cf` | yes | `29566336e` changed Pedigree ARBA badge wording; phone layout untouched |
| Breed warning | closed, fixed | `f7751df3f` | yes | none |
| Herd-chips decision | closed as record; old decision row superseded on fresh main | `e0ef595a8`, `adc939376` | yes | `923080ae1` superseded old row with active `2026-12-15-herd-compact-selects-replace-chips`; `d5cbf4b06` updated the page bullet; OPEN note 7 resolved |
| C20 — Bench body-condition control | closed, fixed | `5976bf302`, `a625acb27`, `09ee0df91`; measured `dab4ad789`; schema proof `3ec5f52e9`, `92d40d360`/`3c367f33b` | yes | none touching BCS |
| C8 — weight and inbreeding cut by bottom bar | closed, fixed | `af8029573`, `2ef67af49`, `5976bf302` | yes | none |
| C9 — wool panel not reachable on keeper build | closed, hidden module | state page `audit-tail-2026-12-15.md` measured `dab4ad789` | yes | `2782073b4` removed Evans module and keep-off row (wool unchanged; count now 11); `b928d77e3` fixed `V3_TAG.md` count; `923080ae1` superseded old wool decision row with active `2026-12-15-wool-panel-moves-into-wool-module`; `d5cbf4b06` updated the page bullet |
| C1 — first herd row under bottom bar | closed, fixed | `a081c803f`, `ae70a828d`, `2ef67af49` | yes | none |
| C4 — Add Rabbit duplicate on empty herd | closed, fixed | `689b7bbd1`/`020c15f5e`, `af221978c` | yes | `a88db34c4` changed Add form accessible names; doors unchanged |
| C5 — dashboard Register First door | closed, fixed | `d1378667a`/`5058efa40` | yes | none |
| C10 — show-leg control wording | closed, fixed | `f34b8d58e`, `14598d3bf`, `d8a029a28`, `a0dc65e73` | yes | `e711e53bc` changed one leg-count owner and GC-number form; control wording unchanged |
| Two-tab leftovers | closed, fixed | `ac21514e9`, `62380b558`, `2d06dfbb1` | yes | `92c74b579` tip proof and `TWO_TABS.md` fix; `d2107dbe9`, `dc5d8197e`, `7bda9070d` save path; no second pointer |
| C15 — Select Livestock Herd over Getting Started | closed, fixed | `293b5d681`/`a7a5843b1` | yes | none |
| C19 — Growth quick-selection presets and sex filter | closed, fixed | `6d5207a49`, `a0dc65e73` | yes | none |
| C17 — species cards before marketing | closed, fixed | `0aaa0863d`, `ce1fa8fcc` | yes | none |
| C18 — Memo backups paragraph | closed, fixed | `b7f2de2c8`, `f81d5d8aa`, `451587a24` | yes | none |
| C21 — Bench, Growth, Memo in desktop top bar | closed, fixed | `c29e01f9a`, `552e2bc1d`; measured `dab4ad789` | yes | none |
| F10-6 — four print doors | closed, fixed | `27a21fc59` | yes | none |
| C2 — herd filter row | closed, fixed | `c79eb9eda`, `0f209f9a5`, `adc939376`; measured `dab4ad789` | yes | none touching filter row |
| Two-tab whole-record save | closed at store save path | `993e02db6` | yes | `92c74b579` tip proof; `d2107dbe9`, `dc5d8197e`, `7bda9070d` changed save path and patch |
| Restore prompt stale count | closed, fixed | `1be8715ff`/`a9380b8df`; `4601742cf`; `693e09841` | yes | `c0243aa70` changed restore count sentences; prompt count fix untouched |
| Archived list empty-herd sentence | closed, fixed | `8fff1ebda` | yes | `a88db34c4` HerdListCard accessible names; `c0243aa70` Archived delete/restore wording |
| Four fields — field audit row | closed, fields shown or settled | `3c78e346c` | yes | none touching the closure |
| Money — Stud / Service Fee | settled, hidden with economics | `e72752fe8` | yes | none |
| Open — Import show fields | open, no block | none (decision + page) | n/a | none in this audit |
| Open — For-sale control | open, no block | none (decision) | n/a | none |
| Open — Six generations | open, no block | none (decision) | n/a | none |
| Open — Memory reductions | open, no block | none (findings page) | n/a | none |
| Open — Durability limit | open, no block | none (stated limit) | n/a | none |
| Open — Store limit | open, no block | none (stated limit) | n/a | none |
| Open — V4 barrel gaps | open, no block | none (V4 work) | n/a | none |
| Open — Offline bar words | open, no block | none (owner row) | n/a | `eb1a365d1` changed Settings offline update words; bar wording untouched |

### Other dated claims checked

| Claim | As it stands | Base named | Base on main? | Later commits that touched the same area |
| --- | --- | --- | --- | --- |
| Not-proven size margin | 1,406 B room at b8559e5a2 | `b8559e5a2`; `d1533fa3a` | yes | later build-area commits listed under proof 11; pointer added |
| Not-proven keep-off count | says twelve; fresh list has eleven | none; cites keep-off list | n/a | `2782073b4` removed `evans-importer` (11 rows); `b928d77e3` fixed `V3_TAG.md`; pointer added; OPEN item 6 |
| Not-proven full browser clear | old browser clear loses copies; first-run holds screens after clear | `7e8735e6a`, `f7fe64a24` | yes | `ed802d8eb` empty-workspace screens proof on `66faac30e`; no second pointer |
| Not-proven two-tab bullet | walked on `2d06dfbb1`; photo guard on tip | `2d06dfbb1`, `62380b558`, `ac21514e9` | yes | `92c74b579` two-tabs-at-tip proof on `6375911df`; no second pointer |
| Cold-start page claims | short `START_FAST.md` first read; four claim corrections | `189bb3524`/`8cf7ec86f`; `221e9ecd3`/`3fe0308e3` | yes | docs only; checked against repo sources; no app code or proof row changed |

## PART 2 — FOR AI / DEVELOPERS

### Fresh tip and ancestry check

```
git fetch origin refs/heads/main:refs/remotes/origin/main
git rev-parse origin/main                    # 7ff1c8c49...
# extract all hex tokens from docs/agent/TAG_READINESS_2026-12-14.md
# 117 tokens; each git cat-file -t == commit; each git merge-base --is-ancestor <sha> origin/main exit 0
# 38 linked state/*.md files exist in origin/main (git cat-file -e origin/main:<path>)
```

The ancestry script and all 38 link checks returned zero missing or off-main entries. No row was moved to OPEN for an off-main base. The page's own base line still names `b8559e5a2` from the truth pass; that commit is an ancestor of `799aa9f99`.

### Exact pointer lines added

- `| ↳ 1 |` after proof row 1: `4f6ff68a7`, `945f1f4ae`, `68b4e1574`, `09369cbbe`.
- `| ↳ 3 |` after proof row 3: `4f6ff68a7`, `945f1f4ae`, `68b4e1574`, `09369cbbe`, `8bcd2b78a`, `b928d77e3`, `b595d1e94`.
- `| ↳ 5 |` after proof row 5: `2947cb347`, `bc1ddba4d`, `42b29e2ca`, `1c0f0cc79`, `e0716be9c`, `091aee692`, MESSY-3 fixed, MESSY-4/6 open.
- `| ↳ 6 |` after proof row 6: `c0243aa70`.
- `| ↳ 7 |` after proof row 7: `347d42592`, `1cf75ff61`, `c0243aa70`.
- `| ↳ 8 |` after proof row 8: `c0243aa70`; `ed802d8eb`/`66faac30e` noted without a second pointer.
- `| ↳ 10 |` after proof row 10: calendar, import, delete/restore, save, vault and bundle commits.
- `| ↳ 11 |` after proof row 11: build/chunk commits and newer measurements.
- Two indented pointer paragraphs in section 3: size margin and keep-off count.
- No pointer line was added under proof rows 2, 4 or 9, or under the closed two-tab rows; their near-tip proofs are recorded above.

### Checks and scope

Run on the final branch tip before landing: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`, `npm run check:doc-claims`, `git diff --check`. Results are recorded in the AR reply and the landing commit. Docs only; no verdict change, no app code, no deploy file, workflow, gate script, `prompts/`, ceiling, budget, decision row, findings page or keeper data changed. No wire entry was written or signed.
