SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M8 A4 (`src/app/pedigreePdfActions.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M8 A4 of `workorder-coverage-repo-sweep-3` is done with no source change. Its quoted baseline
of 75.0% statements, 68.1% branches and 80.0% functions with 7 dark statements was stale: an earlier
weak-spot suite (`75bc2086e`) already took this file to 100% on fresh `origin/main`.

The new suite `src/app/__tests__/pedigreePdfActionsRefusals.test.ts` (19 tests) drives the real
module with the real printability scan, real PDF builders, real warning store and real web PDF
adapter. It proves a clean pedigree print proceeds without a dialog and downloads a real PDF; an
unprintable name asks first, proceeds on yes, writes nothing on no or with no dialog; and a builder
that throws rejects with that error and downloads nothing. It also covers the photo, logo,
linked-parent and companion-name fallback arms.

The row's "print request with no selection" shape is absent from this module: it takes no selection
argument. The nearest real case is an empty printability issue list, which proceeds without a
dialog.

No statement, function or branch arm stays dark, so this file adds no unreachable row.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M8 A4 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m8-a4-pedigree-pdf-actions` from fresh `origin/main` `dbc4bcb5b`.
- **Changed files:** `src/app/__tests__/pedigreePdfActionsRefusals.test.ts` (new, 19 tests), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/state/coverage-sweep-3-m8-a4-2026-12-18.md`, generated plan summary, remaining-work page, knowledge base, wire append and rebuilt index. No source file changed.
- **Dark arms reached:** none were dark on fresh `origin/main`; the new suite alone reaches every one of the 28 statements, 47 branch arms, 5 functions and 24 lines. It asserts the refusal paths (no dialog, keeper cancel, keeper yes, throwing byte builders) and the photo/logo/parent/companion fallback arms through the real module.
- **Fixture shapes:** real animal and certificate records from `testFixtures`; unprintable Cyrillic names (`Иван Петров`, `Иван`) for real printability issues; a real `subscribePdfPrintWarning` listener answered with `resolvePdfPrintWarning(false|true)`; malformed raster URLs for the photo and logo arms (sanitised to absent without a canvas); and `vi.mock` at the edges only for `downloadBinaryFile` and the four byte builders, with partial original mocking for `pdfExporter`.
- **Proof command:** `npx vitest run src/app/__tests__/pedigreePdfActionsRefusals.test.ts --coverage --coverage.include=src/app/pedigreePdfActions.ts --coverage.reportOnFailure=true`.
- **Measured pair:** before (fresh `origin/main`, existing `pedigreePdfActions.test.ts` alone, 13 tests) statements 100.00 (28/28), branches 100.00 (47/47), functions 100.00 (5/5), lines 100.00 (24/24); after (new suite alone, 19 tests) statements 100.00 (28/28), branches 100.00 (47/47), functions 100.00 (5/5), lines 100.00 (24/24); with both suites (32 tests) the same 100.00 across all four. Row's quoted 75.0/68.1/80.0 with 7 dark statements was stale from before `75bc2086e`.
- **Remaining dark:** none.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
