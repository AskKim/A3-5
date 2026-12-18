SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage backlog, `src/domain/backupStatus.ts`

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The next backlog file in the repo sweep is done with no source change. The existing suite
`src/domain/__tests__/backupStatus.test.ts` grew from 10 to 17 tests and drives the real status,
fingerprint and timestamp functions.

The new tests cover unreadable and missing timestamps, a real record in every optional collection,
missing collection lists and settings, an empty settings timestamp, ignored settings bookkeeping,
string and non-string image payloads, the 4,000-entry photo payload cache clear, rows without ids,
and overdue restores and backups with one-day and multi-day wording with and without new edits.

The file moved from 85.15/73.55/81.25/90.00 to 100.00/100.00/100.00/100.00. No dark statement,
branch arm or function remains, so `docs/agent/rules/COVERAGE.md` is unchanged.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** backlog file `src/domain/backupStatus.ts`; no sweep workorder row, claim or other row was touched.
- **Branch:** `freebuff/backlog-backupStatus` from fresh `origin/main` `8d9566c77`.
- **Changed files:** `src/domain/__tests__/backupStatus.test.ts` (extended, 7 tests added), `docs/README.md`, `docs/agent/README.md`, `docs/agent/state/coverage-backlog-backupstatus-2026-12-18.md`, regenerated `KNOWLEDGE_BASE.md`, the wire append and rebuilt index. No source file changed.
- **Dark behaviour reached:** `formatLocalDateTimeReadable` invalid-date echo, `formatRelativeBackupAge` missing and invalid input, every optional collection's real-data check, every collection's missing-list fallback in `hasNonTestingWorkspaceData`, `getLatestSnapshotTimestamp` and `canonicalBackupContent`, missing settings in the fingerprint, empty settings `updatedAt`, settings bookkeeping keys skipped by canonicalisation, string image payload hashing with cache hit and the 4,000-entry cache clear, non-string payload pass-through, sort comparator with missing ids, and the overdue restore and backup branches with singular and plural day counts, with and without newer edits.
- **Fixture shapes:** real `makeAnimal`, `makeSettings` and `makeEmptySnapshot` fixtures; `withoutField` for older snapshots that omit a collection; sparse records for optional collections, missing ids, non-string photo payloads and 4,002 distinct tiny photo payloads; exact-day offsets relative to a fixed `nowMs`.
- **Proof command (before and after):** `npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/backupStatus.ts` (251 files, 2,412 tests before; 251 files, 2,419 tests after).
- **Measured pair:** statements 85.15 (195/229) to 100.00 (229/229), branches 73.55 (203/276) to 100.00 (276/276), functions 81.25 (39/48) to 100.00 (48/48), lines 90.00 (171/190) to 100.00 (190/190).
- **Remaining dark:** none, so no row was added to `docs/agent/rules/COVERAGE.md`.
- **Landing:** committed the tests and docs and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
