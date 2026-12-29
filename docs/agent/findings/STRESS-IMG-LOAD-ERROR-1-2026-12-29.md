SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-29

# STRESS-IMG-LOAD-ERROR-1 — Storage Stress photos fail to load as images

## PART 1 — FOR HUMANS

Storage Stress sample photos showed as broken images in the herd list. Each generated photo now holds valid JPEG bytes and is marked primary.

## PART 2 — FOR AI / DEVELOPERS

Retained fix, checks and preview walk for `STRESS-IMG-LOAD-ERROR-1`.

**Shape:** 26, a real diagnostics log from a device, top repeating errors fixed.

**Error removed:** `Resource load error on <img>` (level `error`, category `runtime`, route `herd`, `details.src` `[image-data-uri omitted]`). The real diagnostics log (69 entries in the dev preview browser profile before this job) held 7 of these, all in one Herd visit after a Storage Stress Small run. The same run added the warning `Corrective action: Startup health auto-repair fixed 24 database issue(s): Normalized Cover Photo selection for ...`.

**Cause:** `buildPhotos` in `src/domain/storageStress.ts` generated random base64 bytes labelled `image/jpeg`. No valid JPEG marker existed, so each visible `thumbnailDataUrl` in the Herd list failed to decode. Every fifth photo was also marked primary, leaving 24 single-photo animals without a primary photo; startup health repair then rewrote those rows and logged the warning.

**Fix:** `src/domain/storageStress.ts` now wraps the same incompressible random body inside a valid JPEG comment segment (one 1×1 JPEG suffix plus the comment marker and length), so the 48 KiB full payload and the thumbnail decode while staying random. Each generated photo is now primary with `sortOrder: 0`.

**Check:** `src/domain/__tests__/storageStress.test.ts` now asserts that the full photo and thumbnail start with JPEG SOI/COM bytes (`FF D8 FF FE`) and end with EOI (`FF D9`); this fails on the old random bytes. `npx tsc --noEmit` passed; the focused file passed 32 tests.

**Dev preview walk:** Before fix, build `Dkxu9SpW / 793c86f3 / 2026-12-29 13:36` reproduced exactly 7 new `<img>` errors when switching Herd to Storage Stress after Small. After fix, build `61qwE1Hp / 793c86f3 / 2026-12-29 13:47` ran Storage Stress Small (361 rows), then opened Storage Stress in Herd: Active (300), 7 visible thumbnails all loaded (`naturalWidth` 1), no new `<img>` error, and no cover-photo repair warning. Clear removed the 361 rows.

**Left alone:** the 40 `Resource load error on <script>` entries point at the dev preview tunnel's `static.cloudflareinsights.com/beacon.min.js`, blocked by CSP. That is preview tunnel noise, not an app defect (see `FREEBUFF.md`); the CSP was not weakened.
