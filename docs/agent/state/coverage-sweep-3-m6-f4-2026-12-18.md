SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M6 F4 (`portableVault.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M6 F4 of `workorder-coverage-repo-sweep-3` is done with no source change. The row asked for a
vault whose manifest lists a file it does not hold, and an import that refuses a newer format. This
file has no separate manifest file; its ZIP archive entry filter is the manifest analogue. The
compressed archive that lacks `vault-backup.json` is refused with the missing-entry message, and an
envelope with format `engine-portable-vault-v2` is refused as an unsupported newer format.
Extended `src/features/backup-vault/__tests__/portableVaultCaps.test.ts` from 6 to 13 tests
(tests only, the module under test is never mocked).

Measured with `npx vitest run src/features/backup-vault --coverage
--coverage.include=src/features/backup-vault/portableVault.ts --coverage.reportOnFailure=true`
(1 file, 6 tests before; 1 file, 13 tests after): statements 76.92% (40/52) → 100.00% (52/52),
branches 76.19% (32/42) → 100.00% (42/42), functions 55.55% (5/9) → 100.00% (9/9), lines 76.47%
(39/51) → 100.00% (51/51). No statement or branch arm stays dark; the row's quoted 6 dark at
88.5/83.3/100 was a broader whole-suite reading.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M6 F4 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/03cd13cbd29fe4507e133a2d` from fresh `origin/main` `7561e3a14`.
- **Changed files:** `src/features/backup-vault/__tests__/portableVaultCaps.test.ts` (7 tests added, 13 total; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m6-f4-2026-12-18.md`, generated files, plus the wire append and rebuilt index.
- **Fixture shapes:** a ZIP holding only `other.bin` (no `vault-backup.json`); a JSON envelope with `format: 'engine-portable-vault-v2'` and one with no `bundle`; `'null'`, `'[]'` and `'"text"'` inputs for the non-object guard; a pre-parsed envelope object for parse and restore; expected tags as a string and as a two-item list, a mismatch, and an envelope without `appFormatTag`; an uncompressed `exportPortableVault(storage)` call; and `createBackupVaultFeatureModule` initialize with config, initialize with no config, snapshot and dispose.
- **Proof command:** `npx vitest run src/features/backup-vault --coverage --coverage.include=src/features/backup-vault/portableVault.ts --coverage.reportOnFailure=true`.
- **Remaining dark:** none.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
