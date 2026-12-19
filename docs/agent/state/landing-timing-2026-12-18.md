SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — one landing's wall-clock time, 2026-12-18

## PART 1 — FOR HUMANS

One test-only landing on 2026-12-18 took about **4 min 18.5 s** from enqueue to the Merge Train's
LANDED line. The longest single steps were the CI unit suite (**207 s**), the deploy's domain unit
tests (**225 s**) and the Merge Train's own wait/check block before it pushes `main`.

The one-line answer: **the slow phases are the unit suites (207 s in CI, 225 s in deploy) and the
Merge Train batch check (about 4 min 18.5 s from enqueue to LANDED); install, typecheck, build and
bundle checks are each seconds.**

A Merge Train bug found during this job also blocked every non-docs landing for about 90 minutes:
the release build in `verify:audit-budget` inherited `DEV_PAGES_REPO`, so the keeper check reused a
114-chunk preview `dist/` against the 112 ceiling. The fix from `queue-1797615012211-2a9aa60dc`
landed first; this test landing ran on the fixed script.

## PART 2 — FOR AI / DEVELOPERS

### Test-only change

- File: `src/utils/__tests__/virtualWindow.test.ts` — one new passing case, "clamps a negative
  scroll offset to the top with default overscan". No source change.
- Commit `c288e51b2`; queue branch `queue-1797617446934-c6b3037`, tip `c6b303737`.
- Landing merge commit `d1e5ba9bf` on `main`; auto-commit tip `010a83582` (CI run id below).
- Fix prerequisite: `2a9aa60dc` (keeper release build ignores `DEV_PAGES_REPO`; reuse only keeper
  release `dist/`), landed on `main` at 2026-12-18 18:06:54.3 UTC (main push 18:06:55 UTC).
- Local checks before queueing: focused vitest 5/5, `verify:gates` PASS, `gen-preflight` PASS,
  `verify:landing-tree` PASS, `git diff --check` PASS.

### Enqueue to merged (UTC, 2026-12-18)

- Enqueued `queue-1797617446934-c6b3037` at **18:10:46.934** (branch timestamp
  `1797617446934` ms).
- Queue-triggered run `50357535437` created 18:10:51, cancelled 18:11:37 before a job started
  (concurrency group; the run already in progress drained the queue).
- Landing run `50357367994` (head `queue-1797617381643-4051d8624`): created 18:09:58; job
  `155350563363` started 18:10:45; install 18:11:00→18:11:05 (5 s); drain step
  18:11:05→18:18:40 (455 s for the whole drain).
- Train log for this branch: `Processing queue-1797617446934-c6b3037...` at 18:11:11.7;
  `LANDED queue-1797617446934-c6b3037 (c6b3037) -> main (010a835)` at **18:15:05.48**.
- Main push event for `010a83582`: **18:15:03**.
- **Enqueue to merged: 4 min 18.5 s** (to LANDED line; 4 min 16.1 s to main push event).

### CI on main `010a83582` — run `50358321464`

Run created 18:15:03, completed 18:21:22 (6 min 19 s, success).

| Job | Start → end | Time |
| --- | --- | --- |
| Test, Typecheck & Build (`155354060530`) | 18:16:06 → 18:21:21 | 315 s |
| Build & Size Checks (`155354061060`) | 18:16:07 → 18:16:39 | 32 s |
| schema-guard / check-migration (`155354061049`) | 18:16:20 → 18:16:43 | 23 s |

Key steps (Actions step timestamps):

- Install dependencies: 18:16:13→18:16:16 = **3 s**.
- Unit suite and coverage report: 18:16:16→18:19:43 = **207 s**.
- Gate steps from known-red check to layer/engine checks: 18:19:43→18:20:11 = **28 s**.
- TypeScript typecheck (lint): 18:20:11→18:20:15 = **4 s**.
- Build production bundle (root path): 18:20:16→18:20:17 = **1 s**.
- Crawl-surface check: 1 s; install headless browser for reflow: 13 s; reflow-browser gate: 47 s;
  Pages subpath build: 1 s.
- Build & Size job: install 5 s; keeper build 3 s; `verify:audit-budget --build` 4 s; both
  bundle-budget directions 5 s.

### Deploy to GitHub Pages — run `50358992868`

This is the drain's deploy on the tip after this landing, `23006a8f5` (includes `010a83582`).
Run created 18:18:40, completed 18:23:52 (5 min 12 s, success).

| Job | Start → end | Time |
| --- | --- | --- |
| guard (`155355786599`) | 18:18:49 → 18:19:02 | 13 s |
| build (`155355997890`) | 18:19:09 → 18:23:32 | 263 s |
| deploy (`155358890750`) | 18:23:42 → 18:23:52 | 10 s |

Key steps: install 2 s; domain unit tests 18:19:22→18:23:07 = **225 s**; typecheck 7 s; Bun
subpath build 3 s; Deploy to GitHub Pages 6 s.

### Longest phases

1. Deploy domain unit tests: 225 s.
2. CI unit suite: 207 s.
3. Merge Train enqueue→LANDED: 4 min 18.5 s (batch wait, checkout/install and combined gates/build).
4. CI full verify job: 315 s; deploy build job: 263 s.
5. Install (2–5 s), typecheck (4–7 s), build (1–3 s), bundle and size checks (5 s) are short.

### Root cause and fix that unblocked this job

`verify:audit-budget -- --build` builds the all-modules bundle and then the release bundle. In the
Merge Train, `DEV_PAGES_REPO=AskKim/A3-5` was set, so that release build shipped the dev-preview
module set (114 chunks) and left it in `dist/`. `verify:bundle-budget -- --reuse-keeper-dist` then
reused that `dist/` and measured it as keeper without `DEV_PAGES_REPO`, failing 114 > 112. The
train quarantined every non-docs branch. Fix `2a9aa60dc` builds the release half with
`DEV_PAGES_REPO: ''` and reuses only keeper release dists. This job's own duplicate fix branch
`queue-1797615146642-e419995` conflicted with that fix and was quarantined; `failed-1797615146642-e419995`
is kept with its commit.

### Files touched by this landing

- `src/utils/__tests__/virtualWindow.test.ts` (test case; commit `c288e51b2`, landed as `c6b303737`).
- `KNOWLEDGE_BASE.md` (generated; changed by `c288e51b2`, `c6b303737` and `010a83582`).
- `docs/agent/state/landing-timing-2026-12-18.md`, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md` (this docs landing).
- No gate, ceiling, budget, threshold, workflow or live repo file was changed by this job.

### Housekeeping

- `failed-1797612132455-c288e51` and `failed-1797615146642-e419995` kept (`c288e51b2` is on
  `main` as an ancestor of `c6b303737`; only `e4199957` is not on `main`); local branch
  `freebuff/c28480b9ba4f73a97210e672` kept; temporary `/tmp` logs and `dist/` removed; no worktrees;
  other chats' branches and plans untouched.
