# V4 Engine Prep Set — Part 4 of 5: `IContentImporter` / `IContentExporter` Surface

- **Set:** `v4-engine-prep` (Part 4 of 5 — **Post-Alpha-3 / V4 work**)
- **Precondition:** **Do NOT run until `0.1.0-alpha.3` (V3) is tagged/released** and Parts 1–3 have landed on `main`. Run **before** the V4 engine repo split.
- **Previous in set:** `docs/plans/v4-engine-prep-set-3-of-5-schema-migrator.md`
- **Next in set:** `docs/plans/v4-engine-prep-set-5-of-5-route-descriptors.md`

---

## Prompt (copy/paste)

```text
TASK (V4 — Post-Alpha-3 Pre-Split Prep, Part 4/5): Add the pluggable `IContentImporter` / `IContentExporter` and `ContentCodecRegistry` surface in `@engine/codecs/` so new file formats and share-intake handlers plug into one standard contract before the V4 engine split.

PRECONDITION: `0.1.0-alpha.3` (V3) is released and Parts 1–3 of `v4-engine-prep` are on `origin/main`.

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

1. Create `src/engine/codecs/contentCodec.interface.ts` (V4 pluggable importer/exporter surface):
   - Export types:
     - `ContentInputFile { readonly name: string; readonly mimeType: string; readonly bytes: Uint8Array; }`
     - `ContentImportOutcome<TResult> = { readonly ok: true; readonly formatId: string; readonly data: TResult; readonly warnings: readonly string[]; } | { readonly ok: false; readonly formatId: string; readonly reason: string; }`
     - `IContentImporter<TResult = unknown, TOptions = Record<string, unknown>>`:
       - `readonly id: string`
       - `readonly label: string`
       - `readonly acceptExtensions: readonly string[]`
       - `readonly acceptMimeTypes?: readonly string[]`
       - `canHandle(file: ContentInputFile): boolean`
       - `importContent(file: ContentInputFile, options?: TOptions): Promise<ContentImportOutcome<TResult>>`
     - `ContentExportArtifact { readonly filename: string; readonly mimeType: string; readonly bytes: Uint8Array; }`
     - `IContentExporter<TInput = unknown, TOptions = Record<string, unknown>>`:
       - `readonly id: string`
       - `readonly label: string`
       - `readonly extension: string`
       - `exportContent(input: TInput, options?: TOptions): Promise<ContentExportArtifact>`
   - Export `createContentCodecRegistry<TImport = unknown, TExport = unknown>(sink?: IDiagnosticSink)`:
     - `registerImporter(importer: IContentImporter<TImport>): void` (reject duplicate `id`)
     - `registerExporter(exporter: IContentExporter<TExport>): void` (reject duplicate `id`)
     - `resolveImporter(file: ContentInputFile): IContentImporter<TImport> | undefined`
     - `listImporters(): readonly IContentImporter<TImport>[]`
     - `listExporters(): readonly IContentExporter<TExport>[]`
     - `importFile(file: ContentInputFile, options?: Record<string, unknown>): Promise<ContentImportOutcome<TImport>>` (logs via `sink` if an importer throws unexpectedly and returns `{ ok: false, ... }` instead of crashing).
   - Include V4 pre-split context in PART 2 header.

2. Export `contentCodec.interface` from `src/engine/codecs/index.ts` and `src/engine/index.ts`.

3. Add unit tests in `src/engine/__tests__/contentCodecRegistry.test.ts`:
   - Test importer/exporter registration, duplicate-id rejection, `resolveImporter` matching, `importFile` success, unsupported format refusal, and unexpected importer exception isolation via `IDiagnosticSink`.

4. Update `src/engine/README.md` (and `src/engine/codecs/README.md` if present) to name `contentCodec.interface.ts`.
5. Regenerate derived files:
   - `npx tsx scripts/list-modules.ts --write`
   - `npx tsx scripts/verify-inventory.ts --write`
   - `npm run knowledge:write`

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates` (must pass `verify:engine`, `verify:extraction`, `verify:layers`, `verify:modules`, `verify:readmes`, `audit:docs`).
2. Run `npx vitest run src/engine/__tests__/contentCodecRegistry.test.ts`.
3. Run `npm run verify:coverage` (full suite + coverage floors).
4. Run `npm run build && npm run verify:chunks && npm run verify:hidden-omission`.
5. Check `git status --short` — ensure zero stray/untracked files or `/tmp` scratch remain.
6. Commit (e.g. `feat(engine): add V4 IContentImporter and IContentExporter codec registry surface`) and land via `npm run land`.
7. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
8. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
