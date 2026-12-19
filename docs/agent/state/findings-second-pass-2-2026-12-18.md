SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings retirement second pass — batch 2 (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Second-pass review of 14 files from the CHECK list in Casey's findings retirement sweep
(`AskKim/staging`, `staging/findings-retirement-sweep-2026-12-18/REPORT.md`), batch 2 of the
41 CHECK files. I read each findings page, listed its open observations or undecided choices,
and checked fresh `origin/main` `36d610969` for a carrier: a plan row, state page, decision
row, owner-register row, tag list, wire or `LANDED` entry, or code and tests that since moved
past it. This pass was read-only: no findings file was edited or deleted by this pass, no
source changed, and batch 1 files and `docs/agent/state/findings-second-pass-1-2026-12-18.md`
were not touched. After this pass, the retirement landing `ea885b4aa` deleted 7 of the 14
files (the 5 CARRIED and 2 RETIRE files); the 7 KEEP files remain at the tip.

**Result: 5 CARRIED, 2 RETIRE, 7 KEEP.** Verdicts are at the basis `36d610969`; `ea885b4aa`
later deleted the 5 CARRIED and 2 RETIRE files, so 7 of the 14 files remain at the tip.

| Verdict | Count | Files (at basis `36d610969`) |
| --- | ---: | --- |
| CARRIED | 5 | `WINDOWS_SHELL_FRESH_EYES_2026-12-15.md`, `COUNTS_AFTER_STRESS_2026-12-16.md`, `CSV_IMPORT_REVIEW_WORDING_2026-12-16.md`, `JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md`, `JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md` |
| RETIRE | 2 | `DELETE_RESTORE_WHOLE_2026-12-16.md`, `DOC_IMAGE_REFS_2026-12-16.md` |
| KEEP | 7 | `ONE_THING_TWO_NAMES_2026-12-15.md`, `PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md`, `TAP_TARGETS_AND_CONTRAST_2026-12-15.md`, `ZOOM_REFLOW_2026-12-15.md`, `CSV_IMPORT_CLICKS_2026-12-16.md`, `DOC_REACHABILITY_2026-12-16.md`, `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md` |

`ea885b4aa` later deleted the 5 CARRIED and 2 RETIRE files; the 7 KEEP files remain under
`docs/agent/findings/`.

**KEEP list — current carriers**

- `ONE_THING_TWO_NAMES_2026-12-15.md`: all 17 keeper-facing word pairs are left for the owner to decide, with no plan or register row carrying them.
- `PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md`: open defects on the Pedigree subject picker, dialog titles, tap targets and 36% preview at 390 × 844; the 6G register row is carried, and plan row `PHONE-WIDTH-PEDIGREE-1` at `docs/plans/workorder-after-tag-tidy.yaml:39` now carries the open defects and design calls.
- `TAP_TARGETS_AND_CONTRAST_2026-12-15.md`: 246 distinct controls remain under 44 px at 390 × 844 (contrast failures are fixed); plan row `TAP-TARGETS-44-1` at `docs/plans/workorder-after-tag-tidy.yaml:41` now carries them.
- `ZOOM_REFLOW_2026-12-15.md`: 32 Pedigree 390 × 844 200% reflow breaks, and rows 2–3 (certificate and print preview at 200% and 400%) are not started; plan row `ZOOM-REFLOW-390-1` at `docs/plans/workorder-after-tag-tidy.yaml:43` now carries them.
- `CSV_IMPORT_CLICKS_2026-12-16.md`: three CSV review/hub wording items remain (all-matched `Import worked` hub line, 2A Replace scoping, conflict button claiming applied choices); plan row `CSV-IMPORT-CLICKS-1` at `docs/plans/workorder-after-tag-tidy.yaml:45` now carries them.
- `DOC_REACHABILITY_2026-12-16.md`: the five `v4-engine-prep-set-*-of-5-*.md` plans are still orphan docs, and no decision names the other orphans; plan row `DOC-REACHABILITY-1` at `docs/plans/workorder-after-tag-tidy.yaml:47` now carries the pointer fix and the other-orphan choice.
- `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md`: many new-keeper wording and UX choices remain uncarried, including the `More below` overlap, first-run sample order, `Doe` default, Cull/Needs Attention terms, breeding/weigh/certificate/Home/Hub/exporter terms, and the hub pending-edit sentence; no plan or register row carries them.

Each KEEP file has a suggested one-line row in PART 2. Five of those rows now exist in
`docs/plans/workorder-after-tag-tidy.yaml` (lines 39, 41, 43, 45, 47);
`ONE_THING_TWO_NAMES_2026-12-15` and `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16` still have no
plan row.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `36d610969` (`36d61096958a428c709898152793654135e38c24`), fetched
2026-12-18. Files read: the 14 findings pages under `docs/agent/findings/` at the basis; 7 of
them were later deleted by `ea885b4aa` and 7 remain at the tip. Carrier checks:
`docs/plans/*.yaml`, `docs/agent/state/*.md`, `docs/decisions/decisions.json`,
`src/domain/humanAttentionRegister.ts`, `docs/agent/TAG_READINESS_2026-12-14.md`,
`docs/agent/team/wire/*.md`, `docs/agent/team/LANDED.md`, and code/tests named below.
Commits named as fixed were checked with `git merge-base --is-ancestor <sha> origin/main` and all
exited 0. No findings file, batch 1 page or count was edited by this pass; no deletion or source
change by this pass. The later retirement landing `ea885b4aa` deleted the 5 CARRIED and 2 RETIRE
files.

### 1. `ONE_THING_TWO_NAMES_2026-12-15.md` — KEEP

**Open items.** Lines 13–14 and 70–73 say the page picks no winner and leaves every wording choice
to the owner. The 17 pairs are in the table at lines 52–68: Archived/Retired/Sold/Deceased/Cull;
Weight decimal lbs vs `lbs / oz`; Herd/Workspace/Hub/Farm/Rabbitry; Buck/Doe vs Sire/Dam and Stud;
Tattoo/Tag/Ear number/ID; Kindling vs Litter; Kits vs Offspring; Task/Chore/Agenda;
Breeding/Pairing; Care Journal/Log/Care records; Backup/Export/Archive; Active scope vs Herd Status
and Kit/Junior; Due vs Expected Kindling; Palpated / Confirmed Pregnant vs Palpated Positive;
Workspace name vs Owner/Breeder; Memo Pad vs Notes vs Animal Notes; Birth Date vs DOB.

**Carrier check.** No row in `docs/plans/*.yaml`, state page, row in
`docs/decisions/decisions.json`, or row in `src/domain/humanAttentionRegister.ts` carries the 17
pair decisions. `decision-herd-search-copy` (register lines 611–625) covers only the Herd search
hint, field list and no-match sentence, not the pair wording. `docs/agent/state/one-thing-two-names-2026-12-16.md`
is a separate 2026-12-16 walk for `ONE_THING_TWO_NAMES_2026-12-16.md` (lines 10–12), not a carrier
for these 17 pairs. `bo.md:634` records pair 5 as open for Kim; a wire note is not a
carrier. Current code still carries the pair strings: `src/components/herd/HerdListCard.tsx:101`
(`Retired, archived, sold and deceased records show here.`), `src/components/herd/AnimalEditorSections.tsx:667`
(`Archived / Non-Active (Retain for Pedigrees Only)`), `src/domain/models/helpers.ts:642-643`
(`Ear Tattoo / Tag ID`, `Ear Tattoo / ID`). `WEIGHT-UNITS-ENTRY-1` (`docs/agent/state/weight-units-entry-1-2026-12-18.md`)
changed weight entry behaviour, not the keeper word for the pair set.

**Suggested owner-register row:**
`decision-one-thing-two-names-words | Settle the 17 naming pairs in docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-15.md — pick the keeper word for each pair (Archived/Retired, weight labels, Workspace/Herd/Hub, Buck/Sire, Tattoo/Tag/ID, Kindling/Litter, Kits/Offspring, Tasks/Chores, Breeding/Pairing, Care Journal/Log, Backup/Export/Archive, Active/Kit/Junior, Due/Expected Kindling, Palpated, Workspace/Owner, Memo Pad/Notes, Birth Date/DOB) — then fix the copy or record the choice as accepted.`

### 2. `PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md` — KEEP

**Open items.** Line 30: every defect row is OPEN; design calls are marked. The defect rows are
lines 34 (row 1, clipped subject picker `Doe`), 36 (row 3, 16 of 16 page controls under 44 px),
37 (row 4, clipped certificate dialog title `Ember`), 39 (row 6, 8 toolbar buttons under 44 px),
41 (row 8, clipped blank-template dialog title `Rabbit`) and 43 (row 10, toolbar and generation
picker under 44 px). The unmarked design calls are lines 35 (row 2, chart opens on 3 of 15 cards),
38 (row 5, certificate preview opens at 36% / 2.85 px text) and 42 (row 9, blank template preview
at 36% / 3.75 px text). Row 7 (line 40) and row 11 (line 44) are not defects; row 12 (line 45)
overlaps register row `decision-blank-print-six-generations` (register lines 408–422;
`TAG_READINESS_2026-12-14.md:427`).

**Carrier check.** Only row 12 has a register carrier (the register row above). The open defects
and design calls now have plan row `PHONE-WIDTH-PEDIGREE-1` at
`docs/plans/workorder-after-tag-tidy.yaml:39` (added after this pass); no state page, decision row,
register row, tag list, wire or `LANDED` carrier: `rg` found no `PHONE_WIDTH_PEDIGREE` references
outside the findings page and the adjacent `fix-pedigree-walk-findings-2026-12-15.md` work, which
fixed a separate Pedigree walk (phone first-view centering and toolbar wrap) and did not close
these rows. Current code still has the clipped title class at
`src/components/print-preview/PreviewToolbar.tsx:76` (`truncate`) and the subject select at
`src/components/pedigree/PedigreeControlsPanel.tsx:134-138`. No later tests pin these rows fixed.

**Suggested plan row (added after this pass as `PHONE-WIDTH-PEDIGREE-1` at `docs/plans/workorder-after-tag-tidy.yaml:39`):**
`- [TODO] src/components/pedigree/PedigreeControlsPanel.tsx, src/components/print-preview/PreviewToolbar.tsx, src/components/PrintPreviewModal.tsx | Fix the OPEN phone-width Pedigree, certificate and blank-template defects in docs/agent/findings/PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md (clipped subject and dialog titles, tap targets under 44 px) and decide the 36% fit-on-open preview.`

### 3. `TAP_TARGETS_AND_CONTRAST_2026-12-15.md` — KEEP

**Open items.** Lines 10, 43–52 and 71–264: **246 distinct controls under 44 px** at 390 × 844
(269 occurrences across 22 screen states), including inputs/selects outside the touch floor,
checkbox labels at 24 px, small icon buttons and the 3.2 × 3.2 px Growth chart points (line 170
and 349). The 17 contrast failures listed at lines 52 and 270–343 were fixed by `9cec1c654`
and `5a0fdb01d` (both ancestors of `origin/main`) and are pinned by
`src/domain/__tests__/themeContrastPins.test.ts` and `scripts/verify-contrast.ts`; they are not
open.

**Carrier check.** Plan row `TAP-TARGETS-44-1` at `docs/plans/workorder-after-tag-tidy.yaml:41`
now carries the 246 under-44 px controls (added after this pass); no state page, decision row,
owner-register row, tag list, wire or `LANDED` carrier. The code still has the same gap:
`src/index.css:547-555` gives 44 px only to button/role/tab/option/menuitem/summary/anchor
controls (not inputs/selects), `src/index.css:270-272` keeps checkbox labels at 24 px, and
`scripts/verify-a11y-targets.ts:41` enforces `MIN_TARGET = 24`, not 44.

**Suggested plan row (added after this pass as `TAP-TARGETS-44-1` at `docs/plans/workorder-after-tag-tidy.yaml:41`):**
`- [TODO] src/index.css, src/components/ | Raise the 246 controls under 44 px at 390 × 844 (inputs/selects, checkbox labels, icon buttons, 3.2 px Growth chart points) to the 44 px touch floor per docs/agent/findings/TAP_TARGETS_AND_CONTRAST_2026-12-15.md.`

### 4. `WINDOWS_SHELL_FRESH_EYES_2026-12-15.md` — CARRIED

**Open items.** Findings 1–9 at lines 38–84: sign-in dead and takes the window (lines 38–49);
print window boots the app (50–59); Save cancel reads failed (60–61); Windows file names/storage
keys (62–65); CSP/global Tauri API (66–69); version/workflow drift (70–73); print label/window-state
skip (74–76); checks to make (77–81); needs a Windows run (82–84). The file is deleted at the tip
by `ea885b4aa`; these line refs are to the basis `36d610969`.

**Carriers.** `docs/plans/workorder-windows-installer.yaml:1` says the work order was rebuilt from
this page and every finding is a row: row 6 `[DONE]` `WIN-SIGNIN-LOOPBACK-1` (line 6); row 7
`[DONE]` `WIN-PRINT-BOOTS-APP-1` (line 7); row 8 `[DONE]` `WIN-SAVE-CANCEL-1` (line 8); row 9
`[DONE]` `WIN-FILENAMES-1` (line 9); row 10 `[DONE]` `WIN-CSP-VERSION-1` and version/workflow
drift (line 10); `[TODO] LOW` remaining print-label/SW/update/`bridge_storage_op` checks (line 13);
`[TODO] PHASE 1 — prove the shell on a real Windows run` (line 14); `[OWNER]` Google/Microsoft
redirect URI (line 15, owner `account-sign-in-redirect-uris`). State page
`docs/agent/state/windows-shell-phase-1-2026-12-17.md` records rows 1–5 at lines 19–241 and
"What remains" at line 243. The OAuth URI owner row is live in
`src/domain/humanAttentionRegister.ts:972-982`, and the Tauri option is logged at
`docs/decisions/decisions.json:1468-1474`. Every open item has a carrier; retire the findings file.

### 5. `ZOOM_REFLOW_2026-12-15.md` — KEEP

**Open items.** Lines 10–12 and 129–131: row 1 only (Pedigree at 390 × 844, 200% zoom) is walked;
rows 2 (certificate dialog and print preview at 200%) and 3 (400% on the same screens) are not
started. Row 1 records 32 breaks at lines 42–48 and tables at lines 55–114: header `Settings`
clipped; species and subject selects cut; subject line ellipsis; bottom-nav label collisions;
three controls under the fixed bottom nav at scroll top; 22 tree controls off-screen right inside
the tree pane.

**Carrier check.** Plan row `ZOOM-REFLOW-390-1` at `docs/plans/workorder-after-tag-tidy.yaml:43`
now carries the 32 breaks and rows 2–3 (added after this pass); no state page, decision row,
owner-register row, tag list, wire or `LANDED` entry carries them.
`docs/agent/state/reflow-red-2026-12-16.md` fixed the reflow gate route, not these screens. The
later `docs/agent/findings/ZOOM_REFLOW_200_400_2026-12-17.md` is another walk at 640 × 512 and
320 × 512, so it does not close this 390 × 844 geometry; `bo.md:695` records rows 2–3 remain.
No code or test moved past the named breaks.

**Suggested plan row (added after this pass as `ZOOM-REFLOW-390-1` at `docs/plans/workorder-after-tag-tidy.yaml:43`):**
`- [TODO] src/components/PedigreeScreen.tsx, src/components/pedigree/PedigreeControlsPanel.tsx, src/components/pedigree/PedigreeCanvas.tsx, src/components/print-preview/PreviewToolbar.tsx | Fix the 32 Pedigree 390×844 200% reflow breaks and complete rows 2-3 (certificate/print preview at 200% and 400%) from docs/agent/findings/ZOOM_REFLOW_2026-12-15.md.`

### 6. `COUNTS_AFTER_STRESS_2026-12-16.md` — CARRIED

**Open items.** "What needs a decision from Bo or Kim" lines 175–191:
- Reports roster wording `Filter: All · 2 rows` on an active-only roster (lines 177–183).
- One vocabulary for 363/300/360/361 counts (lines 184–188).
- Synthetic stress-animal `legsCount` showing `1/3 legs` beside `Shows: 0` (lines 189–191).

The file is deleted at the tip by `ea885b4aa`; these line refs are to the basis `36d610969`.

**Carriers.** Reports roster wording is fixed by `aa16f449d` (ancestor of `origin/main`): state
`docs/agent/state/fix-reports-roster-active-only-2026-12-16.md:40-48` records the new header
`Sex & Age: All · Active (2) · Active hides 1 retired. · 2 rows`, the test is in
`src/components/__tests__/reportsJournalBench.render.test.tsx`, and the rule is logged at
`docs/decisions/decisions.json:1513-1519` (`2026-12-16-counts-name-what-they-leave-out`). The
vocabulary and `legsCount` items are carried by state
`docs/agent/state/job-12-counts-after-stress-2026-12-16.md:38-40` ("What waits on Bo or Kim"),
which names the one-vocabulary choice and the generated `legsCount` question. Every open item has
a carrier; retire the findings file.

### 7. `CSV_IMPORT_CLICKS_2026-12-16.md` — KEEP

**Open items.** Proposals 1–3 were partly applied; the remaining open items are:
- All-matched hub line still says `Import worked. Every row in this file already exists in your herd.`
  (`src/components/hub/HubImportsPanel.tsx:98`), findings table row 9 at line 312 and proposed
  step 2 at lines 325–329; state `docs/agent/state/import-receipt-wording-2026-12-15.md:163`
  records that the line remains.
- 2A Replace scoping is not applied: `HubImportsPanel.tsx:425-428` still says `Full Replaces
  automatically create a local safety backup first.`, and the CSV paragraph at lines 408–415 does
  not say CSV matches/adds without replacing; findings table row 1 at line 304 and proposed
  step 3 at lines 331–335.
- Conflict button still says `(N Conflict Choices Applied)` before the keeper chooses
  (`src/components/external-importer/ImportCommitSection.tsx:144-147`), findings table row 7 at
  line 310 and proposed step 4 at lines 340–344; the owner question on keeping current values as
  the default vs incoming is at findings lines 88–91 and 384–387.

**Carriers.** The fixed part is `daaadbb15` (ancestor of `origin/main`): the shortcut button was
removed (`src/components/external-importer/ImportMappingSection.tsx:153-155`), the warning
changed (`src/domain/importers/pedigreeImportEngine.ts:944`), and the own-file review was renamed
(`src/components/external-importer/ExternalImporterHeader.tsx:28-31`); state
`docs/agent/state/csv-review-one-button-2026-12-16.md:15-28` records that fix. Plan row
`CSV-IMPORT-CLICKS-1` at `docs/plans/workorder-after-tag-tidy.yaml:45` now carries the three open
items (added after this pass); no state page, decision row, owner-register row, tag list or
wire/LANDED carrier.

**Suggested plan row (added after this pass as `CSV-IMPORT-CLICKS-1` at `docs/plans/workorder-after-tag-tidy.yaml:45`):**
`- [TODO] src/components/hub/HubImportsPanel.tsx, src/components/external-importer/ImportCommitSection.tsx | Finish CSV_IMPORT_CLICKS wording: all-matched hub line says "Nothing imported"; 2A names backup restores as the replace path and says CSV matches/adds; conflict button names the current-value default (or record the owner decision on current vs incoming).`

### 8. `CSV_IMPORT_REVIEW_WORDING_2026-12-16.md` — CARRIED

**Open items.** Main wording defect fixed (lines 25–35 and 157–180); the one open item is the
blank-fields line left out for after the tag: lines 36–42 ("Blank-fields line left out, for after
the tag") and line 227 ("it waits on new preview tracking"). The file is deleted at the tip by
`ea885b4aa`; these line refs are to the basis `36d610969`.

**Carriers.** The fix `daaadbb15` (ancestor of `origin/main`) applied Bea's Option 1 ruling: one
commit button, new warning, own-file review name (state
`docs/agent/state/csv-review-one-button-2026-12-16.md:15-28`; tests in
`src/components/__tests__/externalImporterPanel.deep.render.test.tsx:718-725,773-777` and
`src/components/__tests__/hubImportsPanel.render.test.tsx:236-247`). The blank-fields item is
carried by state `docs/agent/state/csv-review-one-button-2026-12-16.md:29-32`, which records the
ruling to leave it out until pre-commit blank-field tracking exists. Every open item has a
carrier; retire the findings file.

### 9. `DELETE_RESTORE_WHOLE_2026-12-16.md` — RETIRE

**Open items.** Lines 127–147: current evidence does not support `TAG_READINESS` row 6's "A deleted
animal comes back whole." Lines 149–176: two options for Bea, not picked at the time (Option A,
keep behaviour and reword row 6; Option B, treat cleared details as a defect). The file is deleted
at the tip by `ea885b4aa`; these line refs are to the basis `36d610969`.

**Basis.** Bea's 12:30 CST ruling chose Option A and is recorded in
`docs/agent/state/messy-5-live-preview-2026-12-16.md:114`. Row 6 was reworded in `c7e93b4a8`
(ancestor of `origin/main`) and now reads at `docs/agent/TAG_READINESS_2026-12-14.md:48` that the
animal returns Active with identity and links while weight, weight entries, care logs, notes, cage,
owner and breeder stay cleared. The follow-up fresh-eyes proof passed at both widths
(`docs/agent/state/delete-restore-fresh-eyes-2026-12-16.md:14`), and the delete wording fix
`c0243aa70` is in main. No open item remains; no carrier needed.

### 10. `DOC_IMAGE_REFS_2026-12-16.md` — RETIRE

**Open items.** None. Lines 12–21 report nothing broken: 457 Markdown pages, 1,036 image
references, 911 distinct targets, 0 missing, 0 broken pages; line 64 says "Next exact step: none
for this check; nothing broken, nothing to restore." The file is deleted at the tip by
`ea885b4aa`; these line refs are to the basis `36d610969`.

**Basis.** A clean walk with no open observation. The later
`docs/agent/state/proof-screenshots-audit-2026-12-16.md:14,53` confirms every named image path
exists (370 PNGs, 0 missing images or broken paths). Retire.

### 11. `DOC_REACHABILITY_2026-12-16.md` — KEEP

**Open items.** Line 40: the third top orphan is still open — the five
`docs/plans/v4-engine-prep-set-*-of-5-*.md` plans are named in `REMAINING_WORK.md`'s caveat but
not linked from it (table rows at lines 83–87). Lines 42–44: if Kim wants any other orphan named,
the table's last column gives the cheapest place; no decision is recorded.

**Carrier check.** `docs/agent/state/REMAINING_WORK.md:113-116` names the five
`v4-engine-prep-set-*-of-5-*.md` files in backticks only, with no links. On fresh
`origin/main` `36d610969`, `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run` reports
**9 orphan docs**, including all five prep-set plans. The rule
`docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md:24,39` only points at this findings page
and the reporting job; it does not link the pages. Plan row `DOC-REACHABILITY-1` at
`docs/plans/workorder-after-tag-tidy.yaml:47` now carries the pointer fix and the other-orphan
choice (added after this pass); no decision row, register row, tag list, wire or `LANDED` carrier
carries them.

**Suggested plan row (added after this pass as `DOC-REACHABILITY-1` at `docs/plans/workorder-after-tag-tidy.yaml:47`):**
`- [TODO] docs/agent/state/REMAINING_WORK.md, docs/README.md | Link the five docs/plans/v4-engine-prep-set-*-of-5-*.md plans from the REMAINING_WORK caveat (and name any other orphan in docs/README.md) so npx tsx scripts/orphan-docs-retired-cards.ts --dry-run reports 0 orphan docs, per docs/agent/findings/DOC_REACHABILITY_2026-12-16.md.`

### 12. `JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md` — CARRIED

**Open items.** Lines 105–122 "What was not proven / left open": single species/seed; no fresh
post-delete JSON export/replace run (`DEL-COUNT-4`); no full reload after delete because SQLite
has no delete-marker column; other recovery doors not pressed; desktop Chrome at 390 (no phone,
touch or 1280). Lines 221–233 "What needs a decision from Bo or Kim": delete-stub behaviour
`DEL-COUNT-1` / `DEL-COUNT-2` and where a delete marker is stored; restore-count wording `DEL-COUNT-3`; delete/batch-delete wording (`gone for good`, `With them: none`, `With it: 1 pairing`). The file is deleted at the tip by `ea885b4aa`; these line refs are to the basis `36d610969`.

**Carriers.** The wording items are fixed by `c0243aa70` (ancestor of `origin/main`): delete copy,
restore counts and tests recorded at `docs/agent/state/delete-words-tell-the-truth-2026-12-16.md:35-51`
and `docs/agent/state/job-10-delete-restore-counts-2026-12-16.md:39-41,75-82`. The open stub
behaviour and delete-marker question are carried by the owner-register rows
`decision-herd-bulk-delete-honesty` (`src/domain/humanAttentionRegister.ts:531-545`) and
`decision-herd-archive-restore-controls` (`:547-561`), plus state pages
`docs/agent/state/job-10-delete-restore-counts-2026-12-16.md:39-41,75-82`,
`docs/agent/state/delete-words-tell-the-truth-2026-12-16.md:44-51` and
`docs/agent/state/idle-a10.md:35-37,49-50` (DEL-COUNT-1..4 and what needs a decision). The
real-phone/device limits are owned by register `device-real-device-smoke`
(`src/domain/humanAttentionRegister.ts:1075-1084`) and `docs/agent/state/tag-readiness-truth-2026-12-15.md:97-101`.
Every open item has a carrier; retire the findings file.

### 13. `JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md` — CARRIED

**Open items.** Lines 115–129 "What was not proven / left open": the device was not really near
full (269 MiB of 11.0 GiB; `Find the edge` stopped at its 2.0 GiB cap); cloud Chrome on Windows at
390 is not a phone/PWA, with no touch, 1280 pass, print or real airplane mode; the audit build was
walked, not the keeper build; background update checks failed offline only in the console
(`version.json`, `status.json`, `build.json`), with no visible message. Lines 130–132 record slow
saves as closed by the 2026-12-16 fix. The file is deleted at the tip by `ea885b4aa`; these line
refs are to the basis `36d610969`.

**Carriers.** The near-full decision is carried by state
`docs/agent/state/job-8-network-and-full-storage-2026-12-16.md:64-69` (repeat on a smaller-quota
phone/profile or accept the loaded pass) and `docs/agent/state/repeat-questions-2026-12-16.md:188`.
Slow saves are fixed by `5c9221a2c` (ancestor of `origin/main`), recorded at
`docs/agent/state/job-8-network-and-full-storage-2026-12-16.md:70-74` and
`docs/agent/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md`. Real phone/PWA/touch limits are owned
by register `device-real-device-smoke` (`src/domain/humanAttentionRegister.ts:1075-1084`) and
`docs/agent/state/tag-readiness-truth-2026-12-15.md:97-101`; the Storage Stress edge proof waits in
`docs/agent/state/storage-stress-edge-cap.md`. Offline update-check behaviour is carried by
`docs/agent/state/update-check-offline-words-2026-12-16.md` and
`docs/agent/state/manual-offline-five-network-paths.md`, and by
`docs/plans/workorder-network-gain-loss-1.yaml:19,44` (background update mid signal loss and
stalled check). The audit-vs-keeper and console-only notes are method limits recorded on state
`docs/agent/state/job-8-network-and-full-storage-2026-12-16.md:14-17,22-23`, not open keeper choices.
Every open item has a carrier; retire the findings file.

### 14. `NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md` — KEEP

**Open items.** 14 numbered stopping points at lines 22, 28, 34, 40, 46, 52, 58, 64, 70, 76, 82,
88, 94 and 100. Findings 1 and 6 are marked OPEN/not fixed; the rest record wording/UX
observations. Carrier status:
- **#1 line 22 (post-export banner):** the main post-export case is fixed by content fingerprint
  `598abb5cd` (ancestor of `origin/main`) in `src/domain/backupStatus.ts:447-451` and
  `src/hooks/workspaceStore/useBackupReminderActions.ts:54`, but the residual hub sentence after a
  real edit still reads `New changes since your last backup` (`backupStatus.ts:521-524`) with
  "latest workspace edits are covered by your export" (`backupStatus.ts:482`;
  `HubBackupPanel.tsx:209`). No carrier.
- **#2 line 28 (weight labels/weigh form):** label/unit naming fixed by `WEIGHT-UNITS-ENTRY-1`
  (`docs/agent/state/weight-units-entry-1-2026-12-18.md`; `src/domain/models/weightInput.ts:32-37,55-60`);
  the weigh form still has no unit picker (`src/components/herd/HerdCareJournal.tsx:271-279`). No
  carrier for the picker choice.
- **#3 line 34 (first-run sample order):** still uncarried: Step 2 sample counts and Step 3
  `Explore with a sample herd` / `RECOMMENDED` before `Add your first animal`
  (`src/components/GettingStartedScreen.tsx:479-505,546-548,595`). `docs/agent/state/new-user-onboarding-tidy-1-2026-12-18.md`
  fixed other onboarding faults, not this order.
- **#4 line 40 (first-animal doors and defaults):** double-dot Herd row/blank sort is carried by
  register `decision-herd-blank-sort-and-row-format` (`humanAttentionRegister.ts:579-593`), and
  Herd Status jargon is named in `docs/agent/state/animal-record-walk-2026-12-15.md:27-34`.
  Uncarried: four action names (`Register your first animal`, `Register First Rabbit`,
  `Add Rabbit Record`, `Save Rabbit`), `Doe` default sex (`AnimalEditorModal.tsx:402`), seven
  Herd Status choices with no help, and the unexplained `Sort: Withdrawal Clear Date`.
- **#5 line 46 (`More details` terms):** Ownership Classification jargon is named in
  `docs/agent/state/animal-record-walk-2026-12-15.md:27-34`; uncarried are the `Cull — remove from
  breeding` / soft (sell) vs hard (terminal) wording and `Needs Attention` wording
  (`src/components/herd/AnimalEditorSections.tsx:676-699,851-880`).
- **#6 line 52 (`More below` pill):** still uncarried; still in code (`src/components/DialogShell.tsx:183,194`)
  and tests expect the pill (`src/components/__tests__/animalEditor.render.test.tsx:121-144`).
- **#7 line 58 (animal record jargon):** Wright COI/Outcross jargon is named in
  `docs/agent/state/animal-record-walk-2026-12-15.md:27-34`; leg-count rule is carried by decision
  `2026-12-16-show-legs-and-gc-display-owner` and register `decision-shows-legs-count-rule`
  (`humanAttentionRegister.ts:439-452`); `.HTM / PDF` and print-photo toggle wording is recorded as
  open for Kim in `docs/agent/state/exporter-labels-match-files.md`. Uncarried: duplicate `0 legs`
  label, three print-door names/roles, and `Auto-Optimize` wording.
- **#8 line 64 (breeding form jargon):** uncarried; strings remain (`quick-type`, `Or type new`,
  `Confirmed Fall-Offs`, `Palpated`, `Auto-cascade`, `Bring in kindling records (CSV)`) in
  `src/components/breeding/PairingLoggerSection.tsx:203,275,344,422-436,512-525` and
  `src/components/breeding/KindlingCsvImportCard.tsx:68`.
- **#9 line 70 (pair order and ledger terms):** uncarried; `SEAM-11-5` was only in
  `docs/agent/findings/MODULE_SEAMS_2026-12-16.md:315` at the basis `36d610969` (that file was
  deleted at the tip by `ea885b4aa`), `formatPairingLabel` is `Dam × Sire`
  (`src/domain/pairingLabel.ts`) while the log toast is still `Logged ${sire} × ${dam}`
  (`src/hooks/workspaceStore/logBreedingActionLazy.ts:256-258`), and `Log Kindling / Counts`,
  `Breeding Cert`, `Palpated Positive` have no helper carrier.
- **#10 line 76 (care type jargon):** `Health Score / BCS` scale/helper is carried by
  `docs/agent/state/bcs-schema-upgrade-2026-12-15.md` and `FRIEND_READY_FLOOR.md` C20/C22; the
  remaining type labels (`Grooming & Hoof` on Rabbit, `Palpation`, `Ultrasound`, `Health Score /
  BCS` abbreviation in the select) have no carrier.
- **#11 line 82 (certificate dialog):** `.HTM / PDF` and print-photo toggle wording is carried as
  open for Kim by `docs/agent/state/exporter-labels-match-files.md`; uncarried are `Formal
  Pedigree` vs `Formal Certificate`, the four exits' meaning, photo checkbox shown with 0 photos
  (`src/components/print-preview/PreviewToolbar.tsx:100`), and the 36% preview (also open in
  `PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md`).
- **#12 line 88 (Home wording):** uncarried; labels remain (`Open Import / Export Hub (Backups,
  Restore & Sync)`, `Your Livestock (1)` counting species, `Save to Vault`, `Snooze 24h`,
  `Open Chores`, `.ICS`, `Pre-alpha`) at `src/components/HomeSpeciesScreen.tsx:464,482,545,594,665,799,1258`
  and `src/App.tsx:1224,1243`; `home-first-screen-2026-12-15.md` and
  `home-banner-calm-1-2026-12-18.md` changed order/compactness but kept the words.
- **#13 line 94 (hub backup wording):** uncarried; strings remain (`Backup Recommended / Last:
  Never exported`, `Tier 5 caps`, `Pre-Prune`, `Monthly Auto`, encryption jargon) at
  `src/components/hub/HubBackupPanel.tsx:260` (encryption jargon) and `:482` (`Verified
  Pre-Upgrade Snapshot`), `src/components/UnifiedBackupVaultPanel.tsx:148` (`Tier 5 caps`) and
  `:211` (`Pre-Prune`), `src/domain/backupVault.ts:62` (`Monthly Auto`),
  `src/domain/backupStatus.ts:472` and `src/components/hub/HubHeader.tsx:168,191,195`.
- **#14 line 100 (exporter jargon):** uncarried; strings remain (`Non-Native Formats`,
  `RFC-4180 UTF-8 BOM`, `5 Generations (Compact)`, six extra buttons) at
  `src/components/importExport/ExportersSection.tsx:120,176` and `src/domain/exporters/registry.ts:113`.

**Carrier check.** No plan row, decision row, owner-register row, tag list or wire/LANDED carrier
covers these remaining items. Several partial carriers are named above; the rest have none.

**Suggested owner-register row:**
`decision-new-keeper-walk-words | Settle the open new-keeper walk items in NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md — sample/Recommended setup order, first-animal door names and Doe default, More below overlap, Cull/Needs Attention, record/breeding/weigh/certificate/Home/Hub/exporter terms, Your Livestock count, and the hub pending-edit sentence — then fix the chosen wording or record it as accepted.`
