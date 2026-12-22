# AR-8 B7 — isolated typecheck, stranded tests, chunk and CI paths (2026-12-22)

## PART 1 — FOR HUMANS

V4 row `B7` was the last row of the plan. The framework now type-checks with no Vite or app type
packages, its two stranded pure tests live beside the framework code they test, and the build and
CI path rules also match an `@engine/*` package outside `src/engine/`.

## PART 2 — FOR AI / DEVELOPERS

### What changed

- `tsconfig.engine.json` sets `"types": []`. Because the isolated profile then has no Vite
  `ImportMeta.env` declaration, `src/engine/importMetaEnv.d.ts` supplies the minimal ambient
  `ImportMetaEnv` fields (`BASE_URL`, `MODE`, `DEV`, `PROD`, `SSR`, optional
  `VITE_BUILD_COMMIT`) that match Vite's base members so the app profile still merges cleanly.
- Moved `src/domain/__tests__/binaryEncoding.test.ts` to
  `src/engine/__tests__/binaryEncoding.test.ts`, and moved
  `src/components/__tests__/printPreviewHelpers.test.ts` to
  `src/features/document-export/__tests__/printPreviewHelpers.test.ts`. Both already imported
  `@engine/*`, `@features/*` and `@utils/*`, so no test logic changed.
- Widened the `storage-sqlite`, `storage-sync` and `domain-foundations` regexes in
  `vite.config.ts` `codeSplitting.groups` from physical paths under `src/engine/` to match both that physical
  path and `@engine/*` outside `src/engine/` (for example `@engine/storage/crossTabSync.ts`,
  `@engine/render/htmlDocument.ts`, `@engine/primitives/appConfig.ts`).
- Updated `.github/workflows/ci.yml` `schema-globs`: dropped the missing old
  `src/storage/sqliteWasmStorageAdapter.ts` path and added
  `src/engine/storage/sqliteOpfsVfsAdapter.ts` beside the existing engine SQLite adapter schema
  path.
- Updated `docs/knowledge/06-platform-build-release.md` and
  `docs/knowledge/07-engineering-system.md` to record the moved tests, the widened chunk groups
  and the CI schema paths.
- Full coverage also surfaced five integration drifts: scrubbed domain words from the moved
  `printPreviewHelpers` fixtures so the framework domain-term scan accepts the feature test;
  added the missing `@features/google-calendar` row to `src/app/engineExtractionReport.ts`;
  added `configureGoogleCalendarClient` to the `calendarExportAndGoogleSync` app-client mock; and
  matched the header Settings button's current `min-h-11` class token in
  `moduleGating.render.test.tsx` (11 × 4 px = 44 px, the same 44/38 px target); and
  isolated the `sampleDataNudges` scrollIntoView spy on `HTMLElement.prototype` with its original
  descriptor restored, so another suite's prototype stub cannot shadow it in a shared full run.


#Plan status: rows B1–B7 of `handoff-v4-barrel-and-import-cleanup` are complete; the
`AskKim/staging` plan file can be deleted.

## Checks

- `npm run lint` PASS
- `npm run verify:engine` PASS with `"types": []`
- New-location tests: both suites PASS
- `npm run verify:gates` PASS
- `npm run verify:coverage` PASS
- `npm run build` PASS
- `npm run verify:chunks` PASS
- `npm run verify:hidden-omission` PASS
