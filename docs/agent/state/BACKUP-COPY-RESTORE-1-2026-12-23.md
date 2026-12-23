SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Backup Copy restore from the device (BACKUP-COPY-RESTORE-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `BACKUP-COPY-RESTORE-1` from `AskKim/staging` `plans/workorder-backup-copy-restore-1.yaml` (source: shape 36 and shape 41 walks, `docs/agent/state/SHAPE-41-FIRE-DRILL-2026-12-23.md` defect 1).
**Base:** `AskKim/A3-5` `origin/main` at `d3ba4fa3978556d2e65782d3e482ed01cfc9540c`; docs branch `docs-truth-cleanup-1`.
**Code on main:** row 1 `985fadf0d` (landed merge `6ca8f4546`); row 2 `a415e9ad2` (merge `0d6c4f9ee`); 2A refusal words `44ff4e3eb` (merge `8d8b080cc`); plain hint and `accept` `26b01a37b` (merge `527aac697`).
**Build stamp and device:** not recorded in the landed record. The earlier chat page and walk were never committed. This docs-only cleanup ran no build, no gate, no test and no browser walk, so it claims no stamped build or device.

## PART 1 — FOR HUMANS

### Result in one line

**The dead end is closed in main's code, but the done-when verdict is NOT MET.** Local Backups now has a device file control that checks a downloaded Backup Copy before saving it, and the 2A refusal names that control. The missing step is a landed browser walk on the final code that takes a downloaded `.vault.zip` from one browser profile, wipes the profile, and brings the 4 animals, 4 photos and 3 tasks back through the app's screens only with 0 field differences. The earlier chat wrote that page and never committed it; this cleanup did not re-run the walk. The step-1 failing run on the old code is also not in the landed record: the check and the fix landed together in `985fadf0d`.

### What a keeper sees now

- Import/Export → `Local Backups` shows **`Open Backup Copy from Device`**, with the hint `Opens a downloaded Backup Copy (.zip) from this device. It checks the whole file before anything is saved.` A busy press reads `Checking Backup Copy...`.
- The file input at `src/components/UnifiedBackupVaultPanel.tsx:407-418` has `aria-label="Downloaded Backup Copy file"` and `accept=".zip,application/zip"` (`:411`). Commit `26b01a37b` changed `accept` from `.vault.zip,.zip,application/zip` and the hint from `Opens a downloaded .vault.zip from this device. It checks the whole file before anything is saved.`
- The job at `src/hooks/workspaceStore/importDownloadedBackupCopy.ts` verifies the file with `verifyDownloadedVaultBackupZip` (`src/domain/backupVault.ts:432`) before writing. It checks the ZIP magic, that `vault-backup.json` is present, the `pedigree-vault-backup` envelope, and that `checksumSha256` matches the SHA-256 of `JSON.stringify(snapshot)` — the same payload text `buildVaultEnvelopeParts` hashes when the app writes a Backup Copy. Only then does `importOpfsVaultBackup` (`src/storage/opfsNamespaceAndCanary.ts:601`) save the bytes under the file's own name into OPFS `/backups` and add the `vault-index.json` row.
- A cut, edited or wrong-kind file is refused in one plain sentence and nothing is written: `"<file>" is not a whole Backup Copy from this app, so it was not opened and nothing in your records were changed.` If OPFS cannot save, the message is `Could not save this Backup Copy in Local Backups. Nothing in your records were changed.`
- After the check passes, the panel lists the opened row and opens its confirm restore; `Confirm Restore` goes through the existing `restoreOpfsVaultBackupAction` / `restoreOpfsVaultBackupUnqueued` path. No second restore behaviour was added.

### Words before and after: 2A refusal

| Place | Before | After |
| --- | --- | --- |
| `src/components/hub/backupSentences.ts:131` (`describeVaultEnvelopeRefusal`) | `"<file>" is a local backup. Restore it from Local Backups in Import/Export, not from this file picker. Nothing in your records were changed.` | `"<file>" is a local backup. Restore it from Local Backups in Import/Export by choosing Open Backup Copy from Device, not from this file picker. Nothing in your records were changed.` |

The refusal is kept. The sentence now names `Open Backup Copy from Device`, which exists in the panel. `985fadf0d` added the instruction; `44ff4e3eb` kept the promise in explicit words and made the check pin the whole sentence. The strict check is `src/components/__tests__/importRestorePlainSentences.test.tsx:259-261` (`expect(text).toBe(...)`).

### Row 2: empty workspace gets no pre-reset copy

`hasWorkspaceDataToProtect` in `src/domain/backupStatus.ts:242-252` changed in `a415e9ad2` (merge `0d6c4f9ee`).

| Before | After |
| --- | --- |
| `(snapshot.animals?.length ?? 0) > 0 || hasNonTestingWorkspaceData(snapshot)` | Returns `true` when there is any animal. Ignores a task titled `Tidy app data` (the app's own chore), and returns `hasNonTestingWorkspaceData` on the snapshot without tasks when there is no keeper task. |

A fresh empty workspace with only the 11 default species profiles and the Tidy chore now gets no pre-reset Backup Copy. The panel notice at `src/components/UnifiedBackupVaultPanel.tsx:44` already says `A Backup Copy of your current workspace is saved first in Local Backups when there are records to save.` and now tells the truth. The strict check in `src/domain/__tests__/backupStatus.test.ts:465-476` expects `hasWorkspaceDataToProtect(tidyOnly)` false and `hasWorkspaceDataToProtect(keeperTask)` true.

### Check that pins the new path

`src/hooks/__tests__/backupCopyRestore.test.ts` is the one deterministic check from step 1. It builds a real compressed `.vault.zip`, calls `importDownloadedOpfsVaultBackupAction`, and expects the metadata (`key`, `fileName`, `kind: 'manual'`, `animalCount: 1`, `byteSize`, `checksumSha256`, `compressed: true`) and one write of the same bytes. It then changes `"Atlas"` to `"Btlas"` in `vault-backup.json` (same length), expects the exact refusal sentence `"manual-vault-202612231348460-f95095.vault.zip" is not a whole Backup Copy from this app, so it was not opened and nothing in your records were changed.`, and expects the import spy still called once with no second write. It does not run a browser or restore 4 animals / 4 photos / 3 tasks.

### Done-when verdict

| Order done-when | Verdict | Why |
| --- | --- | --- |
| Downloaded `.vault.zip` restores a wiped profile through the app's screens only, 4 animals, 4 photos, 3 tasks, 0 field differences | **NOT MET** | No landed browser walk on the final code. The check covers one animal at the import-action level; the earlier chat's walk page was never committed and this cleanup ran no walk. |
| One-byte-changed `.vault.zip` refused in one plain sentence, no record changes | Met in code and check | `verifyDownloadedVaultBackupZip` throws before `importOpfsVaultBackup`; `backupCopyRestore.test.ts` pins the sentence and zero extra writes. |
| Step-1 check fails on old code and passes on new | **Not proven in the landed record** | Check and fix landed together in `985fadf0d`; no old-code failing run is committed. This cleanup ran no tests. |
| Empty workspace gets no pre-reset copy; panel notice true | Met in code and check | `hasWorkspaceDataToProtect` change in `a415e9ad2`, notice already true, strict `backupStatus.test.ts` cases. |
| 2A refusal names a control that exists | Met in code and check | Sentence at `backupSentences.ts:131` names `Open Backup Copy from Device`; control at `UnifiedBackupVaultPanel.tsx:419-431`; exact check. |

**The step that did not land is the final-code browser walk for done-when bullet 1 (and the earlier chat's page/walk record; step 6 lands the page now).** Verdict stays **NOT MET**.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** docs only for this cleanup: `SHOWS-WALK-2026-12-23.md` lines 8 and 118, this page, its README/LIVE_DOCS rows, one chats wire row, and the staging order closure. No app code, test, keeper wording, gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` change; no gates or tests run.
- **Row 1 path (`985fadf0d`, merge `6ca8f4546`):** `UnifiedBackupVaultPanel.tsx` adds the hidden input (`aria-label="Downloaded Backup Copy file"`), the `Open Backup Copy from Device` button with `aria-describedby="open-backup-copy-hint"`, `handleOpenBackupCopyFile`, `openedBackup` row prepend, and opens confirm restore for `opfs:${imported.key}`. `src/hooks/workspaceStore/importDownloadedBackupCopy.ts` calls `verifyDownloadedVaultBackupZip` then `importOpfsVaultBackup`. `src/domain/backupVault.ts:432` verifies ZIP entry `vault-backup.json`, format tag `pedigree-vault-backup`, and checksum over `JSON.stringify(snapshot)` via `sha256HexPure`; `buildVaultEnvelopeParts` writes the checksum with `sha256HexTextStream(snapshotJson)`. `src/storage/opfsNamespaceAndCanary.ts:601` writes `/backups/<own file name>` under the backups namespace lock and prepends/replaces the matching `vault-index.json` row. Restore uses the existing `restoreOpfsVaultBackupAction` (`src/hooks/workspaceStore/useOpfsVaultActions.ts`).
- **Row 2 (`a415e9ad2`, merge `0d6c4f9ee`):** `hasWorkspaceDataToProtect` ignores `Tidy app data` when no keeper task exists; `src/storage/storageProtection.ts:326,340` and the restore safety paths still gate on that function.
- **Words (`44ff4e3eb` merge `8d8b080cc`, `26b01a37b` merge `527aac697`):** 2A refusal at `src/components/hub/backupSentences.ts:131`; input `accept=".zip,application/zip"` and hint at `src/components/UnifiedBackupVaultPanel.tsx:411,430`. Strict pins: `importRestorePlainSentences.test.tsx:259-261`, `backupCopyRestore.test.ts:73-75`, `backupStatus.test.ts:465-476`.
- **Not verified here:** build stamp, device, browser walk, and test/gate runs were not repeated in this docs-only cleanup; the order's earlier chat page was never committed. The order was closed on `AskKim/staging` as directed, with the verdict left NOT MET.
