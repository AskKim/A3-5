# Keeper byte lean-out — 2026-12-25

**Last-Edited Timestamp:** 2026-12-25
**Branch:** `lean/keeper-bytes-2026-12-25` from `origin/main` `26657a43e5`
**Job:** free keeper precache room from code only under the unchanged 4,661 KiB ceiling.

## PART 1 — FOR HUMANS

The keeper build started at 4,661 KiB of a 4,661 KiB ceiling. Each step moved repeated Tailwind class strings into one short-keyed `CLASSES` object so the minifier keeps one copy. No screen, text, order or behaviour changed, and `scripts/chunk-budget.json` was not edited.

| Cut | Files | Keeper precache after | Saved |
| --- | --- | --- | --- |
| Baseline | — | 4,661 KiB | — |
| Settings class strings | `src/components/settings-sync/settingsClasses.ts` and the Settings screen files | 4,651 KiB | 10 KiB |
| Hub class strings | `src/components/hub/hubClasses.ts` and the Import/Export Hub screen files | 4,637 KiB | 14 KiB |
| Development class strings | `src/components/development/developmentClasses.ts` and the Developer console screen files | 4,629 KiB | 8 KiB |
| **Total** | three cuts; no budget number changed | **4,629 KiB** | **32 KiB** |

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `26657a43e5`, `packages/engine` submodule at the pinned commit.
- **Ceiling:** `scripts/chunk-budget.json` `precacheKiB` 4,661, unchanged.
- **Measure:** keeper build (`base /`, `DEV_PAGES_REPO` and `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` unset), then `npx tsx scripts/verify-chunk-graph.ts`; both directions with `npm run verify:bundle-budget`.
- **Checks per step:** `npx tsc --noEmit`, focused tests for the touched files, `npm run verify:gates`, `npm run verify:bundle-budget`.
- **Shared class pattern:** one short-keyed `CLASSES` object per screen area, exported as `CLASSES`; files use `CLASSES.<key>` so the minifier emits one copy of each class string.
- **Tap-target gate:** `scripts/verify-a11y-targets.ts` resolves `CLASSES.<key>` from the imported classes module, so button and link controls keep their 24px check.
