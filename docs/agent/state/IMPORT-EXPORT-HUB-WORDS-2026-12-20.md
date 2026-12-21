SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Import / Export hub keeper words (2026-12-20)

**Last-Edited Timestamp:** 2026-12-21
**Job:** IMPORT-EXPORT-HUB-WORDS-1, all parts, in `AskKim/A3-5`. Part 1 from Bea on 2026-12-20 19:20 CST: the raw `.SQLITE` door must say that it replaces the workspace on this device and cannot merge two herds, in the panel and the help page. Part 2 from Bea on 2026-12-20 19:33 CST: the restore inspection card must use plain keeper words for the abbreviated numbers. Final part on 2026-12-21: finish the remaining row copy on the restore card (`net +N/-N` and where the safety copy lives) and the merge card (`photo(s)`); copy only, no new maths and no new screen.
**Base:** part 1 on fresh `origin/main` `161336db5`; part 2 on fresh `origin/main` `8d944d4bf` (part 1 merge); final part on fresh `origin/main` `ad7e40a1f` (merged with `924f22bd6` before queue).

**Row status.** `IMPORT-EXPORT-HUB-WORDS-1` landed on `AskKim/A3-5` main as merge `9a9ec2ed9c6fd0a02916a76e3e397e9865c5bb63` of queue `queue-1797835947326-b8a68ed` (commit `777215c721973c426278e646d5789c7006f09fd2`). The row is `[DONE]` in `AskKim/staging` `plans/workorder-after-tag-tidy.yaml` and moved to Done in `plans/pretag-waiver-2026-12-21.md`. All parts are covered: part 1 (SQLite replace words), part 2 (restore inspection card plain words), animal(s) keeper words (merge `5a99a83e4`), Handover Pack spreadsheets-only wording (merge `58ba69640`), backup-button line and Complete Archive (.ZIP) Exporters sentence (merge `39068a50d`), schema registry footer and merge matched photo names (merge `d52044c44f`), and the final copy part (restore delta plain words, safety-copy location, merge photo words). No open item remains.

## PART 1 — FOR HUMANS

### Task part 1 — SQLITE replace words

The Import / Export hub, 02 · Imports, 2A · Native Restore, Merge & Herd CSV, used to say:

- Button: `Load .SQLITE File`
- Help entry: `- **Load .SQLITE File**: loads a raw \`.SQLITE\` file.`

Now it says:

- Button: `Replace Workspace (.SQLITE)`
- Line directly under that button, in the panel's existing small text size (`text-[11px] text-[var(--workspace-muted)]`): `This replaces everything on this device. It cannot merge two herds.`
- Help entry: `- **Replace Workspace (.SQLITE)**: replaces everything on this device with the raw \`.SQLITE\` file. It cannot merge two herds.`

The old label `Load .SQLITE File` is gone from the panel and the help entry.

**Why the third sentence is dropped.** Bea's draft line had a third sentence: `It asks for a safety copy first.` The brief says to say only what the code really does, and to drop the third sentence and say so here if there is no safety copy prompt on that path. There is no safety copy prompt on the raw `.SQLITE` path. The door opens the Pre-Restore Inspector in Replace mode; confirming it calls `onImportSqliteBytes`, which runs `importSqliteBytesAction`. That action replaces the workspace snapshot and, only when `hasWorkspaceDataToProtect(currentSnapshot)` is true, automatically saves an internal rolling safety backup with note `'Pre-SQLite-import safety snapshot'` (`src/hooks/workspaceStore/useBackupFileTransfers.ts:152-180`). The keeper is not asked to make, approve or choose a safety copy, and no separate safety copy file is requested first. The safety copy is real and kept in this browser, but it is automatic, not a prompt, so the line under the button does not promise a prompt. The existing panel note `Full Replaces automatically create a local safety backup first.` and the help page's `A safety backup of your current workspace is saved first.` (updated in the final part below) already describe that automatic rolling safety backup; the panel note is unchanged.

**Stop rules.** The raw `.SQLITE` path replaces rather than merges: `importSqliteBytesAction` calls `deps.setSnapshot(snap)` after import, with no merge door. The safety backup is saved automatically when there is workspace data to protect, so the code keeps a safety copy; the only mismatch is the draft's word `asks`, handled by dropping that sentence as the brief directs. No stop.

**Nothing else changed.** The file input and its accept list (`.sqlite,.db,.sqlite3`), `handleSqliteUpload`, the disabled reasons, the `.JSON` / `.ZIP` buttons, the CSV buttons and all other labels stay as they were. The only markup change is a `flex flex-col gap-1` wrapper around the SQLite button so the line sits directly under it; the existing `HUB_CLASS_5` small-text class is used for the line.

**Staging row close.** `OFFLINE-2-GUARD-WORDS-1` was closed in `AskKim/staging` `plans/workorder-after-tag-tidy.yaml` in commit `a8283d8b3481545a0cf9344f6b1c701c0278e015`: `[TODO]` became `[DONE]`, the row text was kept, and the evidence uses the same shape as the other `[DONE]` rows (`Evidence: DONE 2026-12-20: landed on AskKim/A3-5 main as 36191388567189b077ac69f515d732f627277f11; ...`).

### Task part 2 — Restore inspection card plain words

The Pre-Restore Inspector stat cards used to say:

- Animals: `{n} ({a} active / {b} arch)`
- Integrity Checks: `{n} dup · {n} sex · {n} health`

Now they say:

- Animals: `{n} ({a} active / {b} archived)`
- Integrity Checks, heading unchanged and same card: three labelled lines in the same order —
  - `Duplicate tattoos: {n}`
  - `Parent sex mismatch: {n}`
  - `Health issues: {n}`

The numbers come from the same inspection fields in the same order: `animalCount`, `activeAnimalCount`, `archivedAnimalCount`, `duplicateTattooCount`, `parentSexMismatchCount` and `healthIssueCount`. The old words `arch)`, `dup ·` and `sex ·` are gone from the card, as is the old lowercase `health` suffix. No other label, number, layout element or restore/merge path changed.

At 390 the card is narrow, so the three Integrity Checks lines use the 11px sans semibold style (`HUB_CLASS_6` plus `tabular-nums` and inline `letterSpacing: '-0.05em'`) inside the same card instead of the old monospace value class. That keeps each fact on one line at 390 without a new key, a new component or a different grid. At 1280 the lines keep the same style.

**Stop rules.** The label change needs no new key, no new component and no different grid. The numbers still read the same inspection fields. No stop.

### Final part — restore delta, safety-copy location and merge photo words

The restore card used to show the replace difference as arithmetic, such as `net +1`, `net -6` or `net +0`, and the safety sentence stopped at `saved first.` The merge card used to say `new photo(s)` and `photo(s)`.

Now:

- The restore card reads the delta in keeper words from the same `netAnimalDelta` value: `1 more animal` for +1, `6 fewer animals` for -6, and `same number of animals` for 0. No new number or calculation was added.
- The safety sentence now reads `A safety backup of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.` This says where the copy is kept and where to restore it. The same sentence is in the help page.
- The merge card uses singular and plural words from the existing `countLabel` helper: `2 new animals & 1 new photo`, `1 new animal`, `1 existing animal`, `1 photo` and `2 photos`. The matched photo names and the rest of the card are unchanged.

**Landing.** Merge Train landed the final copy part as merge `9a9ec2ed9c6fd0a02916a76e3e397e9865c5bb63` (queue `queue-1797835947326-b8a68ed`, commit `777215c721973c426278e646d5789c7006f09fd2`). The staging row moved to `[DONE]` after that landing. Merge Train ran the build checks; no ceiling was raised.

**Scope.** Copy only. No route, data path, stored value, handler, gate, ceiling, prompt or live deploy changed. No new screen or new calculation. The empty-workspace case still omits the safety sentence.

## PART 2 — FOR AI / DEVELOPERS

### Task part 1 — SQLITE replace words

**Change.** `src/components/hub/HubImportsPanel.tsx`: the SQLite button label is `Replace Workspace (.SQLITE)`, wrapped with a `<p className={HUB_CLASS_5}>This replaces everything on this device. It cannot merge two herds.</p>` directly under it. `src/components/HelpDocumentationModal.tsx:130`: the restore bullet uses the same name and the same two facts.

**Red first.** New `src/components/__tests__/importExportHubSqliteWords.render.test.tsx` renders the Import / Export hub with `renderHub({ section: 'imports' })` and checks the new button name, the line text and class, that the line is the button's next element sibling, that `Load .SQLITE File` and `asks for a safety copy` are absent from the panel, and that the `backups-restore-and-snapshots` help doc uses the new name and two facts. On current main before the source edits, the file failed 2 of 2 tests (old label and old help entry). After the edits it passes 2 of 2. Existing hub import panel tests and `HelpDocumentationModal.test.tsx` locators were updated to the new label, and the help test asserts the new bullet and that the old words are gone.

**Part 1 checks.**

- New test plus `hubImportsPanel.render.test.tsx`, `hubImportsPanel.states.render.test.tsx` and `HelpDocumentationModal.test.tsx`: PASS — 4 files, 36 tests (existing hub import panel tests 15 + 9, HelpDocumentationModal 10, new 2).
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS — every gate green.
- `npm run verify:bundle-budget`: PASS — no ceiling raised. Before: dev preview 115 chunks / 674 edges / 136 precache entries / 4956 KiB, boot 23 chunks / 1215 KiB; keeper 107 chunks / 621 edges / 127 entries / 4605 KiB, boot 23 chunks / 1212 KiB. After: dev preview 115 chunks / 674 edges / 136 entries / 4957 KiB, boot 23 chunks / 1215 KiB; keeper 107 chunks / 621 edges / 127 entries / 4605 KiB, boot 23 chunks / 1212 KiB. Largest code chunk stayed 370 KiB dev / 369 KiB keeper. The 1 KiB dev precache rise is the longer button label, line and help bullet and stays inside the existing ceiling.
- `git diff --check`: clean.
- Browser look at 390 × 844 and 1280 × 900 on the built app's Import / Export page, 02 · Imports, 2A: button read `Replace Workspace (.SQLITE)` and the line read `This replaces everything on this device. It cannot merge two herds.` At 390 the button was `x 33, y 3140, 314 × 44` and the line was directly under it at `x 33, y 3188, 314 × 33`, font `11px`, wrapping onto two lines, no horizontal overflow (`scrollWidth 380` at `innerWidth 390`). At 1280 the button was `x 49, y 1870, 581 × 44` and the line was at `x 49, y 1918, 581 × 17`, font `11px`, one line, no horizontal overflow (`scrollWidth 1270` at `innerWidth 1280`). The old words and `asks for a safety copy` were absent at both widths; other panel buttons and labels were unchanged.
- `verify:android`: not run (no Android wrapper file touched).

### Task part 2 — Restore inspection card plain words

**Change.** `src/components/hub/HubImportsPanel.tsx`: inside the existing Animals stat card, the active / archived line ends `archived)` instead of `arch)`. Inside the existing Integrity Checks stat card, the heading and card classes are unchanged; its value wrapper uses `${HUB_CLASS_6} tabular-nums` with inline `letterSpacing: '-0.05em'` and holds three `<div>` lines, each a template literal: `Duplicate tattoos: ${duplicateTattooCount}`, `Parent sex mismatch: ${parentSexMismatchCount}` and `Health issues: ${healthIssueCount}`. No field, computation, handler, restore or merge behaviour changed.

**Budget trim.** The first Merge Train run quarantined the branch at dev preview 4958 KiB, 1 KiB over the 4957 KiB ceiling: the first cut added 170 built bytes to `ImportExportHubScreen` (wrapper classes and separate text and number children). No ceiling was raised. The three lines now use a template literal for text plus number, the value wrapper reuses `HUB_CLASS_6` with inline letter spacing, and two existing card wrappers below the stat grid (feed/log strip and species breakdown) reuse the existing `STAT_CARD_CLASS` constant with the same class tokens in a different order. The rendered labels, numbers and layout stay the same; only built bytes shrink.

**Red first.** New `src/components/__tests__/importExportHubInspectionWords.render.test.tsx` mocks `inspectBackupArchiveOffThread` with `duplicateTattooCount: 2`, `parentSexMismatchCount: 3`, `healthIssueCount: 4`, `animalCount: 12`, `activeAnimalCount: 10` and `archivedAnimalCount: 2`, picks a backup file at the native merge door, waits for the Pre-Restore Inspector region, and checks `12 (10 active / 2 archived)`, `Duplicate tattoos: 2`, `Parent sex mismatch: 3` and `Health issues: 4` in that order, with `arch)`, `dup ·` and `sex ·` absent from the card. On current main before the source edits, the file failed 1 of 1 test (`Received: ... 12 (10 active / 2 arch) ... 2 dup · 3 sex · 4 health`). After the edit it passes 1 of 1, and the existing hub import panel render and states files also pass.

**Part 2 checks.**

- New test plus `hubImportsPanel.render.test.tsx` and `hubImportsPanel.states.render.test.tsx`: PASS — 3 files, 25 tests (15 + 9 existing, 1 new).
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS — every gate green.
- `npm run verify:bundle-budget`: PASS — no ceiling raised. Before at the start on fresh `8d944d4bf`: dev preview 136 precache entries / 4957 KiB, boot 23 chunks / 1215 KiB; keeper 127 entries / 4605 KiB, boot 23 chunks / 1212 KiB. Before on current main base `b5b665c1b`: dev preview 136 entries / 4957 KiB, boot 23 chunks / 1216 KiB; keeper 127 entries / 4606 KiB, boot 23 chunks / 1212 KiB. After the final trimmed branch: dev preview 136 entries / 4957 KiB, boot 23 chunks / 1216 KiB; keeper 127 entries / 4606 KiB, boot 23 chunks / 1212 KiB. Largest code chunk stayed 370 KiB dev / 369 KiB keeper. Our change adds 0 KiB to either direction; the keeper 4606 and dev boot 1216 match the current main base. The untrimmed cut failed Merge Train at dev preview 4958 KiB; the trim above removed that 1 KiB.
- `git diff --check`: clean.
- Browser look at the Pre-Restore Inspector at 390 × 844 and 1280 × 900 with a real backup picked at the merge door (final trimmed build): Animals read `293 (11 active / 282 archived)`; the Integrity Checks card heading read `Integrity Checks` and its three lines read `Duplicate tattoos: 0`, `Parent sex mismatch: 0` and `Health issues: 0` (the sample workspace has no issues). At 390 the Animals card was `x 51, y 296, 135 × 66` and the Integrity Checks card was `x 51, y 429, 135 × 81`; each of the three lines was `11px` and `14.7px` tall (one line each), no sideways scroll (`scrollWidth 380` at `innerWidth 390`). At 1280 the Animals card was `x 67, y 359, 278 × 51` and the Integrity Checks card was `x 67, y 418, 278 × 81`; each line was `11px` and `14.7px` tall, no sideways scroll (`scrollWidth 1270` at `innerWidth 1280`). The computed font on the final build was Plus Jakarta Sans, 600 weight, `11px`, letter spacing `-0.55px`; the three lines stayed one line each at both widths. `arch)`, `dup ·` and `sex ·` were absent from the inspector at both widths. The first browser build wrapped `Parent sex` and `Duplicate tattoos` onto two lines at 390, so the value wrapper was tightened to `tracking-tighter` and re-checked; the screenshots quoted here are the fixed build.
- `verify:android`: not run (no Android wrapper file touched).

### Final part — restore delta, safety-copy location and merge photo words

**Change.** `src/components/hub/HubImportsPanel.tsx`: the replace impact line now branches on the existing `replaceImpact.netAnimalDelta` (`=== 0` → `same number of animals`, `> 0` → `countLabel(delta, 'more animal')`, else `countLabel(-delta, 'fewer animal')`). The safety sentence uses the existing `hasWorkspaceDataToProtect(snapshot)` guard and now names `Local Backups, under Section 01` and `Restore it from there.` The merge impact line uses `countLabel` for `new animal`, `new photo`, `existing animal` and `photo`. `src/components/HelpDocumentationModal.tsx` uses the same safety sentence as the panel. No new maths, component, key or handler.

**Checks.**

- Focused suites `importExportHubBackupRestore.render.test.tsx`, `importExportHubInspectionWords.render.test.tsx`, `hubImportsPanel.render.test.tsx`, `hubImportsPanel.states.render.test.tsx` and `HelpDocumentationModal.test.tsx`: PASS — 5 files, 84 tests.
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS.
- `git diff --check`: clean.
- Not run: full `npm run verify` (coverage half not run), `verify:bundle-budget` locally (the Merge Train runs it), browser look at 390/1280, `verify:android` (no Android wrapper file touched).

**Files changed.** `src/components/hub/HubImportsPanel.tsx`, `src/components/HelpDocumentationModal.tsx`, `src/components/__tests__/importExportHubSqliteWords.render.test.tsx`, `src/components/__tests__/importExportHubInspectionWords.render.test.tsx`, `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`, `src/components/__tests__/hubImportsPanel.render.test.tsx`, `src/components/__tests__/hubImportsPanel.states.render.test.tsx`, `src/components/__tests__/HelpDocumentationModal.test.tsx`, `docs/agent/state/IMPORT-EXPORT-HUB-WORDS-2026-12-20.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and regenerated `KNOWLEDGE_BASE.md`.
