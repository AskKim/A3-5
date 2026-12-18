SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Merge Train timing 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Bea's timing job: one tiny test-only change went through the Merge Train on fresh `origin/main`,
then its queue branch, merge commit, CI run and deploy run were measured.

The change is one assertion in `src/utils/__tests__/perfTiming.test.ts`:
`expect(recorder.samples()[0].atIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);`. No source file, gate,
budget or threshold changed.

- Test commit: `a34155594` (based on fresh `origin/main` `0026f03c0`; focused test passed 1 file /
  5 tests).
- Queue branch: `queue-1797616716853-a3415559`; enqueue epoch `1797616716853` =
  2026-12-18T17:58:36.853Z.
- Merge commit on `main`: `42e1bde2c` (committer time 2026-12-18T18:03:23Z).
- Push tip for that merge: `c2e6d2dc3` (auto-claim commit on top of the seven merges in the same
  push; CI ran on this tip).
- The drain also merged the next queued branch and pushed `05f329df7`; the deploy run built that
  final drain tip, which includes `42e1bde2c`.

**Enqueue-to-merged wall time:** 8m18s (498s) from 17:58:36.853Z to the 18:06:55Z push/main CI run
creation. The merge commit's own committer time is 4m46s after enqueue (18:03:23Z); the train spent
the time before the push in its drain checks and build. The `merge-train` status turned `success`
("Landed on main as c2e6d2d") at 18:07:04Z, 8m27s after enqueue.

**Longest phases in one line:** Merge Train drain 7m32s (whole run 7m58s), CI unit suite 5m36s,
Deploy domain unit tests 3m13s, CI reflow 59s, CI gates 44s; the unit suite is the longest CI
workflow phase.

| Phase | Run / job | Window (UTC) | Time |
| --- | --- | --- | --- |
| Queue branch wait | Merge Train `50355305404`, job `drain-queue` queued | 17:58:50–18:02:38 | 3m48s |
| Merge Train install dependencies | `50355305404` step 7 | 18:02:56–18:03:01 | 5s |
| Merge Train drain | `50355305404` step 9 | 18:03:01–18:10:33 | 7m32s |
| CI install dependencies | CI `50356807353` Test job step 5 | 18:07:51–18:07:58 | 7s |
| CI unit suite | `50356807353` Test job step 6 | 18:07:58–18:13:34 | 5m36s |
| CI gates (verify steps 7–49) | `50356807353` Test job | 18:13:34–18:14:18 | 44s |
| CI typecheck | `50356807353` Test job step 50 | 18:14:18–18:14:25 | 7s |
| CI production build | `50356807353` Test job step 52 | 18:14:27–18:14:29 | 2s |
| CI bundle/size checks | `50356807353` Build & Size Checks job | 18:07:29–18:07:58 | 29s |
| Deploy guard | Deploy `50357477144` job `guard` | 18:10:41–18:10:55 | 14s |
| Deploy build | Deploy `50357477144` job `build` | 18:11:03–18:14:53 | 3m50s |
| Deploy step | Deploy `50357477144` job `deploy` | 18:15:03–18:15:14 | 11s |

Full CI run `50356807353` was 9m04s (18:06:55–18:15:59Z); the Test job was 8m28s. Deploy run
`50357477144` was 4m43s (18:10:32–18:15:15Z). Its `build` job spent 3m13s in domain unit tests and
5s in TypeScript typecheck.

## PART 2 — FOR AI / DEVELOPERS

- **Test edit:** `src/utils/__tests__/perfTiming.test.ts` gained one assertion; the commit hook also
  staged the regenerated `KNOWLEDGE_BASE.md`. Focused run:
  `npx vitest run src/utils/__tests__/perfTiming.test.ts` — 1 file, 5 tests passed.
- **First attempt:** `queue-1797613086919-1930d62` (`1930d629b`, base `f250d58f8`) was quarantined
  as `failed-1797613086919-1930d62` by a batch keeper chunk-budget failure: chunk count 114 over
  the 112 budget. The retry above used fresh `origin/main` `0026f03c0`; it landed in a batch of seven
  queue branches and the bot's auto-claim commit.
- **Queue branch run:** `50355305404`, Merge Train (queue-* -> main), head branch
  `queue-1797616716853-a3415559`, run created 17:58:50Z, job 18:02:38–18:10:36Z (7m58s), drain step
  18:03:01–18:10:33Z (7m32s). The run is marked `failure` at the end of the drain pass, after this
  branch had landed; the `merge-train` status on `a3415559` is `success` — "Landed on main as
  c2e6d2d" (18:07:04Z). Job steps: checkout 12s, install 5s, drain 7m32s.
- **Merge commit:** `42e1bde2c` (parents `1733de031` and `a34155594`), subject
  `Merge remote-tracking branch 'origin/queue-1797616716853-a3415559'`. GitHub made no workflow run
  with `head_sha=42e1bde2c`; the push tip `c2e6d2dc3` carries the CI run that covers it.
- **CI run `50356807353`:** success, created 18:06:55Z, completed 18:15:59Z. Jobs: Test, Typecheck &
  Build 8m28s; Build & Size Checks 29s; schema-guard 18s. Test job: checkout 12s, install 7s, unit
  suite 5m36s, verify gates 44s (layer boundaries / engine typecheck 16s), TypeScript typecheck 7s,
  oxlint 2s, production build 2s, crawl check 1s, headless browser install 24s, reflow 59s, Pages
  subpath build 2s. Build & Size Checks: install 4s, keeper bundle build 3s, circular-chunk check
  1s, hidden-module checks 0s, all-modules build 4s, both bundle ceilings 4s.
- **Other tip runs:** Preflight CI `50356806961` success (job 13s); Repo Guardrails & Workflow
  Validation `50356806780` success (lint 21s, validate 30s); CodeQL `50356806832` success (run
  8m11s, JavaScript/TypeScript 7m09s). The later CI run `50357476300` on `05f329df7` was cancelled;
  it is not the timing source.
- **Deploy run `50357477144`:** success, on `main` `05f329df7`, created 18:10:32Z, completed
  18:15:15Z. Guard 14s, build 3m50s, deploy 11s. Build job: install 1s, domain unit tests 3m13s,
  version alignment 0s, Decision Ledger 0s, layer boundaries / engine typecheck 11s, TypeScript
  typecheck 5s, Bun subpath production build 4s, Pages artifact upload 1s; deploy step 7s.
- **Docs landing:** this page, its two README rows and the wire entry are committed on fresh
  `origin/main` `23006a8f5` and queued through a separate queue branch; no app source, gate, budget
  or threshold is changed.

## Housekeeping

- Kept: chat branch and the test commit record; deleted local queue branches after their commits
  were proved on `origin/main`.
- Checked on this docs commit: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `git diff --check`.
- Removed: `/tmp` timing logs and the local queue branch for the test landing.
