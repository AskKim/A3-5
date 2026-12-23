SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — recovery door warning before restore (RECOVERY-WARNING-ORDER-1) (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `RECOVERY-WARNING-ORDER-1` (claim on `AskKim/staging`, row `RECOVERY-WARNING-ORDER-1`).
**Base:** `AskKim/A3-5` `origin/main` `3edc682cb`.
**Build:** keeper build `npm run build`; `dist/build.json` entry `assets/index-BRpOSQ3L.js`, `builtAt` `2026-12-22T23:06:56.969Z`, `commit` `3edc682c`, app version `0.1.0-alpha.4`. The walk ran on commit `3edc682c` before merge `24a40fbe6`.

## PART 1 — FOR HUMANS

On the wiped-storage recovery door, a keeper who picks an older backup (one written before the app
saved its integrity check) now sees the unsealed warning inside the recovery dialog, above the
restore button, before that button can restore anything. Pressing the button then restores the file
as before. A sealed backup still restores at once with no warning. The merge door is unchanged.

**The one sentence, unchanged:** `This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Look at the preview before you restore it.`

**Sentence mismatch reported, not edited:** the last clause says "Look at the preview before you
restore it." The recovery door has no preview; the warning now shows in the dialog before the
restore button. The sentence is left exactly as written; its wording is Bea's call.

**Walk at 390 × 844 and 1280 × 900 (wiped-storage recovery door, `Could Not Find Your Herd` state):**

| File | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| `older.json` (no integrity fields) | Warning shows inside the dialog above the restore button; the animal is not restored yet; pressing the button restores 1 animal and the Herd screen shows `Copper Creek Ruby Rose` | Same: warning above the button before the press, then restore works and the Herd screen shows `Copper Creek Ruby Rose` |
| `sealed.json` | Restores at once with no warning; Herd screen shows `Copper Creek Ruby Rose` | Same |

0 app console errors on both widths.

**Screenshots:** `docs/agent/state/recovery-warning-2026-12-22/` (6 PNGs):
`recovery-390-older-warning.webp`, `recovery-390-older-restored.webp`,
`recovery-390-sealed-restored.webp`, `recovery-1280-older-warning.webp`,
`recovery-1280-older-restored.webp`, `recovery-1280-sealed-restored.webp`.

## PART 2 — FOR AI / DEVELOPERS

- **File and line of the warning:** `src/components/WipedStorageRecoveryModal.tsx:524` renders
  `{pendingUpload.warning}` as plain text (`<p role="status" aria-live="polite">`) inside the dialog,
  directly above the `Restore from backup file (.JSON, .ZIP or .SQLITE)` button at line 543.
- **Detection before restore:** `olderBackupWarning` at `src/components/WipedStorageRecoveryModal.tsx:84`
  reads the picked `.json` text or the `.zip` `pedigree-backup.json` entry through
  `parseWorkspaceBackupHeader` and `checkedBackupPayload`, and returns `BACKUP_UNSEALED_WARNING` only
  for `unsealed`. A sealed, damaged or unreadable file returns null and follows the existing restore
  path unchanged.
- **Staging and restore:** on `unsealed`, the picked file is held in `pendingUpload` and the restore
  is not called until the keeper presses the restore button (`handleRestorePendingUpload`, line 292).
  The restore is not blocked; the keeper can go ahead or pick another action. No new panel, screen,
  setting, button label or copy was added.
- **Tests added in `src/components/__tests__/tierARecoveryAndEditor.render.test.tsx` (two only):**
  `shows the older-backup warning in the dialog before the restore button is pressed` and
  `shows no warning for a sealed backup file`. The existing `imports a chosen JSON backup file` test
  now presses the restore button after the warning appears, because its fixture is an older backup.
- **Not changed:** the warning and refusal sentences, the merge door, `backupIntegrity.ts`, the reader
  and writers, gates, ceilings, boot locks, `AGENTS.md`.

### Checks

- `npx tsc --noEmit` PASS.
- Focused tests PASS: `tierARecoveryAndEditor.render.test.tsx`, `importRestorePlainSentences.test.tsx`,
  `componentsModalBacklogResiduals.test.tsx` (77/77).
- `npm run verify:gates` PASS, `npm run build` PASS, `npm run verify:landing-tree` PASS,
  `npm run verify:bundle-budget` PASS.
- Browser walk: recovery door at 390 × 844 and 1280 × 900 with older and sealed files; 0 console errors.
