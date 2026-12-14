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
- **What is done.** Saving the same animal in two editor tabs no longer replaces the newer record in
  silence: a field typed in both stops the save, a plain one-sentence warning keeps the typing, and a
  **Reload This Animal** button brings in the newer record. Two tabs, one animal, two saves is now a
  check that fails if that behaviour is removed.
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

- `src/hooks/__tests__/twoTabsSameAnimal.test.ts`: two tabs, one shared device, one animal. The
  same-field case must raise the conflict and write nothing; the disjoint case must keep both edits;
  two different animals must both survive; the informed overwrite must still write.
- The editor's warning is now the plain sentence plus **Reload This Animal**; typed entries stay.
- A stale guard for one-click saves was written and measured, then left out: it costs about 189 B in
  the keeper entry chunk, whose ceiling has 12 B of slack at `b9fe9b5a9` (380,916 B of 380,928 B).
  This change frees 91 B by shortening the conflict error's message. The guard and its fifth check
  wait for a lazy split; `TWO_TABS.md` says so.
- `TWO_TABS.md` rewritten to the current behaviour; `V3_TAG.md` no longer calls it un-ordered, and it
  names the one-click gap.
- No stored animal shape change: the comparison uses the existing `_rev` and `updatedAt`.

**In flight.** Nothing in the source. The run is at the commit-and-land stage.

**Waits on whom.** Waits on nobody for this commit. Two things are still not done and are named for
the next run: the one-click stale save needs the lazy split above, and a two-window test needs a
browser that authorises a second tab (the Cloud browser refused the second tab here).

**Files touched.**

- `src/domain/animalConflicts.ts` — a short plain message on the conflict error in place of the
  technical one the panel no longer shows (it freed bundle bytes).
- `src/hooks/workspaceStore/useAnimalsCrud.ts` — a comment on the version comparison; no behaviour
  change.
- `src/components/AnimalEditorModal.tsx` — plain one-sentence warning, **Reload This Animal**.
- `src/hooks/__tests__/twoTabsSameAnimal.test.ts` — the four new checks.
- `src/components/__tests__/animalEditor.deep.render.test.tsx` — expected wording and button name.
- `src/storage/__tests__/crossTabLockAndReload.test.ts` — the adapter check renamed to say what layer
  it proves.
- `docs/agent/findings/TWO_TABS.md`, `docs/agent/V3_TAG.md`, this page.

**Next exact step.** Merge `origin/main`, run `npm run verify:fast`, `npm run build` and
`npm run land`; then confirm the commit is on `origin/main` and report the new tip.
