SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — SHAPE-40-BAD-PHOTO-1: bad and huge photo files (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SHAPE-40-BAD-PHOTO-1` — idle work shape 40 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "A file that is not an image, and one that is huge, added as a photo. Done when neither breaks the record." Look job only: no app code, test, ceiling or plan status changed.
**Base:** fresh `AskKim/A3-5` `origin/main` `0ea0b12bbdc54afb872135ced802189bc23f63a3` (`0ea0b12b`), read 2026-12-22.
**Build stamp (keeper build, base `/`):** `assets/index-DnN-q4U4.js`, `commit: 0ea0b12b`, `builtAt: 2026-12-22T17:32:08.670Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`. `npm run build` precache: 125 entries / 4,638.06 KiB. Served from a copy of `dist/` at `http://127.0.0.1:3011/`. The walk ran on commit `0ea0b12b` before merge `cc83ce3a7`.
**Browser:** headless Chromium 159 (`chromium_headless_shell-1255`) at **390 × 844** and **1280 × 900**, fresh persistent browser profile per width; 0 console errors at both widths.

## PART 1 — FOR HUMANS

### One row per file

Record before the four files: `Shape Forty Buck` (`SF-040`, Rabbit, Doe, Active) in a fresh Rabbit-only workspace `Shape Forty Farm`, with one good photo (`good-photo.png`, 192×192 WebP, original 4,991 B → stored 2,298 B). The gallery read `Animal Photos (1)` and `Stored footprint: 2.2 KB · Saved 54% (from 4.9 KB)`; the Import/Export hub read `1 animal · 0 breedings` and `Stored Photos 1 photo · 2.2 KB`. Both widths showed the same words and the same state.

| File (what it really is) | Words the app showed | Record state after |
| --- | --- | --- |
| `notes.jpg` — plain text, 87 B, renamed to `.jpg` (sent as `text/plain`) | `Could not decode 1 file(s): notes.jpg. Try exporting HEIC/RAW images as JPG or PNG.` | Reopened after reload; `Animal Photos (1)`; good photo still shows 192×192; footprint still `2.2 KB` |
| `report.jpg` — PDF (`%PDF-1.4`), 72 B, with an image suffix (sent as `application/pdf`) | `Could not decode 1 file(s): report.jpg. Try exporting HEIC/RAW images as JPG or PNG.` | Reopened after reload; `Animal Photos (1)`; good photo still shows 192×192; footprint still `2.2 KB` |
| `huge-51mb.png` — valid PNG padded to 51 MiB (53,477,376 B; app limit 50 MB = 52,428,800 B) | `File "huge-51mb.png" is 51 MB, which is over the 50 MB limit for a photo upload. Check that you selected the intended file.` | Reopened after reload; `Animal Photos (1)`; good photo still shows 192×192; footprint still `2.2 KB` |
| `photo-no-extension` — valid PNG, 4,991 B, no extension | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF).` | Reopened after reload; `Animal Photos (1)`; good photo still shows 192×192; footprint still `2.2 KB` |

### Did the bad file break the record?

No. After each file, the record reopened from the herd list and showed the same animal, `Animal Photos (1)` and the same good photo at 192×192. Each error banner stayed beside the photo controls and cleared on reload.

### Did the photo count and stored size stay honest?

Yes. After every file, and after all four, the gallery read `Animal Photos (1)` and `Stored footprint: 2.2 KB · Saved 54% (from 4.9 KB)`. The Import/Export hub read `1 animal · 0 breedings` and `Stored Photos 1 photo · 2.2 KB`. A `Timestamped Full Backup (.JSON)` exported at the end held 1 photo: `good-photo.png`, `image/webp`, 192×192, `originalBytes: 4991`, `storedBytes: 2298`.

### Was any bad file kept anywhere?

No. After all four files, a scan of IndexedDB (4 databases), OPFS (`db/pedigree_master.sqlite` 323,584 B, the backups folder and the temporary export), localStorage (10 keys) and Cache Storage found 0 hits for `SHAPE40-TEXT-ONLY`, `SHAPE40-PDF-MARKER`, `notes.jpg`, `report.jpg`, `huge-51mb.png` and `photo-no-extension`. The same scan found the good photo's name `good-photo.png` 5 times, so the scan does see stored photo names.

### What the words do not say

- A renamed text file and a PDF renamed `.jpg` both say `Could not decode … Try exporting HEIC/RAW images as JPG or PNG.` The sentence blames HEIC/RAW even when the file is text or a PDF; it does not say "this is not an image".
- The no-extension refusal lists `JPG, PNG, WebP, AVIF, GIF`; the picker also accepts `BMP, HEIC, HEIF` by name and anything with an `image/*` type.
- The gallery accepts a file by its extension or type before reading its bytes, so a non-image named `.jpg` is let in and fails later at decode.

### Screenshots (all under `bad-photo-shape40-2026-12-22/`)

| File | Width | Shows |
| --- | --- | --- |
| `00-animal-before-390.webp` / `00-animal-before-1280.webp` | 390 × 844 / 1280 × 900 | Record with `Animal Photos (1)`, `Stored footprint: 2.2 KB`, good photo |
| `01-text-jpg-390.webp` / `01-text-jpg-1280.webp` | 390 × 844 / 1280 × 900 | `notes.jpg` words; count still 1, good photo still there |
| `02-pdf-jpg-390.webp` / `02-pdf-jpg-1280.webp` | 390 × 844 / 1280 × 900 | `report.jpg` words; count still 1, good photo still there |
| `03-huge-png-390.webp` / `03-huge-png-1280.webp` | 390 × 844 / 1280 × 900 | `huge-51mb.png` words; count still 1, good photo still there |
| `04-no-ext-390.webp` / `04-no-ext-1280.webp` | 390 × 844 / 1280 × 900 | `photo-no-extension` words; count still 1, good photo still there |
| `05-animal-after-390.webp` / `05-animal-after-1280.webp` | 390 × 844 / 1280 × 900 | Record reopened after all four files; `Animal Photos (1)`, good photo |
| `06-hub-390.webp` / `06-hub-1280.webp` | 390 × 844 / 1280 × 900 | Hub after all four files; `Stored Photos 1 photo · 2.2 KB` |

Key frames, embedded:

![390 × 844: notes.jpg refused, count still 1 and good photo shown](bad-photo-shape40-2026-12-22/01-text-jpg-390.webp)

![390 × 844: huge-51mb.png refused, count still 1 and good photo shown](bad-photo-shape40-2026-12-22/03-huge-png-390.webp)

![1280 × 900: photo-no-extension refused, count still 1 and good photo shown](bad-photo-shape40-2026-12-22/04-no-ext-1280.webp)

![390 × 844: record reopened after all four files](bad-photo-shape40-2026-12-22/05-animal-after-390.webp)

![1280 × 900: hub after all four files shows 1 photo · 2.2 KB](bad-photo-shape40-2026-12-22/06-hub-1280.webp)

### Next job this walk revealed

Next job: a fix job — make the gallery upload refusal name what the file is (a file that is not an image) instead of blaming HEIC/RAW, and make the file-type sentence match the accepted list (including BMP, HEIC, HEIF), with a check.

## PART 2 — FOR AI / DEVELOPERS

- **Build and method:** `git fetch` showed fresh `origin/main` at `0ea0b12bbdc54afb872135ced802189bc23f63a3`. `git submodule update --init --recursive` checked out `packages/engine` `d2117287`. `npm ci`, then `npm run build` (base `/`) produced `dist/build.json` = `{ entry: assets/index-DnN-q4U4.js, appVersion: 0.1.0-alpha.4, builtAt: 2026-12-22T17:32:08.670Z, commit: 0ea0b12b, dev: false }` with 125 precache entries / 4,638.06 KiB. `dist/` was copied to `/tmp/shape40/serve` and served with SPA fallback at `http://127.0.0.1:3011/`. Each width ran in its own `chromium.launchPersistentContext` temp profile at 390 × 844 or 1280 × 900. All fixture changes went through the real UI controls (Getting Started empty Rabbit workspace `Shape Forty Farm`, `Add Rabbit` dialog, `+ Add Photos` gallery input, `All Species` → `Open Import / Export`, `Timestamped Full Backup (.JSON)`). No scripted storage writes.
- **Fixture files (all under `/tmp/shape40/files`, none in the repo):** good photo `good-photo.png` = copy of `public/pedigree-192x192.png` (4,991 B); `notes.jpg` = 87 B plain text with marker `SHAPE40-TEXT-ONLY-NOT-AN-IMAGE`; `report.jpg` = 72 B PDF (`%PDF-1.4`, marker `SHAPE40-PDF-MARKER`); `huge-51mb.png` = the same 4,991 B PNG padded with zeros to 53,477,376 B (51 MiB); `photo-no-extension` = the same 4,991 B PNG with no extension. `notes.jpg` was sent as `text/plain`, `report.jpg` as `application/pdf`, `huge-51mb.png` as `image/png`, `photo-no-extension` with no type.
- **Paths / anchors:** `src/components/AnimalPhotoGallery.tsx` `processFiles`: admission filter `f.type.startsWith('image/')` or `/\.(jpe?g|png|webp|avif|gif|bmp|heic|heif)$/i.test(f.name)`; 0 admitted files shows `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF).`; per-file `validateUploadFileSize(file.name, file.size, MAX_PHOTO_UPLOAD_BYTES, 'a photo upload')`; decode failures go to `failedNames` and show `Could not decode ${n} file(s): ${names}. Try exporting HEIC/RAW images as JPG or PNG.`; only a reason containing `too large to add` is shown verbatim. `src/storage/webImageOptimizer.ts` `optimizeImageBlob`: `validateUploadFileSize` first, then `isSvgImageInput`, then `decodeBlobToCanvasSource` with `buildError` = `Unsupported or unreadable image format (…). Try JPG, PNG, or WebP.` (the gallery drops this text for non-`too large to add` errors), then pixel checks `MAX_IMAGE_PIXEL_DIMENSION` (16,384) / `MAX_IMAGE_TOTAL_PIXELS` (100,000,000) with `This photo is too large to add. Choose a smaller photo, or resize it and try again.`
- **Limits:** `packages/engine/src/engine/primitives/sanitization.ts` sets `MAX_PHOTO_UPLOAD_BYTES = 50 * 1024 * 1024` (52,428,800 B), `MAX_PHOTO_BATCH_COUNT = 50`, `MAX_IMAGE_PIXEL_DIMENSION = 16_384`, `MAX_IMAGE_TOTAL_PIXELS = 100_000_000`; `validateUploadFileSize` returns `File "<name>" is <size>, which is over the <limit> limit for <kind>. Check that you selected the intended file.` with `formatReadableByteLimit` rounding MB.
- **What was and was not exercised:** the 51 MiB file is over the 50 MB byte limit and is refused before any decode, so the pixel-limit refusal (`This photo is too large to add…`) and the SVG refusal were not reached. The good photo's stored bytes in the exported JSON match the gallery/hub display (2,298 B → 2.2 KB). The storage scan opened every IndexedDB database and store, walked OPFS files (up to 200 MiB each) as latin1 text, read every localStorage value and listed caches; OPFS also held the temporary export JSON and the rolling backup vault ZIP, both scanned with 0 bad-file hits.
- **No code change.** No source file, test, ceiling, budget, plan status or rule page changed. New files: this page and its 14 screenshots; modified: `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` rows/line, and the `chats` wire entry.
- **Checks:** docs-only change. `npm run verify:gates` (after `npm run rules:load`), `npm run verify:agent-index`, `npm run verify:live-docs`, `npm run verify:landing-tree`, `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` — results recorded in the landing reply; `verify:coverage` skipped (docs-only).
