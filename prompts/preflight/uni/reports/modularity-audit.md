# Modularity Audit — 2026-12-25T06:50:00Z — freebuff — sweep-alpha4-main-2026-12-25 @ 0.1.0-alpha.4

**Base:** `10e732051` (newest `origin/main`, 2026-12-25; branch `sweep-alpha4-main-2026-12-25`; refreshes the same-day `9bf8663c7` run across 48 changed Phase-A scope files, including the Home split into `src/components/home/*`).
**Engine pin:** submodule `packages/engine` at `c169fd134e9545969fc58eef957d659212bfaf93`; `package.json` dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.5`. Local `node_modules` still holds `0.1.0-alpha.4` (clone fault, not a repo fault), so `npm run lint` fails with missing alpha.5 type options; it is recorded below as not a pass, not as a repo defect.
**Mode:** full sweep step `modularity-check` refresh, docs-only report rewrite. No source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy file or live-repo change. No `_triage.md` line was added because `manifest.coverage.triage` has no `MODULARITY` family.

## Verdict

Already done PASS (flagged=0 unresolved=0)

SCORE: 96/100 — the layer contract holds on `10e732051`: 0 directional-import violations, 0 sibling-feature imports, 0 Node built-in imports, 0 component-to-storage edges, 0 module cycles, 0 type escapes. All earlier findings remain fixed on this tip; the only unverified gate is local `lint` because the clone's `node_modules` engine copy is alpha.4 while the tree pins alpha.5.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `npm run -s verify:layers` | 0 | PASS — 0 allowlisted legacy, 0 new; 824 non-test files across 2 roots (src: 724, packages/engine/src: 100); component-to-storage 0/0; 0 circular module imports |
| `npm run -s verify:static` (`verify:contrast` + `verify:facades`) | 0 | PASS — contrast 130 pairs, lowest 3.16:1; facades 336 component files reach the store through the facades |
| `npm run -s verify:engine` | 0 | PASS (silent) |
| `npm run -s verify:extraction` | 0 | PASS — isolated engine/features/utils compiled with zero domain/app/storage files; 80 test files / 971 tests passed |
| `npm run -s verify:modules` | 0 | PASS — 109 framework/non-content + 714 content-specific modules verified and synced (823 total) |
| `npm run -s verify:inventory` | 0 | PASS — 406 listed files match the catalog; Status sentence matches (109 framework, 714 content, 823 total, engine pin c169fd1) |
| `npm run -s verify:decisions` | 0 | PASS — 144 decisions valid; every active gated invariant holds |
| `npm run -s verify:agent-config` | 0 | PASS — rules receipt current; 7 full-rule files, 15 invariants, 18 cited scripts resolve; AGENTS.md 21,212 B of 24,000 B; 11 generated files match |
| `npm run -s verify:naming` | 0 | PASS — 2,681 tracked files brand spelling clean; cold-store 2,331 tracked files clean; engine-name 5,785 tracked files, no `core` path |
| `npm run -s verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 144 decisions synced |
| `npm run -s verify:docs` | 0 | PASS — structure, licence and rule-duplication checks clean (53 rule sources, 1,141 blocks) |
| `npm run -s audit:long-functions` | 0 | 147 function bodies >250 lines (34 `.ts`, 113 `.tsx`) across 717 files; largest `HerdScreen.tsx:195` 1,718 lines |
| `npm run -s lint` (`tsc --noEmit`) | 1 | NOT A PASS — local clone fault: `node_modules` engine 0.1.0-alpha.4 vs pinned 0.1.0-alpha.5; errors name missing alpha.5 options (`allowLegacyChecksum`, `allowLegacyEnvelopeWithoutAad`, `abort`). No repo source was changed |
| `npm run -s verify:chunks` | not rerun | carried from `9bf8663c7` — PASS on existing dist; not rerun here |

### Checks not run here

- `npm run build` — not run in this step (another sweep step owns build artifacts); no fresh dist numbers are claimed.
- `npm run verify:gates`, `verify:coverage`, `verify:test-baseline` — not run by this step; coverage and test baseline stay open for the no-limit machine.

### Static structural notes

- `verify:layers` scans 824 non-test files (src 724, packages/engine/src 100); `verify:modules` counts 823 total (109 framework + 714 content); `verify:facades` sees 336 component files; `verify:inventory` catalogs 406 files.
- Engine pin moved from `b0d65fc` (alpha.4) to `c169fd1` (alpha.5 submodule) and package dependency `0.1.0-alpha.5`; local node_modules alpha.4 is a clone fault only.
- Long-function debt: 147 bodies over 250 lines across 717 files; largest `HerdScreen.tsx:195` (1,718), `AnimalEditorModal.tsx:250` (1,540), `src/App.tsx:126` (1,512), `useWorkspaceStore.ts:180` (1,459).

## Unresolved

None for modularity itself. Clone environment note: local `npm run lint` exit 1 from stale `node_modules` engine alpha.4; run `npm ci` on a clean clone to verify lint against alpha.5. Long-function debt and boot-lock shims remain tracked by their existing owners, not new findings here.

## Files Changed

`prompts/preflight/uni/reports/modularity-audit.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0

Estimated Modularity: 96% — 824 non-test files have zero layer-direction, sibling-feature, Node-built-in, component-to-storage, concrete-bridge or module-cycle violations; 0 allowlist entries, 0 type escapes; minus long-function bodies.
