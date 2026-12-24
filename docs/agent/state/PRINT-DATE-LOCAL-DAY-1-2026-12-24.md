SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Printed certificate and pedigree dates use the keeper's local day — PRINT-DATE-LOCAL-DAY-1 (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**Job:** Work order `PRINT-DATE-LOCAL-DAY-1` from `AskKim/staging` `plans/workorder-print-date-local-day-1.yml` at staging `e400116`; claim request on the A3-5 wire for `claims/freebuff-f569c04eca10332333d56a9a.md` (this chat cannot push staging). Follows the shape 34 walk in [`SHAPE-34-DATE-TIME-ZONE-2026-12-24.md`](./SHAPE-34-DATE-TIME-ZONE-2026-12-24.md).
**Base:** `AskKim/A3-5` `main` after the shape 34 docs landing `79a6221d6`; keeper build base `/`, built on the fix tree at `10:48 UTC` before commit: entry `assets/index-BxHkGaXd.js` (378.36 kB), `builtAt` `2026-12-24T10:48:28.923Z`, `appVersion` `0.1.0-alpha.4`, `dev` false, precache 123 entries / 4,640.06 KiB, `sw.js` 32.21 kB.
**Browser and profile:** Playwright 1.65.2, headless Chromium 159 build 1255, one persistent profile, 390 × 844 DPR 2 mobile/touch, Android UA, `serviceWorkers: 'block'`, loopback `127.0.0.1:3014` with HTTP `Date` matched to the simulated clock; workspace restored from `docs/fixtures/mock-herds/willow-bend-rabbitry-200.json` (200 animals, 62 breedings, 259 tasks, 5 photos). Time zone and clock were changed by reopening the same profile with a new `timezoneId` and `page.clock.install`: Chicago `2026-12-31T22:00:00Z` (Dec 31 4:00 PM CST), Dubai `2027-01-01T02:00:00Z` (Jan 1 6:00 AM GST), Honolulu `2027-01-01T08:00:00Z` (Dec 31 10:00 PM HST, UTC Jan 1, 2027).

**Before → after date line (Honolulu local Dec 31, 2026 10:00 PM):**
- Before the fix (shape 34 walk): certificate `Issued Jan 1, 2027`; pedigree `Generated Jan 1, 2027 · Wright COI: 0.00% (Outcross)`.
- After the fix (this walk): certificate **`Issued Dec 31, 2026`**; pedigree **`Generated Dec 31, 2026 · Wright COI: 0.00% (Outcross)`**.
- Chicago and Dubai already matched their local days before the fix and still match: Chicago `Issued Dec 31, 2026` / `Generated Dec 31, 2026 · Wright COI: 0.00% (Outcross)`; Dubai `Issued Jan 1, 2027` / `Generated Jan 1, 2027 · Wright COI: 0.00% (Outcross)`.

## PART 1 — FOR HUMANS

### R1 fixed: printed dates follow the keeper's local day

All printed-date uses named by the order now call `formatReadableDate(todayDateIso())` instead of `formatReadableDate(nowIsoUtc().slice(0, 10))`. This is the same local-day rule already used for exported file names at `src/domain/exporters/registry.ts:82-87`.

| State (device local time) | Certificate preview | Pedigree preview | Certificate HTML / PDF | Pedigree HTML / PDF | Screenshots |
| --- | --- | --- | --- | --- | --- |
| Chicago, Dec 31 2026 4:00 PM CST (UTC 22:00) | `Issued Dec 31, 2026` | `Generated Dec 31, 2026 · Wright COI: 0.00% (Outcross)` | `Issued Dec 31, 2026` in `.htm`; `Issued Dec 31, 2026` in `.pdf` | `Generated Dec 31, 2026 &middot; Wright COI: 0.00% (Outcross)` in `.htm`; `Generated Dec 31, 2026 \| Wright COI: 0.00% (Outcross)` in `.pdf` | `cert-chicago-390.png`, `pedigree-chicago-390.png` |
| Dubai, Jan 1 2027 6:00 AM GST (UTC 02:00) | `Issued Jan 1, 2027` | `Generated Jan 1, 2027 · Wright COI: 0.00% (Outcross)` | `Issued Jan 1, 2027` in both | `Generated Jan 1, 2027 ...` in both | `cert-dubai-390.png`, `pedigree-dubai-390.png` |
| Honolulu, Dec 31 2026 10:00 PM HST (UTC Jan 1, 2027 08:00) | **`Issued Dec 31, 2026`** | **`Generated Dec 31, 2026 · Wright COI: 0.00% (Outcross)`** | **`Issued Dec 31, 2026`** in both | **`Generated Dec 31, 2026 ...`** in both | `cert-honolulu-390.png`, `pedigree-honolulu-390.png` |

- Every preview was read from the rendered iframe, then `Save HTML File` and `Save PDF` were clicked in the same dialog; the downloaded files were searched for the date line. All six `.htm` and six `.pdf` downloads matched the table; no page errors.
- Stored stamps, receipt rows, calendar cells and task dates were not touched. The stored values read in this walk stayed the shape 34 values: DOB `2023-11-16`, breeding `2026-08-21` / `2026-09-21` / `2026-09-21` / `2026-11-02`. No `nowIsoUtc().slice(0, 10)` printed-date use remains in `src/` (the only matches are comments in `exporters/registry.ts:84` and its test).
- **R2 — decided, no build:** the local vault file name keeps its UTC stamp. `buildVaultFileName` (`src/storage/opfsNamespaceAndCanary.ts:214-235`) is a store name; the Local Backups row beside it already shows the correct local time (`src/components/UnifiedBackupVaultPanel.tsx:477`); renaming would break the link to backups already on keepers' devices. No change made.
- **Tests:** `npm run lint` passed; focused `npx vitest run src/domain/__tests__/pdfExporterByteIdentity.test.ts src/domain/__tests__/pdfExporter.test.ts src/domain/__tests__/exporterFilenameLocalDate.test.ts` passed (3 files, 23 tests). No printed-date expectation existed to tighten; the screenshots and downloaded HTML/PDF files are the proof, as the order asks.

### Evidence screenshots

Files are in `docs/agent/state/PRINT-DATE-LOCAL-DAY-1-2026-12-24/` (390 × 844 PNG).

| File | Shows |
| --- | --- |
| `cert-chicago-390.png` | Chicago certificate preview, footer `Issued Dec 31, 2026`. |
| `pedigree-chicago-390.png` | Chicago 4-generation pedigree preview, header `Generated Dec 31, 2026 · Wright COI: 0.00% (Outcross)`. |
| `cert-dubai-390.png` | Dubai certificate preview, footer `Issued Jan 1, 2027`. |
| `pedigree-dubai-390.png` | Dubai pedigree preview, header `Generated Jan 1, 2027 · Wright COI: 0.00% (Outcross)`. |
| `cert-honolulu-390.png` | Honolulu certificate preview at local Dec 31, 10:00 PM HST, footer **`Issued Dec 31, 2026`** (was `Jan 1, 2027`). |
| `pedigree-honolulu-390.png` | Honolulu pedigree preview at local Dec 31, 10:00 PM HST, header **`Generated Dec 31, 2026 · Wright COI: 0.00% (Outcross)`** (was `Jan 1, 2027`). |

![390 × 844: Honolulu certificate preview now reads Issued Dec 31, 2026](./PRINT-DATE-LOCAL-DAY-1-2026-12-24/cert-honolulu-390.png)

![390 × 844: Honolulu pedigree preview now reads Generated Dec 31, 2026](./PRINT-DATE-LOCAL-DAY-1-2026-12-24/pedigree-honolulu-390.png)

### Limits

- One browser, headless Chromium on loopback, phone width 390 × 844 only; not a real phone, installed PWA, WebKit, Firefox or Android WebView.
- Time zone by Playwright `timezoneId`; clock by `page.clock`; server `Date` matched the simulated clock. The PDF date line was checked in the actual downloaded PDF text stream, not by rendering the PDF in a separate viewer.
- The work order asked for the two printed rows in three zones; companion birth record, shareable pedigree card and batch-print uses share the same changed helper call, but only the certificate and 4-generation pedigree were opened in the browser for this proof.

## PART 2 — FOR AI / DEVELOPERS

### Changed files

- `src/domain/alternativeCertificates.ts`: import `todayDateIso` replaces `nowIsoUtc`; Companion Birth Record `Issued` at line 241 and breeding certificate `Issued` at line 511 now use `formatReadableDate(todayDateIso())`.
- `src/domain/pdf/breedingCertificatePdf.ts`: import `todayDateIso`; PDF `Issued` at line 316 uses `formatReadableDate(todayDateIso())`.
- `src/domain/pdf/pedigreePdf.ts`: import `todayDateIso`; PDF `Generated` at line 493 uses `formatReadableDate(todayDateIso())`.
- `src/domain/pdf/petBirthCertificatePdf.ts`: import `todayDateIso`; companion birth certificate PDF `Issued` at line 229 uses `formatReadableDate(todayDateIso())`.
- `src/domain/syncExportBuilders.ts`: drop unused `nowIsoUtc` import; pedigree HTML `Generated` at line 440 uses `formatReadableDate(todayDateIso())`.
- `src/domain/shareablePedigreeCard.ts`: import `todayDateIso`; shareable card `Generated` at line 323 uses `formatReadableDate(todayDateIso())`.
- `src/domain/batchPrint.ts`: drop unused `nowIsoUtc` import; generated label at line 603, card subtitle at line 855 and 4×6 card subtitle at line 1032 use `formatReadableDate(todayDateIso())`.
- No change to `src/domain/models/helpers.ts`: `todayDateIso()` at lines 228-230 already returns `localDateIsoFromDate(new Date(nowEpochMs()))`; `formatReadableDate` at lines 1101-1119 formats the date-only string with `timeZone: 'UTC'`, so the local calendar day prints as the same calendar day.
- R2 no change: `src/storage/opfsNamespaceAndCanary.ts:214-235,535-544` keeps the UTC vault file name; `src/components/UnifiedBackupVaultPanel.tsx:477` keeps the local row time.

### Proof method

- `/tmp/printdate/walk.mjs` seeded a fresh profile from `willow-bend-rabbitry-200.json`, then reopened it at `America/Chicago` (`2026-12-31T22:00:00Z`), `Asia/Dubai` (`2027-01-01T02:00:00Z`) and `Pacific/Honolulu` (`2027-01-01T08:00:00Z`), with `/tmp/printdate/server-date.txt` matching each clock.
- Each state opened `/breeding/`, searched `Onyx Twig`, opened `Breeding Certificate`, read the iframe footer, and clicked `Save HTML File` and `Save PDF`; then opened `/pedigree/`, searched `WB-0074`, selected `Alder Grove`, clicked `4 Gen`, opened `Export .HTM / Print PDF`, read the iframe header, and clicked `Save HTML File` and `Save PDF`.
- Downloaded `.htm` read as UTF-8 and `.pdf` as Latin-1 contained the expected date strings above; walk JSON `/tmp/printdate/walk.json` had 0 page errors in all three states. Scratch files and server were removed after landing.
