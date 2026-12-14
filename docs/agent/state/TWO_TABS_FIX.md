SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — two tabs, the same animal

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for the job that fixes the two-tab data loss. Another agent can pick it up
from this page alone.

- **Which chat and plan.** The chat that owns this working copy, on its own branch. There is no
  `docs/plans/` file: the job came as a direct request, so the request is the plan. The goal is
  [`TWO_TABS.md`](../findings/TWO_TABS.md).
- **What is done.** A save built on an animal that another tab changed is now refused, the keeper is
  told in one plain sentence, and a **Reload This Animal** button brings in the newer record. The
  check that fails without this fix was written first.
- **What is in flight.** Nothing in the source. The work is at the commit-and-land step.
- **What waits on whom.** Waits on nobody, except a real two-window test: the Cloud browser allowed
  its first tab and blocked the second, so that test is still not done.
- **The files touched.** The animal-save action, the two domain helpers, the editor warning, three
  test files, and the two docs pages that described this shape.
- **The next exact step.** Merge `origin/main`, run `npm run verify:fast`, `npm run build` and
  `npm run land`, then confirm the commit is on `origin/main` and report the new tip.

## PART 2 — FOR AI / DEVELOPERS

The six fields, stated for a brief.

**Chat and plan.** Chat branch `freebuff/cb4cf399417d8ac36af5d252` in this working copy. No
`docs/plans/` file: the job arrived as a direct request, and the plan is the request itself. The goal
is [`TWO_TABS.md`](../findings/TWO_TABS.md): the same animal edited in two tabs must not lose the
earlier save in silence.

**Done.**

- The failing check was written first: `refuses a stale same-animal save, keeps the earlier tab’s
  version, and tells the keeper` in `src/hooks/__tests__/twoTabsSameAnimal.test.ts`. It failed on the
  unfixed tree (`expected 'shared-1' to be null`).
- The fix: `saveAnimalAction` keeps the record the tab loaded, then compares it with the device's copy
  after the pre-write sync (`animalRecordMovedOn`) and refuses a whole-record save that would replace
  a newer animal. The keeper is told with `STALE_ANIMAL_WRITE_MESSAGE`.
- Plain wording and a **Reload This Animal** button in the editor's warning; typed entries stay.
- `TWO_TABS.md` rewritten to the current behaviour; `V3_TAG.md` no longer calls it open or un-ordered.
- No stored animal shape change: the guard reads the existing `_rev` and `updatedAt`.

**In flight.** Nothing in the source. The run is at the commit-and-land stage.

**Waits on whom.** Waits on nobody for the code. The two-window test the findings page says has never
been done is still not done: the Cloud browser authorised its first tab and refused the second, so
the proof is the Node checks.

**Files touched.**

- `src/domain/animalConflicts.ts` — `STALE_ANIMAL_WRITE_MESSAGE`, `animalRecordMovedOn`.
- `src/hooks/workspaceStore/useAnimalsCrud.ts` — read the loaded record before the sync; refuse a
  stale same-animal save.
- `src/components/AnimalEditorModal.tsx` — plain one-sentence warning, **Reload This Animal**.
- `src/hooks/__tests__/twoTabsSameAnimal.test.ts` — the four new checks.
- `src/components/__tests__/animalEditor.deep.render.test.tsx` — expected wording and button name.
- `src/storage/__tests__/crossTabLockAndReload.test.ts` — the adapter check renamed to say what layer
  it proves.
- `docs/agent/findings/TWO_TABS.md`, `docs/agent/V3_TAG.md`, this page.

**Next exact step.** Merge `origin/main`, run `npm run verify:fast`, `npm run build` and
`npm run land`; then confirm the commit is on `origin/main` and report the new tip.
