SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — PDF skip sentence points at a visible way out (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** Defect `ERR-DEADEND-PDF-HIDDEN-SCANNER-1`, from Bea on 2026-12-21, rank 2 row of `docs/agent/findings/ERROR-MESSAGES-WALK-2026-12-21.md`.
**Base:** fresh `origin/main` `a139e2a96` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

On Imports 2B, dropping or picking a `.pdf` in the External Platform Importer showed:

`Skipped "doc.pdf": PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.`

The Paper & PDF Pedigree Scanner is hidden in the keeper build. `ocrScannerEnabled` is false at
`src/components/ImportExportHubScreen.tsx:592` (`isAppRouteEnabled('ocr-parser') && importerPanelEnabled`),
and the scanner panel is gated by that flag at `src/components/hub/HubImportsPanel.tsx:903`. The
sentence pointed at a control the keeper cannot see.

**What changed.** The keeper build now shows this sentence instead, with the file's own name kept:

`Skipped "doc.pdf": PDF file; copy or export the pedigree rows as CSV, then import that CSV here.`

When `ocrScannerEnabled` is true, the scanner build keeps the old scanner sentence and is not
affected. No other wording changed, and no field, screen, module or storage lane was added.

**The failing check.** `src/components/__tests__/externalImporterPanel.render.test.tsx`:
`gives a CSV way out when the scanner is hidden` failed on the old code (it got the scanner
sentence) and passes after the fix. Its sibling `keeps the scanner sentence when the scanner is
enabled` proves the shown path. Both drive the real `UniversalPedigreeImporter.parse` with the
options the panel sends, and the render test mocks `isAppRouteEnabled('ocr-parser')` for each case.
The whole file passes 12 of 12 tests.

## PART 2 — FOR AI / DEVELOPERS

- **Root cause:** `buildPedigreeImportPreview` in `src/domain/importers/pedigreeImportEngine.ts`
  always wrote the scanner sentence for a skipped `.pdf`, with no knowledge of the scanner flag.
- **Files changed:**
  - `src/domain/importers/importerTypes.ts` — optional `ImporterRunOptions.ocrScannerEnabled?: boolean`.
  - `src/domain/importers/pedigreeImportEngine.ts` — state carries `ocrScannerEnabled: options.ocrScannerEnabled === true`;
    a skipped `.pdf` uses the scanner sentence only when true, else the CSV sentence.
  - `src/components/external-importer/useExternalImporterBindings.tsx` — sends
    `ocrScannerEnabled: isAppRouteEnabled('ocr-parser')` in `runOptions`.
  - `src/components/__tests__/externalImporterPanel.render.test.tsx` — new hidden and shown scanner
    tests; the existing PDF/Excel test now passes `ocrScannerEnabled: true`.
  - `docs/agent/state/ERROR-FIX-PDF-SKIP-2026-12-21.md`, its index rows in `docs/README.md` and
    `docs/agent/README.md`, and its line in `docs/agent/LIVE_DOCS.txt`.
- **Red first:** `npx vitest run src/components/__tests__/externalImporterPanel.render.test.tsx -t "gives a CSV way out"`
  failed before the fix with `Received: … Skipped "doc.pdf": PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.`
- **Green:** focused test file 12/12 PASS; `npx tsc --noEmit` PASS.
- **Not changed:** gate list, ceilings, budget, master prompt, `release.yml`, `deploy-pages.yml`,
  live deploy, `AskKim/Pedigree`. No new field, screen, module or storage lane.
- **Not proven:** no live browser look at 390 px and 1280 px was taken in this run; the two sentences
  are proven by the render tests only.
