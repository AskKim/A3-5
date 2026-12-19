SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Red main service-worker growth state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/red-main-service-worker-growth-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-service-worker-growth-2026-12-15.md)
on fresh `origin/main` `3ca77ef6f9b9bff2a4b9ce3f6978cc26cb71d035`, fetched on 2026-12-19. All 54
lines (42 non-blank, 3,089 bytes) were read. The page was added in `14437aded` (2026-12-15 17:30:41
UTC, parent `615f5a4a0`) and last changed in `cd52025bd` (17:34:36 UTC, parent `3f244be24`); blob
`4278c14a3cd863cd74cdb8fd28c9c22992d96a57`. The target state page, code, tests, plans, workflows
and old wire entries were not edited; only this findings page, one row in each README and one
`chats` wire entry are added. The target state page already has rows in `docs/README.md:361` and
`docs/agent/README.md:408`, so no state row was added.

**Fix status (2026-12-19, fix round on fresh `origin/main` `3fda6ca2f`, fix commit `14c802e6775c45954a7bc4c7b1650d0fea17b6ec`).** All 4 breaks are marked fixed in [`docs/agent/state/red-main-service-worker-growth-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-service-worker-growth-2026-12-15.md) by `14c802e67`: (1) the opening now says run `49601127548` ran on tip `1f7e23b5e` and notes `origin/main` had already moved to `d1533fa3a`, and the `docs/agent/README.md` state row is corrected; (2) the Fix and PART 2 paragraphs now name the generated `KNOWLEDGE_BASE.md` refresh in `615f5a4a0` that moved the test-line count 206,943 to 206,944, and the `docs/README.md` state row no longer says no count moved; (3) PART 2 now quotes the full switched-off-screen test name ending `even when the landing shell is cached`; (4) the Landing paragraph now records merge `cc361305a`, queue `queue-1797356091415-cd52025` (branch head `cd52025bd`), and the CI gate (`Require CI to pass for this commit before deploying`) that replaced the `Run domain unit tests` step. The old `bo` wire entry is left as written history. The read below is kept as written and the break count stays 4.

**Result: 4 breaks.**

**Breaks.**

1. **Lines 11-12 call `1f7e23b5e` the "current tip", but main had already moved past it before the
   page commit.** The page says "and in the newest run `49601127548` on the current tip
   `1f7e23b5e`". `1f7e23b5e` landed at 2026-12-15 17:19:03 UTC, but `4ed85b869` landed at 17:23:30
   UTC and `d1533fa3a` at 17:28:06 UTC; the page commit `14437aded` is at 17:30:41 UTC, and line 27
   itself names `origin/main` `d1533fa3a` as the merged main. The tip at the read is `3ca77ef6f`.
   `docs/agent/README.md:408` repeats "on the current tip 1f7e23b5e". Smallest fix: say run
   `49601127548` ran on tip `1f7e23b5e` (not "current tip"), or name the tip at page writing, and
   update the `docs/agent/README.md` row.
2. **Lines 23-24 say no count moved, but the fix commit also changed generated `KNOWLEDGE_BASE.md`
   and moved a count.** The page says "No source code changed and no gate, ceiling, budget or count
   moved." `git show --numstat --format= 615f5a4a0` lists `KNOWLEDGE_BASE.md` (1 insertion, 1
   deletion) beside `src/__tests__/serviceWorker.test.ts` (7 insertions, 6 deletions):
   `**Tests:** 749 test files, 206,943 lines, run by Vitest.` became `749 test files, 206,944
   lines, run by Vitest.` No hand-written source code, gate, ceiling or budget changed, but the
   generated test-line count moved by one and the page's file description never names
   `KNOWLEDGE_BASE.md`. `docs/README.md:361` repeats "no moved gate, ceiling or count", and the old
   `bo` wire entry (`docs/agent/team/wire/bo.md:751`) repeats "no gate, ceiling, budget or count
   moved". Smallest fix: name the generated `KNOWLEDGE_BASE.md` refresh in `615f5a4a0` and change
   the claim to no source code, gate, ceiling or budget moved (the generated test-line count moved
   206,943 to 206,944), and correct the README row.
3. **Lines 38-39 quote a shortened test name.** The page says the hidden screen path is pinned by
   the existing `"keeps the shell away from a switched-off screen"` test (economics). The exact
   test name is `keeps the shell away from a switched-off screen even when the landing shell is
   cached` (`src/__tests__/serviceWorker.test.ts:766` at `615f5a4a0`, line 915 at the tip). The test
   does use `/economics/` and `economics` is hidden (`src/app/moduleHiderIds.ts:182`), so only the
   quoted name is incomplete. Smallest fix: quote the full test name.
4. **Lines 52-54 say the fix still "Lands through the Merge Train" and that the CI `Run domain
   unit tests` step (`bun run test`) will run green, but the landing is done and that step is
   gone.** The page says "**Landing.** Lands through the Merge Train (`npm run land`) with the
   state page and `docs/README.md` row, after syncing `origin/main`, so the CI `Run domain unit
   tests` step (`bun run test`) runs green on the new tip." The first main merge containing
   `615f5a4a0`, `14437aded` and `cd52025bd` is
   `cc361305a2dc14c2fb2f7524a09695cd7d81c14a` (2026-12-15 17:35:25 UTC, `Merge remote-tracking
   branch 'origin/queue-1797356091415-cd52025'`), whose second parent is branch head `cd52025bd`
   (queue branch `queue-1797356091415-cd52025`). The step did exist at the landing tree
   (`.github/workflows/deploy-pages.yml` at `1f7e23b5e`: workflow `Deploy to GitHub Pages`, job
   `build` line 131, step `Run domain unit tests` line 154 running `bun run test`), but at the
   current tip `.github/workflows/deploy-pages.yml:33` says the build "used to run `bun run test`"
   (2026-12-18) and line 151 waits for CI with `Require CI to pass for this commit before
   deploying`. Smallest fix: record the landing merge `cc361305a` and queue branch
   `queue-1797356091415-cd52025`, and say the `Run domain unit tests` step ran at landing time
   and was later replaced by the CI gate.

**What matched.**

- **Page history and base.** The target page has two commits: `14437aded` adds the 53-line page
  with the fix record, and `cd52025bd` records the merged-tree `verify:gates` result (54 lines,
  3,089 bytes at the tip; the page's `Last-Edited Timestamp` is 2026-12-15). `ddf1cfae6` merged
  `origin/main` `d1533fa3a` into the branch, `3f244be24` refreshed `KNOWLEDGE_BASE.md`, and
  `cc361305a` landed the branch on `main`.
- **Commits and ancestry.** `7a003bec9`, `1f7e23b5e`, `246bd3f0f`, `615f5a4a0`, `d1533fa3a`,
  `14437aded`, `cd52025bd` and `cc361305a` all exist and are ancestors of `origin/main`.
  `246bd3f0f` (HIDE-GROWTH-1) changes `growth: 'active'` to `growth: 'hidden'` in
  `src/app/moduleHiderIds.ts` (current line 179, via `HIDDEN` at line 140).
- **Test, cause and repoint.** The quoted failing test name matches `describe('navigation — a
  shell for the app, a real 404 for everything else')` and `it('answers a screen with the
  precached landing shell when its page is not precached')` (line 710 at `1f7e23b5e`, line 859 at
  the tip). A detached worktree at `1f7e23b5e` ran `npx vitest run src/__tests__/serviceWorker.test.ts`
  and reported 1 failed | 38 passed (39 tests), `AssertionError: expected 404 to be 200`; line 733
  at that tree is `expect(response.status).toBe(200);`. `git show 615f5a4a0` shows the stub
  changed to exclude `/herd/`, the request and URL changed to `/herd/`, and the status 200,
  `landing shell` body, `${SCOPE}herd/index.html` and `${SCOPE}index.html` lookups kept; only the
  route name and its expected lookup changed. The current test block (lines 859-887) matches and
  `npx vitest run src/__tests__/serviceWorker.test.ts` at the tip passes 48 of 48 tests (48 tests
  now, 39 at `615f5a4a0`).
- **Service-worker screen set.** `src/sw.ts` builds `SHELL_ROUTES` from
  `DEEP_LINKABLE_ROUTE_NAMES.filter((routeName) => isRouteVisibleWithHidden(HIDDEN_MODULE_IDS,
  routeName))` (lines 214-216 at the tip; lines 197-198 at `1f7e23b5e`), so hidden `growth` is
  answered with the 404 document. The switched-off-screen test uses `/economics/` and `economics`
  is hidden at `src/app/moduleHiderIds.ts:182`, as the page says.
- **Workflow and proof counts.** At `1f7e23b5e`, `.github/workflows/deploy-pages.yml` names
  workflow `Deploy to GitHub Pages`, job `build`, step `Run domain unit tests` running
  `bun run test`, matching the page's run description. The tree at `615f5a4a0` holds 749 test
  files. A detached-worktree `npx vitest run` at `615f5a4a0` reported 749 files and 8070 tests with
  3 skipped, matching the page's totals; `src/__tests__/serviceWorker.test.ts` passed 39 of 39 in
  that run. The replay had two unrelated failures (`judgeNotebook.render.test.tsx` show filter and
  `storageBacklogResiduals.test.ts` IndexedDB), so it gave 8065 passed / 2 failed, not 8067 passed
  and exit 0; neither failure touches the service-worker change, and the totals reconcile.
- **README rows and links.** Both state rows exist at `docs/README.md:361` and
  `docs/agent/README.md:408` and their links resolve; `docs/README.md` row came in `14437aded`,
  `docs/agent/README.md` row came later in `9edfad5b7` (2026-12-17 13:35:23 UTC). The target page
  has no Markdown links. The only other reference is the dated `bo` wire entry at
  `docs/agent/team/wire/bo.md:746`. No stale links were found. Both README rows need updating in
  the fix round: `docs/README.md:361` repeats break 2's "count" claim and `docs/agent/README.md:408`
  repeats break 1's "current tip 1f7e23b5e".

### What could not be checked

- GitHub Actions runs `49600031376` and `49601127548`: neither run id is in the tree, so the
  existence of the runs, the job and step result, and that both runs failed the same single test
  were not checked. Only the workflow definition at `1f7e23b5e` matches the job `build` and step
  `Run domain unit tests` (`bun run test`).
- The historical green full-suite run (`8067 passed`, exit 0) and the merged-tree `verify:gates`
  PASS at `origin/main` `d1533fa3a`. The full-suite replay at `615f5a4a0` had two unrelated
  failures (see above) and the gates PASS is recorded only in commit `cd52025bd`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `3ca77ef6f9b9bff2a4b9ce3f6978cc26cb71d035`, fetched 2026-12-19.
Target page 54 lines, 42 non-blank, 3,089 bytes, blob
`4278c14a3cd863cd74cdb8fd28c9c22992d96a57`; commits `14437aded` (parent `615f5a4a0`) and
`cd52025bd` (parent `3f244be24`); landing merge `cc361305a`, queue branch
`queue-1797356091415-cd52025`, branch head `cd52025bd`.

**Checks run.** Read all 54 target lines; `git show --stat --numstat`, diffs, `git log` and
`git merge-base --is-ancestor` on `7a003bec9`, `1f7e23b5e`, `246bd3f0f`, `615f5a4a0`,
`d1533fa3a`, `14437aded`, `3f244be24`, `cd52025bd` and `cc361305a`; detached worktree at
`1f7e23b5e` running `npx vitest run src/__tests__/serviceWorker.test.ts` (1 failed | 38 passed,
line 733); detached worktree at `615f5a4a0` running full `npx vitest run` (2 failed | 8065 passed |
3 skipped, 8070 tests, 749 files); current tip running the same focused test (48 passed); source
reads in `src/sw.ts`, `src/app/moduleHiderIds.ts`, `.github/workflows/deploy-pages.yml` at
`1f7e23b5e` and the tip, and `src/__tests__/serviceWorker.test.ts`; both README rows and the `bo`
wire entry. No target page, code, test, workflow, plan or old wire entry changed.

**Break count.** 4: stale "current tip `1f7e23b5e`" (page lines 11-12; `docs/agent/README.md:408`
repeats it); false "no ... count moved" and omitted generated `KNOWLEDGE_BASE.md` (page lines
23-24; test lines 206,943 to 206,944 in `615f5a4a0`; `docs/README.md:361` repeats it); shortened
quoted test name (page lines 38-39); stale Landing and `Run domain unit tests` CI step (page lines
52-54; landed in `cc361305a`, step later replaced by the CI gate).

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`, `git diff --check`;
`npx vitest run src/__tests__/serviceWorker.test.ts` (48 passed at the read tip).
