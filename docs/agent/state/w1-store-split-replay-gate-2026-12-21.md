SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# W1 store split — P1 replay gate, P2 red-first proof, P3 baseline, P4 first slice — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**Plan:** `AskKim/staging` `plans/workorder-w1-store-split.yaml`, rows **P1**, **P2**, **P3** (repo-provable part) and **P4** (first safe slice). **Claim:** `workorder-w1-store-split.yaml.md` (buffy). No line in `src/domain/sampleData.ts` or `src/components/breeding/LitterOutcomeModal.tsx` was changed. In `src/hooks/useWorkspaceStore.ts` only one inline block moved (P4 below): one effect and its ref now live in the show and feed slice, `src/hooks/workspaceStore/useShowAndFeedActions.ts`.

**Landing status.** Docs landed first as merge `2bb9efd40` (docs-only). The P4 code was parked twice by the Merge Train as `failed-1797817965095-99d46af4e` (01:52:45 UTC) and `failed-1797818504986-99d46af4e` (02:01:44 UTC) with `dev precache: 4958KiB exceeds the 4957KiB budget`. Cause: `main` alone measured exactly 4957 KiB, and the first P4 version put the tree 34 bytes over the 4957 KiB boundary. The trim below brought the tree to 4957 KiB with 53 bytes to spare, and the P4 branch landed through the Merge Train as merge `e0c696f0008b7ac4c8cd2a35d78898988b82d26e` on 2026-12-21 at 02:26:37 UTC (queue `queue-1797819958403-1176d0ce1`, source commit `3fb4295c0`). No ceiling was moved.

**P3b — keeper walk run in headless Chromium (2026-12-21).** On fresh profiles at 390x844 and 1280x900, over the built app served from `dist/` with service workers blocked. Every journey passed at both widths with 0 console or page errors:
1. Setup with the sample herd: landing title `My Workspace — All Species` (both widths).
2. Herd: `Add Rabbit` (the sample-data dialog offered `Keep both`), name `W1 Walk Doe <width>`, `Save Rabbit`, then `Save Anyway` on the no-breed warning. Row visible, reload, row still visible (both widths).
3. Breeding: `Log Kindling / Counts`, date today, live 3, stillborn 2, Kits box ticked, `Save Outcome`. Dialog closed; Herd `Kits (n)` chip went 0 -> 1 (both widths).
4. Backup export and restore: `Timestamped Full Backup (.JSON)` downloaded 597,328 bytes (390) and 597,329 bytes (1280); `Restore / Replace (.JSON / .ZIP)` opened the inline `Pre-Restore Inspector` in Replace mode; `Confirm & Replace App Data` ran; Herd still showed `Copper Creek Firestorm` and the added rabbit (both widths).
**Needs Kim (one step only):** the native OS file-picker dialog and the backup file landing on a real disk. Headless Playwright feeds the file to the file chooser event and reads the browser-managed download; it cannot judge the real dialog or the real Downloads folder. Every other step ran in the page itself.

**P5 — `buildSampleDataForSpecies` slice attempted, then stopped.** Extracted `attachAncestors` into a module-level pure helper `attachSampleAncestors(deps, params)` and shared the repeated ancestor code/notes strings. `buildSampleDataForSpecies` dropped from 1,051 to 971 lines; 8 test files / 42 tests passed (all `sampleData*` suites plus `storeReplayGate`), `tsc` 0. The dev preview precache measured 5,079,350 B = 4961 KiB, 3,382 B over the fixed 4957 KiB boundary (main has 53 B slack). Cutting 3.4 KiB without changing behaviour or moving the ceiling was not possible in this slice, so the change was reverted and nothing was landed for P5.

**P5 headroom cut — HTML minify (2026-12-21, landed on its own).** `vite.config.ts` now minifies the built `index.html` before the CSP hashes are added: HTML comments and layout whitespace are removed while `script`/`style`/`pre`/`textarea` blocks stay byte-for-byte, and the `PRERENDER_*` markers stay for the prerender pass. `dist/index.html` fell from 20,515 B to 16,852 B. On the dev preview build (base `/A3-5/`, `GITHUB_REPOSITORY` and `DEV_PAGES_REPO` set, `npm run verify:bundle-budget`), the non-data precache fell from 5,079,737 B to 5,076,074 B (-3,663 B): `4958 KiB` against the current `4961 KiB` ceiling, 3,990 B slack. The P5 attempt's +3,382 B now fits with 608 B spare. No ceiling, budget, gate or source move changed; keeper precache fell with the same HTML cut.

## PART 2 — FOR AI / DEVELOPERS

- **Gate files:** `src/hooks/__tests__/storeReplayGate.test.ts` and `src/hooks/__tests__/storeReplay.fixtures.json`.
- **Run it:** `npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`.
- **Regenerate after a deliberate behaviour change:** `UPDATE_STORE_REPLAY_FIXTURES=1 npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`, then review the fixture diff in the same commit.
- **Fixture guard:** the test asserts the 8 step names in order, more than 10 adapter writes, and the two persisted breeding ids (`<uuid>` and `replay-import-breeding-1`).
- **P4 slice:** inside `src/hooks/workspaceStore/useShowAndFeedActions.ts`; its README hook-map row updated; no new module (count stays 66); `MODULES.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` regenerated (`list-modules.ts --write`, `knowledge:write`, `regen:agent-config`).
- **Budget check on the merged tree:** before the trim, `npm run verify:bundle-budget` -> dev preview 4958 KiB FAIL (5,076,004 B against the 5,075,968 B boundary), keeper PASS. After the trim: dev preview `134 entries / 4957 KiB` PASS (5,075,915 B, 53 B slack), keeper `127 entries / 4606 KiB` PASS. `main` `b56fa3834` alone: dev preview 4957 KiB PASS. No ceiling, budget or re-record file touched.
- **P4 checks (working tree, before landing):** `tsc --noEmit` 0; `storeReplayGate` + `storeContract` + `storeSliceBoundary` + `workspaceStoreFacadeResiduals2` + `showAndFeedActions` 5 files / 38 tests pass; `verify:fast` PASS (57 gates); `verify:bundle-budget` PASS (dev 4957 KiB, keeper 4606 KiB; see above); Vite preview Chromium walk at 390x844 and 1280x900: setup → `My Workspace — All Species`, `/herd/` shows 1 `Copper Creek Firestorm` row and 1 `Add Rabbit` control, reload keeps the row, 0 console/page errors.
- **P3 scripts on the pre-P4 tree:** `verify:click-through` FAIL (3/3 journeys, landing title `All Species — The Free Pedigree Project`); `screens:walk` FAIL (bundle-hash PASS, then Herd search fill timeout). Not caused by W1 source.
- **P3b walk evidence:** temporary Playwright script over `dist/` (removed after the run); results: setup ok, add+save+reload ok, litter outcome ok, backup export ok, restore ok, 0 console errors at both widths.
- **P5 headroom cut checks:** `npm run verify:bundle-budget` PASS in both directions (dev preview 134 entries / 4958 KiB, keeper 127 entries / 4606 KiB); exact non-data precache 5,076,074 B of the 5,080,064 B (4961 KiB) ceiling, 3,990 B slack; `npx tsc --noEmit` 0; `npx vitest run src/__tests__/builtServiceWorker.test.ts src/__tests__/serviceWorker.test.ts` 52 tests pass; `src/domain/__tests__/promptsCatalog.test.ts`, `src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx`, `src/app/__tests__/hiddenOmissionPages.test.ts` 22 tests pass; `npm run verify:gates` PASS. The inline boot guard and CSP script hashes still match; `dist/index.html` has no HTML comments except the six `PRERENDER_*` markers. No ceiling, budget, gate, boot lock or source move changed.
- **No other source move:** `LitterOutcomeModal.tsx` unchanged; `sampleData.ts` unchanged on `main`.
