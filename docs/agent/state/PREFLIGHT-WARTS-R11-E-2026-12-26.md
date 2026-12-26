SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster E (import fan-out, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-e.yaml`, id `PREFLIGHT-WARTS-R11-E-IMPORT-FANOUT`, child of the warts plan row R11. Base: `AskKim/A3-5` `main` `9d618d9a51aa2a05e94f50f3d5f204eee01c0de3` (fresh `origin/main` merged before edits).

## PART 1 — FOR HUMANS

### Change

Re-ran the audit's hook fan-out command on the merged tree: distinct module specifiers per production `src/` `.ts`/`.tsx` file, counting static `import`/`export ... from` specifiers and dynamic `import('...')` calls.

**Threshold: 20 imports.** Five hooks measured at or above it. Four were split by concern into smaller units in the same folder; `useWorkspaceStore` (66) stays whole because `src/hooks/workspaceStore/README.md` records the store assembly boundary as closed (state, setters, ports, per-slice wiring and the 205-key return contract; `storeSliceBoundary.test.ts` guards it). No public name, return shape or caller changed.

| Hook | Before | After | New units in the same folder (distinct imports) |
| --- | ---: | ---: | --- |
| `useStartupHydration` (`src/hooks/workspaceStore/`) | 24 | 13 | `startupHydrationTypes.ts` (7, types only), `startupLanding.ts` (11, landing plus deferred probes), `startupLoad.ts` (10) |
| `useHubBackupActions` (`src/components/hub/`) | 22 | 5 | `hubBackupActionTypes.ts` (7, types only), `hubBackupMessages.ts` (2), `hubBackupExportSnapshot.ts` (5), `hubBackupJsonActions.ts` (9), `hubBackupArchiveActions.ts` (11), `hubBackupImportActions.ts` (9) |
| `useExternalImporterBindings` (`src/components/external-importer/`) | 21 | 13 | `externalImporterMessages.ts` (2), `externalImporterStaging.ts` (5), `useExternalImporterArchivePreview.ts` (7), `useExternalImporterCommit.ts` (8), `useExternalImporterDiagnostics.ts` (7), `useExternalImporterSetup.ts` (6); the template helper folded into diagnostics |
| `useBreedingBindings` (`src/components/breeding/`) | 21 | 13 | `useBreedingOutcomeModal.ts` (11), `useBreedingPairingPreview.ts` (9) |
| `useWorkspaceStore` (`src/hooks/workspaceStore/`) | 66 | 66 | kept whole: documented closed store assembly boundary |

All new and touched hook/module files stay below 15 distinct imports (max 13). The split kept the public hook names, returned binding shapes and exported helpers unchanged, and changed no caller.

### Bundle trim

The first split build was 4684.46 KiB and failed `verify:chunks` at 4687 of 4686 KiB with boot 1217 of 1216 KiB. Inside the split, repeated messages, guards, reset code and export/import preparation were shared (including the encryption passphrase sentence and quota helper in hub, JSON/archive preparation helpers, pending-restore wiring and the breeding kit-count calculation). No ceiling, budget or gate was changed. Final keeper precache is 4683.05 KiB, lower than the pre-E merged-main measurement of about 4683.17 KiB, and all chunk budgets hold.

A follow-up `keeperFailureSentences` check caught two backticked comment quotations in `externalImporterMessages.ts` and the records-CSV fallback prefix in `hubBackupJsonActions.ts`; the comments lost their backticks and the fallback literal now carries its own `Try again.` with the displayed sentence unchanged.

### Checks

- `npx tsc --noEmit` — PASS.
- Focused touched tests (22 files, 331 tests) — PASS; targeted rerun after the keeper-sentence fix (3 files, 42 tests) — PASS.
- `npm run verify:test-baseline` — PASS (7414 tests, none failed).
- `npm run verify:gates` — PASS after `npx tsx scripts/list-modules.ts --write` refreshed `MODULES.md`.
- `npm run build` — PASS; keeper precache measured 121 entries / 4683.05 KiB on the merged tree (pre-E merged-main base about 4683.17 KiB; D state page reported 4683.19 KiB).
- `npm run verify:chunks` — PASS; measured 107 chunks, 575 static edges, 0 cycles, largest code chunk 367 KiB, precache 121 entries / 4686 KiB of 4686 KiB, boot 18 chunks / 1216 KiB.

## PART 2 — FOR AI / DEVELOPERS

- **Fan-out command:** one Python pass over non-test `src/**/*.{ts,tsx}` counting distinct matches of `(?:import|export)\s+(?:type\s+)?(?:[^;'"]*?\s+from\s+)?['"]([^'"]+)['"]` and `import\s*\(\s*['"]([^'"]+)['"]\s*\)` per file; it reproduces the audit's numbers (HerdScreen 43, useWorkspaceStore 66, App 38, ImportExportHubScreen 36, AnimalEditorModal 33 on the audit tree).
- **Selection:** threshold 20 captures `useWorkspaceStore` 66, `useStartupHydration` 24, `useHubBackupActions` 22, `useExternalImporterBindings` 21 and `useBreedingBindings` 21; the next hook is 18. The store is the documented closed boundary (`src/hooks/workspaceStore/README.md`, `src/hooks/__tests__/storeSliceBoundary.test.ts`, `src/hooks/__tests__/storeContract.keys.json`), so the four feature hooks were split.
- **Mechanics:** child hooks take positional arguments or a small input object and return tuples; helper modules export the same named helpers with unchanged signatures; the original hook files keep their public exports/return literals. No `as any`, `@ts-ignore`, new dependency, new script, caller edit, prompt, scorecard, deploy, budget, keep-off, `AGENTS.md` or `packages/engine` change.
- **Generated files:** `MODULES.md` was regenerated by the repo's own `scripts/list-modules.ts --write` to list the new modules (871 total non-test modules after the additions net of the folded template helper); the knowledge chapter `docs/knowledge/02-frontend.md` workspaceStore count moved 70 -> 73, `KNOWLEDGE_BASE.md` was regenerated and the generated agent primer/receipt refresh ran as the commit hook requires. All generated files are part of the change.
