SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Every error message a keeper can reach — walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Job 5 of `docs/agent/state/IDLE_WORK.md`: every error message a keeper can reach, named with its
screen and its exact words, and marked for whether it is a plain sentence with a way out.

**Tier A, look-and-record.** No app code, gate, ceiling, budget or count moved. The only files in
this branch are this page, its screenshots and the index/wire rows.

**How I walked.** I built the production app (`npm run build`, keeper build, base `/`) and served
it at `http://127.0.0.1:3417/`. I drove it in headless Chromium (Playwright) at **390 × 844** and
**1280 × 900**, each width in its own fresh profile with a fresh empty Rabbit workspace, seeded
through Getting Started (`Error Walk 390`, `Error Walk 1280`). I caused each failure in the real
screen and read the sentence off the page. Working rows are below, one section per screen group.

**Screenshots.** `docs/agent/state/error-messages-2026-12-15/<width>-NN-<name>.png`, one pair per
reached message.

### Row 1 — Herd and the animal record (390 × 844 and 1280 × 900)

Full table and the rest of the rows follow in PART 2. What the browser showed:

1. **Add Rabbit, Save with a blank name.** Keeper sees, beside the Name field:
   `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.`
   With an ear tattoo filled and the name still blank:
   `Enter a name for this animal before saving.`
   Plain sentence, field named, way out is to type a name. **PASS.**
   Shots: `390-01-editor-empty-name.png`, `1280-01-editor-empty-name.png`,
   `390-02-editor-empty-name-tattoo-filled.png`, `1280-02-editor-empty-name-tattoo-filled.png`.
2. **Add Rabbit, a birth date in the future.** Keeper sees, under Birth Date:
   `Birth date cannot be in the future.` Plain sentence, way out is a real date. **PASS.**
   Shots: `390-03-editor-future-birth-date.png`, `1280-03-editor-future-birth-date.png`.
3. **Add Rabbit, an ear tattoo another rabbit of the same species already uses.** A dialog blocks
   the save: `Ear number already used` / `Ear Tattoo / ID "C-101" in Rabbit` /
   `May repeat when the sex differs; two of one sex may not share it.` / `Clover · Female`, with
   `Edit ear number`, `Add anyway`, `Open Rabbit settings`, `Cancel`. Plain sentence; way out is
   shown. **PASS (a warning with a choice, not a wall).**
   Shots: `390-04-editor-duplicate-tattoo.png`, `1280-04-editor-duplicate-tattoo.png`.
4. **Edit Rabbit, a Grand Champion number with no show recorded.** Keeper sees, under the Grand
   Champion field: `Record a show with a judge before adding a Grand Champion number.` The sentence
   is plain, but in the keeper build the `shows` module is hidden, so there is no screen to record
   a show with a judge. **FAIL — no way out in the keeper build.**
   Shots: `390-05-editor-gc-needs-show.png`, `1280-05-editor-gc-needs-show.png`.
5. **Add Rabbit, a file that is not a readable image picked as a photo.** Keeper sees, beside the
   photo control: `Unsupported or unreadable image format (not-a-photo.png). Try JPG, PNG, or
   WebP.` Plain sentence with a way out. **PASS.**
   Shots: `390-06-editor-photo-decode-failure.png`, `1280-06-editor-photo-decode-failure.png`.
6. **Herd, a search with no match.** Keeper sees: `No rabbit records match this filter.` with the
   button `Clear Search “zzzz”`. Plain sentence with a way out. **PASS.**
   Shots: `390-07-herd-search-no-match.png`, `1280-07-herd-search-no-match.png`.
7. **Animal record, Log Weight / Care with a weight that cannot be read.** Keeper sees under the
   weight box: `Type pounds (0.42) or ounces (7 oz). Nothing saved.` Plain sentence with a way out.
   **PASS.**
   Shots: `390-08-care-weight-invalid.png`, `1280-08-care-weight-invalid.png`.

### Row 2 — Import / Export hub (390 × 844 and 1280 × 900)

All files were real uploads to the real hidden file inputs in Section 02 · Imports, on a fresh
empty Rabbit workspace and on a workspace with one rabbit (Clover, `C-101`) and one photo.

8. **Restore / Replace or Merge, a file that is not a backup (`notes.json`).** Keeper sees:
   `"notes.json" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup.`
   `Nothing in your workspace was changed.` Plain sentence with a way out. **PASS.**
   Shots: `390-09-hub-not-a-backup.png`, `1280-09-hub-not-a-backup.png`.
9. **Restore / Replace, an old V1 backup (`older-v1-backup.json`).** Keeper sees:
   `"older-v1-backup.json" was written by an older version of the app (schema v1), and this build`
   `cannot open it because there is no upgrade path. Nothing in your workspace was changed. Pick`
   `another backup.` Plain sentence naming the reason and the next step. **PASS.** This is the first
   time this sentence has been seen on a screen (the open loose end on job 24).
   Shots: `390-10-hub-older-v1-backup.png`, `1280-10-hub-older-v1-backup.png`.
10. **Restore / Replace, an old V2 backup (`older-v2-backup.json`).** Same sentence with
    `(schema v2)`. **PASS.**
    Shots: `390-11-hub-older-v2-backup.png`, `1280-11-hub-older-v2-backup.png`.
11. **Restore / Replace, a backup from a newer build (`newer-v999-backup.json`).** Keeper sees:
    `"newer-v999-backup.json" was written by a newer version of the app (schema v999; this build`
    `reads up to v6). Update the app, then open the file again. Nothing in your workspace was`
    `changed.` Plain sentence with a way out. **PASS.**
    Shots: `390-12-hub-newer-v999-backup.png`, `1280-12-hub-newer-v999-backup.png`.
12. **Restore / Replace, a cut-short backup (`half-backup.json`).** Keeper sees:
    `"half-backup.json" could not be read as a backup. Nothing in your workspace was changed. Try`
    `that file again, or pick another backup.` Has a way out (`pick another backup`), but `Try that`
    `file again` is weak advice for a file that stops partway. **PASS (weak next step).**
    Shots: `390-13-hub-half-backup.png`, `1280-13-hub-half-backup.png`.
13. **Restore / Replace, a damaged `.ZIP` (`damaged.zip`).** Keeper sees:
    `"damaged.zip" could not be opened as a backup archive. Check that it is a complete .ZIP`
    `backup, or pick another backup. Nothing in your workspace was changed.` Plain sentence with a
    way out. **PASS.**
    Shots: `390-14-hub-damaged-zip.png`, `1280-14-hub-damaged-zip.png`.
14. **Load .SQLITE File, a file that is not SQLite (`fake.sqlite`).** Keeper sees the same
    `is not a backup file from this app` sentence as item 8. **PASS.**
    Shots: `390-15-hub-fake-sqlite.png`, `1280-15-hub-fake-sqlite.png`.
15. **Restore, an encrypted backup with the wrong passphrase.** Keeper sees, in the passphrase
    prompt: `Incorrect passphrase or damaged encrypted archive. Try again.` Plain sentence with a
    way out (try again). **PASS.**
    Shots: `390-16-hub-wrong-passphrase.png`, `1280-16-hub-wrong-passphrase.png`.
16. **Restore, a complete archive whose photo file is missing.** I took the app's own
    `Complete Archive (.ZIP)` of Clover with one photo and removed the one photo file from the ZIP,
    leaving `photos/manifest.json` naming it. Restore then reported:
    `Restored 1 animal & 0 photos from ZIP backup.` No sentence names the missing photo file, and
    the keeper is told the restore worked. **FAIL — no message; the missing photo is dropped in
    silence.** The one sentence for this case in source (`N photo file(s) named in … were left out`
    `because they are missing or are not readable images … every other record was restored.`) is
    wired only to the cold-store merge path, not to this archive restore.
    Shots: `390-17-restore-missing-photo.png`, `1280-17-restore-missing-photo.png`.
17. **Restore / Replace, a photos-only `.ZIP` (the photo-and-manifest part of the app's own
    archive).** The app opens the Pre-Restore Inspector; after `Confirm & Replace Workspace Data`
    the keeper sees: `"photos-only-390.zip" could not be restored. Nothing in your workspace was`
    `changed. Try that file again, or pick another backup.` The source has a better sentence for
    this exact case (`This ZIP contains only animal photos (photos/manifest.json without herd`
    `tables). Use "Merge (.JSON / .ZIP)" to restore photos without wiping your records.`), but the
    confirm handler catches every error and prints the generic one. The keeper is told to try the
    same file again, which cannot work; the real way out (the Merge door) is not named. **FAIL —`
    wrong way out and the helpful sentence never reaches the screen.**
    Shots: `390-18-hub-photos-only-at-restore.png`, `1280-18-hub-photos-only-at-restore.png`.

## PART 2 — FOR AI / DEVELOPERS

Rows are added in order; each commit names its row.
