# V4 Engine Prep Set — Part 3 of 5: `ISchemaMigrator` Surface in `@engine/storage/`

- **Set:** `v4-engine-prep` (Part 3 of 5 — **Post-Alpha-3 / V4 work**)
- **Precondition:** **Do NOT run until `0.1.0-alpha.3` (V3) is tagged/released** and Parts 1–2 have landed on `main`. Run **before** the V4 engine repo split.
- **Previous in set:** `docs/plans/v4-engine-prep-set-2-of-5-diagnostic-sink-and-event-bus.md`
- **Next in set:** `docs/plans/v4-engine-prep-set-4-of-5-content-importer-exporter.md`

---

## Prompt (copy/paste)

```text
TASK (V4 — Post-Alpha-3 Pre-Split Prep, Part 3/5): Add the content-agnostic `ISchemaMigrator` contract and `runSafeSchemaMigration` lifecycle helper to `@engine/storage/` so V4 engine adopters can plug in domain SQLite/storage migrations behind one safety-snapshot boundary.

PRECONDITION: `0.1.0-alpha.3` (V3) is released and Parts 1–2 of `v4-engine-prep` are on `origin/main`.

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. Merge `origin/main` if behind; stop if dirty.
4. NEVER use `as any`, `@ts-ignore`, or `@ts-expect-error`, and keep `npm run lint:code` clean.
5. NEVER edit `prompts/master_system_prompt.md`, `src/main.tsx`, `src/App.tsx`, `index.html`, `.github/workflows/deploy-pages.yml`, `.github/workflows/release.yml`, or the `release` branch.
6. Zero domain/livestock terms (`pedigree`, `animal`, `rabbit`, `herd`, `breed`, `species`, etc.) and zero DOM/React/app imports anywhere in `src/engine/`.
7. Every new `.ts` file MUST include `@license` / `SPDX-License-Identifier: AGPL-3.0-or-later`, `PART 1 — FOR HUMANS` above `PART 2 — FOR AI / DEVELOPERS`, and comments explaining any non-rethrowing `catch` block.

SMALL-MODEL EXECUTION RULES (Hydrogen & below):
- Read <= 80-line slices with `rg -n`; NEVER open `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, or `/import/`.
- Touch ONLY the files named in `EXACT CHANGES` below (no side-quest refactoring).
- During edits run `npm run verify:layers && npm run verify:engine && npm run verify:extraction`; run full verification once at the end.

EXACT CHANGES:

1. Create `src/engine/storage/schemaMigrator.interface.ts` (V4 schema migration surface):
   - Export types:
     - `SchemaMigrationStep<TContext = unknown>`:
       - `readonly fromVersion: number`
       - `readonly toVersion: number`
       - `readonly description: string`
       - `migrate(context: TContext): Promise<void> | void`
     - `ISchemaMigrator<TContext = unknown>`:
       - `readonly currentVersion: number`
       - `readonly minDirectUpgradeVersion?: number`
       - `readonly steps: readonly SchemaMigrationStep<TContext>[]`
       - `writeSafetySnapshot?(fromVersion: number): Promise<void>`
       - `rollback?(fromVersion: number, error: unknown): Promise<void>`
     - `SchemaMigrationResult`:
       - `readonly status: 'up-to-date' | 'migrated' | 'newer-build-required' | 'too-old-for-direct-upgrade' | 'failed'`
       - `readonly fromVersion: number`
       - `readonly toVersion: number`
       - `readonly appliedSteps: number`
       - `readonly error?: string`
   - Export `runSafeSchemaMigration<TContext>(storedVersion: number, migrator: ISchemaMigrator<TContext>, context: TContext, sink?: IDiagnosticSink): Promise<SchemaMigrationResult>`:
     - If `storedVersion === migrator.currentVersion` -> return `'up-to-date'`.
     - If `storedVersion > migrator.currentVersion` -> return `'newer-build-required'` (never silently downgrade).
     - If `migrator.minDirectUpgradeVersion !== undefined && storedVersion < migrator.minDirectUpgradeVersion` -> return `'too-old-for-direct-upgrade'`.
     - Otherwise: call `migrator.writeSafetySnapshot?.(storedVersion)` BEFORE running sequential steps whose `fromVersion >= storedVersion && toVersion <= migrator.currentVersion` (validate step chain continuity; fail cleanly if a gap exists).
     - On any step error: log to `sink`, invoke `migrator.rollback?.(storedVersion, err)`, and return `{ status: 'failed', ... }` without leaving partial silent state.
   - Include V4 pre-split context in PART 2 header.

2. Export `schemaMigrator.interface` from `src/engine/storage/index.ts`.

3. Add unit tests in `src/engine/__tests__/schemaMigrator.test.ts`:
   - Test `up-to-date`, `newer-build-required`, `too-old-for-direct-upgrade`.
   - Test multi-step migration (`v4 -> v5 -> v6`) verifying `writeSafetySnapshot` runs BEFORE any step `migrate()`.
   - Test step failure triggers `rollback` and logs via `IDiagnosticSink`, returning `status: 'failed'`.
   - Test broken step chain (gap in `fromVersion`/`toVersion`) fails before mutating.

4. Update `src/engine/README.md` (and `src/engine/storage/README.md` if present) to name `schemaMigrator.interface.ts`.
5. Regenerate derived files:
   - `npx tsx scripts/list-modules.ts --write`
   - `npx tsx scripts/verify-inventory.ts --write`
   - `npm run knowledge:write`

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates` (must pass `verify:engine`, `verify:extraction`, `verify:layers`, `verify:modules`, `verify:readmes`, `audit:docs`).
2. Run `npx vitest run src/engine/__tests__/schemaMigrator.test.ts`.
3. Run `npm run verify:coverage` (full suite + coverage floors).
4. Run `npm run build && npm run verify:chunks && npm run verify:hidden-omission`.
5. Check `git status --short` — ensure zero stray/untracked files or `/tmp` scratch remain.
6. Commit (e.g. `feat(engine): add V4 ISchemaMigrator surface and safe migration runner`) and land via `npm run land`.
7. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
8. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
