SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M6 F5 (`htmlPrintPackage.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M6 F5 of `workorder-coverage-repo-sweep-3` is done with no source change. The row's wording
partly did not match the file: this packager never strips a script tag from `bodyHtml` or
`customCss`. It inserts `bodyHtml` as given, and it escapes the title, subtitle and footer with
`escapeSafeHtml`. The new suite proves that real behaviour: a script tag in the title, subtitle or
footer is escaped, and a script tag in `bodyHtml` passes through unchanged.

The new proof file `src/features/document-export/__tests__/htmlPrintPackageArms.test.ts` (11 tests,
the module under test is never mocked) covers the row's shapes: a package with no custom stylesheet
(no `<link>` and no custom CSS), a script tag that is escaped or left as given, and a blank title
that falls back to `Printable Document`. It also covers the real dark arms: a whitespace-only title
(which stays empty after sanitising), a whitespace-only subtitle and footer, a full package with
subtitle, footer, landscape orientation and custom CSS, print dispatch accepted and refused,
download dispatch in save and share modes, and the feature module lifecycle with no config, a
portrait config and a landscape config.

Measured with `npx vitest run src/features --coverage
--coverage.include=src/features/document-export/htmlPrintPackage.ts`: branches 0.00% (0/17) →
100.00% (17/17); statements 0.00% (0/17) → 100.00% (17/17), functions 0.00% (0/7) → 100.00%
(7/7), lines 0.00% (0/17) → 100.00% (17/17). The row's quoted 58.8% branches came from the full
suite; the focused command started at 0.00% because no `src/features` test imported the file. No
branch arm stays dark.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M6 F5 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/3c3f76b0cee8a8d0a842539e` from fresh `origin/main` `310fed0ab`.
- **Changed files:** `src/features/document-export/__tests__/htmlPrintPackageArms.test.ts` (new, 11 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m6-f5-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the real module is called through `buildPrintableHtmlDocument`, `dispatchPrintPackage`, `dispatchHtmlDownloadPackage` and `createDocumentExportFeatureModule`. The only stand-in is an `IPlatformBridge` with `printDocument` and `exportBinary` spies. The fixtures are a blank title with no subtitle, footer or `customCss`; a whitespace-only title; a `<script>` in the title, subtitle and footer; a `<script>` in `bodyHtml`; a full landscape package with custom CSS; a whitespace-only subtitle and footer; and the feature module initialised with `{}`, portrait config and landscape config.
- **Proof command:** `npx vitest run src/features --coverage --coverage.include=src/features/document-export/htmlPrintPackage.ts --coverage.reportOnFailure=true`.
- **Remaining dark:** none; no entry added to `docs/agent/rules/COVERAGE.md` except the closed note.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
