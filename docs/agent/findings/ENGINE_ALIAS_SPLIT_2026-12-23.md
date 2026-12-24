SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ENGINE_ALIAS_SPLIT — the `@engine` alias points at the pinned npm package, not the submodule — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Base:** fresh `origin/main` `58bb1cdf68`, submodule `packages/engine` at `54dd577`.
**Status:** open, recorded only. No test or gate added.

## PART 1 — FOR HUMANS

The `@engine` alias points at the installed npm package, not the `packages/engine` submodule.

- `tsconfig.json` maps `@engine/*` and `@engine` to `./node_modules/@askkim/offline-pwa-engine/src/engine` (and `@engine/react/*` to `.../src/utils/*`), and `exclude` lists `packages/engine`.
- `vite.config.ts` maps `@engine` to `node_modules/@askkim/offline-pwa-engine/src/engine` (line 962).
- `vitest.config.ts` maps `@engine` to `node_modules/@askkim/offline-pwa-engine/src/engine` (lines 145 and 962).

`package.json` pins `@askkim/offline-pwa-engine` at `0.1.0-alpha.3` (line 141). That installed copy has `bytesToBase64Pure` (`binaryEncoding.ts:124`) but no `toBase64Url`. The initialized submodule at `54dd577` exports `toBase64Url` at `packages/engine/src/engine/binaryEncoding.ts:146`.

So `src/storage/cloudAppFolderSync.ts:44` uses the deep relative path `../../packages/engine/src/engine/binaryEncoding` on purpose: it reaches the newer symbol.

**Failing proof.** With the import temporarily changed to `@engine/binaryEncoding`:

- `npx tsc --noEmit` exits 1:
  `src/storage/cloudAppFolderSync.ts(44,10): error TS2305: Module '"@engine/binaryEncoding"' has no exported member 'toBase64Url'.`
- Focused `cloudAppFolderSync` run: 2 test files failed, 7 tests failed and 62 passed (69 tests across 3 files).

With the deep relative path restored: `npx tsc --noEmit` passes, and 3 test files pass with 69 tests passed.

**What ends it.** Either a published `@askkim/offline-pwa-engine` version that carries `toBase64Url` (then the pin can move and the import can use `@engine/binaryEncoding`), or the `@engine` alias remapped to `packages/engine` in all three configs (then the deep relative path can go).

## PART 2 — FOR AI / DEVELOPERS

- **Alias mappings:** `tsconfig.json` `paths["@engine/*"]` and `paths["@engine"]`; `vite.config.ts:962`; `vitest.config.ts:145` and `:962`.
- **Pin:** `package.json:141` `"@askkim/offline-pwa-engine": "0.1.0-alpha.3"` (installed `package.json` reports `0.1.0-alpha.3`).
- **Missing export:** installed `node_modules/@askkim/offline-pwa-engine/src/engine/binaryEncoding.ts` has `bytesToBase64Pure` at line 124, no `toBase64Url`.
- **Submodule export:** `packages/engine/src/engine/binaryEncoding.ts:146` at `54dd577`.
- **Import left unchanged:** `src/storage/cloudAppFolderSync.ts:44`, with a comment above it explaining why.
- **No import, dependency version, test, gate, `AGENTS.md`, prompt, budget, ceiling or deploy file changed.**
