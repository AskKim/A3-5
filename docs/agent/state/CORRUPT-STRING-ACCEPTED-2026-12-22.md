SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — corrupt string accepted fixed (CORRUPT-STRING-ACCEPTED-1) (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `CORRUPT-STRING-ACCEPTED-1` (`AskKim/staging` `plans/workorder-corrupt-string-accepted.yaml`). Claim file requested on the wire; this chat cannot push `AskKim/staging`.
**Base:** `AskKim/A3-5` `origin/main` `555e6e2b5`; landed on `origin/main` as merge `50b5cc561` (`89283a01d`), queue pushed `2026-12-22T22:37:49Z`, landed `2026-12-22T22:39:35Z`, wait 106 s.
**Build:** keeper build `npm run build`; `dist/build.json` entry `assets/index-Bj9tF0Fv.js`, `builtAt` `2026-12-22T22:12:49.629Z`, `commit` `555e6e2b`, app version `0.1.0-alpha.4`. The walk ran on commit `555e6e2b` before merge `50b5cc561`.

## PART 1 — FOR HUMANS

A JSON backup now carries its own byte length and SHA-256 check before it is written. A file whose
check does not match its contents is refused before anything is restored. A backup written before
this change still imports, with one plain warning before the preview.

**The defect in one line:** one byte cut inside a JSON string value passed both doors, so an animal
name came back changed with no warning.

**Before and after of the cut string:**

| | Value |
| --- | --- |
| Before the fix | `Copper Creek Ruby Rose` was written to the file; the cut one-byte copy `Copper Creek Ruby Ros` passed both doors and restored as `Copper Creek Ruby Ros` with no warning |
| After the fix | The same cut copy is refused on both doors; the workspace keeps `Copper Creek Ruby Rose` and the counts, record hashes and names do not change |

**The two keeper sentences, exactly as they land:**

- Mismatch refusal: `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records was changed. Try another backup.`
- Unsealed warning: `This backup was made before the app could check that a backup is complete, so it cannot tell whether this file was cut short. Look at the preview before you restore it.`

**Walk at 390 × 844 and 1280 × 900:**

| Door | Sealed `sealed.json` | Cut `cut.json` | Older `older.json` |
| --- | --- | --- | --- |
| Merge (`Merge (.JSON / .ZIP)`) | Preview opens with no warning; merge confirms `+0 added, 0 updated, 1 kept the copy already here`; `Copper Creek Ruby Rose` is present | Refused with the mismatch sentence; no preview and no confirm button | Preview opens and shows the unsealed warning above the confirm button |
| Wiped-storage recovery (`Restore from backup file`) | Restores `1 animal`; `Copper Creek Ruby Rose` is on the Herd screen | Refused with the mismatch sentence; dialog stays open and no workspace is written | Restores `1 animal`; the unsealed warning appears in the Import Conflict Alert card after the dialog closes |

The recovery door has no preview; its warning reaches the keeper on the alert card after the restore.
On the merge door the warning reaches the keeper in the Backup check preview before the confirm button.

**Before/after refusal proof on the merge door (390 × 844 loaded sample herd, 293 animals):**

- Counts stayed `293 animals · 3 breedings`, `1 species · 8 tasks`, `1 photo · 313 B`.
- First animal name stayed `Cinnamon Hollow Ember`; the exported animal list was identical.
- The two exports differed only in export metadata (`exportedAtIsoUtc`, `exportedAtLocal`, backup
  seal of the new export, and `settings.lastBackupMeta` / `settings.updatedAt` written by taking the
  export itself). No record collection changed.

**Screenshots:** `docs/agent/state/corrupt-string-2026-12-22/` (10 PNGs): merge and recovery cut
refusals and older-file warnings at both widths, plus recovery sealed restores at both widths.

## PART 2 — FOR AI / DEVELOPERS

- **New module:** `src/domain/backupIntegrity.ts` exports `sealBackupPayload`, `checkedBackupPayload`
  and the two exact keeper sentence constants; fields are `_backupByteLength` and `_backupSha256`.
- **Writers:** `src/domain/syncAndExports.ts` `exportWorkspaceBackupJson` and
  `generateWorkspaceBackupJsonChunks` seal before serializing; the ZIP path inherits the fields.
- **Reader:** `src/domain/syncAndExports.ts` `parseWorkspaceBackupJsonWithStamp` checks the payload
  after `parseWorkspaceBackupHeader`. `mismatch` throws the exact refusal sentence before any
  snapshot is returned or installed; `unsealed` pushes the exact warning onto `readWarnings`.
- **Refusal path:** `src/components/hub/backupSentences.ts` `describeUnreadableBackup` and
  `describeFailedRestore` pass the exact mismatch sentence through on both doors. The return type of
  `parseWorkspaceBackupJsonWithStamp` did not change.
- **Preview warning:** `src/domain/archiveInspector.ts` carries `readWarnings` as `fileWarnings` in
  `PreRestoreArchiveInspection`; `src/components/hub/HubImportsPanel.tsx` renders it inside the existing
  Backup check preview. No dialog, panel, setting or new screen was added.
- **Tests added in `src/domain/__tests__/backupArchiveGuards.test.ts` (three only):**
  `imports a sealed backup unchanged`, `refuses a sealed backup with one byte cut inside a string value`,
  `imports an older backup without the two fields and carries the unsealed warning`.
- **Existing tests updated:** the chunk-parity test normalizes the clock-dependent backup hash; mock
  herd fixtures were regenerated with the seal and `scripts/generate-mock-herds.ts` re-seals after
  pinning export timestamps; old-fixture tests now expect the unsealed warning.
- **Not changed:** no gate, ceiling, chunk budget, SQLite backup, rolling vault, backup vault, boot
  lock or `AskKim/Pedigree` change.

### Checks

- `npx tsc --noEmit` PASS.
- Focused backup tests PASS: `backupArchiveGuards`, `syncAndExports`, `mockHerdsFixtures`,
  `legacyV4FixtureRestore`, `messyImportFixtures`, backup archive/inspector tests, and the hub backup
  render tests.
- `npm run verify:gates` PASS, `npm run build` PASS, `npm run verify:landing-tree` PASS,
  `npm run verify:bundle-budget` PASS (recorded on the landed branch).
- Browser walk: 2 doors × 2 widths × 3 files (sealed, cut, older) checked; 0 app console errors.

**Before/after of the cut string, confirming the fix:** before this change `cut.json` restored as
`Copper Creek Ruby Ros`; after this change the same file is refused and the workspace keeps
`Copper Creek Ruby Rose`.
