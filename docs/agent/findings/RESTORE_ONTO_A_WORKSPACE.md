SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Restoring a backup onto a phone that already has a workspace

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

A keeper who already has a herd picks a backup file on the Import & Export screen. There are two
doors, **Merge** and **Restore / Replace**, and the app shows a preview before it writes anything.

Here is what the preview says, in the app's own words, for each case.

**Merge** — the file is added to what is already there:

- The preview says `Mode: Merge Into Current Workspace`.

- It says `Will add 2 new animal(s) & 1 new photo(s), while matching 10 existing animal(s) and 4 photo(s). A matched record is replaced only when the file copy is newer; otherwise the copy already here stays.`

- The button says **Confirm & Merge Into Workspace**, and **Cancel** sits beside it.

**Replace** — the file becomes the whole workspace:

- The preview says `Mode: Replace Current Workspace`.

- It names what would be lost: `Current workspace (18 animals) → Incoming (12 animals, net -6). 6 existing local animal(s) are not in this backup.`

- It promises the safety net: `A safety backup of your current workspace is saved first.` That promise is kept: the replace path writes a rolling safety snapshot before it replaces anything, whenever the workspace holds data.

- The button says **Confirm & Replace Workspace Data** and is drawn in the warning colour, so it does not look like the merge button.

**A file the app will not take** — nothing is written, and the preview never appears:

- The app shows one plain sentence: `"backup.json" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.`

- If the file really does stop partway, the sentence says so: `"backup.json" is only half a backup: it starts like one and stops partway.`

- Nothing is written until the confirm button is pressed. The tests prove that too.

**What the refusal says since 2026-12-15 (commit `25880e461`).** It names the cause the code can
prove: a file from a newer version, a file that is not a backup from this app, a damaged `.ZIP`
archive, an older version with no upgrade path, or a vault envelope opened at this door. A cause
the code cannot tell apart keeps `could not be read as a backup. Nothing in your workspace was
changed.`

## PART 2 — FOR AI / DEVELOPERS

The restore is a dry-run inspector plus a commit, and the keeper chooses the mode by which door they
use. Two buttons, two file inputs: `mergeFileRef` calls `handleBackupArchiveUpload(file, 'merge')`,
`replaceFileRef` calls it with `'replace'` (`src/components/hub/HubImportsPanel.tsx`).

### The preview

`inspectBackupArchiveOffThread` parses the file off the main thread and returns a
`PreRestoreArchiveInspection` (`src/domain/archiveInspector.ts`). It is pure: no write happens in it.
It counts what the file holds, runs the conflict and health checks, and — given the current snapshot —
computes both impacts:

- `replaceImpact`: `currentAnimalCount`, `currentPhotoCount`, `netAnimalDelta`,
  `currentAnimalsNotInIncoming`, from `computeCollectionSetImpact` over animal ids.

- `mergeImpact`: `newAnimalsToAdd`, `existingAnimalsMatched`, `newPhotosToAdd`,
  `existingPhotosMatched`, over animal and photo ids.

The panel (`src/components/hub/HubImportsPanel.tsx`) prints the mode line, the two impact blocks and
the confirm button whose label carries the mode. `handleConfirmPendingRestore`
(`src/components/hub/useHubBackupActions.ts`) is the only writer, and only after that button.

### The three answers, and where each is proved

| Answer the keeper gets | Where it comes from | Check |
| --- | --- | --- |
| "Merge Into Current Workspace", with new and matched counts | Mode from the merge door; `mergeImpact` | `previews a JSON backup and merges it on confirm` |
| "Replace Current Workspace", with the animals that are not in the backup, and the safety-backup promise | Mode from the replace door; `replaceImpact` | `names the local animals a replace would drop, and the safety backup, before it acts` |
| "could not be read as a backup / only half a backup. Nothing in your workspace was changed." (and, since `25880e461`, the named cause: newer, older, wrong file, damaged archive or vault) | `describeUnreadableBackup` in `src/components/hub/backupSentences.ts` | `refuses a backup it cannot read, in the app's own words, before anything is written`, `still calls a file that starts like a backup and stops partway half a backup`, and `every refused backup file names its own reason` |

The first and third rows had checks before this job. The replace row did not: every existing case used
a fixture where `currentAnimalsNotInIncoming` was 0, so the one sentence that warns a keeper what
they are about to lose was never rendered by a test.

### The promise behind "A safety backup ... is saved first"

`installImportedSnapshot` in `src/hooks/workspaceStore/backupImportController.ts` calls
`ports.saveSafetyRollingBackup(currentSnapshot, params.safetyNote)` before it replaces, and only when
`hasWorkspaceDataToProtect(currentSnapshot)` says there is something to protect. On a phone that
already has a workspace, that is true. The sentence is therefore true on the replace path and absent
on an empty workspace, where there is nothing to lose.

### The defect this job fixed

- **Finding:** a whole JSON backup refused for any reason was reported as "only half a backup: it
  starts like one and stops partway". The old test was a first-character check (`{`), so a complete
  file from a newer build — refused by `assertSchemaNotFromFuture` — was described as truncated. That
  is false, and it sends a keeper to download the same file again.

- **Failing check first:** the new refusal case drives the inspector's rejection with a newer-schema
  sentence and failed with `is only half a backup ...` before the fix.

- **Fix, smallest:** `describeUnreadableBackup` takes the caught error as an optional third argument,
  and the half-a-backup sentence now needs the file to start like a backup **and** the failure to be
  a `SyntaxError`. A caller that passes no error keeps the old behaviour, so the two existing sentence
  checks are untouched. The two hub catches and the wiped-recovery door pass the error they caught.

- **What it does not change:** the sentence is still the app's own, and no parser text reaches a
  keeper. The reason-naming gap that remained was closed by `25880e461`; see below.

### What this page does not prove

- The preview is asserted through the hub's own render tests with the inspection worker mocked at its
  port. Nobody has walked a real phone through a replace with a real file, and no screenshot is
  behind the "warning colour" sentence above.

- The safety backup is proved by reading `installImportedSnapshot`; no check asserts that the
  snapshot file itself exists on disk after a replace.

- A restore that fails halfway through the write is a different case, covered on
  `docs/agent/findings/DURABILITY_KILL_POINTS.md`.

### Gap closed, 2026-12-15

Commit `25880e461` (on `main`, ancestor of `23380296f`) added the app-owned reasons to
`describeUnreadableBackup` in `src/components/hub/backupSentences.ts:87-108`: newer version, older
version, wrong file, damaged archive and vault envelope.
`src/components/__tests__/importRestorePlainSentences.test.tsx` checks them under `every refused
backup file names its own reason`; the state page `docs/agent/state/fix-backup-directions-2026-12-14.md`
records the 390 px browser run for a wrong file and a newer-version file.
