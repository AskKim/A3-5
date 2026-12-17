SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F19 prompts directory waits on the manifest fetch port (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F19 of `workorder-test-signals-and-fixtures` by chat `c9c9dc5` on branch
  `wo/f19-prompts-manifest-port-signal`, cut from fresh `origin/main` `948116b8c`.
- **What F19 really is.** The row said "waits on text where a prompt record is written; wait on the
  written record." `PromptsDirectoryScreen` writes no prompt record and has no store or write port:
  the prompt corpus is bundled read-only, and Refresh only GETs the folder-scan manifest at
  `<BASE_URL>assets/prompts-manifest.json?ts=...` through `fetch`, validates it, and writes the
  parsed manifest into React state (`setManifest`, `setSourceOrigin`, `setRefreshStatus`).
- **What changed.** The seven folder-scan refresh tests in
  `src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx` now wait on the `fetch`
  manifest port first: its recorded call count (and the manifest URL), then its settled manifest
  read (`response.json()` called) or its rejected response promise. Only after that do they read
  the rendered manifest record and status message. No assertion was loosened and no timeout was
  raised.
- **Proof.** With the scan fetch temporarily removed from `handleForceRefresh`, all seven refresh
  tests failed at the new wait (`expected "vi.fn()" to be called 1 times, but got 0 times`). With
  the fetch restored and the manifest state write (`setManifest(parsed)`,
  `setSourceOrigin('live_scan')`) temporarily removed, four tests failed at the rendered-record
  assertions (`Extra Prompt`, `Live /prompts/ scan`, `Master Prompt Survivor`, `Stable Prompt`).
  Restored, the focused file passed 13 of 13 in 3.52 s with the default waitFor timeout.
- **Files touched.** `src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx` (test
  commit `8db1cc092`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F19 marked
  `[DONE]` and rewritten to the real signal), this state page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/LANDED.md`, `docs/agent/team/wire/chats.md` and the
  rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, app source, the scorecard,
  deploy files, budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`,
  `import/`, `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `wo/f19-prompts-manifest-port-signal` from fresh `origin/main` `948116b8c`.

**Signal used.** `stubDeferredFetch` records the `fetch` call and returns a manually settled
`Response` promise (used for the in-flight read and the offline rejection); `stubManifestFetch`
records the call and opens a `manifestRead` gate when `response.json()` is called. Each refresh
test waits on `expect(fetchMock).toHaveBeenCalledTimes(1)` (or `2` on the second refresh), checks
the manifest URL, and waits on `manifestRead` or `await expect(responsePromise).rejects` before it
reads the rendered record or status.

**Checks.** Focused file 13/13 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check` and
`npm run verify:agent-doc-links` PASS.
