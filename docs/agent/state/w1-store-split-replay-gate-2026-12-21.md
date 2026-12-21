SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# W1 store split — P1 replay gate, P2 red-first proof, P3 baseline start — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**Plan:** `AskKim/staging` `plans/workorder-w1-store-split.yaml`, rows **P1**, **P2** and the start of **P3**. **Claim:** `workorder-w1-store-split.yaml.md` (buffy). No source line in `src/hooks/useWorkspaceStore.ts`, `src/domain/sampleData.ts` or `src/components/breeding/LitterOutcomeModal.tsx` was changed for P1 or P2.

**P1 — the proof gate exists.** `src/hooks/__tests__/storeReplayGate.test.ts` boots the real `useWorkspaceStore` over the in-memory adapter and runs eight keeper flows: boot, save a parent edit, log a breeding with cascaded chores, save a litter outcome with two kits, export a backup JSON, restore it, import a breeding record the CSV path writes, and receive a cross-tab database commit from another tab. It records the ordered adapter write log, a small result object per step, and the final persisted workspace in `src/hooks/__tests__/storeReplay.fixtures.json`. ISO timestamps, generated UUIDs and device ids are normalised before comparing; everything else must match.

**P2 — the gate can fail.** With one line of `useWorkspaceStore.ts` changed on purpose (`setStatusMessage(msg)` → ``setStatusMessage(`${msg} (mutated)`)`` in `notify`), the replay gate failed and named two changed values: the `save-parent` step's status message `"Briar Updated (REPLAY-DAM-1) saved."` and the `cross-tab-commit` step's `"Another tab changed the data."`. The line was restored and the gate passed again. No mutation was committed.

**P3 — baseline, partly done.** Commands ran on `161336db5`: `npm run audit:long-functions` prints `useWorkspaceStore` 1,474 lines, `buildSampleDataForSpecies` 1,051 lines, `LitterOutcomeModal` 951 lines; `npm run verify:fast` passed; `npm run build` passed. A dev-server Chromium walk at 390x844 completed setup with the sample herd, reached `/herd/`, showed 12 sample rows, kept them after a reload, and logged 0 console errors. The 1280x900 walk reached the Home workspace with the sample data, kept it after a reload, and logged 0 console errors; its nav uses links, so that run did not open Herd. **Still open in P3:** drive add/save animal, breeding + litter outcome, and backup export/restore through the browser at both widths before P4 starts.

## PART 2 — FOR AI / DEVELOPERS

- **Gate files:** `src/hooks/__tests__/storeReplayGate.test.ts` and `src/hooks/__tests__/storeReplay.fixtures.json`.
- **Run it:** `npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`.
- **Regenerate after a deliberate behaviour change:** `UPDATE_STORE_REPLAY_FIXTURES=1 npx vitest run src/hooks/__tests__/storeReplayGate.test.ts`, then review the fixture diff in the same commit.
- **Fixture guard:** the test asserts the 8 step names in order, more than 10 adapter writes, and the two persisted breeding ids (`<uuid>` and `replay-import-breeding-1`).
- **P2 red output (excerpt):**
  - `- "statusMessage": "Briar Updated (REPLAY-DAM-1) saved."` / `+ ... "saved. (mutated)"`
  - `- "statusMessage": "Another tab changed the data."` / `+ ... "Another tab changed the data. (mutated)"`
- **P3 commands on `161336db5`:** `npm run audit:long-functions` (1,474 / 1,051 / 951); `npm run verify:fast` PASS (tsc 0, changed test 1/1, 57 gates PASS after `npm run knowledge:write`); `npm run build` PASS.
- **Browser baseline:** screenshots `docs/agent/state/w1-baseline-390.png` and `docs/agent/state/w1-baseline-1280.png`, taken on the Vite dev server with the private browser libraries from `scripts/setup-browser-libs.sh`.
- **No source move:** the three target files are unchanged; the plan's P1–P3 gate rule still holds for P4–P6.
