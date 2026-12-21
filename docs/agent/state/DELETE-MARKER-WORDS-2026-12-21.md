SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Deleted marker words (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** Delete dialog follow-on rows, run by Buffy on `AskKim/A3-5`.
**Base:** fresh `origin/main` `af7854733`.

## PART 1 — FOR HUMANS

A deleted animal still has a marker in Archived so pedigrees, breedings and offspring keep their
links. The Herd row now labels that marker Deleted instead of Archived. The delete toast now says
Deleted too. An archived animal that was not deleted still says Archived.

## PART 2 — FOR AI / DEVELOPERS

- **Row 1 — Herd list deleted badge:** `src/components/herd/HerdListCard.tsx` uses
  `isDeletedAnimalStub(a)` and renders `· Deleted` in the badge line and `Deleted` in the row
  subtitle for a deleted marker. A non-deleted archived animal keeps `· Archived` and its normal
  status. The marker field `deletedAtIso` was missing from SQLite persistence: added
  `deleted_at_iso` to `sqliteSchema.ts`, the v18→v19 `ALTER TABLE` ladder in `webSqliteSchema.ts`,
  `upsertAnimalRow` in `sqliteRowWriters.ts` and `mapAnimalRow` in `sqliteRowMappers.ts`. Tests:
  `herdPanels.render.test.tsx` checks both rows under the Archived status filter;
  `sqliteRowWritersCoverage.test.ts` and `sqliteRowMappersCoverage.test.ts` round-trip the marker.
  Looked at the running app after delete and reload at 390×844 and 1280×900: the row reads
  `· Deleted` and `Doe · Californian — Standard · Deleted`, no horizontal overflow, no console
  errors.
- **Row 2 — delete toast wording:** open; `describeDeletedAnimals` in
  `src/hooks/workspaceStore/useAnimalsCrud.ts` still says `moved to Archived`.

### Checks

- Row 1 focused Vitest (`herdPanels.render.test.tsx` 7, `sqliteRowWritersCoverage.test.ts` 31,
  `sqliteRowMappersCoverage.test.ts` 30, `webSqliteSchema.test.ts` 4) and `tsc --noEmit` passed.
- Row 1 gates, build, landing-tree and preflight results are recorded in the run report.
