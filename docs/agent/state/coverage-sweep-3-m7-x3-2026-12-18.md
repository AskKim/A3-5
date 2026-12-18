SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M7 X3 (`merge-integrity.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M7 X3 of `workorder-coverage-repo-sweep-3` is done. The new suite
`scripts/lib/__tests__/mergeIntegrityLegs.test.ts` (17 tests) builds real throwaway git
repositories and proves each detection leg of the merge-integrity gate answers both ways. It covers
a clean merge that drops nothing, a whole-tree copy keeping its first or second parent tree, a
stale single file (content drop), a path drop from both sides and from one side, more than 20
dropped paths, a stale `allowedDrops` entry after a later commit restored the path, an entry that
names only one of two dropped paths, a regenerated path with no `.gitattributes`, and the skip
notices for a shallow clone and a missing ref.

The module under test is never mocked. Each stand-in is a temporary git repository and its real
commits. No source change was needed.

Measured with `COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage
--coverage.reportOnFailure=true` (same shard as `npm run coverage:scripts`; 250 files, 2,394 tests
after, one unrelated failure in `alpha3ModularWiring.test.ts` on
`src/features/csv-importer/__tests__/csvImporterArms.test.ts`, also on `origin/main` before) on
`scripts/lib/merge-integrity.ts`: statements 89.95% (197/219) → 98.17% (215/219), branches 68.11%
(126/185) → 89.18% (165/185), functions 87.50% (42/48) → 100.00% (48/48), lines 93.88% (169/180) →
99.44% (179/180).

Four statements stay dark and are recorded in `docs/agent/rules/COVERAGE.md`: 109, 233, 268 and 334
are defensive guards for git failures or states that cannot occur in one synchronous audit. Twenty
branch arms stay dark, mostly `spawnSync` output fallbacks plus the >20 content-drop and >20
overwrite truncation arms.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M7 X3 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m7-x3-merge-integrity` from fresh `origin/main` `124c36125` (contains `a70e05391`).
- **Changed files:** `scripts/lib/__tests__/mergeIntegrityLegs.test.ts` (new, 17 tests), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m7-x3-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** real temporary git repositories (`git init`, local commits, `git merge -s ours`, `git read-tree --reset -u`, manual `git rm` conflict resolutions, a `git clone --depth 1`, and an orphan-root merge with `--allow-unrelated-histories`). The only non-git edge is `ref` omitted.
- **Proof command:** `COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage --coverage.reportOnFailure=true --coverage.include=scripts/lib/merge-integrity.ts`; focused `npx vitest run scripts/lib/__tests__/mergeIntegrityLegs.test.ts src/domain/__tests__/mergeIntegrityAudit.test.ts --coverage --coverage.include=scripts/lib/merge-integrity.ts` (2 files, 31 tests).
- **Remaining dark:** statements 109, 233, 268, 334 and 20 branch arms (all reasons in `docs/agent/rules/COVERAGE.md`).
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
