SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F1 app residuals dialog focus waits on the focus write (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F1 of `workorder-test-signals-and-fixtures` by chat `c76ea3e` on branch
  `freebuff/76ea3e02d5a6ef96ebe83198`, cut from fresh `origin/main` `93e3bb817`.
- **What F1 really is.** The row said "waits on text where the app wiring writes; wait on the
  wiring's saved record." The app-wiring premise is wrong for this file: it holds no store and no
  test in it writes a saved app record. Its only waits that query rendered text are three
  `useAccessibleDialog` focus tests that called `screen.getByText('First')` inside `waitFor`. The
  fact those tests prove is the dialog hook's focus write (`targetEl.focus`,
  `focusables[0].focus` and `previouslyFocused.focus` with `{ preventScroll: true }`,
  `src/utils/useAccessibleDialog.ts:131`, `:141`, `:202`).
- **What changed.** A new `trackFocusWrites` / `waitForFocusWrite` pair records the hook's `focus`
  calls on `HTMLElement.prototype.focus`. The initial-target, first-control and trigger-restore
  tests now wait for the recorded focus write on the expected element before they assert
  `document.activeElement`, and they keep every rendered element assertion. No assertion was
  loosened and no timeout was raised.
- **Proof.** With the three hook focus writes temporarily removed, the focused file failed 3 of 38
  (the three changed focus tests) at the write wait with `AssertionError: expected false to be true`
  after 4.23 s, not a timeout; the other 35 passed. Restored, the focused file passed 38 of 38 in
  485 ms with the default 1 s `waitFor` timeout and none raised (test commit `2986b7a8b`).
- **Files touched.** `src/app/__tests__/utilsFeaturesAppResiduals.test.tsx` (test commit
  `2986b7a8b`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F1 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The branch lands through the Merge Train when main is green.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/76ea3e02d5a6ef96ebe83198` from fresh `origin/main` `93e3bb817`, test
commit `2986b7a8b`.

**Signal used.** `trackFocusWrites()` spies on `HTMLElement.prototype.focus`, records each call's
`this` element and options, and calls through so `document.activeElement` still updates.
`waitForFocusWrite(writes, target)` waits with `waitFor` for a recorded call on `target` with
`{ preventScroll: true }`; the tests then keep `expect(document.activeElement).toBe(target)`. The
production writes are `targetEl.focus({ preventScroll: true })` for `initialFocusRef`
(`src/utils/useAccessibleDialog.ts:131`), `focusables[0].focus({ preventScroll: true })` for the
first focusable control (`:141`), and `previouslyFocused.focus({ preventScroll: true })` in the
cleanup animation frame (`:202`).

**Remaining waits in this file.** The other waits read dialog module writes (`getOpenDialogCount`,
subscriber counts, `document.body.style.overflow`, `inert` attributes, and `document.activeElement`
for the dialog container without a text query) and the lazy route's recorded `reload` call; none
waits on rendered text after a write.

**Checks.** Focused file 38/38 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
