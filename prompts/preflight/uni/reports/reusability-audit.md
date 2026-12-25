# Reusability Audit | 2026-12-25T06:50:00Z | freebuff | sweep-alpha4-main-2026-12-25 @ 10e732051

## Verdict
Already done PASS (flagged=0 unresolved=0)

## Inventory
Re-run on `main` commit `10e732051` (newest `origin/main`, 2026-12-25; refreshes the same-day `9bf8663c7` run across 48 changed Phase-A scope files, including the Home split into `src/components/home/*`) on branch `sweep-alpha4-main-2026-12-25`. Report-only sweep step: no source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy-file or live-repo change.

Checks run:
- `npm run -s verify:layers` — exit 0: 0 allowlisted legacy, 0 new; 824 non-test files across 2 roots (`src`: 724, `packages/engine/src`: 100); 0 circular module imports.
- `npm run -s verify:engine` — exit 0.
- `npm run -s verify:extraction` — exit 0: isolated `packages/engine/src/{engine,features,utils}` compiled with zero domain/app/storage files; 80 test files / 971 tests passed.
- `npm run -s verify:static` (`verify:contrast` + `verify:facades`) — exit 0: contrast 130 pairs, lowest 3.16:1; 336 component files reach the store through the facades.
- `npm run -s verify:modules` — exit 0: 109 framework/non-content + 714 content-specific modules (823 total), synced.
- `npm run -s scan:duplicate-helpers` — exit 0: COUNT 4 helper-name groups with different bodies (`detectCurrentDeviceTier`, `fail`, `plural`, `walk`; 2-3 sites each in `src/` only; scanner does not walk `packages/engine`), down from 62 in the previous report.
- `npm run -s lint` (`tsc --noEmit`) — exit 1, NOT A PASS: local clone fault (`node_modules` engine `0.1.0-alpha.4` vs pinned `0.1.0-alpha.5`; missing alpha.5 type options). Not a repo source change and not counted as a pass.
- `npm run -s verify:chunks` — carried from `9bf8663c7`, not rerun here: exit 0 on existing dist.

Static measurements:
- Shared surfaces: `packages/engine/src` (100 non-test files) and `src/utils` (11 non-test production files); engine pin submodule `packages/engine` `c169fd1` (alpha.5), package dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.5`.
- Prior findings remain closed on this tip: `formatUtcStamp` and `sliceUtf16Safe` import from `@engine/*`; shared source has no livestock/pedigree terms; no unguarded host globals in shared primitives.
- `verify:extraction` proves the engine surface compiles and tests standalone with no Pedigree layer (80 files / 971 tests).
- Duplicated line count removed this run: 0 (report-only refresh; no new copy found; 4 name-collision helper groups remain listed above).

Estimated Reusability: 100% — engine package (100 non-test files, 971 isolated tests) compiles standalone; app facades keep 336 component files off concrete stores; no open full-copy duplication found.

## Unresolved

(none — no reusability defect opened on this tip; 4 divergent helper-name groups remain tracked by the scanner and the existing LOW debt)

Triage family: `REUSABILITY` is **not declared** in `manifest.coverage.triage`, so `_triage.md` was left untouched. Exact line for the owner: `REUSABILITY: PASS (0 CRIT, 0 HIGH, 0 MED, 0 LOW, score 100) — 2026-12-25 -> prompts/preflight/uni/reports/reusability-audit.md`.

Checks that could not run here (not presented as passes): `npm run lint` (stale local `node_modules` engine alpha.4 vs pinned alpha.5); full `npm run verify` (`verify:gates`, `verify:coverage`, `verify:test-baseline`); build-only/browser gates (`npm run build`, `verify:hidden-omission`, `verify:reflow-browser`, `verify:click-through`). This is a static audit; the landing/CI gates own those suites.

## Files Changed
`prompts/preflight/uni/reports/reusability-audit.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
