SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R11 cluster A (hook split, 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Order:** `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25-a.yaml`, id `PREFLIGHT-WARTS-R11-A-HOOK-SPLIT`, child of the warts plan row R11. Base: `AskKim/A3-5` `main` `9e3907b83`.

## PART 1 — FOR HUMANS

### Change

Three bloat sites split by concern with no behaviour, props, render, keeper-word or return-shape change. Each new hook keeps the same state names in the caller through destructuring, so no caller changed.

- `src/components/HerdScreen.tsx` split into three new hooks under `src/components/herd/`:
  - `useHerdBreedFilters.ts` (31 lines, 4 state values): breed/sex/age filters and breed-menu refs.
  - `useHerdCareLogForm.ts` (90 lines, 17 state values): quick cage-side care-log form state and `resetLogFields`.
  - `useHerdPrintState.ts` (115 lines, 14 state values): print preview, certificate and batch print state.
- `src/components/settings-sync/useSettingsSyncBindings.tsx` split into two new hooks:
  - `useSettingsSyncFormState.ts` (127 lines, 29 state values): settings form, modal and save-notice state.
  - `useSettingsCalendarImportState.ts` (49 lines, 9 state values): Google Calendar import and event-preview state.
- `src/components/breeding/useBreedingBindings.tsx` split into two new hooks:
  - `useBreedingLoggerForm.ts` (53 lines, 12 state values): pairing logger form state.
  - `useBreedingOutcomeFormState.ts` (98 lines, 22 state values): outcome modal litter, ultrasound and task state.

### Before and after counts

| Site | File lines | State values | Effects | Hook/component length |
| --- | --- | --- | --- | --- |
| `src/components/HerdScreen.tsx` | 1923 -> 1826 | 44 -> 9 | 14 -> 14 | 1742 -> 1642 |
| `src/components/settings-sync/useSettingsSyncBindings.tsx` | 895 -> 857 | 40 -> 2 | 3 -> 3 | 813 -> 773 |
| `src/components/breeding/useBreedingBindings.tsx` | 1234 -> 1206 | 42 -> 8 | 7 -> 7 | 1036 -> 1006 |

State values are `useState` declarations in the file; hook/component length is lines from its `export function` line to end of file. Effects are `useEffect(` calls in the file; all effects stay in the original files.

### Checks

- `npx tsc --noEmit` — PASS.
- Touched-area unit tests (12 files, 379 tests) — PASS.
- `npm run verify:test-baseline` — PASS (7409 tests after merging fresh `origin/main` `f17463645`, none failed).
- `npm run verify:gates` — PASS (every gate green).
- `npm run verify:landing-tree` — PASS before push.

### Commits (one concern each)

1. `refactor(herd): split herd breed filter state into its own hook (R11-A)`
2. `refactor(herd): split care log form state into its own hook (R11-A)`
3. `refactor(herd): split print preview and certificate state into its own hook (R11-A)`
4. `refactor(settings): split settings form and modal state into its own hook (R11-A)`
5. `refactor(settings): split calendar import and event preview state into its own hook (R11-A)`
6. `refactor(breeding): split pairing logger form state into its own hook (R11-A)`
7. `refactor(breeding): split outcome modal form state into its own hook (R11-A)`
8. `style: compact extracted hook destructuring (R11-A)`

## PART 2 — FOR AI / DEVELOPERS

All seven new files are small custom hooks under existing component folders. They export named functions returning `as const` tuples that the host file destructures positionally with the original state/setter names (tuple returns avoid duplicating ~220 property keys in the minified bundle and keep keeper precache inside budget: 4683 KiB of 4686 KiB). Types are imported from the existing domain modules. No new dependency, no `as any`, no `@ts-ignore`, no new script, no caller changes, no gate/cap/ceiling/boot/engine/deploy/`AGENTS.md` edits. The state declarations are `useState` calls moved verbatim except the breeding logger initial flags, which now take `noMales` / `noFemales` booleans derived in the caller from `males.length === 0` / `females.length === 0`.
