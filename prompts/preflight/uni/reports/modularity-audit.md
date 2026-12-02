# Modularity Check | 2026-12-02 | freebuff

## Verdict

PASS — no layer-direction violation, import cycle, allowlist entry or misplaced shared type was
found in this run. Estimated Modularity: 94% — 1,351 non-test modules across eight layers form a
3,748-edge import graph with zero cycles, both ratchets are empty, and the isolated
engine/features/utils compile contains no domain, app or storage file.

## Inventory

| Check | Command | Exit | Result |
| --- | --- | --- | --- |
| Layer direction + DOM globals in pure layers | `npm run -s verify:layers` | 0 | `0 allowlisted legacy violation(s), 0 new; component→storage coupling 0/0` |
| Isolated engine/features/utils compile | `npm run -s verify:engine` | 0 | engine, features and utils compile with zero domain/app/storage files |
| Extraction rehearsal | `npm run -s verify:extraction` | 0 | isolated tree compiles with zero domain/app/storage files |
| Naming (pre-rename brand spelling) | `npm run -s verify:naming` | 0 | 2,251 tracked files clean |
| Module inventory | `npm run -s verify:inventory` | 0 | every non-test source file classified |
| Facade contracts | `npm run -s verify:facades` | 0 | no stale re-export shim |
| Build + chunk graph | `npm run build`, `npm run -s verify:chunks` | 0 | 120 chunks, 663 static edges, 0 distinct cycles; budgets held |
| Source-level import cycles (this step) | `node /tmp/src-cycles.mjs` (AST-lite import graph, aliases resolved) | 0 | `files=1351 edges=3748 cycles=0` |
| Shared types consumed from lower layers | `grep -rn "from '@components" src/{domain,storage,hooks,engine,features,utils,app}` | 0 matches | no lower layer imports UI; no component-owned type is shared downward |
| Sibling-feature isolation | `grep -rn "from '@features/" src/features` | 0 cross-feature | the one match is `features/reminders/__tests__` importing its own package barrel |

Ratchets: `scripts/layer-allowlist.json` = 0 entries; `scripts/chunk-cycle-allowlist.json` = 0
entries; `scripts/ui-storage-coupling-budget.json` = 0/0 used. Nothing is being carried by an
exemption.

Layers inspected (non-test `.ts`/`.tsx`): `engine` 50, `features` 21, `utils` 21, `app` 44,
`storage` 85, `hooks` 142, `components` 184, `domain` 1,127. `audit-layers.ts` scans all eight,
including `hooks/` and `components/`, and enforces the UI→storage seam through `@app` ports rather
than `storage` singletons.

Gate honesty: `verify:chunks` proves *chunk* acyclicity in `dist/`, which is not the same claim as
source-level acyclicity — the source graph above is the direct measurement, and it agrees.

## Unresolved

None.

One cross-reference, not counted here because it is a shared-code naming issue rather than a
boundary break: `src/utils/useSpeciesReset.ts` is a content-named hook in the reusable utils layer.
`reusability-check` owns that row (R-6) so it is not counted twice.

## Files Changed

None — report-only sweep.

SEVERITY: crit=0 high=0 med=0 low=0 info=0
