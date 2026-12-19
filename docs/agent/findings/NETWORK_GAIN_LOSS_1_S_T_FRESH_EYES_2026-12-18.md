SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NETWORK-GAIN-LOSS-1-S and -T state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/network-gain-loss-1-s-t-2026-12-19.md`](../state/network-gain-loss-1-s-t-2026-12-19.md)
on fresh `origin/main` `f0fbf5801` (`f0fbf58012e285b80fb270ba65075bda9b75f380`), fetched on
2026-12-19. All 55 lines (3,937 bytes) were read. The page was added in `7036e7fd9` (parent
`fbc92790c`) and has no later edits. The target page, code, workflows, plans and old wire entries
were not edited; only this findings page, one row in each README and one wire entry are added.

**Result: 0 breaks — the page is clean.**

**What matched.**

- **Fix and landing history.** `fbc92790c` (2026-12-19T02:56:41Z, parent `95816bdf9`) changed the
  three test files, `src/app/installerBuilds.ts`, `src/components/AdminBuildStamp.tsx`,
  `src/app/adminPlanRunSummary.ts`, `docs/agent/state/REMAINING_WORK.md` and `KNOWLEDGE_BASE.md`.
  `7036e7fd9` (02:59:28Z, parent `fbc92790c`) added the page, README rows, plan rows and wire entry.
  Both commits are on `origin/main` through merge `01cc1dfb0` (second parent `3a678998f`, which
  merged main and the author branch; queue branch `queue-1797650005089-3a678998f`). No gate, ceiling,
  budget, master-prompt or boot-locked file changed in either commit.
- **S — timeout.** `fetchInstallerBuilds` in `src/app/installerBuilds.ts` races the GitHub read
  (`readSnapshot`) against `INSTALLER_FETCH_TIMEOUT_MS = 10_000`, aborts its internal
  `AbortController` at the bound, clears the timer in `finally`, and resolves the plain `network`
  failure with message `The build list could not be reached from this browser. Check again in a
  moment.` and detail `Timeout: no answer after 10 seconds.`. The parent `AbortSignal` still
  propagates and rethrows (`signal?.aborted` in `getPublicJson`), and `timeoutMs` is an option.
- **T — Manual Offline Mode.** `defaultIsOffline()` in `src/app/installerBuilds.ts` and
  `isOfflineNow()` in `src/components/AdminBuildStamp.tsx` return `!getEffectiveOnlineStatus()`.
  `getEffectiveOnlineStatus()` reads the connectivity snapshot, which includes `navigator.onLine`
  and `manualOfflineState`. The Installer builds page returns before calling fetch and renders
  `Could not check the installer builds` / `Could not check while offline. Connect to the internet
  and check again.` with **Check again**; its loading text is `Checking the newest builds on
  GitHub…`. The Settings build stamp checks `isOfflineNow()` before `buildJsonCheckUrl()` and
  renders the exact offline sentence `Could not check while offline. The app is using the copy
  already installed. Connect to the internet and check again.`. `DevBuildBanner` still fetches
  plain `/build.json` as the page says.
- **Red-first tests and names.** Each of the four test paths and names on lines 32–39 exists
  exactly: the S stall test advances 60,000 ms of fake timers and expects the loading text gone and
  **Check again**; the three T tests set Manual Offline Mode and expect no fetch / no `build.json`
  call. At `fbc92790c` the three files contain 10 + 17 + 21 = 48 tests (44 at `fbc^` plus the four
  new tests), matching the page's `4 failed / 44 passed of 48` and `48 tests pass`.
- **Checks at the tip.** Focused run of the three named files on this tip: 3 files, 51 tests, all
  passed; `npx tsc --noEmit` exited 0. The extra three tests came from later main commits
  (`6951816db`, `3a6a60c32`, P-row tests), not from this fix.
- **Plan rows S and T.** `docs/plans/workorder-network-gain-loss-1.yaml:57-58` both are `[DONE]`
  and repeat the same fix commit, timeout, offline behavior, red-first names, 48-test count and
  390 x 844 walk details as the page.
- **README rows and wire entry.** `docs/README.md:64` and `docs/agent/README.md:55` match the
  page's timeout, offline, 48-test, tsc and walk summary; links resolve. The wire entry at
  `docs/agent/team/wire/chats.md:82-87` matches the fix commit, behavior, red-first result and page
  path, and its `Ref: Land through the Merge Train.` matches the `01cc1dfb0` queue landing.
- **Walk record.** No separate walk file exists; the walk record is the page's lines 41–51 and the
  matching plan-row text. The code contains the recorded strings (`Detail: Timeout: no answer after
  10 seconds.`, `Check again`, the offline sentences) and `Enable Manual Offline Mode` in
  Developer → Runtime & Sync (`RuntimeSyncWorkspace.tsx:159`); `scrollWidth` 390 and
  the 10.8 s timing are browser measurements I could not replay here.

**Notes (not breaks; dated snapshots that could mislead a cold reader).**

- The old wire entry line 86 says `Do not repeat: ... plan rows N, U, V, W, X, Y remain open.`
  That matched its `7036e7fd9` tree (all six were `[TODO]` there); at the tip all six are `[DONE]`
  (`N` in `6951816db`, `W`/`Y` in `3a6a60c32`, `X` in `6951816db`, `U`/`V` in `218732366` and
  `b3b144e0c`). Old wire entries stay as history.
- The page's `48 tests pass` is the fix-commit count; the same three files now hold 51 passing
  tests because later rows added tests. The plan's bot-updated `verified:` line says 49 on the
  merged tree; the two S/T rows still say 48.

**What could not be checked.**

- The red-first failing run on `fbc^`, the 390 x 844 dev-server walk, the 10.8 s route-stall
  timing and the Playwright stall were not replayed. Historical compile/build checks and the
  local `/tmp` scratch and "no temp branch or worktree" housekeeping claim cannot be verified
  from a fresh clone; the visible landing merge `01cc1dfb0` is on `main`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `f0fbf58012e285b80fb270ba65075bda9b75f380`, fetched 2026-12-19.
Target page `docs/agent/state/network-gain-loss-1-s-t-2026-12-19.md`: 55 lines, 3,937 bytes, blob
`0498a8c4956feb77a10998eb5517e1a342778ef4`; added in `7036e7fd9` (2026-12-19T02:59:28Z), no later
edits. Fix commit `fbc92790c` (parent `95816bdf9`); landing merge `01cc1dfb0` (queue
`queue-1797650005089-3a678998f`, second parent `3a678998f`).

**Checks run.** Read all 55 target lines; `git show` on `fbc92790c`, `7036e7fd9`, `01cc1dfb0`,
`3a678998f`, `497cd24b7`; `git log --ancestry-path` and `git merge-base --is-ancestor`; read
`src/app/installerBuilds.ts`, `src/components/AdminBuildStamp.tsx`,
`src/components/AdminInstallerBuildsPage.tsx`, `src/components/DevBuildBanner.tsx`,
`src/storage/storageProtection.ts`, the three test files and the plan rows; counted tests at
`fbc^` (44), `fbc92790c` (48), `01cc1dfb0` (51) and `origin/main` (51); focused Vitest run of the
three files (3 files, 51 tests pass); `npx tsc --noEmit` exit 0; `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `npm run verify:gates` and `git diff --check` pass after this
docs-only change. No target page, code, workflow, plan or old wire entry was edited.

**Break count.** 0. The page is clean; the only cautions are the dated old-wire open-row note and
the later test-count growth noted above.
