SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F2 cloud folder sync panel waits on the port's returned result (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F2 of `workorder-test-signals-and-fixtures` by chat `c2188e4` on branch
  `freebuff/2188e448ffe4863bf402d437` from fresh `origin/main` `269625481`.
- **What F2 really is.** `CloudAppFolderSyncPanel` keeps no store and writes no record. Its sync
  ports are props — `onSyncNow`, `onResetAndRetry` and `onStartPkce` — and each answers with a
  promise. The panel awaits that promise and writes its `RunCloudAppFolderSyncResult` (ok, error,
  circuit-breaker and count fields) into local component state rendered as `role="status"` or
  `role="alert"`; a rejected PKCE promise is caught into the alert sentence. The real signal is the
  port's returned promise result (or rejection), not a stored row.
- **What changed.** The five tests that read a port-driven sentence in
  `src/components/__tests__/CloudAppFolderSyncPanel.test.tsx` now first wait on the port's recorded
  call and the promise it returned resolving to that exact `RunCloudAppFolderSyncResult` (or
  rejecting for PKCE). Only after that do they read the rendered status or alert. The four
  synchronous tests (off by default, short token, valid token, refused token) are unchanged. No
  assertion was loosened and no timeout was raised.
- **Proof.** With the port calls temporarily removed from `handleManualSync`,
  `handleResetAndRetry` and `handleStartPkce`, all five tests failed at the new wait
  (`expected "vi.fn()" to be called 1 times, but got 0 times`) in 1.02–1.04 s each. With the port
  calls restored and the component state writes temporarily removed, four tests failed at the
  rendered status or alert (`Unable to find role="status"` / `Unable to find role="alert"`) in
  1.02–1.06 s each; the retry test passed because its wait is on the port result. Restored, the
  focused file passed 9 of 9 in 0.53 s of test time with the default waits.
- **Files touched.** `src/components/__tests__/CloudAppFolderSyncPanel.test.tsx` (test commit
  `2d9023b87`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F2 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, app source, the scorecard,
  deploy files, budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`,
  `import/`, `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/2188e448ffe4863bf402d437` from fresh `origin/main` `269625481`.

**Signal used.** `deferSyncAnswer` opens a manually settled `RunCloudAppFolderSyncResult` promise;
the test passes its calling mock as the port prop. Each sync test waits on
`expect(port).toHaveBeenCalledTimes(1)`, asserts the panel received that deferred promise
(`port.mock.results[0]?.value`), resolves it with the exact result object, and awaits
`expect(portAnswer).resolves.toBe(result)` before reading the rendered status or alert. The PKCE
test uses the same shape with a rejecting `Promise<void>`, waits on `onStartPkce` being called with
`('google_drive', 'client-123')`, rejects, and awaits `expect(pkceAttempt).rejects.toThrow(...)`
before reading the alert.

**Checks.** Focused file 9/9 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and
`npm run verify:agent-doc-links` PASS.
