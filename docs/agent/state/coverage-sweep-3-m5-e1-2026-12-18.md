SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M5 E1 (`pdfDocumentExtractor.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M5 E1 of `workorder-coverage-repo-sweep-3` is done with no source change. A new proof suite,
`src/engine/__tests__/pdfDocumentExtractorArms.test.ts` (10 tests), feeds the real offline PDF reader
awkward files and checks what a keeper sees. It covers the three shapes the row asked for: a
document with no text layer (a page of drawing commands only, and a loose stream with no text
block), a page whose stream is compressed twice (zlib inside zlib, so one layer reads as garbage and
the reader reports no searchable text), and a truncated tail (an object cut off with no `endobj`,
while the page before it still reads). It also covers broken and empty compressed streams, streams
over the 8 MB cap, a trailing carriage return, every text escape, comments, nested parentheses,
stray dict brackets, unknown operators, a `Contents` array with a missing reference, images with no
size or no JPEG frame, and page boxes that fall back to the default.

Measured with `npx vitest run src/engine/__tests__ --coverage
--coverage.include=src/engine/primitives/pdfDocumentExtractor.ts --coverage.reportOnFailure=true`
(15 files, 279 tests): statements 89.34% (369/413) → 100.00% (413/413), branches 76.63% (223/291)
→ 98.96% (288/291), functions 100.00% (19/19) unchanged, lines 91.86% (339/369) → 100.00%
(369/369). The row's quoted 93.5/80.4/100 came from another suite/tree; the focused command runs
only `src/engine/__tests__/`, while the old extractor suite lives under
`src/engine/primitives/__tests__/`. No statement stays dark; three unreachable branch arms (399, 642,
660) are recorded in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M5 E1 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/853762f611d044b59618edb6` from `origin/main` `92363ce5b`.
- **Changed files:** `src/engine/__tests__/pdfDocumentExtractorArms.test.ts` (new, 10 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m5-e1-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** inline PDF byte strings built in the test: page with no `BT` content, double-zlib stream with `/Filter [/FlateDecode /FlateDecode]`, PDF with a last object lacking `endobj`, raw-deflate and corrupt/empty Flate streams, 8 MB+ decompressed payloads, CRLF/CR before `endstream`, literal/hex escape paths, `Contents [4 0 R 5 0 R 6 0 R]` with object 5 missing, DCT images with missing dimensions, no SOI, short frame or no EOI, pages with no MediaBox, a tiny MediaBox and no Contents.
- **Proof command:** `npx vitest run src/engine/__tests__ --coverage --coverage.include=src/engine/primitives/pdfDocumentExtractor.ts --coverage.reportOnFailure=true`.
- **Remaining dark:** no dark statement, function or line; branch arms 399, 642 and 660 are unreachable and recorded in `docs/agent/rules/COVERAGE.md`.
- **Landing:** merged fresh `origin/main`, committed the row and docs, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
