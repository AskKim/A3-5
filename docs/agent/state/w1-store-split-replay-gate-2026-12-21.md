SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# W1 store split — P1 replay gate, P2 red-first proof, P3 baseline, P4 first slice — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**Plan:** `AskKim/staging` `plans/workorder-w1-store-split.yaml`, rows **P1**, **P2**, **P3** (repo-provable part) and **P4** (first safe slice). **Claim:** `workorder-w1-store-split.yaml.md` (buffy). No line in `src/domain/sampleData.ts` or `src/components/breeding/LitterOutcomeModal.tsx` was changed. In `src/hooks/useWorkspaceStore.ts` only one inline block moved (P4 below): one effect and its ref now live in `src/hooks/workspaceStore/useFeedAutoPurge.ts`.

**P1 — the proof gate exists.** `src/hooks/__tests__/storeReplayGate.test.ts` boots the real `useWorkspaceStore` over the in-memory adapter and runs eight keeper flows: boot, save a parent edit, log a breeding with cascaded chores, save a litter outcome with two kits, export a backup JSON, restore it, import a breeding record the CSV path writes, and receive a cross-tab database commit from another tab. It records the ordered adapter write log, a small result object per step, and the final persisted workspace in `src/hooks/__tests__/storeReplay.fixtures.json`. ISO timestamps, generated UUIDs and device ids are normalised before comparing; everything else must match.

**P2 — the gate can fail.** With one line of `useWorkspaceStore.ts` changed on purpose (`setStatusMessage(msg)` → ``setStatusMessage(`${msg} (mutated)`)`` in `notify`), the replay gate failed and named two changed values: the `save-parent` step's status message `"Briar Updated (REPLAY-DAM-1) saved."` and the `cross-tab-commit` step's `"Another tab changed the data."`. The line was restored and the gate passed again. No mutation was committed.

**P3 — baseline.** Commands ran on `161336db5`: `npm run audit:long-functions` prints `useWorkspaceStore` 1,474 lines, `buildSampleDataForSpecies` 1,051 lines, `LitterOutcomeModal` 951 lines; `npm run verify:fast` passed; `npm run build` passed. Headless Chromium walks: at 390x844 setup finished with the sample herd, `/herd/` showed 12 sample rows, reload kept them, 0 console errors; at 1280x900 the Home workspace showed the sample data, reload kept it, 0 console errors. Screenshots `docs/agent/state/w1-baseline-390.png` and `w1-baseline-1280.png`.

**P3 — the two existing browser scripts do not run green before any W1 source change.** On the pre-P4 tree, `npm run verify:click-through` failed all three journeys at the same point: after setup the app landed on `"All Species — The Free Pedigree Project"`, while the script expects `Dashboard` or `Herd`. `npm run screens:walk -- --origin http://127.0.0.1:3008 --checks all` passed `bundle-hash` and then timed out finding the Herd search box. Both scripts expect the older first-run landing; this is a product/script mismatch on `main`, not a W1 finding. The keeper UI walk (add/save an animal, breeding + litter outcome, backup export/restore at 390x844 and 1280x900) was requested from the owner and is tracked as row P3b in the plan. It does not block P4, on the owner's word of 2026-12-21.

**P4 — first safe slice: feed-tag auto-purge trigger.** The once-per-session `feedAutoPurgeRanRef` and the 2.5 s `useEffect` that calls `runFeedTagBiosecurityAutoPurge` moved out of the `useWorkspaceStore` body into `src/hooks/workspaceStore/useFeedAutoPurge.ts`. The call sits at the same place, right after `useShowAndFeedActions`; the slice runs `useRef` then `useEffect` in the same order, with the same four guard conditions, the same window check, the same 2.5 s timer, the same hidden-tab skip and the same dependency list. `useWorkspaceStore` body: 1,474 → 1,454 lines (`npx tsx scripts/count-long-functions.ts`). No state was reordered, added or removed, and no setter, `sliceCorePorts` member, wiring call or return key moved. Stop point: the remaining inline effects and callbacks in the hook body touch state/ref ownership or the call sequence and were not moved.

## PART 2 — FOR AI / DEVELOPERS

- **Gate files:** `src/hooks/__tests__/storeReplayGate.test.ts` and `src/hooks/__tests__/storeReplay.fixtures.json`.
- **Run it:** `npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`.
- **Regenerate after a deliberate behaviour change:** `UPDATE_STORE_REPLAY_FIXTURES=1 npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`, then review the fixture diff in the same commit.
- **Fixture guard:** the test asserts the 8 step names in order, more than 10 adapter writes, and the two persisted breeding ids (`<uuid>` and `replay-import-breeding-1`).
- **P4 slice:** `src/hooks/workspaceStore/useFeedAutoPurge.ts`; README hook-map row added; `normalizeFeedPurgeWindowDays` import moved with the code; `docs/knowledge/02-frontend.md` module count 66 → 67; `MODULES.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` regenerated (`list-modules.ts --write`, `knowledge:write`, `regen:agent-config`).
- **P4 checks (working tree, before landing):** `tsc --noEmit` 0; `storeReplayGate` + `storeContract` + `storeSliceBoundary` 3 files / 6 tests pass; `workspaceStoreFacadeResiduals2` + `showAndFeedActions` 2 files / 32 tests pass; `verify:fast` PASS (57 gates); `build` PASS; `verify:chunks` PASS; Vite preview Chromium walk at 390x844 and 1280x900: setup → `My Workspace — All Species`, `/herd/` shows 1 `Copper Creek Firestorm` row and 1 `Add Rabbit` control, reload keeps the row, 0 console/page errors.
- **P3 scripts on the pre-P4 tree:** `verify:click-through` FAIL (3/3 journeys, landing title `All Species — The Free Pedigree Project`); `screens:walk` FAIL (bundle-hash PASS, then Herd search fill timeout). Not caused by W1 source.
- **No other source move:** `sampleData.ts` and `LitterOutcomeModal.tsx` unchanged.
