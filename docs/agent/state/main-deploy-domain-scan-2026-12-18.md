SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — main Deploy red: feature test domain terms (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The Deploy to GitHub Pages run `50311016879` failed in its `build` job at the
"Run domain unit tests" step on `main` tip `dbc4bcb5b`. The test
`src/domain/__tests__/alpha3ModularWiring.test.ts` scans every file under
`@engine/*` and `@features/*` for livestock terms, and it found them in two
feature test files:

- `src/features/csv-importer/__tests__/csvImporterArms.test.ts` used `Goat` and
  `Sheep` as enum test values.
- `src/features/document-export/__tests__/htmlPrintPackageArms.test.ts` used
  `Herd Report` as a print title.

Both files are schema-agnostic feature tests, so they should not name livestock
terms. The tests now use neutral values (`Alpha`, `Beta`, `Group Report`). Every
assertion is kept.

A full `npx vitest run` on fresh `origin/main` also showed
`src/components/__tests__/syncConflictHarnessPanel.render.test.tsx` failing two
timing tests under full-suite load; that file passes alone and was not changed.

## PART 2 — FOR AI / DEVELOPERS

- **Failing run:** Deploy to GitHub Pages run `50311016879`, job `155189185593`
  ("build"), step "Run domain unit tests", failed 14:06 UTC on `dbc4bcb5b`.
- **Failing check:** `alpha3ModularWiring.test.ts` line 124 domain-term scan
  over `@engine/primitives`, `@engine/storage`, `@engine/bridge` and all
  `@features/*`.
- **Changed files:** neutral test values in `csvImporterArms.test.ts` and
  `htmlPrintPackageArms.test.ts`; no rule, assertion, skip or allowlist changed.
- **Proof:** the two changed test files and `alpha3ModularWiring.test.ts` pass;
  the full suite no longer fails on the domain-term scan.
- **Branch:** `freebuff/main-deploy-domain-scan-2026-12-18`, committed and landed
  through the Merge Train.
