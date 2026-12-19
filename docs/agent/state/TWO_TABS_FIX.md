SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — two tabs, the same animal

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for the job that fixes the two-tab data loss. Another agent can pick it up
from this page alone.

- **Which chat and plan.** The chat that owns this working copy, on its own branch. There is no
  `docs/plans/` file: the job came as a direct request, so the request is the plan. The goal is
  [`TWO_TABS.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/TWO_TABS.md), phone-test defect 4.
- **What was already true.** The editor path landed on `main` before this run (`604c71fc9`,
  `f19453a11`): two editor saves on the same animal stop the second one and say so. Driven in two
  real tabs at 390 on the built app, tab B kept its typing and showed *This animal changed in
  another tab. Reload to see the newer version, then make your change again. Changed here too:
  Name.* with **Reload This Animal** and **Overwrite With My Edits**, and the device kept tab A's
  name.
- **What this run fixes.** The remaining silent path: a whole-record save that does not come from
  the editor — the profile's **Mark Attention Resolved** and **Save Inferred Alleles**. It used the
  tab's copy and replaced whatever the other tab had just saved. The store's save path now compares
  it with the copy the other tab wrote: a field only the other tab changed is kept, and a field both
  changed writes nothing and says so in the toast.
- **What is in flight.** The landing. The code, the six checks and these pages are on the branch.
- **What waits on whom.** Waits on nobody.
- **The files touched.** `src/hooks/workspaceStore/useAnimalsCrud.ts`,
  `src/hooks/__tests__/twoTabsSameAnimal.test.ts`, `docs/agent/findings/TWO_TABS.md`,
  `AskKim/buffy` `agent/PHONE_TEST_LIST.md`, this page.
- **The next exact step.** `npm run land`, then confirm the commit is on `origin/main` and update
  the phone list's build line with the landed tip.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan.** This working copy's chat branch. No `docs/plans/` file: the job arrived as a
direct request, and the plan is the request itself. The goal is
[`TWO_TABS.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/TWO_TABS.md): the same animal saved in two tabs must not lose the
earlier save in silence.

**Done in this run.**

- `saveAnimalAction` (`src/hooks/workspaceStore/useAnimalsCrud.ts`) remembers the record this tab had
  on screen before its pre-write sync (`loadedAnimal`) and uses it as the merge base when a draft
  carries no `_concurrentBase`. The existing `mergeConcurrentAnimalEdit` then runs unchanged:
  - a field only the other tab changed is kept, and the toast appends
    `Merged concurrent updates (<labels>).`;
  - a field changed in both, on a one-click save, writes nothing and notifies
    `Not saved. Another tab changed it.`;
  - the editor path keeps its `ConcurrentEditConflictError`, its inline warning and its two buttons.
- Six checks in `src/hooks/__tests__/twoTabsSameAnimal.test.ts`; the two new ones fail on the old
  code (the stale save returned `'shared-1'` and the other tab's rename was gone) and pass now.
  95 tests green across that file plus `animalsCrud`, `animalsCrudResiduals`, `animalEditor.deep.render`
  and `animalProfileView.render`.
- No stored shape change: the comparison uses the existing `_rev` and `updatedAt`.

**Cost, measured.** Keeper entry chunk, base `/`: 380,777 B without the change and 380,923 B with it,
+146 B, against main's 372 KiB ceiling (380,928 B) — 5 B of slack. `verify:chunks` PASS, no ceiling
raised, no lazy split, no new boot chunk. The first draft cost 284 B and went over by 130 B after
`main` re-recorded 372; the toast was shortened to fit rather than the ceiling raised.

**Seen in a browser.** Built app, served from `dist/`, Chromium at 390 × 844, two tabs in one
context:
- the editor walk above (before and after this change: unchanged, already honest);
- `Mark Attention Resolved` with no other tab involved still saves and clears the banner (toast
  `Copper Creek Firestorm (NZR-201) saved.`), so the one-click path did not regress;
- the one-click *stale* merge/refusal was not driven in a browser: the other tab's commit event
  reloads the screen before a scripted click lands. It is proven by the two store checks.

**Still not compared, and named.** `addCareLogAction`, `commitBenchEntryAction`,
`useEntityAdapters` (archive, cage, status writes) and the child row a parent link writes all build
an animal row from the tab's own snapshot and call `adapter.saveAnimal` directly; they do not pass
through `saveAnimalAction`. A stale one of those can still revert another tab's field. The next
step is to give each the same base-and-merge treatment. `TWO_TABS.md` says the same.

**The adapter still stores what it is given.** It is a writer, not a conflict engine; the version
comparison lives in the store's save.

**Next exact step.** `npm run land`; then `git fetch origin main` and confirm this branch's commit is
an ancestor of `origin/main`, and update the phone list's build line with the landed tip.
