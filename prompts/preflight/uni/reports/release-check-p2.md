<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Release Check, half 2 | 2026-12-12T23:35:00Z | freebuff | 0.1.0-alpha.3@aecd8cce

## Verdict
FLAG (flagged=2 unresolved=2) — the export-door bug from the first pass is fixed and proven; the full gate
is still red on a different bug, and the sweep is still too old to certify.

## Inventory
- Sweep freshness: **BLOCKED**. `ok: false`, `elapsed_hours` 224 against a 24-hour limit, and
  `phase_a_scope_delta` still lists the tree. Freshness is stamped only when Phase A transitions to
  complete, so clearing it means running the 17-step sweep again at this tree, not editing a field.
- Full gate, pass 1 at `a28ca094`: `npm run verify` exit 1 on
  `src/components/__tests__/backupExportSurfaces.render.test.tsx`, 2 of 17.
- Full gate, pass 2 at `aecd8cce` with the fix: the export-door tests now **PASS** (18 tests across that
  file and the new guard test). `verify:gates` PASSES. The red moved to
  `src/hooks/__tests__/useBreedingResiduals.test.ts` (1 of 12) and
  `src/hooks/__tests__/careAndBreedingWritesResiduals.test.ts` (1 of 31):
  `expected { … } to match object { status: 'Junior', damId: 'dam-1' }` and `expected 'D1-K2' to be ''`.
  Reproduced on a clean worktree of `aecd8cce` with no local changes, so it is main's red and not this
  branch's.
- Build and chunk graph: `npm run build` exit 0, `dist/` 7.2 MB, `verify:chunks` PASS.
- Precache: 4490 KiB over 146 entries, equal to `scripts/chunk-budget.json`. Not moved here.
- Version unification: `PASS — 9 checks: 0.1.0-alpha.3 (alpha), schema 6 (min direct 4), Android
  versionCode 2, changelogs/2.txt 223-char release notes`.
- Tag mechanics, recovery plan and post-merge rows: unchanged from the first pass of this half.

## Unresolved
| Finding | Owner action |
| --- | --- |
| Two breeding tests fail on `aecd8cce` itself: a registered junior comes back without `status: 'Junior'` and a tattoo/dam link reads `D1-K2` where `''` is expected | A code fix in the breeding hooks. Not a decision. |
| Sweep is 224 hours old with a full-tree scope delta | Run the 17-step sweep at this tree, then re-run this half |

## Files Changed
- `prompts/preflight/uni/reports/release-check-p2.md`

SEVERITY: crit=0 high=2 med=0 low=0 info=1
