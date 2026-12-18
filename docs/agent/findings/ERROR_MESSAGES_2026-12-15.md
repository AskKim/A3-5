SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Every error message a keeper can reach — walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Job 5 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): every error message a keeper can reach, named with its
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

**At a glance.** 95 keeper-reachable error messages are named on this page. 27 were reached in a
browser and kept as screenshots (19 plain with a way out, 8 FAIL). 68 more were read from source on
keeper-reachable screens and are listed with the reason they were not provoked (47 pass, 21 FAIL).
In total 29 messages are not a plain sentence with a way out. Several more sentences exist in source
but a keeper cannot reach them; they are named in PART 2 under "In source, not reachable in the
keeper build", outside the count.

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

### Row 3 — Saving, sharing and printing (390 × 844 and 1280 × 900)

Saves were made to fail the honest way described in `SAVE_FAILURE_VISIBILITY.md`: at run time in
the page, the IndexedDB write methods and OPFS writable methods were made to throw the error a
full disk throws (`QuotaExceededError`), then a generic SQLite I/O error, then `RangeError('Out of
memory')`; the keeper then tapped a real control on the animal record. Sharing was made to fail
by giving the browser a Share API that rejects with a permission error, as a real browser does.

18. **A save while the browser store refuses the write (`QuotaExceededError`).** The keeper sees the
    page banner: `This app's storage in this browser is full. Free some space, or export a backup`
    `first.` with `Open Recovery & Backups` and `Dismiss`, and beside the care form the short line
    `Not saved. Open the warning`. Plain sentence with a way out. **PASS.**
    Shots: `390-19-save-quota-full.png`, `1280-19-save-quota-full.png`.
19. **The same save with another storage error.** The keeper sees:
    `Could not save Weight Check entry: The database could not be written to /db (SQLITE_IOERR:`
    `disk I/O error at /data/user/0/app/files/pedigree.sqlite). Your last saved records are`
    `unchanged.` with `Open Recovery & Backups` and `Dismiss`, and `Not saved. Open the warning`.
    **FAIL — the raw error code and a device file path reach the keeper.** What to do next is one
    button away, but the sentence itself is not plain.
    Shots: `390-20-save-generic-error.png`, `1280-20-save-generic-error.png`.
20. **The same save while the device is low on memory.** The keeper sees:
    `Low device memory while trying to save Weight Check entry. Close other browser tabs or use`
    `Compact photos in Import & Settings.` **FAIL — names a control that does not exist by that
    name.** The real control is `Compact View · 960px` under Settings → Device Storage, Photos &
    Memory; there is no place called `Import & Settings`. Closing tabs still works.
    Shots: `390-21-save-low-memory.png`, `1280-21-save-low-memory.png`.
21. **Print preview, `Share Web Page` when the share sheet fails and the download fallback saves
    the file.** The keeper sees inside the preview dialog:
    `"pedigree-C-101-5gen.htm" was not shared, so it was saved instead.` Plain sentence; the file
    was saved. **PASS.**
    Shots: `390-22-share-failed-saved-instead.png`, `1280-22-share-failed-saved-instead.png`.
22. **Print preview, `Share Web Page` when the share sheet and the fallback download both fail.**
    The keeper sees: `Could Not Share .HTM File` and
    `"pedigree-C-101-5gen.htm" was not shared: Download blocked by browser policy. Try Save Web Page`
    `or Print.` Plus the bottom toast with `Open Diagnostics` and `Dismiss`. **FAIL — the raw error
    text reaches the keeper and the title uses the `.HTM` file-type label.**
    Shots: `390-23-share-web-page-error.png`, `1280-23-share-web-page-error.png`.
23. **Print preview, `Save Web Page` when the download fails.** The keeper sees:
    `Could Not Download .HTM File` and `Downloading "pedigree-C-101-5gen.htm" failed (Download`
    `blocked by browser policy). Free device storage or try Save PDF.` **FAIL — raw error detail and
    `.HTM` jargon.** The next step (`Save PDF`) is named.
    Shots: `390-24-save-web-page-error.png`, `1280-24-save-web-page-error.png`.
24. **Print preview, `Save PDF` when the file cannot be written out.** The keeper sees:
    `Could Not Export .PDF File` and `Exporting "pedigree-C-101-5gen.pdf" as PDF failed (Download`
    `blocked by browser policy). Try Print or Save Web Page.` **FAIL — raw error detail and `.PDF`
    jargon.** The next step is named.
    Shots: `390-25-save-pdf-error.png`, `1280-25-save-pdf-error.png`.

### Row 4 — Bench and Settings (390 × 844 and 1280 × 900)

25. **Bench, `Quick Add Animal`, `Add & Open in Bench` with the name/ID box empty.** Keeper sees
    in the dialog: `Enter a name or ID/tattoo.` Plain sentence, way out is to type one. **PASS.**
    Shots: `390-26-bench-quick-add-empty.png`, `1280-26-bench-quick-add-empty.png`.
26. **Settings → Farm & Breeder Identity → `Upload Logo` with `not-a-photo.png`.** Keeper sees
    beside the logo control: `Unsupported or unreadable image format (not-a-photo.png). Try JPG,
    PNG, or WebP.` Plain sentence with a way out. **PASS.**
    Shots: `390-27-settings-logo-invalid.png`, `1280-27-settings-logo-invalid.png`.

## PART 2 — FOR AI / DEVELOPERS

### Method and build stamp

- **Build:** local production keeper build (`npm run build`) on base `c58a74f3b`, app version
  `0.1.0-alpha.3`, base `/`, 128 precache entries. Served with `npx vite preview --host 127.0.0.1
  --port 3417 --bypass-lock`.
- **Browser:** headless Chromium (Chrome Headless Shell 159, Playwright), two fresh contexts per run
  at 390 × 844 and 1280 × 900, workspace seeded through Getting Started as an empty Rabbit workspace
  named `Error Walk 390` / `Error Walk 1280`.
- **Honest failures:** real files uploaded to the app's own file inputs (fixtures under `/tmp`,
  built from the app's own exports where an export existed); real form submits; storage refusal made
  by replacing IndexedDB `put`/`add` and OPFS `createWritable`/`createSyncAccessHandle` in the page
  with `QuotaExceededError`, a generic SQLite I/O `DOMException`, or `RangeError('Out of memory')`;
  share failure made by a rejecting `navigator.share` (a permission error); download failure made by
  `URL.createObjectURL` throwing `Download blocked by browser policy`.
- **Source sweep:** every remaining keeper route and `role="alert"`/error state was read in `src/`
  for exact strings. Hidden modules and admin-door-only screens were skipped using `MODULE_STATUS`
  in `src/app/moduleHiderIds.ts`, the same rule as `AskKim/buffy` `audits/EMPTY_STATES_2026-12-14.md`.
- **Scope of the count:** refusal and failure messages a keeper can read (including blocking warning
  dialogs and the one failure that shows no message at all). Pure confirmations (`Delete "X"? This
  cannot be undone.`, `Close without saving?`, `Delete Clover for good?`), empty states, success
  toasts and advisory notices (slow-boot note, `App Update Ready Offline`, `Low-Power Device &
  Storage Warning`) are not counted.
- **Not changed:** no code, gate, ceiling or count was touched. `docs/` only.

### Totals

| | Count |
| --- | --- |
| Messages a keeper can reach, named on this page | **95** |
| Reached in a browser with screenshots (01–27) | 27 |
| Read from source on keeper-reachable screens (S1–S68) | 68 |
| Plain sentence with a way out (PASS) | 66 |
| No plain way out (FAIL) | **29** (8 reached, 21 source-only) |
| In source but not reachable in the keeper build | listed below, not counted |

### Reached in a browser — verdict index (27)

| Shot | Screen | Message (exact words in PART 1) | Verdict |
| --- | --- | --- | --- |
| 01 | Add Rabbit → blank name | `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.` | PASS |
| 02 | Add Rabbit → blank name with tattoo | `Enter a name for this animal before saving.` | PASS |
| 03 | Add Rabbit → future birth date | `Birth date cannot be in the future.` | PASS |
| 04 | Add Rabbit → duplicate ear number | `Ear number already used` dialog | PASS (warning with a choice) |
| 05 | Edit Rabbit → GC number, no show | `Record a show with a judge before adding a Grand Champion number.` | **FAIL** (no way out in keeper build) |
| 06 | Add Rabbit → bad photo file | `Unsupported or unreadable image format (not-a-photo.png). Try JPG, PNG, or WebP.` | PASS |
| 07 | Herd → no-match search | `No rabbit records match this filter.` + `Clear Search "zzzz"` | PASS |
| 08 | Animal record → invalid care weight | `Type pounds (0.42) or ounces (7 oz). Nothing saved.` | PASS |
| 09 | Hub → Restore/Merge, not a backup | `"notes.json" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your workspace was changed.` | PASS |
| 10 | Hub → old v1 backup | `"older-v1-backup.json" was written by an older version of the app (schema v1), and this build cannot open it because there is no upgrade path. Nothing in your workspace was changed. Pick another backup.` | PASS |
| 11 | Hub → old v2 backup | Same with `(schema v2)` | PASS |
| 12 | Hub → newer v999 backup | `"newer-v999-backup.json" was written by a newer version of the app (schema v999; this build reads up to v6). Update the app, then open the file again. Nothing in your workspace was changed.` | PASS |
| 13 | Hub → half backup | `"half-backup.json" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.` | PASS (weak next step) |
| 14 | Hub → damaged ZIP | `"damaged.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your workspace was changed.` | PASS |
| 15 | Hub → fake `.sqlite` | Same `is not a backup file from this app` sentence as 09 | PASS |
| 16 | Hub → wrong passphrase | `Incorrect passphrase or damaged encrypted archive. Try again.` | PASS |
| 17 | Hub → ZIP restore with a missing photo | `Restored 1 animal & 0 photos from ZIP backup.` (no mention of the missing photo) | **FAIL** (silent loss) |
| 18 | Hub → photos-only ZIP at Restore | `"photos-only-390.zip" could not be restored. Nothing in your workspace was changed. Try that file again, or pick another backup.` | **FAIL** (wrong way out) |
| 19 | Any save → storage quota refused | `This app's storage in this browser is full. Free some space, or export a backup first.` + `Not saved. Open the warning` | PASS |
| 20 | Any save → generic storage error | `Could not save Weight Check entry: The database could not be written to /db (SQLITE_IOERR: disk I/O error at /data/user/0/app/files/pedigree.sqlite). Your last saved records are unchanged.` | **FAIL** (raw code and device path) |
| 21 | Any save → low memory | `Low device memory while trying to save Weight Check entry. Close other browser tabs or use Compact photos in Import & Settings.` | **FAIL** (names a control that does not exist) |
| 22 | Print preview → share failed, download saved | `"pedigree-C-101-5gen.htm" was not shared, so it was saved instead.` | PASS |
| 23 | Print preview → share and fallback fail | `Could Not Share .HTM File` / `"pedigree-C-101-5gen.htm" was not shared: Download blocked by browser policy. Try Save Web Page or Print.` | **FAIL** (raw detail, `.HTM` jargon) |
| 24 | Print preview → Save Web Page fails | `Could Not Download .HTM File` / `Downloading "pedigree-C-101-5gen.htm" failed (Download blocked by browser policy). Free device storage or try Save PDF.` | **FAIL** (raw detail, `.HTM` jargon) |
| 25 | Print preview → Save PDF fails | `Could Not Export .PDF File` / `Exporting "pedigree-C-101-5gen.pdf" as PDF failed (Download blocked by browser policy). Try Print or Save Web Page.` | **FAIL** (raw detail, `.PDF` jargon) |
| 26 | Bench → Quick Add with empty name | `Enter a name or ID/tattoo.` | PASS |
| 27 | Settings → invalid logo image | `Unsupported or unreadable image format (not-a-photo.png). Try JPG, PNG, or WebP.` | PASS |

### Read from source, not provoked (S1–S68)

Each row is a message a keeper can reach on a screen that ships in the keeper build. None of these
was provoked in a browser in this walk; every reason is given.

| # | Screen | Exact words | Verdict | Why no browser shot |
| --- | --- | --- | --- | --- |
| S1 | Any first screen → startup auto-recovery banner | `Local database hit a startup error and automatically recovered using ${recoverySource}. Open Settings -> Developer -> Diagnostics & Support to inspect logs.` | **FAIL** (raw recovery source name) | Needs a damaged local database at boot. |
| S2 | Any first screen → corruption recovery banner | `Primary SQLite database could not be read (${error}) and was recovered from ${source} (N animals). Please review recent edits and download a backup.` | **FAIL** (raw error text and source) | Needs an unreadable primary SQLite database. |
| S3 | First screen → newer-schema banner | `This device's database was written by a newer version of the app (SQLite schema vN; this build reads up to vN). Update the app before editing records — saving from this older build can discard fields the newer one added.` | PASS | Needs a database written by a newer build. |
| S4 | Storage warning strip → write refused | `The device is full, so the last save did not reach storage. Export a backup now.` | PASS | Real write refusal surfaced through the save banner instead (shots 19–21); the strip's demo hook is folded out of release builds. |
| S5 | Storage warning strip → store unreadable | `The saved database could not be read. A copy is kept here. Export a backup now.` | PASS | Needs an unreadable store at boot. |
| S6 | Storage warning strip → driver unavailable | `The database driver did not load, so this store holds none of your records. Export a backup now.` | PASS | Needs the SQLite driver to fail before boot. |
| S7 | Background error toast → storage full | `Device Storage Full` / `A background save could not fit in browser storage. Open Recovery & Backups to download a .JSON copy or free space.` | PASS | Needs an unhandled background promise rejection with a quota error. |
| S8 | Background error toast → low memory | `Low Memory During Background Action` / `Close other tabs or switch to Compact photos in Import & Settings, then retry your action.` | **FAIL** (same nonexistent control name as shot 21) | Needs an unhandled background rejection with an out-of-memory error. |
| S9 | Background error toast → any other error | `Background Task Did Not Finish` / `<raw message> — Open Diagnostics to inspect details.` | **FAIL** (raw message reaches the keeper) | Needs an unhandled background error. |
| S10 | Background error toast → sync outbox | `Sync queue write failed` / `This edit was saved on this device, but the sync outbox could not store it, so peers will not receive it from this save.` | PASS | Needs the sync outbox write to fail. |
| S11 | Update gate → updates paused | `App Updates Temporarily Paused` / `Remote release status currently pauses app-shell upgrades. Your local workspace database continues working normally.` | PASS | Needs the remote release manifest to pause updates. |
| S12 | Update gate → revoked or flagged release | `Blocked Revoked Release (vX)` or `Installed Version Flagged (vX)` / `This release has been flagged in status.json and cannot auto-swap. Export a verified JSON backup before installing a clean build.` | **FAIL** (names `status.json`) | Needs the remote status manifest to revoke a version. |
| S13 | Update gate → safe-harbor reset | `Safe-Harbor Archive & Re-Import Required` / `Your local database schema (vN) is behind the minimum direct upgrade floor (vN) for vX. Download a verified JSON/ZIP backup, clear cached app shells, and re-import.` | PASS | Needs a release whose minimum upgrade schema is above this build. |
| S14 | Update gate → verified backup required | `Verified Pre-Upgrade Backup Required (Schema +N)` / `Upgrading from schema vN to vN spans N schema versions. Create and SHA-256 verify a Pre-Upgrade Safety Backup before activating this update.` | PASS | Needs a release manifest spanning two or more schema versions. |
| S15 | Backup canary banner | `Backup Canary Integrity Warning` / raw reason, fallback `Background export canary verification could not read back probe.` | **FAIL** (diagnostic wording, no plain reason) | Needs the idle background canary read-back to fail. |
| S16 | Unpublished address (e.g. `/admin/`) | `This page is not here` / `Address /admin/.` / `Screens: Dashboard Herd Bench Breeding Growth Pedigree Memo Import Settings.` / `click here to open The Free Pedigree Project` | PASS | Seen in a browser probe at `/admin/`; no screenshot kept (static fallback page, not an app banner). |
| S17 | Deep link to a switched-off screen | `A link asked for ${title}, which is switched off on this device, so the app opened its usual first screen.` | PASS | A `?route=` request naming a hidden module was not exercised; `/admin/` resolved to S16 instead. |
| S18 | Deep link that needs a screen | `A link asked for ${title}, which cannot be opened from a link alone, so the app opened its usual first screen.` | PASS | Same as S17. |
| S19 | Species editor → blank name | `Please enter a species name (e.g. Horse, Quail, Mini Donkey).` | PASS | Species editor dialog not opened in this walk. |
| S20 | Species editor → duplicate name | `"${cleanName}" is already configured in your workspace. Choose a distinct name.` | PASS | Same as S19. |
| S21 | Species delete → species still has records | `Only empty species can be fully removed (Rabbit still has 2 records).` | PASS (plain reason; the fix is implied) | Needs deleting a non-empty configured species. |
| S22 | Animal editor → same-species tattoo warning | `Tattoo C-101 is already used by Clover. Save anyway?` | PASS | With the default Rabbit ear rules the ear-number dialog (shot 04) came first; needs a species whose ear rules do not flag the repeat. |
| S23 | Animal editor → sex change blocked by offspring | `Cannot change sex to Female: 1 offspring (X) link this animal as Sire (Buck). Unlink them first or keep Male.` | PASS | Needs a saved breeding with a linked offspring, not built in this pass. |
| S24 | Animal editor → concurrent change | `This animal changed in another tab.` / `Reload to see the newer version, then make your change again. Your typed entries are kept.` / `Changed here too: <fields>.` | PASS | Needs two tabs saving the same animal. |
| S25 | Animal editor → another tab saved first | `Another tab saved newer changes to Clover while this editor was open. Disjoint edits will merge automatically on save.` + `Load Latest From Other Tab` | PASS | Same as S24. |
| S26 | Photo gallery → non-image file picked | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF).` | PASS | Gallery picker not walked; the editor photo control was used with a bad PNG (shot 06). |
| S27 | Photo gallery → too many photos at once | `Selected N images. To protect mobile browser memory, please add up to 50 photos per batch.` | PASS | Needs more than 50 files in one pick. |
| S28 | Photo gallery → files failed to decode | `Could not decode N file(s): a, b, c. Try exporting HEIC/RAW images as JPG or PNG.` | PASS | Needs image files that pass the picker and fail decode inside the gallery. |
| S29 | Photo gallery → full-resolution load fails | `Could not load full photo: ${err.message}` or `Could not load full-resolution photo from local storage.` | **FAIL** (raw error detail shown when present) | Needs a full-resolution read to throw after a thumbnail opens. |
| S30 | Photo gallery → caption save fails | `err.message` when present, else `Could not save photo caption.` | **FAIL** (raw detail may reach the keeper) | Needs the caption write to fail. |
| S31 | Photo gallery → primary photo change fails | `err.message` when present, else `Could not update primary photo.` | **FAIL** (raw detail may reach the keeper) | Needs the primary-photo write to fail. |
| S32 | Photo gallery → photo delete fails | `err.message` when present, else `Could not delete photo.` | **FAIL** (raw detail may reach the keeper) | Needs the photo delete to fail. |
| S33 | File upload size check | `Could not read "x.png": invalid file size reported.` | **FAIL** (not plain) | Needs a File whose size value is not a valid number. |
| S34 | File upload size check → empty file | `File "x.json" is empty (0 bytes) and cannot be imported.` | PASS | Needs an empty file uploaded. |
| S35 | File upload size check → over the limit | `File "big.zip" is 45.0 MB, which exceeds the rational 25.0 MB limit for a backup .ZIP archive. Check that you selected the intended file.` | **FAIL** (`rational` is code jargon) | Needs a file over the size limit. |
| S36 | Hub → encrypted export, short passphrase | `Enter an encryption passphrase of at least 8 characters before exporting an encrypted backup.` | PASS | Not provoked this pass (source read; easy to reach with a short passphrase). |
| S37 | Hub → empty-snapshot export guard | `Blocked empty backup export: serialized snapshot contained 0 animals while N animal(s) are loaded in memory. Please wait for pending saves or reload the page.` / `Blocked empty backup export: records-only snapshot contained 0 animals while N animal(s) are loaded in memory.` / `Blocked empty archive export: snapshot contained 0 animals while N animal(s) are loaded in memory.` | **FAIL** (developer wording) | Internal guard against an inconsistent in-memory snapshot; cannot be reached from the screen without editing data mid-export. |
| S38 | Hub → backup export catch fallbacks | `Could not prepare full JSON backup.` / `Could not prepare records-only JSON backup.` / `Could not build Complete Archive (.ZIP).` / `Could not build Photos-Only (.ZIP) archive.` / `Could not export SQLite database.` / `Could not prepare records CSV.` (each shows `err.message` first when present) | **FAIL** (raw detail shown before the fallback) | Needs an export failure that throws a plain Error. |
| S39 | Hub → SQLite export in fallback mode | `Raw SQLite binary export is unavailable in fallback mode.` | **FAIL** (internal mode name; way out not named) | Needs boot without the WASM SQLite driver. |
| S40 | Hub → photos-only ZIP with no photos | `No animal photos stored yet to archive.` | PASS | No-photo workspace export button not pressed. |
| S41 | Backup vault → snapshot actions | `Could not save backup snapshot.` / `Could not restore backup snapshot.` / `Could not restore IndexedDB snapshot.` (each shows `err.message` first when present) | **FAIL** (raw detail shown before the fallback) | Needs a vault snapshot action to throw. |
| S42 | Spreadsheet importer → file unreadable | `Could not read "file.csv" from this device. Pick the file again, or copy it to this device first.` | PASS | Spreadsheet importer path not exercised in a browser this pass. |
| S43 | Spreadsheet importer → parse failure | `Could not read "file.csv" as a spreadsheet. Open it in a spreadsheet app to check it saves as CSV, then try again.` | PASS | Same as S42. |
| S44 | Spreadsheet importer → template download fails | `Could not save the starter spreadsheet to this device. Try the download again.` | PASS | Same as S42. |
| S45 | Spreadsheet importer → commit failure | `The import of "file.csv" did not finish. Look at your herd to see what arrived, then try the file again if anything is missing.` | PASS | Same as S42. |
| S46 | Spreadsheet importer → quoted field cut off | `CSV ends inside a quoted field opened on row N. Open the file in a spreadsheet app and fix that row, then try again.` / `Spreadsheet table ends inside a quoted field opened on row N. Open the file in a spreadsheet app and fix that row, then try again.` | PASS | Same as S42. |
| S47 | Spreadsheet importer → empty file sentinel | `File "x.csv" is empty (0 bytes) and cannot be imported. Open the file in a spreadsheet app and fix that row, then try again.` | **FAIL** (an empty file has no row to fix) | Same as S42. |
| S48 | Spreadsheet importer → text table over the MB limit | `Text table exceeds the rational 12 MB limit and was rejected. Open the file in a spreadsheet app and fix that row, then try again.` | **FAIL** (`rational` jargon, same `fix that row` advice) | Same as S42. |
| S49 | Spreadsheet importer → sheet row safety limit | `Spreadsheet table exceeds the 50,000-row safety limit. Open the file in a spreadsheet app and fix that row, then try again.` | PASS | Same as S42. |
| S50 | Hub exporters → export failure | `Could not export ${descriptor.name}.` (shows `err.message` first when present) | **FAIL** (raw detail shown before the fallback) | Needs an external exporter run to throw. |
| S51 | Breeding → litter outcome, no kindling date | `Pick the actual kindling date before saving.` | PASS | Litter outcome dialog not opened in this pass. |
| S52 | Breeding → kindling before breeding | `Kindling cannot come before the breeding date.` | PASS | Same as S51. |
| S53 | Breeding → kindling in the future | `Kindling cannot come after today.` | PASS | Same as S51. |
| S54 | Breeding → due date before bred date | `Due date cannot come before the bred date.` | PASS | Same as S51. |
| S55 | Breeding → litter outcome duplicate tattoo | `One or more offspring records reuse an existing ear tattoo for the same sex within Rabbit. Type "override" below or change the duplicate ID(s) before saving.` | PASS | Same as S51. |
| S56 | Breeding → litter outcome save fails | `Could not save outcome to local storage — your entries have been kept intact. Check storage space and retry.` | PASS | Same as S51. |
| S57 | Pedigree → circular lineage COI warning | `Cycle Detected (Invalid Lineage)` / `Pedigree contains a circular parent-offspring link. Repair parent assignments before relying on COI.` | PASS | Needs a circular parent assignment saved in data. |
| S58 | Print preview → native print could not start | `Native print could not be started on this device. Use Save Web Page (or Share Web Page) below to save the page, or Save PDF to save a PDF file.` | PASS | Desktop Chromium opens the print dialog; needs a device where native print fails. |
| S59 | Print preview → embedded preview frame blocked print | `This embedded preview frame blocked the system print dialog. Use Save Web Page (or Share Web Page) to open the file in Chrome/Safari and print it there.` | PASS | Needs a frame that blocks system print, not the modal used here. |
| S60 | Print preview → no share sheet | `The share sheet is not available here, so the page was saved instead.` | PASS | Kept shots used a rejecting share API (22–23); needs a browser without `navigator.share` and no fallback failure. |
| S61 | Print preview → share sheet never answers | `"file.htm" was not shared: the share sheet did not answer within 2 minutes. Try Save Web Page or Print.` | PASS | Needs a share promise that never settles for the full 2-minute guard. |
| S62 | Print preview → file over the share limit | `"file.zip" is larger than 10 MB, so it downloaded instead of sharing.` | PASS | Needs a shareable file over 10 MB. |
| S63 | iOS Home Screen share/export refusals | `Could not share "file.htm" from the iOS Home Screen app (msg). Open in Safari or try again.` / `This iOS Home Screen app context cannot share "file.htm" directly. Open this page in Safari to download or share.` / `Could not export "file.htm" from the iOS Home Screen app (msg). Try opening in Safari or freeing device storage.` / `Could not save "file.htm" because iOS Home Screen file sharing is unavailable here. Open this page in Safari to download or share files.` / `Native file sharing is unavailable in this iOS Home Screen context for "file.htm". Open this page in Safari to save or share files.` | **FAIL** (two variants insert raw `msg`) | Needs an iOS Home Screen standalone web app; desktop Chromium cannot enter that context. |
| S64 | Settings → Calendar & Alarms → Google Calendar not connected | `Connect Google Calendar first.` | PASS | Needs the Google Calendar controls; no OAuth client or token in the test workspace. |
| S65 | Settings → Google Calendar → expired session | `The Google session expired; reconnect or paste a fresh access token.` | PASS | Same as S64. |
| S66 | Settings → Google Calendar → connect fails | `Could not connect Google Calendar: ${msg}` | **FAIL** (raw error message appended) | Same as S64. |
| S67 | Settings → Google Calendar → read/download fails | `Could not read Google Calendar.` / `Could not download Google Calendar.` / `Could not read Google Calendar events (N).` | PASS | Same as S64. |
| S68 | Settings → Google Calendar → bad pasted token | `That token could not be used.` | PASS | Same as S64. |

### Cannot provoke / not reachable in the keeper build

These sentences exist in source but no keeper action opens them in the build that ships
(`MODULE_STATUS` in `src/app/moduleHiderIds.ts`, `admin` compiled `hidden`). They are **not** in the
95 count.

1. **Grand Champion Eligible without a show.** `Record a show with a judge before claiming GC
   Eligible.` (`GC_ELIGIBLE_NEEDS_SHOW_MESSAGE`). The E-Legs / show-legs field is hidden with the
   `shows` and `e-legs` modules, so the box cannot be reached. Its sibling `Record a show with a
   judge before adding a Grand Champion number.` **is** reachable and is shot 05 (FAIL).
2. **Last species must remain.** `At least one species must remain in your workspace.` The species
   editor only offers delete when `existingNames.length > 1`, so the refusal behind that button is
   not reachable through the UI.
3. **Hidden modules (screens not in this build):** `shows`, `e-legs`, `judge`, `economics`,
   `reports`, `journal`, `feed`, `crm`, `genetics`, `calendar`, `healthReference`, `wool`, `binder`,
   `qr-codes`, `youth-4h-books`, `youth-ffa-books`, `pedigree-cards`, `cage-cards`, `binder-export`,
   `report-dto`, `ocr-parser`, `evans-importer`, `herdboss`, `documentation`, `p2p-sync`,
   `cloud-sync`, and `admin` (hidden in the keeper build). Their error copy (show validation, E-Legs,
   judge, economics ledger, reports CSV, journal, feed, genetics, calendar/ICS, wool, OCR, Evans,
   HerdBoss, cloud sync pause/HTTP quota, local folder sync pause, `Could not parse delta sync JSON
   file.`, `Sync Outbox Is Full`, admin screens) was skipped.
4. **Admin-door-only screens that ship active but have no door in the keeper build:** `prompts`,
   `suggestions`, `hider-helper`, `hide-module`, `workflows`.
5. **Development screen → `DestructiveResetLab` / `LogsSupportWorkspace` alerts.** They print the
   raw error thrown by the destructive reset or log trigger (e.g. IndexedDB/SQLite messages), and
   the reset is a destructive developer action, not a keeper failure. Not provoked (would need a
   forced reset/trigger error from the Developer tools).
6. **Crash screen (`DevelopmentErrorBoundary`).** A render crash is not an ordinary error message;
   the crash surface was recorded in job 25, not repeated here.
7. **Silently replaced browser errors in the spreadsheet importer** (e.g. `NotReadableError`, worker
   `Invalid zip`): the importer replaces them with the S42–S46 sentences, so the raw text never
   reaches a keeper.

### What this does not prove

- Source-only rows are quoted from `src/` at base `c58a74f3b`; they can drift if the copy changes.
- A message read from source was not checked against its rendered DOM, wrapping, contrast or focus
  behaviour at 390 px. Only shots 01–27 were seen on screen.
- Some messages contain an interpolated value (`${...}`) quoted as written in source; the actual
  value at run time depends on the workspace.
- The 390 × 844 and 1280 × 900 screenshots show the state at the moment of capture; toasts that
  auto-dismiss (save failures) may be gone in a later frame.
- Only the keeper build (`MODULE_STATUS` as shipped) was walked. The dev preview build turns
  `admin` on and opens surfaces listed in item 3–4 above.
