SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F23 species dashboard residuals wait on preview and save writes (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F23 of `workorder-test-signals-and-fixtures` by chat `cc0742a` on branch
  `freebuff/c0742a15ce510ec31487cfaf`, cut from fresh `origin/main` `b1043ff9f`.
- **What F23 really is.** The row said "waits on text where a dashboard action writes; wait on the
  counters the store holds." That counter premise is wrong for this file. `SpeciesDashboardScreen`
  keeps no print counter in the store: the three cage-card print buttons only write the preview
  document into screen state (`setCageCardPrintState({ animals, titleContext, withQr })` in
  `handlePrintCageCardsForAnimals`, `src/components/SpeciesDashboardScreen.tsx:470`), and the
  preview modal receives that write as props. Closing the preview is
  `setCageCardPrintState(null)` (`src/components/speciesDashboard/SpeciesDashboardOverlays.tsx:678`).
  The only store write in the file is the chore save, which is refused in its test and already
  waited on the `store.saveTask` mock call.
- **What changed.** In `src/components/__tests__/speciesDashboardResiduals.render.test.tsx`,
  `PrintPreviewModal` is now mocked as a probe that records its props and mount count. The four
  cage-card tests wait on that recorded preview write (and on the probe unmounting after close)
  before reading the rendered title, which the probe still renders so every title assertion stays.
  The refused-save chore test now also awaits the settled `store.saveTask` promise after its
  recorded call. No assertion was loosened and no timeout was raised.
- **Proof.** With `setCageCardPrintState({ animals: targetAnimals, titleContext, withQr })`
  temporarily removed, all four cage-card tests failed at the probe wait
  (`expected null not to be null` three times, `expected +0 to be 1` for the close test). With the
  close write changed to a no-op, the close test failed at the unmount wait (`expected 1 to be
  +0`). With the `store.saveTask` call removed from `submitTask`, the refused-save test failed at
  the port wait (`expected "vi.fn()" to be called 1 times, but got 0 times`). All were assertion
  errors, not timeouts. Restored, the focused file passed 6 of 6 in 593 ms with the default 1 s
  `waitFor` timeout and none raised.
- **Files touched.** `src/components/__tests__/speciesDashboardResiduals.render.test.tsx` (test
  commit `8611e3d90`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F23 marked
  `[DONE]` and rewritten to the real signal), this state page, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/wire/bo.md` and the rebuilt
  `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Main is CI-red at `c71eb2497` / `b1043ff9f`, so this branch is pushed
  only and does not go through the Merge Train until main is green.
- **Never touched.** `docs/agent/known-red-tests.json`, `prompts/master_system_prompt.md`, the
  scorecard, deploy files, budgets, ceilings, the keep-off list, `npm run verify:*` thresholds,
  `AskKim/Pedigree`, `export/`, `import/`, `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/c0742a15ce510ec31487cfaf` from fresh `origin/main` `b1043ff9f`,
test commit `8611e3d90`.

**Signal used.** A `vi.hoisted` probe (`previewProbe`) holds `lastProps` and `mounted`. The mocked
`../PrintPreviewModal` (async factory, `useEffect` mount/unmount) records its props, increments
`mounted` on mount and decrements it on unmount, and renders the title, header notice and one
`Close preview` button that calls `props.onClose`. The three print tests wait for
`previewProbe.lastProps` not to be null, then assert the recorded `title`, `filename`,
`batchAnimalCount`, `batchPrintOptions` and `includeCageCardQr` props and the rendered title. The
close test waits for `previewProbe.mounted` to be 1, clicks the probe's close button, then waits
for `previewProbe.mounted` to be 0 before asserting the title is gone. The refused-save test waits
for `saveTask` to record one call, checks `saveTask.mock.results[0].value` is a promise and awaits
it in `act` before reading the kept input value. `afterEach` resets `lastProps` and `mounted`.

**Remaining waits in this file.** The blank-title test asserts `saveTask` was not called and reads
the still-open form; it drives no write. All other waits now wait on the write or the probe.

**Landing note.** Do not land through the Merge Train while main is CI-red. Push this branch and
land it when main is green, re-running the focused file after any merge with newer `origin/main`.

**Checks.** Focused file 6/6 passed; red-first proofs recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:wire` and `npm run verify:wire-index` run below.
