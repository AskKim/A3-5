SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# RESTORE-REPLACE-NONANIMAL-LOSS-UNNAMED-1 — replace warning names dropped animals only

## PART 1 — FOR HUMANS

The Restore / Replace warning named dropped animals but did not name dropped breedings, tasks, photos and shows. The follow-up fix adds those counts and names.

## PART 2 — FOR AI / DEVELOPERS

**Date:** 2026-12-26
**Repo:** `AskKim/A3-5`, base `origin/main` `ddd0ac37a`
**Build walked:** dev preview build (`DEV_PAGES_REPO=AskKim/A3-5`, `GITHUB_REPOSITORY=AskKim/A3-5`), entry `assets/index-BCKWZUZn.js`, `builtAt` `2026-12-26T18:29:17.014Z`, `commit` `ddd0ac37`, `dev: false`.
**Screen:** Import / Export → 02 · Imports, at 390 × 844.

## What happens

The Restore door tells the keeper clearly that it replaces, not merges:
`Restore / Replace (.JSON / .ZIP)` with the note `Restore replaces all records on this device with the backup, and saves a Backup Copy first when there is something to save.` Before the action the `Backup check` region says `My Workspace · Replace all data in this app` and the button says `Confirm & Replace App Data`. The `.SQLITE` door uses the same `Replace all data in this app` check.

The gap is in `What replacing will change`. It compares only animals:

- Current workspace `294 animals (12 active, 282 archived), 1 photo, 3 breedings, 7 tasks, 2 shows`.
- Incoming `.ZIP` from a different workspace: `2 animals, 1 photo, 0 breedings, 0 tasks, No shows`.
- The warning names the dropped animals (`294 existing local animals are not in this backup...`) but does not name the `3 breedings`, `7 tasks`, `2 shows` or the replaced photo that the restore also removes. After the restore the top counts read `2 animals · 0 breedings`, `0 tasks`, `1 photo`; the success line says `Restored 2 animals (2 active, 0 archived) & 1 photo from ZIP backup.` The show, breeding, task and old-photo loss has no explicit pre-action sentence.

The incoming counts tile does show `Breedings / Tasks 0 / 0` and `Shows No shows`, and the action says replace all data. This page keeps the gap because the change panel names dropped animals and promises `What replacing will change` but leaves the other dropped record kinds unnamed.

**Next job:** extend the replace warning in `src/domain/archiveInspector.ts` and `src/components/hub/HubImportsPanel.tsx` to count the local shows, breedings, tasks and photos not in the incoming backup, and name them beside the dropped-animal sentence.

## Follow-up — fixed (2026-12-26)

The replace check now counts the local breedings, tasks, photos and shows that are not in the incoming file, and names the types with a count above zero in one sentence in plain words, for example `3 breedings, 7 tasks, 1 photo and 2 shows are not in this backup.` A type with no missing local records is left out. The existing animal line and its grammar stay as they are, the Backup Copy line stays next, and both the `.ZIP` Restore / Replace door and the `.SQLITE` Replace Workspace door use the same check. Tests updated in `src/components/__tests__/importExportHubBackupRestore.render.test.tsx`; no other test file changed.

## Note on the show step

`shows` is switched off in the dev preview build (`/shows/` says it is not switched on in this build), so a new show could not be added through the normal screen. The baseline sample Rabbit workspace already held 2 shows; the restore from the different workspace dropped them, which exposed this gap.
