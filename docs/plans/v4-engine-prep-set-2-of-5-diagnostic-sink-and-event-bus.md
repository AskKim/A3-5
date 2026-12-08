# V4 Engine Prep Set — Part 2 of 5: `IDiagnosticSink` & `IEngineEventBus` Surfaces

- **Set:** `v4-engine-prep` (Part 2 of 5 — **Post-Alpha-3 / V4 work**)
- **Precondition:** **Do NOT run until `0.1.0-alpha.3` (V3) is tagged/released** and Part 1 has landed on `main`. Run **before** the V4 engine repo split.
- **Previous in set:** `docs/plans/v4-engine-prep-set-1-of-5-boundary-hooks.md`
- **Next in set:** `docs/plans/v4-engine-prep-set-3-of-5-schema-migrator.md`

---

## Prompt (copy/paste)

```text
TASK (V4 — Post-Alpha-3 Pre-Split Prep, Part 2/5): Add two foundational content-agnostic surfaces to `@engine/primitives/` before the V4 engine split: `IDiagnosticSink` (structured warning/telemetry sink) and `IEngineEventBus` (typed pub/sub bus promised by `src/features/featureModule.interface.ts`).

PRECONDITION: `0.1.0-alpha.3` (V3) is released and Part 1 of `v4-engine-prep` is on `origin/main`.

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

1. Create `src/engine/primitives/diagnosticSink.ts` (V4 diagnostic surface):
   - Export types:
     - `DiagnosticLevel = 'info' | 'warn' | 'error'`
     - `DiagnosticEvent { readonly level: DiagnosticLevel; readonly category: string; readonly message: string; readonly timestampUtc?: string; readonly context?: Readonly<Record<string, unknown>>; }`
     - `IDiagnosticSink { log(event: DiagnosticEvent): void; }`
   - Export `NOOP_DIAGNOSTIC_SINK: IDiagnosticSink` and `createBufferedDiagnosticSink(maxEntries = 100)` (bounded ring buffer returning `{ sink: IDiagnosticSink; entries(): readonly DiagnosticEvent[]; clear(): void }`) for pure/testable usage.
   - Include V4 pre-split context in PART 2 header.

2. Create `src/engine/primitives/engineEventBus.ts` (V4 cross-feature event surface):
   - Export types:
     - `EngineEventMap = Record<string, unknown>`
     - `EngineEventListener<TPayload> = (payload: TPayload) => void`
     - `IEngineEventBus<TEvents extends EngineEventMap = EngineEventMap>`:
       - `on<K extends keyof TEvents>(event: K, listener: EngineEventListener<TEvents[K]>): () => void`
       - `once<K extends keyof TEvents>(event: K, listener: EngineEventListener<TEvents[K]>): () => void`
       - `emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void`
       - `clear(): void`
   - Export `createEngineEventBus<TEvents extends EngineEventMap = EngineEventMap>(sink?: IDiagnosticSink): IEngineEventBus<TEvents>`:
     - Snapshot listeners before iterating so `unsubscribe` inside a listener never skips the next listener.
     - Isolate listener exceptions in `try/catch`: forward errors to `sink?.log({ level: 'error', category: 'event-bus', ... })` so one broken subscriber cannot break other subscribers.
   - Include V4 pre-split context in PART 2 header.

3. Export both modules from `src/engine/primitives/index.ts` (which is already re-exported by `src/engine/index.ts`).
   - Also extend `FeatureLifecycleContext` in `src/features/featureModule.interface.ts` with optional `readonly diagnostics?: IDiagnosticSink;` and `readonly eventBus?: IEngineEventBus;` (importing types from `@engine/primitives`), so `IFeatureModule` fulfills its PART 2 comment contract.

4. Add unit tests in `src/engine/__tests__/diagnosticSinkAndEventBus.test.ts`:
   - Test `NOOP_DIAGNOSTIC_SINK` and `createBufferedDiagnosticSink` (bounding / eviction of oldest entries, `clear()`).
   - Test `createEngineEventBus`: `on`/`emit`, unsubscribe function, `once` firing only once, listener exception isolation forwarding to `IDiagnosticSink`, and `clear()`.

5. Update `src/engine/README.md` (and `src/engine/primitives/README.md` if present) to name `diagnosticSink.ts` and `engineEventBus.ts`.
6. Regenerate derived files:
   - `npx tsx scripts/list-modules.ts --write`
   - `npx tsx scripts/verify-inventory.ts --write`
   - `npm run knowledge:write`

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates` (must pass `verify:engine`, `verify:extraction`, `verify:layers`, `verify:modules`, `verify:readmes`, `verify:dual-audience`, `audit:docs`).
2. Run `npx vitest run src/engine/__tests__/diagnosticSinkAndEventBus.test.ts`.
3. Run `npm run verify:coverage` (full suite + coverage floors).
4. Run `npm run build && npm run verify:chunks && npm run verify:hidden-omission`.
5. Check `git status --short` — ensure zero stray/untracked files or `/tmp` scratch remain.
6. Commit (e.g. `feat(engine): add V4 IDiagnosticSink and IEngineEventBus surfaces`) and land via `npm run land`.
7. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
8. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
