SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — DEAD-EXPORTS third sweep (engine only), 2026-12-25

**Last-Edited Timestamp:** 2026-12-25
**Job:** third dead-export sweep, `packages/engine` only, on fresh `origin/main` `934d129af` (merged `origin/main` `639c1e37d` for landing); `packages/engine` initialized at `c169fd134` (`@askkim/offline-pwa-engine` `0.1.0-alpha.5`). Branch `spaghetti/dead-exports-third-2026-12-25`.
**Result:** 0 value exports removed. One runtime value export with no importer was found and kept: `NATIVE_OAUTH_REDIRECT_URI` in `packages/engine/src/engine/bridge/nativeOAuth.ts`.

## PART 1 — FOR HUMANS

The job asked to measure dead value exports in `packages/engine` first, write the list, then remove them in small batches. The repo has no `pnpm`, no `knip`, and no dead-export script under `scripts/`, so the measurement used the same AST method as the prior `DEAD-EXPORTS` and `DEAD-EXPORTS-2` sweeps: a Babel parser pass over every `.ts`/`.tsx` file in `src/`, `scripts/`, `checks/`, `packages/engine/` and `skills/`.

On `packages/engine` `c169fd134` there are **393 runtime value exports**. Every one is either imported by another file in the repo or reachable through a package entry barrel (`packages/engine/package.json` `exports` -> `src/engine/index.ts` / `src/features/index.ts` and their `export *` chains). **0 removable dead value exports** were found, so there were no deletion batches and no source commit.

### Candidate list (file, symbol, why it is dead)

| File | Symbol | Why it is dead | Action |
| --- | --- | --- | --- |
| `packages/engine/src/engine/bridge/nativeOAuth.ts` | `NATIVE_OAUTH_REDIRECT_URI` | No other file imports it. The only other occurrence is a separate same-named constant in `src/storage/cloudAppFolderSync.ts:48`, which is an app-side literal copy, not an import. `nativeOAuth.ts` is not re-exported from `src/engine/bridge/index.ts`. | Kept: it is exported from the engine package source tree (package `./engine/*` wildcard), so removing its `export` changes the package surface in a submodule shared with other apps. The app keeps its own literal copy. No repo caller reads it. |

### Not counted (type-only exports)

Type-only exports (`interface`, `type`, `export type { ... }`) were left alone as the brief asked. Test-only helpers under `__tests__` were not touched, and no test imports `NATIVE_OAUTH_REDIRECT_URI`.

### Checks

- `npm run lint` (`tsc --noEmit`): pass.
- `npm run verify:engine` (`tsc -p tsconfig.engine.json --noEmit`): pass.
- Engine tests (`cd packages/engine && npm test`): 80 files / 971 tests pass.
- `npm run verify:gates`: pass.
- `npm run verify:bundle-budget -- --build`: pass both directions — base dev preview 131 entries / 4,992 of 5,017 KiB, keeper 123 entries / 4,660 of 4,661 KiB; after merging `origin/main` `639c1e37d` dev preview 131 entries / 4,989 of 5,017 KiB, boot 18 chunks / 1,209 KiB and keeper 123 entries / 4,657 of 4,661 KiB, boot 18 chunks / 1,206 KiB.
- No budget number edited: `scripts/chunk-budget.json` ceilings read as dev preview `5017` KiB, keeper `4661` KiB, boot `1213` KiB, matching the brief.
- No guarded schema file, `prompts/master_system_prompt.md`, `AGENTS.md`, GitHub deploy file, `AskKim/Pedigree`, `AskKim/A3-6`, or app source was touched.

## PART 2 — FOR AI / DEVELOPERS

- **Scan scope:** all non-test `.ts` files under `packages/engine/src` (runtime `const`/`let`/`function`/`class`/`enum` exports only), with importers checked across `src/`, `scripts/`, `checks/`, `packages/engine/` and `skills/`.
- **Method:** Babel parser AST pass (`@babel/parser` from the root dev tree), no committed script (matching the prior two sweeps). Barrel reachability starts at the exact targets in `packages/engine/package.json` `exports` and follows `export *` / named re-exports.
- **Submodule constraint:** a change inside `packages/engine` needs a commit in `AskKim/offline-pwa-engine`, whose remote this cloud chat cannot push. The one candidate is a public-constant keep from the prior sweep as well (`DEAD-EXPORTS-2-2026-12-24.md`).
- **Files changed:** this state page and its index rows only.
