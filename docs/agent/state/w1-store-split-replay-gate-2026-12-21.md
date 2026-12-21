SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# W1 store split — P1 replay gate, P2 red-first proof, P3 baseline, P4 first slice — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**Plan:** `AskKim/staging` `plans/workorder-w1-store-split.yaml`, rows **P1**, **P2**, **P3** (repo-provable part) and **P4** (first safe slice). **Claim:** `workorder-w1-store-split.yaml.md` (buffy). No line in `src/domain/sampleData.ts` or `src/components/breeding/LitterOutcomeModal.tsx` was changed. In `src/hooks/useWorkspaceStore.ts` only one inline block moved (P4 below): one effect and its ref now live in the show and feed slice, `src/hooks/workspaceStore/useShowAndFeedActions.ts`.

**Landing status.** Docs landed first as merge `2bb9efd40` (docs-only). The P4 code was parked twice by the Merge Train as `failed-1797817965095-99d46af4e` (01:52:45 UTC) and `failed-1797818504986-99d46af4e` (02:01:44 UTC) with `dev precache: 4958KiB exceeds the 4957KiB budget`. Cause: `main` alone measured exactly 4957 KiB, and the first P4 version put the tree 34 bytes over the 4957 KiB boundary. The trim below brought the tree to 4957 KiB with 53 bytes to spare, and the P4 branch then landed through the Merge Train. No ceiling was moved.

## PART 2 — FOR AI / DEVELOPERS

- **Gate files:** `src/hooks/__tests__/storeReplayGate.test.ts` and `src/hooks/__tests__/storeReplay.fixtures.json`.
- **Run it:** `npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`.
- **Regenerate after a deliberate behaviour change:** `UPDATE_STORE_REPLAY_FIXTURES=1 npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`, then review the fixture diff in the same commit.
- **Fixture guard:** the test asserts the 8 step names in order, more than 10 adapter writes, and the two persisted breeding ids (`<uuid>` and `replay-import-breeding-1`).
- **P4 slice:** inside `src/hooks/workspaceStore/useShowAndFeedActions.ts`; its README hook-map row updated; no new module (count stays 66); `MODULES.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` regenerated (`list-modules.ts --write`, `knowledge:write`, `regen:agent-config`).
- **Budget check on the merged tree:** before the trim, `npm run verify:bundle-budget` -> dev preview 4958 KiB FAIL (5,076,004 B against the 5,075,968 B boundary), keeper PASS. After the trim: dev preview `134 entries / 4957 KiB` PASS (5,075,915 B, 53 B slack), keeper `127 entries / 4606 KiB` PASS. `main` `b56fa3834` alone: dev preview 4957 KiB PASS. No ceiling, budget or re-record file touched.
- **P4 checks (working tree, before landing):** `tsc --noEmit` 0; `storeReplayGate` + `storeContract` + `storeSliceBoundary` + `workspaceStoreFacadeResiduals2` + `showAndFeedActions` 5 files / 38 tests pass; `verify:fast` PASS (57 gates); `verify:bundle-budget` PASS (dev 4957 KiB, keeper 4606 KiB; see above); Vite preview Chromium walk at 390x844 and 1280x900: setup → `My Workspace — All Species`, `/herd/` shows 1 `Copper Creek Firestorm` row and 1 `Add Rabbit` control, reload keeps the row, 0 console/page errors.
- **P3 scripts on the pre-P4 tree:** `verify:click-through` FAIL (3/3 journeys, landing title `All Species — The Free Pedigree Project`); `screens:walk` FAIL (bundle-hash PASS, then Herd search fill timeout). Not caused by W1 source.
- **No other source move:** `sampleData.ts` and `LitterOutcomeModal.tsx` unchanged.
