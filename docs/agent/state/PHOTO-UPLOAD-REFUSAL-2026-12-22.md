SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — PHOTO-UPLOAD-REFUSAL-1: photo refusal copy (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `PHOTO-UPLOAD-REFUSAL-1` from shape 40 (`AskKim/staging` `plans/workorder-photo-upload-refusal.yaml` at `e09ec04206`).
**Base:** fresh `AskKim/A3-5` `origin/main` `cc83ce3a7`.
**Build walked:** local keeper build (`npm run build`, base `/`), entry `assets/index-Cka8tFxz.js`, `builtAt` `2026-12-22T17:49:21.274Z`, `commit` `cc83ce3a`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4638.12 KiB. The walk ran on commit `cc83ce3a` before merge `940aa3875`.
**Browser:** Playwright headless Chromium 159, fresh persistent profile per width, served from `/tmp/serve` (copy of `dist/`) at `http://127.0.0.1:3011/`. At 390 × 844 touch and 1280 × 900; 0 console errors at both widths.

## PART 1 — FOR HUMANS

### Old and new sentences

| Sentence | Old | New |
| --- | --- | --- |
| Decode refusal, one file | `Could not decode 1 file(s): notes.jpg. Try exporting HEIC/RAW images as JPG or PNG.` | `Could not decode 1 file(s): notes.jpg. This file is not an image the app can read.` |
| Decode refusal, many files | `Could not decode 2 file(s): bad-a.jpg, bad-b.jpg. Try exporting HEIC/RAW images as JPG or PNG.` | `Could not decode 2 file(s): bad-a.jpg, bad-b.jpg. These files are not images the app can read.` |
| File-type refusal | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF).` | `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` |

Both live in `src/components/AnimalPhotoGallery.tsx`: the file-type sentence at line 353, the decode refusal at line 415. The 50 MB size refusal at lines 364-370 is unchanged. The app accepts the same files, decodes the same bytes and stores the same records.

### What was seen in the app

On the Rabbit sample workspace, animal `Cinnamon Hollow Ember` (`NZR-104`), `+ Add Photos` with a text file renamed `notes.jpg` showed `Could not decode 1 file(s): notes.jpg. This file is not an image the app can read.` at both widths. Selecting `photo-no-extension` (a valid PNG with no extension) showed `Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).` at both widths. The alert sits under `Animal Photos (0)` in the terracotta box; the wall of console errors was empty.

### Screenshots (all under `PHOTO-UPLOAD-REFUSAL-2026-12-22/`)

| File | Width | Shows |
| --- | --- | --- |
| `decode-refusal-390.webp` | 390 × 844 | `notes.jpg` decode refusal, file name kept, says not an image |
| `type-refusal-390.webp` | 390 × 844 | `photo-no-extension` file-type refusal with BMP, HEIC, HEIF |
| `decode-refusal-1280.webp` | 1280 × 900 | `notes.jpg` decode refusal, file name kept, says not an image |
| `type-refusal-1280.webp` | 1280 × 900 | `photo-no-extension` file-type refusal with BMP, HEIC, HEIF |

## PART 2 — FOR AI / DEVELOPERS

- **Copy only:** `src/components/AnimalPhotoGallery.tsx:415` now ends the decode refusal with `This file is not an image the app can read.` for one file and `These files are not images the app can read.` for many. `src/components/AnimalPhotoGallery.tsx:353` now lists `JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF`. Admission filter, optimizer, limits, `validateUploadFileSize` and storage untouched; 50 MB refusal unchanged.
- **Tests updated, none added:** `src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx` pins the one-file and two-file decode sentences and drops the HEIC/RAW hint assertion; `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` pins the file-type sentence and the one-file decode sentence. Focused run: 3 files / 113 tests PASS.
- **Checks on branch tip:** `npx tsc --noEmit` PASS; focused gallery tests PASS; `npm run build` PASS (keeper precache 125 entries / 4638.12 KiB); `npm run verify:bundle-budget` PASS both directions (dev preview 132 entries / 4961 KiB of the unchanged 4961 KiB ceiling; keeper 125 entries / 4641 KiB of the unchanged 4643 KiB ceiling, no ceiling raised); `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS.
- **Not touched:** no gate, cap, ceiling, chunk budget, boot lock or deploy file; no keeper-facing text shortened to make room; no file accepted, decoded or stored differently. Claim and release are on the `chats` wire.
