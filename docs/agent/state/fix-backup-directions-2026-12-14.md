SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: the backup path a keeper is sent down, and the reasons a refused file gives

**Last-Edited Timestamp:** 2026-12-14

**Chat:** Freebuff, chat folder `4aad5cdf035e614ac9138bd7` (the chat's own branch was
`freebuff/4aad5cdf035e614ac9138bd7`).
**Branch:** `fix/backup-directions-refusals`, cut from `origin/main` at `e973d7946`. Pushed, not landed.

## PART 1 — FOR HUMANS

**Done.** Two things a keeper meets on the backup path now say the truth.

1. The backup banner sent a keeper to **Settings** for a `.ZIP` button that lives on the
   **Import / Export Hub**. It now names the hub and the button a keeper presses there.
2. A refused import or restore file said only `could not be read as a backup`. A keeper could not tell a
   wrong file type from a file made by a newer version from a damaged file. Each refusal now names its
   own cause and the next step, and the newer-version case no longer tells a keeper to try the same file
   again.

**In flight.** Nothing. The strings, the sentences and the tests are written; the gates are below.

**Waiting on whom.** No one to land this branch: the owner asked for a branch and a push, and no landing.
The branch waits for Kim (or a later chat) to land it.

### 1. Every string that names a place for backup, save or restore

| Where | File and line | What it says | Right? |
| --- | --- | --- | --- |
| Backup banner, Settings backup card, hub `01 · System Backup` | `src/domain/backupStatus.ts:392` | `Download a complete .ZIP backup (Settings → Backup, Sync, Install & Shortcuts) to safeguard your records, SQLite database, and images.` | **WRONG.** Settings has no `.ZIP` button. The button is `Complete Archive (.ZIP)` on the Import / Export Hub. **Fixed.** |
| Backup banner, after a local-snapshot restore | `src/domain/backupStatus.ts:456` | `No external backup has been exported yet. Download a complete .ZIP backup (Settings → Backup, Sync, Install & Shortcuts) …` | **WRONG**, the same defect in a sentence another landing added while this branch waited. **Fixed** to the same hub words on the merge. |
| Encrypted backup README | `src/domain/encryptedExport.ts:74-75` | `Open Settings -> Backup, Sync, Install & Shortcuts -> Open Backup & Export Hub -> Restore / Replace (.JSON / .ZIP) or Merge (.JSON / .ZIP), then enter your passphrase.` | Right. The section and both hub buttons exist. |
| Complete archive README | `src/domain/backupArchive.ts:553, 978` | `Open Settings -> Backup, Sync, Install & Shortcuts -> Open Backup & Export Hub -> Restore / Replace (.JSON / .ZIP).` | Right. |
| Photos archive README | `src/domain/backupArchive.ts:388, 819` | `Use "Merge (.JSON / .ZIP)" in Settings -> Backup, Sync, Install & Shortcuts -> Open Backup & Export Hub` | Right. |
| Encrypted backup README (wiring) | `src/app/pedigreeAppWiring.ts:477` | `Restore via The Free Pedigree Project -> Settings -> Backup, Sync, Install & Shortcuts -> Open Backup & Export Hub -> Restore / Replace (.JSON / .ZIP), then enter your passphrase.` | Right. |
| Startup recovery notice | `src/hooks/workspaceStore/useStartupHydration.ts:470` | `Open Settings -> Developer -> Diagnostics & Support to inspect logs.` | Right. `Developer` is a Settings Quick Launcher. |
| Hub backup panel | `src/components/hub/HubBackupPanel.tsx:429` | `Pre-upgrade backup verification failed — inspect Diagnostics in Settings.` | Vague, not false: Diagnostics sits behind Settings → Developer. Left alone. |
| Delete confirmation | `src/hooks/workspaceStore/useAnimalsCrud.ts:428`, `src/components/AnimalEditorModal.tsx:144`, `src/components/animalEditor/DeleteAnimalDialog.tsx:66` | `Backups: Hub → Backups.` | **WRONG.** The hub shows `01 · System Backup`, not `Backups`. **Fixed** to `Hub → System Backup` on Kim's word of 2026-12-14: a direction must name the screen a keeper will actually see. |
| Admin Lost & Found row | `src/domain/lostAndFound.ts:149` | `The backup and restore cards in Settings, where a full disk sends the keeper.` | Admin-only screen, not a keeper screen. Left alone. |

**The one wrong string, before and after:**

- Before: `Download a complete .ZIP backup (Settings → Backup, Sync, Install & Shortcuts) to safeguard your records, SQLite database, and images.`
- After: `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.`

The sentence is written once and drawn on three screens: the banner (`src/App.tsx:1169`), the Settings
backup card (`src/components/settings-sync/SettingsOverviewPanel.tsx:372`) and the hub itself
(`src/components/hub/HubBackupPanel.tsx:195`). On the hub it now names the screen the keeper is already
on, beside the button it names — redundant, and true.

### 2. The refusal path, and the reason each refusal now gives

The path is one function, `describeUnreadableBackup` in `src/components/hub/backupSentences.ts`, used by
both doors: the hub's `Merge` / `Restore / Replace` / `Load .SQLITE` inputs
(`src/components/hub/useHubBackupActions.ts:526, 676`) and the wiped-storage recovery dialog's upload
(`src/components/WipedStorageRecoveryModal.tsx:198`). Before this change it knew two causes — a file
written by an older version, and half a file — and sent everything else to one sentence that named no
cause and told the keeper to try the same file again.

| Cause, proved by the message the reader throws | Sentence a keeper now reads |
| --- | --- |
| Written by a newer version (`assertSchemaNotFromFuture`, `src/domain/models/helpers.ts:978`) | `"newer.json" was written by a newer version of the app (schema v99; this build reads up to v6). Update the app, then open the file again. Nothing in your workspace was changed.` |
| Not a backup from this app (`workspaceBackupParsing.ts:116, 130`; `backupArchive.ts:1172`; the SQLite header checks) | `"notes.json" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your workspace was changed.` |
| An archive that could not be opened (`safeUnzipArchive`; a corrupted `photos/manifest.json`; a cut-short SQLite file) | `"broken.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your workspace was changed.` |
| A vault envelope opened at the wrong door (`workspaceBackupParsing.ts:116`) | `"vault.zip" is a vault backup. Restore it from the backup vault, not from this file picker. Nothing in your workspace was changed.` |
| Anything else — the code cannot tell the cause apart | `"mystery.json" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.` (unchanged) |

Every sentence keeps the promise the module already made: `Nothing in your workspace was changed.` No
parser message, stack or code reaches a keeper. What the app accepts and refuses did not change — only
what it says.

### 3. Seen in the browser at 390 px

Served `dist/` on port 3008, opened the chat's preview hostname in the Cloud browser, set the viewport to
390 × 844, onboarded `Willow Warrening` with Rabbit and one animal (`Flint`, `NZR-501`).

- **The banner** (`docs/screenshots/fix-backup-directions-2026-12-14/01-banner-390.png`): heading
  `No external backup exported yet`, then `Download a complete .ZIP backup (Import / Export Hub →
  Complete Archive (.ZIP)) to safeguard your records, database, and images.` over three lines inside its
  card, with `Save to Vault`, `Open Backups` and `Snooze 24h` under it. Nothing clipped.
- **The hub** (`01 · System Backup`) prints the same sentence directly above the `Complete Archive (.ZIP)`
  button it names.
- **A wrong file** (`02-refusal-wrong-file-390.png`): chose `notes.json` (`{"hello":"world"}`) at
  `Restore / Replace (.JSON / .ZIP)`. The alert reads `"notes.json" is not a backup file from this app.
  Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your workspace was changed.`
- **A newer-version file** (`03-refusal-newer-version-390.png`): chose `newer.json`
  (`{"_schemaVersion":99,…}`). The alert reads `"newer.json" was written by a newer version of the app
  (schema v99; this build reads up to v6). Update the app, then open the file again. Nothing in your
  workspace was changed.`

Both alerts wrap inside their card at 390 px with no clipping and no horizontal scroll.

**Files touched.**

| File | What changed |
| --- | --- |
| `src/domain/backupStatus.ts` | The never-backed-up sentence: Settings → the Import / Export Hub and `Complete Archive (.ZIP)`. |
| `src/components/hub/backupSentences.ts` | Four new reasons in `describeUnreadableBackup`: newer version, not a backup, archive that will not open, vault envelope. |
| `src/domain/__tests__/backupStatus.test.ts` | New test: the sentence names the hub and the button, and never Settings. |
| `src/components/__tests__/importRestorePlainSentences.test.tsx` | Five new tests: one per reason, plus the honest general sentence. |
| `src/hooks/workspaceStore/useAnimalsCrud.ts`, `src/components/AnimalEditorModal.tsx`, `src/components/animalEditor/DeleteAnimalDialog.tsx` | The delete confirmation: `Hub → Backups` → `Hub → System Backup`. |
| `src/components/__tests__/animalEditorModal.render.test.tsx`, `src/hooks/__tests__/animalsCrudResiduals.test.ts`, `src/hooks/__tests__/animalsCrud.test.ts` | The four assertions that pinned the old delete sentence. |
| `docs/agent/team/LANDED.md` | One bullet at the end of the `### 2026-12-14` section. |
| `docs/README.md` | One row for this page. |

**The first queue attempt was quarantined.** `failed-1797298957463-f46e99d` with the status
`conflict in src/domain/__tests__/backupStatus.test.ts`: another landing reached `main` while this
branch waited and added four tests to that file, and the same landing added the second wrong sentence
above. Current `main` was merged in, both sides' tests were kept (this branch's one first, then the
four), the new sentence was fixed to the hub words, and the branch was queued once more. Nothing was
forced and `main` was never edited by hand.

**Next exact step.** Landed through the merge train on `fix/backup-directions-refusals`; the landed
merge sha and the gates on the landed tip are in the `docs/agent/team/LANDED.md` bullet for this
landing.

## PART 2 — FOR AI / DEVELOPERS

**The location check.** `src/domain/__tests__/backupStatus.test.ts` — `sends a keeper to the Import /
Export Hub for the .ZIP button, not to Settings` asserts the `never_backed_up` detail contains
`Import / Export Hub` and `Complete Archive (.ZIP)` and does not contain `Settings`. It failed on the old
sentence and passes on the new one. The button name is the one `HubBackupPanel.tsx:315` renders
(`Complete Archive (.ZIP)`; `Complete Archive + Binders (.ZIP)` when the binder module is on, so the base
name is the one that is always true).

**The refusal check.** `src/components/__tests__/importRestorePlainSentences.test.tsx` — the block
`every refused backup file names its own reason`. Each test catches the error the app really throws
(`assertSchemaNotFromFuture(99, 'backup file')`, `parseWorkspaceBackupHeader('{"hello":"world"}')`,
`safeUnzipArchive(new Uint8Array([1,2,3,4,5]))`, `parseWorkspaceBackupHeader` on a
`pedigree-vault-backup` envelope) and reads the sentence back, so a matcher that stops matching fails
here instead of silently returning the general sentence. All five failed before the change and pass
after it. The gate that runs this file is `npm run verify:import-plain-sentences`.

**Matching is by the reader's own message, never by a guess.** `describeNewerSchemaRefusal` matches
`written by a newer version of the app (schema vN; this build reads up to vM)`;
`describeWrongFileRefusal` matches `not a valid JSON object`, `root structure is invalid`,
`does not contain a backup from The Free Pedigree Project`, `does not have a valid SQLite 3 database
header` and `to be a valid SQLite database`; `describeDamagedArchiveRefusal` matches
`could not open zip archive`, `corrupted photos/manifest.json` and `is cut short`;
`describeVaultEnvelopeRefusal` matches `vault backup envelope`. A cause none of them matches keeps the
general sentence, which is the honest answer when the code cannot tell two causes apart.

**Entry chunk, before and after.** `npm run build` then `npm run verify:chunks`, keeper direction, base
`/`: the entry chunk was `index-8lhk2s94.js` at **380,909 B** before and `index-lzxWBRhy.js` at
**380,909 B** after — the same size, against the unchanged 372 KiB ceiling. The sentence lost
`SQLite ` and gained `Import / Export Hub → Complete Archive (.ZIP)` in place of
`Settings → Backup, Sync, Install & Shortcuts`, so the two cancel out. No budget, ceiling or gate file
was touched. The four new refusal sentences live in `src/components/hub/backupSentences.ts`, which is in
the hub's lazy chunk, not the entry chunk.

**Not changed.** What the app accepts or refuses; every success message; the wiped-storage dialog's own
extension refusal (`Please choose a .JSON, .ZIP, or .SQLITE backup file.`), which already names the
accepted types; `docs/agent/team/wire/` and `docs/agent/team/ask/`; every deploy file.
