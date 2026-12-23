SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Bad and huge photo files — shape 40 walk (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 40: "A file that is not an image, and one that is huge, added as a photo. Done when neither breaks the record." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, cap, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Base walked:** `AskKim/A3-5` branch `shape-40-photo-bad-files` at `origin/main` `f13259e30d0113693b6eb4efeb78016f2c75016c` (`f13259e3`), keeper build `npm run build` on that tree, base `/`. `dist/build.json`: entry `assets/index-wQ__pKWc.js`, 378,559 B = 369.69 KiB (sha256 `1eb19fa43e750bff7701aa77bbca7ec4bc3aa750a92d031b9dfe76d18a1cf83d`), `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-23T13:24:15.943Z`, `commit f13259e3`, `dev false`; PWA precache 126 entries / 4,651.96 KiB.

**Merge timing:** the walk ran before the landing merge, on `f13259e3`; `origin/main` was `f13259e3` at walk start and may advance before this page lands.

**Browser and server:** headless Chromium 159 (Playwright `chromium_headless_shell` 159.0.8154.6, build 1255) at 1280 × 900, persistent scratch profile `/tmp/shape40/profile`, loopback Python static server `127.0.0.1:3040` serving a copy of `dist/` at base `/`. Not a phone, installed PWA, Firefox, Safari or Android WebView.

## PART 1 — FOR HUMANS

**Short answer: no bad file broke the record. All three raw non-images (PDF, text, no extension), both renamed non-images, the 51 MiB file and the 16,385 × 16,385 pixel file were refused. The record stayed at 1 animal and 1 good photo, the database hash stayed the same, and the page stayed usable after every one. The 8,000 × 8,000 pixel image under every limit was accepted as a second photo; the record reopened with 2 photos and the same animal details. No bad file was left in storage. One refusal is not actable: the Edit Animal modal calls the 16,385² pixel file “not prepared” and tells the keeper to choose JPG, PNG or WebP, which hides the too-large reason.**

### The good animal and its record before any test file

Fresh `Shape 40 Farm` workspace, Rabbit, empty onboarding. `Shape 40 Doe` (`S40-1`, Rabbit, Female, Active, Owner `Shape 40 Farm`) with one good photo `good-photo.png` added through the animal profile `+ Add Photos` gallery. Toast: `Added 1 photo to Shape 40 Doe (4.9 KB → 2.2 KB · saved 54%).`

| Record item | Baseline before the bad files |
| --- | --- |
| Animal | `Shape 40 Doe`, `S40-1`, Rabbit, Female, Active; id `fd43c085-ed70-4e51-9ca3-07a021a5ded4`; `updated_at` `2026-12-23T13:27:05.828Z` |
| Gallery | `Animal Photos (1)`; `Auto-Optimize: 1280px WebP`; `Stored footprint: 2.2 KB · Saved 54% (from 4.9 KB)`; `Cover Photo`; `192×192 · 2.2 KB (-54%)` |
| Photo row | `good-photo.png`, `image/webp`, 192 × 192, `originalBytes` 4,991, `storedBytes` 2,298, `is_primary` 1, `sort_order` 0 |
| SQLite | `db/pedigree_master.sqlite` 323,584 B sha256 `35753aeccc530cf29175c34eac68c43f43070fb8308f9a46f3e47db888d96b4d`; 1 `animals` row, 1 `animal_photos` row |
| OPFS | `db/pedigree_master.sqlite` 323,584 B; `backups/vault-index.json` 589 B sha256 `1313f75fcb9ab5ef69f8d0f4044c632c43f8e2c4bbc1849f67fde2a15b9e8300`; `backups/monthly-2026-12-202612231327059-f74638.vault.zip` 2,031 B sha256 `d02d5f3c1f13a5023b5d18e1b7717e0f4487b8ae1dd2974be6a38df08ece6c99` |
| localStorage | 10 keys (boot log, crash ring, session heartbeat, last-known-good, OPFS canary, DB write epoch, last route, logical counter, device id, prior-use sentinel) |

### The test files and the app's limits

App limits (read from `packages/engine/src/engine/primitives/sanitization.ts:19-22`): `MAX_PHOTO_UPLOAD_BYTES` = `50 * 1024 * 1024` = **52,428,800 B (50 MB)**; `MAX_PHOTO_BATCH_COUNT` = **50 photos per batch**; `MAX_IMAGE_PIXEL_DIMENSION` = **16,384 px per side**; `MAX_IMAGE_TOTAL_PIXELS` = **100,000,000 pixels**. The size gate shows a rounded MB number (`formatReadableByteLimit`), so 53,477,376 B shows as `51 MB`.

| File | Real content | Size | Pixels / type | Expected against limits |
| --- | --- | --- | --- | --- |
| `report.pdf` | PDF (`%PDF-1.4`, marker `SHAPE40-PDF-MARKER`) | 145 B | Not an image | Refused as not an image |
| `notes.txt` | Plain text (marker `SHAPE40-TEXT-ONLY-NOT-AN-IMAGE`) | 64 B | Not an image | Refused as not an image |
| `plain-no-extension` | Plain text, no extension (marker `SHAPE40-NO-EXTENSION-TEXT-NOT-AN-IMAGE`) | 87 B | Not an image | Refused as not an image |
| `text-renamed.jpg` | Plain text with `.jpg` suffix (marker `SHAPE40-TEXT-RENAMED-JPG`) | 58 B | Not an image; suffix makes the gallery admit it | Refused at decode in the gallery; refused as not prepared in the modal |
| `pdf-renamed.jpg` | PDF with `.jpg` suffix (marker `SHAPE40-PDF-RENAMED-JPG`) | 94 B | Not an image; suffix makes the gallery admit it | Refused at decode in the gallery; refused as not prepared in the modal |
| `huge-51mb.png` | Good PNG padded with zero bytes after its end | 53,477,376 B = 51 MiB (shows `51 MB`) | 192 × 192 PNG | Over the 50 MB byte limit |
| `huge-dims-16385.png` | Valid solid 1-bit PNG | 55,392 B (under 50 MB) | 16,385 × 16,385 = 268,468,225 px | Passes byte gate; over 16,384 px per side and over 100,000,000 total pixels |
| `big-8000.png` | Valid solid 1-bit PNG | 16,889 B (under 50 MB) | 8,000 × 8,000 = 64,000,000 px | Under every gate (50 MB, 16,384 px side, 100,000,000 px total) — accepted |

### What each door said for the non-image files

There are three photo doors on the record: the animal profile gallery picker (`+ Add Photos`), the same gallery panel's drag-and-drop handler, and the Edit Animal modal photo strip (`+ Choose photos`).

| File | Animal profile gallery picker (`+ Add Photos`) | Animal profile gallery drop zone | Edit Animal modal (`+ Choose photos`) |
| --- | --- | --- | --- |
| `report.pdf` | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` | `Could not prepare "report.pdf" as a photo. Choose a JPG, PNG, or WebP image and try again.` |
| `notes.txt` | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` | `Could not prepare "notes.txt" as a photo. Choose a JPG, PNG, or WebP image and try again.` |
| `plain-no-extension` | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` | `Could not prepare "plain-no-extension" as a photo. Choose a JPG, PNG, or WebP image and try again.` |
| `text-renamed.jpg` | `Could not decode 1 file(s): text-renamed.jpg. This file is not an image the app can read.` | Not dropped; same gallery handler | Not tested in modal |
| `pdf-renamed.jpg` | `Could not decode 1 file(s): pdf-renamed.jpg. This file is not an image the app can read.` | Not dropped; same gallery handler | Not tested in modal |

After every attempt above the record was still `Animal Photos (1)`, with the same `192×192 · 2.2 KB` good photo, the same database sha256 `35753aecc…`, and no OPFS file changed. The gallery picker and drop refused raw non-images before any read by extension/type; the two renamed `.jpg` files were admitted by suffix and then refused at decode. The Edit Animal modal has no extension/type filter: it tries each file and replaces every optimizer error with its own prepare sentence. The gallery drop tests ran after `big-8000.png` had been accepted, so the record held 2 photos before and after those three drops; the database hash was unchanged by each drop and the bad file was not added.

### What each door said for the huge files

| File | Animal profile gallery picker (`+ Add Photos`) | Edit Animal modal (`+ Choose photos`) |
| --- | --- | --- |
| `huge-51mb.png` (53,477,376 B) | `File "huge-51mb.png" is 51 MB, which is over the 50 MB limit for a photo upload. Check that you selected the intended file.` — refused before decode | `File "huge-51mb.png" is 51 MB, which is over the 50 MB limit for an animal photo. Check that you selected the intended file.` — refused before decode |
| `huge-dims-16385.png` (55,392 B; 16,385 × 16,385) | `This photo is too large to add. Choose a smaller photo, or resize it and try again.` — refused at the dimension/pixel check | `Could not prepare "huge-dims-16385.png" as a photo. Choose a JPG, PNG, or WebP image and try again.` — refused, but the real too-large reason is replaced |
| `big-8000.png` (16,889 B; 8,000 × 8,000) | **Accepted.** Toast: `Added 1 photo to Shape 40 Doe (16.5 KB → 3.4 KB · saved 80%).` Gallery then `Animal Photos (2)`, `Stored footprint: 5.6 KB · Saved 74% (from 21.4 KB)`. New photo row: `big-8000.png`, `image/webp`, 1280 × 1280, `originalBytes` 16,889, `storedBytes` 3,456, `is_primary` 0, `sort_order` 1. | Not walked in the modal (accepted and actually saved through the gallery) |

After the refused huge files the record stayed at `Animal Photos (1)` and database sha256 `35753aecc…` unchanged. After the accepted 8,000 × 8,000 photo, SQLite still held 1 animal, now with 2 photo rows; the animal row was unchanged (`Shape 40 Doe`, `S40-1`, Female, Active, owner `Shape 40 Farm`, `updated_at` `2026-12-23T13:27:05.828Z`), and the original `good-photo.png` stayed primary at 192 × 192 with 2,298 stored bytes. The database file stayed 323,584 B with new sha256 `c5b7b4e72bd1d85ef73a8cb822502d2ab660769245eabcb5202314d277193071`; OPFS still held the same three files with the same vault index and monthly zip hashes.

### Did the record break, and what was left in storage?

| Check | Result |
| --- | --- |
| Did the refused photo land? | **No.** For all 15 refused attempts, `animal_photos` stayed at 1 row and the database hash matched the baseline (`35753aecc…`) before and after. |
| Did the record half save? | **No.** The animal row, photo row and database hash were identical before and after every refusal. The accepted `big-8000.png` committed one complete second photo row; the animal row did not change. |
| Did the page stay usable? | **Yes.** After every attempt the record heading, `+ Add Photos` and `Edit` stayed present; a probe opened the Edit modal and closed it with `Cancel` after each attempt, and a final reload reopened `Shape 40 Doe` with `Animal Photos (2)`, no alert, and all controls present. 0 console errors. |
| Partial temp file, lock or marker? | **None found.** OPFS kept the same three files after every refused attempt; no temp photo file, `.crswap`, lock file or pending marker was added. LocalStorage kept the same 10 keys; refused attempts did not add or change a marker (one modal test changed only the periodic `pedigree_session_heartbeat_v1` value). The accepted photo changed only the expected write counters (`pedigree.dbWriteEpoch.v1`, `pedigree_logical_counter_v1`, `pedigree.priorUseSentinel.v1`). |
| Bad file content in storage? | **0 hits.** A scan of SQLite bytes, OPFS files, IndexedDB (`pedigree_local_db/sqlite_files`, `pedigree_rolling_backups/snapshots`, `pedigree_sync_v1/sync_outbox`), localStorage and sessionStorage found 0 hits for `SHAPE40-TEXT-ONLY`, `SHAPE40-PDF-MARKER`, `SHAPE40-NO-EXTENSION`, `SHAPE40-TEXT-RENAMED`, `SHAPE40-PDF-RENAMED`, `notes.txt`, `report.pdf`, `plain-no-extension`, `huge-51mb.png`, `huge-dims-16385.png`, `text-renamed.jpg` and `pdf-renamed.jpg`. The same scan found the accepted names `good-photo.png` and `big-8000.png` as expected. Cache Storage held 127 keys/URLs; no bad file name appeared in a cache key. |

### Is a keeper told the reason in words they can act on?

| Door / file | Actable? | Exact words and why |
| --- | --- | --- |
| Gallery picker or drop, raw PDF / text / no extension | **Yes.** | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` It names the accepted image types and tells the keeper to choose an image. It does not name the file, but it names the action. |
| Gallery picker, renamed `.jpg` text or PDF | **Yes.** | `Could not decode 1 file(s): text-renamed.jpg. This file is not an image the app can read.` (and the same for `pdf-renamed.jpg`). It names the file and says it is not an image the app can read. |
| Edit Animal modal, PDF / text / no extension | **Yes, with a list gap.** | `Could not prepare "report.pdf" as a photo. Choose a JPG, PNG, or WebP image and try again.` It names the file and tells the keeper to choose an image, but lists only JPG/PNG/WebP while the gallery also accepts AVIF, GIF, BMP, HEIC and HEIF. |
| Gallery picker or modal, 51 MiB file | **Yes.** | `File "huge-51mb.png" is 51 MB, which is over the 50 MB limit for a photo upload. Check that you selected the intended file.` The modal version ends `for an animal photo.` instead of `for a photo upload.` It names the file, the size, the limit and the action. |
| Gallery picker, 16,385 × 16,385 file | **Yes.** | `This photo is too large to add. Choose a smaller photo, or resize it and try again.` It says the photo is too large and gives the action, though it does not state the 16,384 px / 100,000,000 px limits. |
| Edit Animal modal, 16,385 × 16,385 file | **No.** | `Could not prepare "huge-dims-16385.png" as a photo. Choose a JPG, PNG, or WebP image and try again.` The file is already a valid PNG; choosing JPG, PNG or WebP will not fix the huge dimensions. `handleSelectModalPhotos` catches the optimizer error and replaces it with this sentence at `src/components/AnimalEditorModal.tsx:654-660`, hiding `This photo is too large to add. Choose a smaller photo, or resize it and try again.` from `src/storage/webImageOptimizer.ts:273,393-404`. This is a wording gap, not a record-break defect. |
| Gallery picker, accepted 8,000 × 8,000 file | **Yes.** | `Added 1 photo to Shape 40 Doe (16.5 KB → 3.4 KB · saved 80%).` It names the photo add and the stored saving. |

### Done-when verdict

**Shape 40: MET.** Every non-image file and both huge over-limit files were refused without changing the record or leaving anything in storage; the huge image under every limit was accepted cleanly and the record stayed usable with 2 photos and the same animal details. **No record-break defects.** **Wording gap:** the Edit Animal modal hides the too-large reason for a huge-dimension image and tells the keeper to choose JPG/PNG/WebP (`src/components/AnimalEditorModal.tsx:654-660`); the modal's non-image sentence also lists fewer formats than the gallery accepts.

### Limits

- One desktop headless Chromium at 1280 × 900, one scratch profile; not a phone, installed PWA, Firefox, Safari or Android WebView.
- Both photo inputs use `accept="image/*"`; the OS file chooser normally hides PDF, text and extensionless files. These files were set on the hidden inputs with Playwright, and the gallery drop zone was exercised with a synthetic `drop` event carrying a real `File`. The drop prompt is shown only when the gallery has 0 photos; the drop handler on the outer gallery panel was tested while the record had 2 photos.
- The two huge-dimension PNGs are synthetic solid 1-bit PNGs; the 51 MiB file is a valid PNG with zero padding after its end. Other image formats at those sizes, and the 50-photo batch limit, were not walked.
- The accepted 8,000 × 8,000 photo was added through the profile gallery only; the Edit Animal modal success path for a huge image was not walked. The record was reopened after the walk, not during each photo's compression.
- No screenshots were kept. The walk server and `/tmp` scratch files were removed after the walk.

## PART 2 — FOR AI / DEVELOPERS

- **Build and serving:** `npm run build` on `f13259e30d0113693b6eb4efeb78016f2c75016c` (base `/`) produced `assets/index-wQ__pKWc.js` 378,559 B, sha256 `1eb19fa43e750bff7701aa77bbca7ec4bc3aa750a92d031b9dfe76d18a1cf83d`; `dist/build.json` `builtAt 2026-12-23T13:24:15.943Z`, commit `f13259e3`, `dev false`; PWA precache 126 entries / 4,651.96 KiB. A copy of `dist/` was served with `python3 -m http.server 3040 --bind 127.0.0.1` at `/tmp/shape40/serve`.
- **Onboarding and baseline:** fresh persistent profile; `Shape 40 Farm`, Rabbit, empty onboarding (`Add your first animal` → `Finish setup`); `Add Rabbit` saved `Shape 40 Doe` (`S40-1`, Doe); profile `+ Add Photos` added `good-photo.png`; baseline SQLite exported from OPFS and read with `sql.js`; OPFS/localStorage/sessionStorage snapshots saved. The baseline record is in the Part 1 table.
- **Fixtures (in `/tmp/shape40/files`, none in the repo):** `good-photo.png` = copy of `public/pedigree-192x192.png` (4,991 B); `report.pdf` 145 B; `notes.txt` 64 B; `plain-no-extension` 87 B; `text-renamed.jpg` 58 B; `pdf-renamed.jpg` 94 B; `huge-51mb.png` = good PNG + zeros to 53,477,376 B; `huge-dims-16385.png` = valid 16,385 × 16,385 1-bit PNG 55,392 B; `big-8000.png` = valid 8,000 × 8,000 1-bit PNG 16,889 B.
- **Harness:** `/tmp/shape40/attack.mjs` opened the record from `/herd/`, set files on the gallery hidden input, opened `Edit` and set files on the modal hidden input, waited, read alerts/dialog alerts and page text, and ran an Edit/Cancel usability probe after each attempt. `/tmp/shape40/drop.mjs` dispatched `dragenter`/`dragover`/`drop` with a `DataTransfer` containing each raw non-image on the outer gallery panel (`div.space-y-3` ancestor of the `Animal Photos` heading). `/tmp/shape40/final.mjs` reloaded the record, dumped the final DB and scanned storage for markers. All 15 refused attempts left `animal_photos` at 1 and the DB sha256 at baseline; the accepted `big-8000.png` left 2 rows and sha256 `c5b7b4e7…`. No console errors; script records in `/tmp/shape40/results.json`, `/tmp/shape40/drop_results.json` and `/tmp/shape40/final.json`.
- **Source anchors (read, not changed):** limits `packages/engine/src/engine/primitives/sanitization.ts:19-22` and `validateUploadFileSize` `:71-94`; gallery admission/no-image sentence `src/components/AnimalPhotoGallery.tsx:343-353`; byte gate `:363-370`; decode error and `not an image the app can read` sentence `:387-418`; gallery drop handler `:487-496`; hidden input `accept="image/*"` `:500-512`; modal photo handler `src/components/AnimalEditorModal.tsx:622-674`; modal byte gate using `'an animal photo'` `:641-648`; modal generic prepare sentence `:654-660`; modal input `src/components/animalEditor/AnimalEditorPhotoSection.tsx:52-62`; pixel limits and header/decode checks `src/storage/webImageOptimizer.ts:273,393-404`; byte check in optimizer `:412-421`; auto-optimize preset label and add toast from the gallery.
- **Docs only:** this page, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, and the chats wire entry (plus regenerated wire index if the tool changes it). No `src/`, `scripts/`, test, gate, cap, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change. Scratch server stopped and `/tmp` files removed after the walk.
