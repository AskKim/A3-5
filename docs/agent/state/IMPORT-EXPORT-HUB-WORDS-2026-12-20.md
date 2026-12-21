SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Import / Export hub SQLITE replace words (2026-12-20)

**Last-Edited Timestamp:** 2026-12-21
**Job:** IMPORT-EXPORT-HUB-WORDS-1, part 1 only, from Bea on 2026-12-20 19:20 CST: the raw `.SQLITE` door must say that it replaces the workspace on this device and cannot merge two herds, in the panel and the help page.
**Base:** fresh `origin/main` `161336db5` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

The Import / Export hub, 02 · Imports, 2A · Native Restore, Merge & Herd CSV, used to say:

- Button: `Load .SQLITE File`
- Help entry: `- **Load .SQLITE File**: loads a raw \`.SQLITE\` file.`

Now it says:

- Button: `Replace Workspace (.SQLITE)`
- Line directly under that button, in the panel's existing small text size (`text-[11px] text-[var(--workspace-muted)]`): `This replaces everything on this device. It cannot merge two herds.`
- Help entry: `- **Replace Workspace (.SQLITE)**: replaces everything on this device with the raw \`.SQLITE\` file. It cannot merge two herds.`

The old label `Load .SQLITE File` is gone from the panel and the help entry.

**Why the third sentence is dropped.** Bea's draft line had a third sentence: `It asks for a safety copy first.` The brief says to say only what the code really does, and to drop the third sentence and say so here if there is no safety copy prompt on that path. There is no safety copy prompt on the raw `.SQLITE` path. The door opens the Pre-Restore Inspector in Replace mode; confirming it calls `onImportSqliteBytes`, which runs `importSqliteBytesAction`. That action replaces the workspace snapshot and, only when `hasWorkspaceDataToProtect(currentSnapshot)` is true, automatically saves an internal rolling safety backup with note `'Pre-SQLite-import safety snapshot'` (`src/hooks/workspaceStore/useBackupFileTransfers.ts:152-180`). The keeper is not asked to make, approve or choose a safety copy, and no separate safety copy file is requested first. The safety copy is real and kept in this browser, but it is automatic, not a prompt, so the line under the button does not promise a prompt. The existing panel note `Full Replaces automatically create a local safety backup first.` and the help page's `A safety backup of your current workspace is saved first.` already describe that automatic rolling safety backup and are unchanged.

**Stop rules.** The raw `.SQLITE` path replaces rather than merges: `importSqliteBytesAction` calls `deps.setSnapshot(snap)` after import, with no merge door. The safety backup is saved automatically when there is workspace data to protect, so the code keeps a safety copy; the only mismatch is the draft's word `asks`, handled by dropping that sentence as the brief directs. No stop.

**Nothing else changed.** The file input and its accept list (`.sqlite,.db,.sqlite3`), `handleSqliteUpload`, the disabled reasons, the `.JSON` / `.ZIP` buttons, the CSV buttons and all other labels stay as they were. The only markup change is a `flex flex-col gap-1` wrapper around the SQLite button so the line sits directly under it; the existing `HUB_CLASS_5` small-text class is used for the line.

**Staging row close.** `OFFLINE-2-GUARD-WORDS-1` was closed in `AskKim/staging` `plans/workorder-after-tag-tidy.yaml` in commit `a8283d8b3481545a0cf9344f6b1c701c0278e015`: `[TODO]` became `[DONE]`, the row text was kept, and the evidence uses the same shape as the other `[DONE]` rows (`Evidence: DONE 2026-12-20: landed on AskKim/A3-5 main as 36191388567189b077ac69f515d732f627277f11; ...`).

## PART 2 — FOR AI / DEVELOPERS

**Change.** `src/components/hub/HubImportsPanel.tsx`: the SQLite button label is `Replace Workspace (.SQLITE)`, wrapped with a `<p className={HUB_CLASS_5}>This replaces everything on this device. It cannot merge two herds.</p>` directly under it. `src/components/HelpDocumentationModal.tsx:130`: the restore bullet uses the same name and the same two facts.

**Red first.** New `src/components/__tests__/importExportHubSqliteWords.render.test.tsx` renders the Import / Export hub with `renderHub({ section: 'imports' })` and checks the new button name, the line text and class, that the line is the button's next element sibling, that `Load .SQLITE File` and `asks for a safety copy` are absent from the panel, and that the `backups-restore-and-snapshots` help doc uses the new name and two facts. On current main before the source edits, the file failed 2 of 2 tests (old label and old help entry). After the edits it passes 2 of 2. Existing hub import panel tests and `HelpDocumentationModal.test.tsx` locators were updated to the new label, and the help test asserts the new bullet and that the old words are gone.

**Checks.**

- New test plus `hubImportsPanel.render.test.tsx`, `hubImportsPanel.states.render.test.tsx` and `HelpDocumentationModal.test.tsx`: PASS — 4 files, 36 tests (existing hub import panel tests 15 + 9, HelpDocumentationModal 10, new 2).
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS — every gate green.
- `npm run verify:bundle-budget`: PASS — no ceiling raised. Before: dev preview 115 chunks / 674 edges / 136 precache entries / 4956 KiB, boot 23 chunks / 1215 KiB; keeper 107 chunks / 621 edges / 127 entries / 4605 KiB, boot 23 chunks / 1212 KiB. After: dev preview 115 chunks / 674 edges / 136 entries / 4957 KiB, boot 23 chunks / 1215 KiB; keeper 107 chunks / 621 edges / 127 entries / 4605 KiB, boot 23 chunks / 1212 KiB. Largest code chunk stayed 370 KiB dev / 369 KiB keeper. The 1 KiB dev precache rise is the longer button label, line and help bullet and stays inside the existing ceiling.
- `git diff --check`: clean.
- Browser look at 390 × 844 and 1280 × 900 on the built app's Import / Export page, 02 · Imports, 2A: button read `Replace Workspace (.SQLITE)` and the line read `This replaces everything on this device. It cannot merge two herds.` At 390 the button was `x 33, y 3140, 314 × 44` and the line was directly under it at `x 33, y 3188, 314 × 33`, font `11px`, wrapping onto two lines, no horizontal overflow (`scrollWidth 380` at `innerWidth 390`). At 1280 the button was `x 49, y 1870, 581 × 44` and the line was at `x 49, y 1918, 581 × 17`, font `11px`, one line, no horizontal overflow (`scrollWidth 1270` at `innerWidth 1280`). The old words and `asks for a safety copy` were absent at both widths; other panel buttons and labels were unchanged.
- `verify:android`: not run (no Android wrapper file touched).

**Files changed.** `src/components/hub/HubImportsPanel.tsx`, `src/components/HelpDocumentationModal.tsx`, `src/components/__tests__/importExportHubSqliteWords.render.test.tsx`, `src/components/__tests__/hubImportsPanel.render.test.tsx`, `src/components/__tests__/hubImportsPanel.states.render.test.tsx`, `src/components/__tests__/HelpDocumentationModal.test.tsx`, `docs/agent/state/IMPORT-EXPORT-HUB-WORDS-2026-12-20.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and regenerated `KNOWLEDGE_BASE.md`.
