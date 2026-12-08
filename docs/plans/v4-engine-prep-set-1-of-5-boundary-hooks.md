# V4 Engine Prep Set — Part 1 of 5: Boundary Hook Cleanup (`useKeyboardInset` & `useSpeciesReset`)

- **Set:** `v4-engine-prep` (Part 1 of 5 — **Post-Alpha-3 / V4 work**)
- **Precondition:** **Do NOT run until `0.1.0-alpha.3` (V3) is tagged/released.** Run **first** in the V4 prep sequence (right **before** the V4 engine repo split in `docs/plans/handoff-v4-engine-extraction.yaml`).
- **Next in set:** `docs/plans/v4-engine-prep-set-2-of-5-diagnostic-sink-and-event-bus.md`

---

## Prompt (copy/paste)

```text
TASK (V4 — Post-Alpha-3 Pre-Split Prep, Part 1/5): Fix the two hook boundary placements before the V4 engine repo split — move the generic `useKeyboardInset` hook into extractable `src/utils/` and move the Pedigree-specific `useSpeciesReset` hook out of `src/utils/` into `src/hooks/`.

PRECONDITION: `0.1.0-alpha.3` (V3) has been released. This is V4 pre-split prep work.

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. If behind `origin/main`, merge `origin/main` first; if working tree is dirty, stop and report.
4. NEVER use `as any`, `@ts-ignore`, or `@ts-expect-error`, and keep `npm run lint:code` (`oxlint`) clean.
5. NEVER edit `prompts/master_system_prompt.md`, `src/main.tsx`, `src/App.tsx`, `index.html`, `.github/workflows/deploy-pages.yml`, `.github/workflows/release.yml`, or the `release` branch.
6. Every moved/new `.ts` file MUST keep `@license` / `SPDX-License-Identifier: AGPL-3.0-or-later`, `PART 1 — FOR HUMANS` above `PART 2 — FOR AI / DEVELOPERS`, zero domain terms in `src/utils/`, and zero upward imports from `src/utils/` into `@domain`, `@app`, `src/storage`, `src/hooks`, or `src/components`.

SMALL-MODEL EXECUTION RULES (Hydrogen & below):
- Read <= 80-line slices with `rg -n`; NEVER open `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, or `/import/`.
- Touch ONLY the files named in `EXACT CHANGES` below (no side-quest refactoring).
- During edits run `npm run verify:layers && npm run verify:engine && npm run verify:extraction`; run full verification once at the end.

EXACT CHANGES:

1. Move `src/hooks/useKeyboardInset.ts` -> `src/utils/useKeyboardInset.ts`:
   - Locate all imports of `useKeyboardInset` across `src/` (including tests) via `rg -n "useKeyboardInset" src/`.
   - Move `src/hooks/useKeyboardInset.ts` to `src/utils/useKeyboardInset.ts` (update its PART 2 path comment to `src/utils/useKeyboardInset.ts` and note it is V4-extractable with zero domain/content dependencies).
   - **BOOT-LOCK GUARDRAIL (`src/App.tsx`):** `src/App.tsx` is SHA-256 locked in `BOOT_ENTRY_LOCK_CHECKSUMS` and imports `./hooks/useKeyboardInset`. Do NOT edit `src/App.tsx`; leave a 1-line re-export shim in `src/hooks/useKeyboardInset.ts` (`export * from '../utils/useKeyboardInset';` with dual-audience header) until a sanctioned boot-file update, and update all non-locked imports/tests (moving `src/hooks/__tests__/useKeyboardInset.test.ts` to `src/utils/__tests__/useKeyboardInset.test.ts`).

2. Move `src/utils/useSpeciesReset.ts` -> `src/hooks/useSpeciesReset.ts`:
   - Locate all imports of `useSpeciesReset` across `src/` (including tests) via `rg -n "useSpeciesReset" src/`.
   - Move `src/utils/useSpeciesReset.ts` to `src/hooks/useSpeciesReset.ts` (update its PART 2 path comment to `src/hooks/useSpeciesReset.ts` and note it is Pedigree content-layer glue kept out of the V4 engine split).
   - Update all import paths in `src/` (including moving `src/utils/__tests__/useSpeciesReset.test.ts` to `src/hooks/__tests__/useSpeciesReset.test.ts`).

3. Update READMEs & regenerate derived ledgers:
   - Update `src/utils/README.md` and `src/hooks/README.md` so every module in each folder is named (`verify:readmes` & `audit:docs -- --check` require this).
   - Regenerate derived files:
     - `npx tsx scripts/list-modules.ts --write`
     - `npx tsx scripts/verify-inventory.ts --write`
     - `npm run knowledge:write`

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates` (must pass `verify:layers`, `verify:engine`, `verify:extraction`, `verify:modules`, `verify:readmes`, `verify:inventory`, `audit:docs`).
2. Run `npm run verify:coverage` (full Vitest suite + coverage floors).
3. Run `npm run build && npm run verify:chunks && npm run verify:hidden-omission`.
4. Check `git status --short` — ensure no stray/untracked files or `/tmp` scratch remain.
5. Commit (e.g. `refactor(v4-prep): move useKeyboardInset to utils and useSpeciesReset to hooks`) and land via `npm run land`.
6. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
7. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
