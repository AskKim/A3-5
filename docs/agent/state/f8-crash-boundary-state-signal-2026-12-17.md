SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F8 crash error boundary waits on its own state (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F8 of `workorder-test-signals-and-fixtures` by chat `c9b5a18` on branch
  `freebuff/9b5a18a5b681d1a060568975`, cut from fresh `origin/main` `38f1616a6`.
- **What F8 really is.** The row said "waits on error text where a lazy import fails; wait on the
  boundary's error state" and asked for the test to fail when the rejected import is removed. That
  premise is wrong for this file. It mocks no lazy import and no import rejects: `Thrower` and
  `OneShotThrower` (lines 63–73) crash the screen by throwing during render. `CrashErrorBoundary`
  does keep its error state: `getDerivedStateFromError` writes `hasError: true` and `error` (lines
  140–147), and its export, share and text-log handlers write `feedback` (success and catch
  branches around lines 171–265) from the diagnostics port `buildSupportBundleZipOffThread` and the
  file actions `shareBinaryFileOrDownload` and `downloadTextFile`. Several tests read that rendered
  feedback with `findByText` without first waiting for the boundary state to hold the answer.
- **What changed.** The focused file now renders the boundary through a `renderBoundary` helper
  that returns the boundary ref. The seven async tests wait with `waitFor` on
  `boundary.current?.state.feedback` (or `state.hasError` for the recovery reset) and only then
  read the same screen text assertions. The assertions on the rendered error, exported bundle,
  share-sheet answer, cancellation answer, text-log error and downloaded filename are unchanged.
  No timeout was raised and no test was removed.
- **Proof.** With the `feedback` state writes temporarily removed from `CrashErrorBoundary.tsx`
  (every `feedback:` state write renamed so the state never holds the answer) and the recovery
  reset's `hasError: false` changed to `hasError: true`, all 7 changed tests failed at the
  boundary-state wait with assertion errors (`expected undefined to be 'the ZIP builder ran out of
  memory'`, `expected true to be false`, and the matching feedback strings) and the 3 unchanged
  tests still passed. Restored, the focused file passed 10 of 10 in 671 ms with the default 1 s
  timeout.
- **Files touched.**
  `src/components/__tests__/crashErrorBoundaryBundleFailure.render.test.tsx` (test commit
  `b8b991827`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F8 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/9b5a18a5b681d1a060568975` from fresh `origin/main` `38f1616a6`.

**Signal used.** `renderBoundary(children)` creates a `createRef<CrashErrorBoundary>()`, renders
the boundary and returns the ref. Each changed test waits for the boundary state the port answer
drives: `state.feedback` equals the ZIP failure message, the `Exported ...` line, the
`Opened share sheet ...` line, `Share sheet cancelled — no file was saved.`, the download error,
or matches `^Downloaded <filename>`; the recovery test waits for `state.hasError === false` after
`Try Recovering Screen`. The rendered text assertions stay as synchronous `getByText` checks.

**Remaining text waits in this file.** Pre-action checks (the initial crash screen, stack trace
toggle, memory-pressure wording) read the already-crashed state synchronously. `marks a clean
exit`, `purges stale caches` and the memory-pressure test wait on their sync action or port call,
not on async feedback text.

**Landing note.** Merge the newest `origin/main` right before queueing and keep both sides of
additive README and wire conflicts. The wire entry sits at the bottom of `chats.md` and the README
rows after F6's rows so later landings that prepend rows do not conflict.

**Checks.** Focused file 10/10 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
