SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage backlog, `src/domain/syncExportBuilders.ts`

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The next backlog file in the repo sweep is done with no source change. The new suite
`src/domain/__tests__/syncExportBuildersCoverage.test.ts` (17 tests) drives the real formal
pedigree and blank template builders through every option edge.

The suite covers the formal file-name tattoo, name and id fallbacks, ancestors with no tattoo or
variety, hidden genotypes, ancestor show legs and fiber lines, an eight-generation tiny leaf dam
with no tattoo, family portrait cards with gen-2 photos and empty-name placeholders, the IAGARB
panel with no harvests or no score, every border, layout, color and orientation combination, and
the blank template logo, header, label and accent-ink fallbacks.

The file moved from 98.18/82.30/100.00/98.54 to 100.00/99.69/100.00/100.00. Two branch arms stay
dark and are recorded in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** backlog file `src/domain/syncExportBuilders.ts`; no sweep workorder row, claim or other row was touched.
- **Branch:** `freebuff/backlog-syncExportBuilders` from fresh `origin/main` `4a4cdf269`.
- **Changed files:** `src/domain/__tests__/syncExportBuildersCoverage.test.ts` (new, 17 tests), `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/state/coverage-backlog-syncexportbuilders-2026-12-18.md`, regenerated `KNOWLEDGE_BASE.md`, the wire append and rebuilt index. No source file changed.
- **Dark behaviour reached:** the formal file-name name/id fallbacks, the hidden-wool IAGARB preset fallback, wool-visible without harvests, `showGenotypes: false` ancestors, ancestor show summaries with only shows or only care logs, ancestor fiber and genotype lines at full detail, tiny leaf dam and no-tattoo arms at eight generations, family portrait gen-2 photo cards with both roles and placeholder/empty-strip arms, the IAGARB unscored and no-90-day-rate panels, every formal border/layout/color/orientation CSS arm, and the blank template double-frame, modern-rounded, minimal-lines, monochrome, logo, headerless and empty-label arms.
- **Fixture shapes:** real `makeAnimal`, `makeSettings` and `makeSpeciesProfile` fixtures with sparse overrides; valid 1x1 PNG data URLs for portrait and logo arms; real `WoolHarvest`, `ShowEvent` and `CareLog` records; depth 8 dam chain for the tiny leaf arm; 3-generation family with four grandparents for the portrait cards.
- **Proof command (before and after):** `npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/syncExportBuilders.ts --coverage.reportOnFailure=true` (248 files, 2,371 tests before; 249 files, 2,388 tests after).
- **Measured pair:** statements 98.18 (216/220) to 100.00 (220/220), branches 82.30 (535/650) to 99.69 (648/650), functions 100.00 (18/18) to 100.00 (18/18), lines 98.54 (203/206) to 100.00 (206/206).
- **Remaining dark:** line 267, the `ancWool.highestIagarbScore` arm (an existing ancestor summary always has `harvestCount > 0`), and line 488, the `subjectHonors.gcField` true arm (`buildShowHonorParts` never returns a non-empty `gcField`); both are recorded in `docs/agent/rules/COVERAGE.md`. No dark statement or function remains.
- **Landing:** committed the tests and docs and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
