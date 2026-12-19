SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Animal record keeper walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked the animal record as a keeper at 390 × 844 and 1280 × 900 on a production build served
locally from the merged branch tree (`fd03e5b16`, based on `origin/main` `a87e5766d` plus the copy
fix). Both workspaces started empty with Rabbit only (`Animal Record Walk 390` and
`Animal Record Walk 1280`): add Juniper (`ARW-001`), save, open her record, edit the cage from
`Hutch H-01` to `Hutch H-02`, save again. Findings are in
[`docs/agent/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md).

**One copy-truth fix landed on the branch, commit `c2c73cac5`.** The blank Save refusal said
`Name and tattoo are required` although only the name is required and the tattoo field is marked
optional; it now says `An ear tattoo is optional and can be added later.` The red-first test in
`src/components/herd/__tests__/editorValidation.test.ts` failed on the old copy and passed after
the change; `390-06`, `1280-06` and `390-18` (`Solo` saved with no tattoo) show the screen.

**Everything else is an OPEN finding for Kim and was left alone:**

- Edit save confirmation can vanish because a second identical toast shares the first save's
  5-second timer (390-17 vs 1280-17; code anchors in the findings page).
- `Save Rabbit` sits below the fold at both widths; the 1280 × 900 footer is clipped (784 px
  internal scroll at 390; 82 px at 1280).
- Record shows `Weight 4 lb 8 oz` above `Weights, Show Legs & Care Journal (0 entries)` and
  `No care or weight entries yet.`
- Weight label `Weight (decimal lbs)` disagrees with the default `lbs / oz` unit picker.
- Herd Status, `Unknown / Foundation` parents, `Show Legs Won` and `Ownership Classification`
  remain unexplained jargon.
- Owner is silently prefilled with the workspace name; onboarding does not say so.

**What passed:** empty Herd door; add modal fields, both optional sections opening, save toast
`Juniper (ARW-001) saved.`, Herd counts and row; record content; `Edit Juniper` preload; cage edit
and header update; no unreachable section; no sideways scroll; 0 console/page errors at both
widths. A real phone keyboard, touch, screen reader, another browser and other species were not
checked.

**Screenshots:** 34 PNG files under
[`docs/agent/state/animal-record-walk-2026-12-15/`](./animal-record-walk-2026-12-15/), named in
the findings page.

**Checks** (re-run on the merged tree `a280a06cb`): focused test red first exit 1 (1 failed /
3 passed) then exit 0 (4 passed); `npx tsc --noEmit` exit 0; `npm run build` exit 0 (entry
380.78 kB, precache 128 entries / 4412.38 KiB); `npm run verify:chunks` PASS (108 chunks, 620
static edges, 0 cycles, largest code chunk 372 KiB, boot 25 chunks / 1204 KiB);
`npm run verify:gates` PASS.

## PART 2 — FOR AI / DEVELOPERS

### The six state fields

- **Chat and plan:** chat `cf6c49a4867b35d088d193cd`, branch
  `freebuff/cf6c49a4867b35d088d193cd`; ad-hoc AR keeper walk (no plan file). Started on `main`
  `62b187687`; merged `origin/main` `a87e5766d` in `fd03e5b16` (walk tree), then `origin/main`
  `7f0cc5c66` in `a280a06cb` (final tree; checks re-run); copy fix `c2c73cac5`.
- **Done:** walked add → save → open record → edit → save at 390 × 844 and 1280 × 900 on the
  production build (`http://127.0.0.1:3015`, no dev banner); fixed the blank-save sentence and
  its red-first test; captured 34 screenshots and the JSON measurements; wrote the dated findings
  page and this state page.
- **In flight:** none; the branch is ready to land through the Merge Train on a green
  `origin/main`.
- **Waits on whom:** Kim's decision on the six open findings (toast timer reset; save footer
  placement; weight vs journal; weight label/unit; jargon; Owner default). Nothing blocks the
  landing of the copy fix and docs.
- **Files touched:** `src/domain/models/animalEditorGuards.ts`,
  `src/components/herd/__tests__/editorValidation.test.ts`, regenerated `KNOWLEDGE_BASE.md`,
  `docs/agent/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`,
  `docs/agent/state/animal-record-walk-2026-12-15.md`, `docs/README.md`, and
  `docs/agent/state/animal-record-walk-2026-12-15/*.png` (34 files), plus the `bo` wire entry.
  No ceiling, gate, budget, allowlist or protected file was changed.
- **Next exact step:** land with `npm run land` only if `origin/main` CI is green; append the
  `bo` wire entry with `npm run wire:append -- --author bo ...` and land the wire/doc commit if
  the first landing succeeds. No further code change is pending.
