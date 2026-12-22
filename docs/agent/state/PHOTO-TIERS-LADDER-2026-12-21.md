SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Photo tiers and the measured ladder — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Row:** `workorder-mvp-transfer-importers-and-photos.yaml` row T3, parts (b) and (c), on `AskKim/A3-5` only. Part (a), deleting the 25-percent photo estimate, was already landed by Dana on 2026-12-21 (`7111ce6cc`, merge `7e973ea00`). No other row, no `AskKim/Pedigree` change, no gate or ceiling raise.

**Base:** fresh `origin/main` from `AskKim/A3-5`, `3ead7dbb0`, merged forward to `origin/main` `20066a76f` before landing because `T3-POINTER-SENTENCE-1` (commit `d773a3f80`) had landed the Tier 2 pointer sentence `Measured limits: see the device ladder.` on the same card and tests. Keeper build on the merged tree after this row (`assets/index-BDcj2vTQ.js`): boot 23 chunks / 1,241,923 B (1212.8154 KiB), ceiling 1,242,112 B unchanged (189 B headroom); the `origin/main` merge also changed boot, so the row's exact byte delta is not isolated. Before this row on `3ead7dbb0`: boot 1,242,079 B. Dev preview: 115 chunks / 673 static edges, exactly at the unchanged 673 edge ceiling; earlier drafts added six edges and failed the Merge Train, so the policy lives on the already-imported photo port and `DeviceCapabilityCard` keeps local wording constants.

## PART 1 — FOR HUMANS

**What changed:** On Tier 1 (very small phone) animal photos are off the way a hidden module is off: the add-photo controls are gone and one plain sentence says why, while existing photos, captions, primary choice, delete and every basic action stay. Tiers 2 to 5 keep photos. The tier card now always shows a small measured-ladder table with blank counts until the owner row `device-real-device-smoke` runs, and the record-limit line says the limit comes from that ladder.

**Exact keeper-visible words:**

- Photo-off sentence, on the Tier 1 card, Settings storage panel, animal profile gallery and animal editor: `Photos are off on this device because it has very little memory, and photos can make the app slow or close.`
- Ladder note under the workload profile on tiers whose profile has no pointer sentence (Tiers 1, 3, 4, 5): `Record limits come from a measured ladder; see the table below.` Tier 2 already carries the landed sentence `Measured limits: see the device ladder.` from `T3-POINTER-SENTENCE-1`, so the card does not repeat the note there.
- Tier 1 active label on the card: `Low-memory protection active (Photos off · 3-Gen default)` (Tier 2 keeps `Compact photos`).
- Table heading: `Measured ladder`. Table note: `The numbers stay blank until one photo-heavy workspace is run on the oldest device and more animals are added until the app cracks.`

**Measured ladder table (shown on the tier card):**

| Device tier | Animals | Photos | Result |
| --- | --- | --- | --- |
| Very small phone (Tier 1) | — | — | Waiting for the owner row device-real-device-smoke |
| Everyday phone (Tier 2) | — | — | Waiting for the owner row device-real-device-smoke |
| Modern phone (Tier 3) | — | — | Waiting for the owner row device-real-device-smoke |
| Powerful phone (Tier 4) | — | — | Waiting for the owner row device-real-device-smoke |
| Desktop / tablet (Tier 5) | — | — | Waiting for the owner row device-real-device-smoke |

The blank counts are deliberate: no number is invented, and no keeper-facing string carries the old 25-percent photo estimate. The remaining `25%` strings in `src/` are genetics and inbreeding/zoom values, not photo capacity.

**Where the photo-off cut appears:**

- Tier card (`DeviceCapabilityCard`): sentence under the main caution, ladder note and table, and the active low-memory status line says `Photos off`.
- Settings storage panel (`StorageMemorySection`): the image optimization profile control and its hint are replaced by the one sentence on Tier 1; other tiers keep the control unchanged.
- Animal profile gallery (`AnimalPhotoGallery`): on Tier 1 the file picker, drop-to-add, `+ Add Photos` button and empty-state add button are gone; the one sentence appears instead. Existing photos still open, change primary, change caption and delete.
- Animal editor (`AnimalEditorModal` / `AnimalEditorPhotoSection`): on Tier 1 the `+ Choose photos` control, file input and staged strip are replaced by the one sentence; the rest of the form and save/delete actions are unchanged.

**Red-first test:** Added `turns photos off on a low-tier phone, says why, and shows the measured ladder with blank measured numbers` in the existing `src/components/__tests__/DeviceCapabilityCard.test.tsx`. On the unfixed tree it failed with `AssertionError: expected 'Phone · up to about 1,000 recordsUp t…' to contain 'Photos are off on this device because…'`; after the change it passes.

**Checks:**

- Focused tests: 7 files / 179 tests pass (`deviceCapability.test.ts`, `DeviceCapabilityCard.test.tsx`, `animalPhotoGalleryEdges.render.test.tsx`, `animalEditorModal.render.test.tsx`, `animalEditorModalRefusals.render.test.tsx`, `settingsAndSyncScreenFlows.render.test.tsx`, `economicsLedger.render.test.tsx`).
- `npm run lint` (tsc --noEmit) PASS.
- `npm run verify:gates` PASS (53 gates; coverage floor is not part of this command).
- `npm run verify:bundle-budget` PASS in both directions: dev preview 115 chunks / 673 static edges / 134 precache entries / 4961 KiB and 23 boot chunks; keeper 107 chunks / 627 static edges / 0 cycles, precache 127 entries / 4633 KiB, boot 23 chunks / 1213 KiB (1,241,923 B under the 1,242,112 B ceiling). No ceiling or budget raised.
- `npm run knowledge:write`, `list-modules --write`, `verify-inventory --write` and `regen:agent-config` were run for the generated docs.

**What was not tested / still open:**

- No browser walk of the Tier 1 UI in this landing; the rendered sentences and missing add controls are covered by focused tests, not by a 390x844 or 1280x900 screenshot walk.
- No real low-memory phone, installed PWA or non-Chromium browser. The real count/photo numbers wait for the owner row `device-real-device-smoke`.
- Did not run the full test suite or coverage floor; only the focused files and gates/build/chunks above.
- Keeper-visible words still need Bea's read, as the row requires.

## PART 2 — FOR AI / DEVELOPERS

- **Policy helpers:** `src/app/ports/imageOptimizer.ts` exports `PHOTO_OFF_DEVICE_SENTENCE`, `PHOTO_MEASURED_LADDER_NOTE`, `PHOTO_LADDER_WAITING_TEXT`, `photosAreOffForTier(tier)`, `photosAreOffForAssessment(assessment)`, `photoOffNoticeForAssessment(assessment)` and `photoOffNoticeForCurrentDevice()`. The threshold is Tier 1 only. The gallery and animal editor already import that photo port, so this adds no new static chunk edge; `src/domain/photoMaintenance.ts` is unchanged.
- **Detection path:** `src/storage/webImageOptimizer.ts` exports `detectCurrentDeviceTier()` (returns the current `tier`); `src/app/ports/imageOptimizer.ts` re-exports it so gallery and editor components stay on an app port rather than importing a storage singleton. `webImageOptimizer` already has the static edge to the detector, so no new edge is added. Components apply `photoOffNoticeForAssessment({ tier: detectCurrentDeviceTier() })`. `StorageMemorySection` uses its passed assessment. `DeviceCapabilityCard` uses its passed assessment and keeps a local copy of the three wording constants, so it adds no chunk edge either.
- **Tier card:** `DeviceCapabilityCard.tsx` renders the sentence when the assessment is photo-off, adds the ladder note under `workloadProfile`, renders the always-visible `Measured ladder` table with `—` counts and `PHOTO_LADDER_WAITING_TEXT` for all five tiers, and changes the active status line to `Photos off` on Tier 1.
- **Gallery/editor:** `AnimalPhotoGallery` accepts optional `photosOff` (defaults to the current-device detection), guards `processFiles` and `onDrop`, hides the file input and add buttons, and shows the sentence in the empty state or under the header when existing photos remain. `AnimalEditorPhotoSection` accepts `photosOff`; `AnimalEditorModal` computes the current notice, passes it down, and returns early from `handleSelectModalPhotos`. The optimizer itself is not guarded, so import/restore and existing Tier 1 optimizer tests keep working.
- **Tests:** the red-first test now passes; updated the Tier 1 active-label expectation; added `shows the photo-off sentence and offers no add control on a low-tier phone` in `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` using the `photosOff` prop; four existing optimizer mocks use `importOriginal` and return `detectCurrentDeviceTier: () => 5`. No new test file or test path. The card test is the low-tier assessment proof: Tier 1 gets the sentence and Tiers 2 to 5 keep photos.

- Device Setup Check card starts collapsed during onboarding (steps 1 and 3) at every width by Dana's call, 2026-12-22; wording unchanged.
