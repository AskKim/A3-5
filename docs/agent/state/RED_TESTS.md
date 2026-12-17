SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The red tests — what is real and what is noise

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The suite has not been clean all day, and "the suite is red" is not a useful sentence. This page says
which tests were red, where they were red, and what caused each one, so nobody has to run the whole
suite twice to find out.

Two snapshots, both on `main`, both run from a clean worktree:

- **`40bbe0915`, 18:14 UTC** — 7,361 tests, 7,346 passed, **12 red**. All 12 are the app changing and
  the test not changing with it. They are fixed on the tip below, by later landings.
- **`e9b7a0dd8`, next day, 2026-12-14 06:46 UTC** — 7,527 tests, 7,519 passed, **5 red**, all in the newer-schema
  notice pair. Those 5 are **not the app**: they fail only in a git worktree whose `node_modules` is a
  symlink, because the SQLite wasm file resolves outside the worktree and is refused. The same two
  files pass 9 of 9 in the real tree. A worktree is not a clean clone for this suite.

So: as of `e9b7a0dd8` there is **no red test in a real checkout of `main`** that this work found. The 12
were real while they lasted, and they were real because a landing changed what a keeper sees and left
the old expectation in place.

## PART 2 — FOR AI / DEVELOPERS

### The 12 at `40bbe0915`, with the cause each one has

Every row was reproduced by running that test file alone, so none of them needed another file's state.

| Test file | Failing test | Cause, and how it was proved |
| --- | --- | --- |
| `src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx` | month grid renders the header, weekday row and month KPI counts | `05e4a3b15 feat(modules): hide Shows with its hub card…` (16:15 UTC). The test expects `Month Events: 4`; the app now draws 3 because the show event has no module to be drawn by. The commit's diff contains no test file that asserts this. |
| same | prints the bred, due, chore and show events on their days | Same commit: the test looks for `Show: Spring Classic`, which a hidden Shows module no longer renders. |
| same | shows the selected day schedule and an empty-day sentence | Same commit: the empty-day sentence changed once shows left the day list. |
| `src/components/__tests__/componentsScreenResiduals.test.tsx` | adds and removes a pending certificate, then reports a refused save | `cc1c9ad12 feat(tasks): give Tasks a page and switch E-Legs off`. The test drives `Add certificate` on a screen the app no longer opens. |
| same | saves a certificate on the chosen show and closes the panel | Same commit, same control. |
| `src/components/__tests__/speciesDashboardHub.render.test.tsx` | renders blocks in the stored order and exposes the arrow reorder controls | `05e4a3b15`: the hub draws 4 blocks, the test lists 5, and the missing one is the Shows & Events card the commit took away. |
| `src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx` | leaves the hub order alone when a card is dropped on itself | Same commit: the test drags a card by the heading `Shows & Events`. |
| same | reorders the hub cards when one is dragged onto another | Same commit, same heading. |
| `src/domain/__tests__/deepLinkRoutes.test.ts` | keeps the advertised screens in workspace order | `cc1c9ad12` added `tasks` to `DEEP_LINKABLE_ROUTE_NAMES` and did not touch this test: the app lists 13 names, the test lists 12. |
| `src/hooks/__tests__/deepLinkRouteNotice.test.ts` | explains a shipped `?route=tasks` link that cannot be opened on its own | Same commit: once `tasks` has a page the "cannot be opened on its own" notice is never raised, so the test's spy is not called. |
| `src/components/__tests__/importExportHubModes.render.test.tsx` | reports a refused JSON restore instead of claiming success | `c5e607e50 fix(import): give a keeper a plain sentence, never a parser message`. The app answers `"backup.json" could not be restored.`; the test still matches the raw text it threw (`refused this backup`). |
| `src/domain/__tests__/backupVaultMergeRefusals.test.ts` | cold unpacker — the archive it cannot read keeps only the photos it can actually rebuild | The rewrite in `2162d57a8 fix(backup): read a photo's own bytes instead of trusting the manifest` no longer trusts a `text/plain` manifest row and returns no photo where the test expects `['p-text']`. Whether the new behaviour is the wanted one is a product call, not a test fix. |

**Order-dependent:** none. All 12 fail with their file run alone and in the full suite.

**Environment:** none of the 12. They failed in the chat folder as well as in the worktree.

### The 5 at `e9b7a0dd8`, and why they are not the app

`src/hooks/__tests__/newerSchemaNotice.test.ts` (4) and `src/hooks/__tests__/newerSchemaNoticeStore.test.ts` (1)
fail in a `git worktree` whose `node_modules` is a symlink to the chat folder:

```
WASM SQLite fallback … Error: Denied ID …/node_modules/sql.js/dist/sql-wasm.wasm?url
```

The wasm URL resolves outside the worktree root, so the database never opens. The same two files in the
chat folder give `Test Files 2 passed`, `Tests 9 passed`. That is a tooling difference, not a regression,
and it means a worktree is a bad place to judge a database test.

### Why the gate did not stop the 12

- CI does run the whole suite: `npm run verify:coverage` (report-only, `continue-on-error: true`) and
  then `npm run verify:test-baseline`, which fails on any red test that is not in
  `docs/agent/known-red-tests.json`. That list is empty, so a red suite is meant to be a red check.
- It was. `Test, Typecheck & Build` is `FAILURE` on `40bbe0915` and on the commits around it — the check
  caught it correctly.
- What does not exist is a wait for CI: `scripts/land.ts` polls only the `merge-train` status, while the
  Merge Train runs its own gates and bundle check but does not read the CI required check. So a red
  unit-test check still blocks nothing, and the queue kept landing on a red `main`. That is the hole,
  and it is not in the tests.

### What to do with this page

Read the row before re-running anything. A red test in this table is **known**, with its commit and its
cause; a red test that is not in it is **new**, and a new one is worth a stop. When a row's cause is
fixed, delete the row rather than adding a known-red entry — the machine list stays empty on purpose.
