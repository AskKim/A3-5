SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — plan reconcile: workorder-after-tag-tidy, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Doc-check/bookkeeping pass on fresh `origin/main` `4db37b0f5`. I picked
`docs/plans/workorder-after-tag-tidy.yaml` because its goal and PHASE A row quote 2026-12-15 file
counts that are now wrong, and three rows name files or a findings page that no longer exist at
those paths on today's tree.

I corrected only the proven counts, paths and the boot-chunk figure, each dated 2026-12-19. All 29
rows stay `[TODO]`: the plan waits for the V3 tag (Kim's call), and the later rows wait on Kim's or
Bea's word. I closed no row, started no work, and added no claim. This plan has no `claimed_by:`
marker and no claim file in `docs/plans/claims/`.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and branch:** `freebuff/a598081882abded4577ebf76`; docs-only bookkeeping pass.
- **Base:** fresh `origin/main` `4db37b0f5` (fetched before edits); merged current main `cd876c1aa` as merge `1f61f670d` before landing, and the counts below were rechecked on `1f61f670d`.
- **Changed lines and proof:**
  - **goal** — current counts on 2026-12-19 by `git ls-files` on `1f61f670d`: 5,017 tracked files;
    `docs/agent` 1,925 files (1,647 state files, 177 findings); `docs/screenshots` 726. The old
    4,133 / 1,416 / 1,180 / 111 / 481 numbers match `git ls-tree -r --name-only 10664298f` and
    are kept as the 2026-12-15 history.
  - **FIRST AFTER TAG row (`src/App.tsx` offline banner)** — boot ceiling corrected from 25 to 29
    boot chunks on 2026-12-19; `scripts/chunk-budget.json` has `maxChunks: 29` and `maxKiB: 1213`,
    and `npm run verify:plan-freshness` measured boot 29 / 1213 KiB. The byte ceiling 1,242,112 B
    is unchanged.
  - **PHASE A — docs/agent/state row** — current counts by `git ls-files` on 2026-12-19:
    `docs/agent/state` 1,647 files; rules 39; team 23; memory-map 15; platforms 8; reports 2;
    proof 6; top-level pages 8. The old counts match `10664298f` and are superseded.
  - **PHASE B — Evans row** — `docs/agent/findings/EVANS_NAMING_2026-12-15.md` was retired in
    `ea885b4aa` (recorded in `docs/agent/state/findings-retirement-landed-2026-12-18.md`);
    `EVANS_XPEDX_FORMAT.md` now lives at `docs/agent/state/EVANS_XPEDX_FORMAT.md`. The historical
    2026-12-15 audit count of 499 stays as dated history; no current count replaces it because the
    old name-only method is not part of this check.
  - **PHASE B — ERROR-WORDS-1 row** — moved paths:
    `src/hooks/useStartupHydration.ts` → `src/hooks/workspaceStore/useStartupHydration.ts` and
    `src/hooks/useTaskCalendarActions.ts` → `src/hooks/workspaceStore/useTaskCalendarActions.ts`
    (both files exist; old paths do not).
  - **PHASE B — ZOOM-REFLOW-200-400-1 row** — moved path:
    `src/components/AnimalEditorSections.tsx` → `src/components/herd/AnimalEditorSections.tsx`
    (file exists; old path does not).
- **Left alone:** PHASE A screenshots row keeps its 2026-12-15 `10664298f` snapshot (481 files)
  because the row itself says "Start by re-counting, because the number moves"; the current
  `git ls-files docs/screenshots` count is 726, which I report here rather than rewriting the
  dated starting snapshot. All other rows were checked for missing paths and none were found;
  statuses, constraints, decisions, verified and next_action were left unchanged.
- **Checks:** `npm run verify:plans`, `npm run verify:plan-freshness`,
  `npm run verify:remaining-work`, `npm run audit:docs -- --check`,
  `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index`.
- **Files touched:** `docs/plans/workorder-after-tag-tidy.yaml`, this page,
  `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/chats.md`,
  `docs/agent/team/wire/INDEX.md`.
- **Not touched:** app code, tests, workflows, `release.yml`, live deploy, gates, ceilings, budget,
  master prompt, `AskKim/Pedigree`, any claim file.
- **Next exact step:** land this docs commit through the Merge Train; all rows wait for the V3 tag.
