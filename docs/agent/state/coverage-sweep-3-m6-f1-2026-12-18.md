SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M6 F1 (`ocrTextPipeline.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M6 F1 of `workorder-coverage-repo-sweep-3` is done with no source change. The row's wording did
not match the file: `src/features/ocr-parser/ocrTextPipeline.ts` has no page cap, never reads a
token's optional confidence, and an empty text layer only skips loops. The new proof suite,
`src/features/ocr-parser/__tests__/ocrTextPipelineArms.test.ts` (6 tests), covers the real dark arms
instead: every side of a field zone (left, right, top and bottom refusals, an inside point, and a
zone with no bounds), the repeated-rule-key skip, a pattern that misses, a capture-less pattern that
falls back to the whole match, an empty capture that leaves the line unmatched, a normalizer, and
the module lifecycle with and without a configured tolerance and after dispose. It also covers the
row's reachable shapes: an empty text layer (empty string, blank lines, blank words, empty word
boxes), a large 800-token stream across 40 rows, and tokens with and without a confidence reading
(confidence is preserved untouched). The module under test is never mocked.

Measured with `npx vitest run src/features/ocr-parser/__tests__ --coverage
--coverage.include=src/features/ocr-parser/ocrTextPipeline.ts`: before, there was no test in that
folder, so the focused command read statements 0.00% (0/82), branches 0.00% (0/51), functions 0.00%
(0/22), lines 0.00% (0/72); the existing `src/app/__tests__/utilsFeaturesAppResiduals.test.tsx`
alone read 90.24% (74/82) / 64.71% (33/51) / 100.00% (22/22) / 95.83% (69/72) under the same include,
and the row's quoted 90.2/68.6/100 was a whole-tree reading. After (1 file, 6 tests): statements
98.78% (81/82), branches 96.07% (49/51), functions 100.00% (22/22), lines 100.00% (72/72). One
statement and two branch arms stay dark (line 60 and the `?? ''` arm at line 167) and are recorded
in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M6 F1 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/01fee9670d4a675cf3aff3a5` from fresh `origin/main` `d34a5de3f`.
- **Changed files:** `src/features/ocr-parser/__tests__/ocrTextPipelineArms.test.ts` (new, 6 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m6-f1-2026-12-18.md`, generated files, plus the wire append and rebuilt index.
- **Proof command:** `npx vitest run src/features/ocr-parser/__tests__ --coverage --coverage.include=src/features/ocr-parser/ocrTextPipeline.ts`.
- **Remaining dark:** line 60 (`if (!zone) return true`) and the `?? ''` arm at line 167; both are recorded in `docs/agent/rules/COVERAGE.md` as unreachable with reasons.
- **Landing:** merged fresh `origin/main`, committed, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
