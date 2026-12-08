# V4 Engine Prep Set — Part 5 of 5: `AppRouteDescriptor` Surface & Set Cleanup

- **Set:** `v4-engine-prep` (Part 5 of 5 — **Post-Alpha-3 / V4 work**)
- **Precondition:** **Do NOT run until `0.1.0-alpha.3` (V3) is tagged/released** and Parts 1–4 have landed on `main`. Run **before** the V4 engine repo split (`docs/plans/handoff-v4-engine-extraction.yaml`).
- **Previous in set:** `docs/plans/v4-engine-prep-set-4-of-5-content-importer-exporter.md`

---

## Prompt (copy/paste)

```text
TASK (V4 — Post-Alpha-3 Pre-Split Prep, Part 5/5): Extend `@engine/primitives/appConfig.ts` with generic `AppRouteDescriptor` + route resolution helpers (completing the 5 pre-split V4 surfaces), record a settled `docs/decisions/decisions.json` row for the V4 engine surface contracts, and delete the completed `v4-engine-prep-set-*-of-5-*.md` files.

PRECONDITION: `0.1.0-alpha.3` (V3) is released and Parts 1–4 of `v4-engine-prep` are on `origin/main`.

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. Merge `origin/main` if behind; stop if dirty.
4. NEVER use `as any`, `@ts-ignore`, or `@ts-expect-error`, and keep `npm run lint:code` clean.
5. NEVER edit `prompts/master_system_prompt.md`, `src/main.tsx`, `src/App.tsx`, `index.html`, `.github/workflows/deploy-pages.yml`, `.github/workflows/release.yml`, or the `release` branch.
6. Zero domain/livestock terms (`pedigree`, `animal`, `rabbit`, `herd`, `breed`, `species`, etc.) and zero DOM/React/app imports anywhere in `src/engine/`.
7. Preserve `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` headers and zero fixed `/tmp/...` paths.

SMALL-MODEL EXECUTION RULES (Hydrogen & below):
- Read <= 80-line slices with `rg -n`; NEVER open `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, or `/import/`.
- Touch ONLY the files named in `EXACT CHANGES` below (no side-quest refactoring).
- During edits run `npm run verify:layers && npm run verify:engine && npm run verify:extraction`; run full verification once at the end.

EXACT CHANGES:

1. Extend `src/engine/primitives/appConfig.ts` (V4 route/shell descriptor surface — keep all existing exports untouched):
   - Add optional `readonly ownerId?: string` to `AppModuleRegistration` so parent-child ownership (`MODULE_OWNERS`) is expressible in the engine contract without Pedigree-specific maps, and update `isModuleEnabled` to walk `ownerId` with a visited-set cycle guard.
   - Export `AppRouteDescriptor`:
     - `readonly id: string`
     - `readonly moduleId?: string` (optional link to `AppModuleRegistration.id`; when present, hidden modules automatically disable the route; when omitted, the route is a shell route and always enabled)
     - `readonly title: string`
     - `readonly deepLinkable: boolean`
     - `readonly requiresSelection?: boolean`
   - Extend `IAppConfiguration` with `readonly routes?: readonly AppRouteDescriptor[]`.
   - Export pure helpers:
     - `isRouteEnabled(config: IAppConfiguration, routeId: string): boolean` (false if unknown; true if `moduleId` is omitted; otherwise delegates to `isModuleEnabled(config, route.moduleId)`).
     - `listVisibleDeepLinkRoutes(config: IAppConfiguration): readonly AppRouteDescriptor[]` (returns enabled routes where `deepLinkable === true`).
     - `formatAppDocumentTitle(config: IAppConfiguration, routeId?: string): string` (returns `${route.title} — ${config.metadata.appName}` when an enabled route is found, else `config.metadata.appName`).
   - Add a V4 pre-split comment noting this surface prepares generic deep-link routing, route memory, and document-title formatting for V4 engine adopters.

2. Add unit tests in `src/engine/__tests__/appConfigRoutes.test.ts`:
   - Test `isModuleEnabled` with `ownerId` (active owner, hidden owner, cycle guard).
   - Test `isRouteEnabled` with active vs hidden `moduleId` and shell route without `moduleId`.
   - Test `listVisibleDeepLinkRoutes` filtering out hidden-module routes and non-deep-linkable routes.
   - Test `formatAppDocumentTitle` for valid route, hidden/unknown route, and omitted route.

3. Add ONE settled decision row to `docs/decisions/decisions.json` (using today's real `YYYY-MM-DD` date):
   - `id`: `"<YYYY-MM-DD>-v4-engine-public-surfaces"`
   - `decidedOn`: `"<YYYY-MM-DD>"`
   - `decision`: `"The V4 extractable engine exposes five standard host-to-engine surfaces before repo extraction: IDiagnosticSink, IEngineEventBus, ISchemaMigrator, IContentImporter/IContentExporter, and AppRouteDescriptor in @engine/*, with zero content-domain terms."`
   - `why`: `"Defining and testing all host/engine contracts inside one repo before the V4 split prevents cross-repo version-bump churn and ships @engine v0.1.0 with a stable public API."`
   - `level`: `"gated"`
   - `status`: `"active"`
   - `where`: `"src/engine/index.ts"`
   - `gate`: `"verify:engine"`
   - `invariants`:
     - `{ "filePath": "src/engine/primitives/index.ts", "requiredSubstrings": ["diagnosticSink", "engineEventBus", "appConfig"] }`
     - `{ "filePath": "src/engine/storage/index.ts", "requiredSubstrings": ["schemaMigrator.interface"] }`
     - `{ "filePath": "src/engine/codecs/index.ts", "requiredSubstrings": ["contentCodec.interface"] }`

4. Regenerate derived files:
   - `npx tsx scripts/list-modules.ts --write`
   - `npx tsx scripts/verify-inventory.ts --write`
   - `npm run knowledge:write`

5. Self-cleanup — delete all five completed `v4-engine-prep` prompt files:
   - `git rm docs/plans/v4-engine-prep-set-1-of-5-boundary-hooks.md docs/plans/v4-engine-prep-set-2-of-5-diagnostic-sink-and-event-bus.md docs/plans/v4-engine-prep-set-3-of-5-schema-migrator.md docs/plans/v4-engine-prep-set-4-of-5-content-importer-exporter.md docs/plans/v4-engine-prep-set-5-of-5-route-descriptors.md`

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates` (must pass `verify:engine`, `verify:extraction`, `verify:layers`, `verify:decisions`, `verify:knowledge-base`).
2. Run `npx vitest run src/engine/__tests__/appConfigRoutes.test.ts src/domain/__tests__/verifyDecisions.test.ts`.
3. Run `npm run verify:coverage` (full suite + coverage floors).
4. Run `npm run build && npm run verify:chunks && npm run verify:hidden-omission`.
5. Check `git status --short` — ensure zero stray/untracked files or `/tmp` scratch remain.
6. Commit (e.g. `feat(engine): add V4 AppRouteDescriptor surface and close V4 prep set`) and land via `npm run land`.
7. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
8. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
