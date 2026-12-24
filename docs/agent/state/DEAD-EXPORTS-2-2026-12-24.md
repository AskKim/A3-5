SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — DEAD-EXPORTS-2 second sweep, 2026-12-24

**Last-Edited Timestamp:** 2026-12-24
**Job:** second dead-export sweep on fresh `origin/main` `9a73e26ae`; `packages/engine` initialized at `9dc381f40`; merged `origin/main` `c5bf82b04` when main moved during landing (`packages/engine` `b0d65fc8`). Branch `spaghetti/dead-exports-2-2026-12-24`, chat `freebuff/39655d9fd25571d4a8042882`.
**Result:** 175 runtime exports had no importer on the base; removed 135 symbols in 2 source commits, then one more after merging `origin/main` `c5bf82b04` (total 136); kept 40 with reasons. `KNOWLEDGE_BASE.md` regenerated and committed alone. Final merged tree: dev preview 4,981 of 4,982 KiB; keeper 4,649 of 4,655 KiB.

## PART 1 — FOR HUMANS

Second dead-export sweep on fresh `origin/main` `9a73e26ae`: 135 dead exports removed in two source commits, 40 kept with reasons, findings page linked below. Both build directions pass the bundle budget: dev preview (base `/A3-5/`) measured 4,976 KiB of 4,982 KiB, keeper (base `/`) measured 4,644 KiB of 4,655 KiB. No budget number changed.

## Commits

- `a9693f80a` — un-export 110 script symbols; delete `readCliBase` and `fontFailureHint`.
- `826d8a9bc` — un-export 14 app/domain/hook/config symbols; delete 3 unused symbols; remove 6 dead re-exports.
- `31b0a9bd8` — `KNOWLEDGE_BASE.md` alone.
- `66e1210fd` — merge `origin/main` `c5bf82b04`.
- `ae78a420b` — un-export `DATABASE_LANE_EPOCH_FILE_NAME` (new strict dead export from merged main).

## Checks

- `npm run lint` pass; `npm run lint:code` 0 errors.
- Focused tests after each batch pass; full `npm test` 849 test files / 9,324 tests pass.
- `npm run verify:gates` pass; `verify:decisions` pass.
- `npm run verify:bundle-budget -- --build` pass on base and merged tree: base dev preview 4,976 / 4,982 KiB and keeper 4,644 / 4,655 KiB; merged tree dev preview 113 chunks / 614 edges / 130 precache entries / 4,981 KiB, largest chunk 371 KiB, boot 18 chunks / 1,201 KiB, keeper 105 chunks / 568 edges / 122 entries / 4,649 KiB, boot 18 chunks / 1,198 KiB. No budget number edited.

## PART 2 — FOR AI / DEVELOPERS

## Notes

- Findings page: `docs/agent/findings/DEAD-EXPORTS-2-2026-12-24.md`.
- After merging `origin/main` `c5bf82b04`, a re-scan found one new strict dead export, `DATABASE_LANE_EPOCH_FILE_NAME` in `src/storage/databaseStore.ts`; it was un-exported in `ae78a420b`.
- Kept 40: 28 dynamic/lazy/route/worker reachable, 8 test-entry helpers, 1 test mock target, 1 engine public constant, 1 owner-register pending constant, 1 prior kept test-title symbol.
- Landing: branch pushed for the Merge Train only if `main` is green; merge SHA reported on the wire at close.
