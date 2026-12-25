SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# AnimalEditorModal split — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24
**Job:** first split plan in `docs/agent/findings/BIG-FUNCTION-SPLITS-2026-12-24.md` on fresh `origin/main` `14b90e778`, branch `spaghetti/animal-editor-split-2026-12-24`, `packages/engine` at `b0d65fc8`. No behaviour, wording or layout change; code moved verbatim.

## PART 1 — FOR HUMANS

`AnimalEditorModal` lost three closed blocks to three sibling files in `src/components/animalEditor/`:

| File | Lines now | What it holds | Commit |
| --- | ---: | --- | --- |
| `src/components/AnimalEditorModal.tsx` | 1,796 (was 2,126; body 1,547, was 1,792) | the form, state, save flow and remaining markup | — |
| `src/components/animalEditor/EditorWarning.tsx` | 78 | `EditorWarningAction` and `EditorWarning` | `81dcf3dd9` |
| `src/components/animalEditor/AnimalEditorFooter.tsx` | 205 | `describeDeletedAnimal` and the footer with delete flow | `d5bb26ff8` |
| `src/components/animalEditor/AnimalEditorSaveFeedback.tsx` | 241 | withdrawal status, warning boxes, concurrent-conflict and save-failure alerts | `a05d11acc` |

The modal keeps the `reloadConflictAnimal` closure, the save orchestration, the fields and `parseMoneyToCents` (still exported for `useBreedingBindings.tsx`).

## PART 2 — FOR AI / DEVELOPERS

**Module edges:** all three land in `components/animalEditor/` beside the modal, so the same-layer graph is unchanged.

**Wire entry (signed `chats`):** appended to `docs/agent/team/wire/chats.md` with `npm run wire:append -- --author chats --chat "chat id freebuff/89abd91a8cd63ac887d6ec84"`; `INDEX.md` rebuilt in the same run.

**Checks:** `npx tsc --noEmit` PASS after every extract; focused editor tests 13 files / 198 tests PASS; `npm run verify:gates` PASS; `npm run verify:bundle-budget` PASS both directions, no budget number edited.

**Bundle budget (measured before and after with `verify:bundle-budget`):**

| Direction | Before | After | Ceiling |
| --- | --- | --- | --- |
| dev preview (base `/A3-5/`) | 130 entries / 4,980 KiB, largest 370 KiB | 130 entries / 4,981 KiB, largest 370 KiB | 4,982 KiB |
| keeper (base `/`) | 122 entries / 4,648 KiB, largest 369 KiB | 122 entries / 4,650 KiB, largest 369 KiB | 4,655 KiB |

On the merged tree with main `a48b29b2f` the dev preview first measured 4,983 KiB and the Merge Train refused it; the two extract prop objects were then renamed to short keys and the unused `speciesAnimals` prop was dropped, with behaviour unchanged. After merging main `829e3c9a2` the tree measures dev preview 130 entries / 4,981 of 4,982 KiB and keeper 122 entries / 4,649 of 4,655 KiB, both PASS; no budget number edited.

**Browser proof (real headless Chromium, Playwright, keeper build base `/`, entry `assets/index-pFTIQfHw.js`, sha256 `c3da0dcf2ee0…`, loopback `127.0.0.1:3122` serving `dist/`):** persistent profile at 390 × 844, DPR 2, touch; fresh sample Rabbit workspace; opened Herd → `Copper Creek Firestorm` → Edit, changed Animal Name to `Copper Creek Firestorm QA`, pressed `Save Rabbit`; dialog closed and the name showed on the record; reloaded `/herd/`, reopened the animal and Edit, and the name field read `Copper Creek Firestorm QA`. Body scroll width 390 of 390; 0 console errors and 0 page errors. Screenshot: `docs/agent/walks/img/animal-editor-split-390.png`.

**Landing:** branch `spaghetti/animal-editor-split-2026-12-24` landed through the Merge Train; head reported at close.
