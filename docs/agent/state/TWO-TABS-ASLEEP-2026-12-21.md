SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — asleep-tab catch-up test (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** `workorder-after-tag-tidy` PHASE B row `Asleep-tab catch-up test (TWO-TABS-ASLEEP-1)`, run by Buffy on the owner's waiver of the V3 start gate.
**Base:** `AskKim/A3-5` branch `freebuff/407605bc7c013502b8314011` on main `161336db5` (after the Evans naming landing `37d23d22e`).

## PART 1 — FOR HUMANS

A tab that was asleep catches up when it wakes. Tab B is hidden, tab A saves, then the keeper returns
to tab B: the app asks whether the saved copy moved, reads it once, and shows the new records with no
page reload. If the saved copy did not move, it does not read it again.

That behaviour was already in `src/hooks/workspaceStore/useSnapshotReload.ts`, and its two small
pieces had tests. What was missing was one check of the whole story in order: hide, tab A saves,
show, reload once, then show again with no new save and no second reload. This row adds that check to
`src/hooks/__tests__/snapshotReloadResiduals.test.ts`. No app code changed, so the keeper sees no
difference on any screen.

The check fails when the visible catch-up call is removed: the new case reports `sync` called 0
times instead of 1. That is the red proof that it guards the path and not just the helper functions.

## PART 2 — FOR AI / DEVELOPERS

**Test added:** `catches up a tab that was asleep when tab A saved while it was hidden`, in the
`freeze lifecycle listener` block of `src/hooks/__tests__/snapshotReloadResiduals.test.ts`.

The test uses the file's existing mocked freeze coordinator and channels. It sets the adapter's
`syncFromPersistedStorageIfStale` to move the stored snapshot from `before` (`a1`) to `after`
(`a1`, `a2`) and return `true`, then:

1. Calls `onHidden` and checks the ancestor cache is trimmed.
2. Calls `onVisible` inside `act` and checks the sync ran once, `loadSnapshot` was called once with
   `{ lightweightPhotos: true }`, `snapshotRef.current` is `after`, and `setSnapshot` was called once
   with `after` and never with `before`.
3. Makes the sync return `false`, calls `onVisible` again, and checks the sync ran a second time but
   `loadSnapshot` and `setSnapshot` were not called again.

**Red proof:** removing the `syncStaleAndReload` line from the `onVisible` handler in
`src/hooks/workspaceStore/useSnapshotReload.ts` makes the new test fail (`sync` called 0 times). The
file was restored before the commit; no hook code is in the landing.

**Files changed:** the test file, this state page, its one row in `docs/README.md` and
`docs/agent/README.md`, its one line in `docs/agent/LIVE_DOCS.txt`, and the generated test-line count
in `KNOWLEDGE_BASE.md` (258,341 to 258,388 lines) rebuilt by `npm run knowledge:write`. No file under
`src/` other than the test changed.

**Checks:** focused Vitest on `src/hooks/__tests__/snapshotReloadResiduals.test.ts` and
`snapshotReload.test.ts`, `npx tsc --noEmit`, `npm run verify:gates`, `npm run build`,
`npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:live-docs`,
`npm run check:doc-claims` and `git diff --check`.
