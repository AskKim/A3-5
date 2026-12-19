SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — M2 S7c cloudAppFolderSync refusals (2026-12-18)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Row S7c of `workorder-coverage-repo-sweep-3` covers the refusal and resume answers of
`src/storage/cloudAppFolderSync.ts`: a provider that answers 401 drops the memory-only token and
names the failure, a provider that answers 200 with an empty body is skipped without merging
anything, and a resumed sync does not re-read a chunk it already pulled. The proof file
`src/storage/__tests__/cloudAppFolderSyncRefusals.test.ts` had already landed with 20 tests in
`2a86cd1f9` (merged `9139299ff`) without the plan row being marked. This run kept all 20, added 9
tests for the remaining reachable dark statements, and closed the row as `[DONE]` with a fresh
measured pair.

**Changed (tests and docs only, no hand-authored source change):**

- The module under test is never mocked. Its switches sit at the edges: a transport stand-in, the
  real `fetch` path, `window`, `sessionStorage`, `localStorage` and the persisted-state patch.
- The 3 required shapes are proved: HTTP 401 (token cleared, error named), HTTP 200 with an empty
  delta body (skipped, no operation merged), and a resumed sync that does not re-read a chunk it
  already pulled (plus its own chunk left alone while local work is queued).
- The 9 added tests cover the 2,000-name ring cap and oldest eviction, OAuth redirect resolution for
  the Android wrapper, Tauri loopback config and a missing window, each native sign-in refusal
  sentence, a browser-URL provider error, the token-exchange redirect fallback and a non-Error
  failure, a plain transport failure, a stored breaker with no status code, omitted host
  clock/visibility defaults, a background run through a memory token, and the Google Drive and
  OneDrive provider fallback fields.
- Three generated bookkeeping files also changed so the plan registry stayed in sync:
  `KNOWLEDGE_BASE.md` (test lines 231,332 to 231,632), `docs/agent/state/REMAINING_WORK.md`
  (open rows 36 to 35, `[DONE]` 27 to 28) and `src/app/adminPlanRunSummary.ts` (`openSteps` 36 to
  35).

**Measured pair:** `npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/cloudAppFolderSync.ts`
with `--coverage.reportOnFailure=true` added because the unrelated
`src/storage/__tests__/storageBacklogResiduals.test.ts` failed one test on the branch base,
before `ca4598242` repaired it on main; the file passes 82 tests on the current tip.

- Before (current tree without `cloudAppFolderSyncRefusals.test.ts`; 120 files, 1,193 tests,
  1 unrelated failure): statements 91.10 (389/427), branches 75.71 (212/280), functions 94.23
  (49/52), lines 92.46 (380/411).
- After (121 files, 1,222 tests, the same 1 unrelated failure; the proof file itself passes all 29
  tests): statements 99.06 (423/427), branches 92.86 (260/280), functions 100.00 (52/52), lines
  99.76 (410/411).

**Stays dark, with the reason:**

- 83, the duplicate seen-name guard in `rememberSeenRemoteChunkName`: the download loop checks
  `seenNames.has(file.name)` first, and uploads use freshly generated chunk names the provider
  echoes; only a provider renaming an upload to an already-seen chunk name could take it.
- 264, `appendUploadedOpIds` with no ids: both callers pass a non-empty list.
- 621, the `typeof window === 'undefined'` return in `isAndroidWrapperHost` (function at 620):
  its only caller, `resolveCloudOAuthRedirectUri` at line 656, already returned on
  `typeof window === 'undefined'` at line 657 before calling the helper at line 658.
- 768-771, the duplicate OAuth state-prefix guard: the entry guard at lines 753-758 already
  returned `{ handled: false }` for a non-`cpcloud_` native state.

No fake test was written for any of them.

## PART 2 — FOR AI / DEVELOPERS

- **Row:** `docs/plans/workorder-coverage-repo-sweep-3.yaml` → `src/storage/cloudAppFolderSync.ts`
  `M2 S7c` was `[DONE]` at `4ad6cc117` with the measured pair and four remaining dark statements.
  At that commit the two other split rows S7b and S8b were `[TODO]` on purpose; `S1b`, `S2b`,
  `S4b`, `S5b`, `S6b` were `[DONE]` on 2026-12-17 and `S7c` `[DONE]` on 2026-12-18. S8b closed
  in `9b3fb3294` (2026-12-18 08:14:08Z), S7b closed in `8ce2b5d09` (2026-12-18 22:01:48Z), and
  the finished plan was removed in `42b1ee991` (2026-12-18 22:02:09Z), so no live row remains.
- **Test file:** `src/storage/__tests__/cloudAppFolderSyncRefusals.test.ts` (29 tests: 20 kept,
  9 added). No mock of `cloudAppFolderSync.ts` itself.
- **COVERAGE.md:** an unreachable-arm row at `docs/agent/rules/COVERAGE.md:297` records lines 83,
  264, 621 (`isAndroidWrapperHost`, function at 620) and 768-771; the 20 remaining branch arms are
  named as backlog, not unreachable.
- **Landing:** Landed in merge `1602b1016` (2026-12-18 10:04:34Z, queue branch
  `queue-1797588228632-a262787`), which carries page commit `4ad6cc117` and branch head
  `49b9987be` of `freebuff/936944802a14be451558ab1c`. When the page was written, main CI run
  `50250893332` on `6a1b61fef` had concluded `failure`, and the branch was pushed instead of
  queued through the Merge Train. No plan claim was held for this order and none is left.
- **No other changes:** no hand-authored source, gate, floor, budget, ceiling, prompt, deploy file,
  scorecard, `known-red-tests.json`, `AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/`
  file changed; the three generated bookkeeping files listed above were refreshed by the same
  commit.
