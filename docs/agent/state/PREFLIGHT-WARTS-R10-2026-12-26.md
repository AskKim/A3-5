SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R10 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R10` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml`: full-gate HIGH, fix or quarantine `src/components/__tests__/eLegsScreen.render.test.tsx` (passes alone, flaky under full load) with evidence. Source report `prompts/preflight/uni/reports/` is gitignored (`.gitignore:46`), so the evidence lives here.

**Base:** `AskKim/A3-5` `origin/main` `9e3907b83`.

## PART 1 — FOR HUMANS

### What was wrong

One test in `hubBackupPanel.render.test.tsx` replaced `HTMLElement.prototype.scrollIntoView` and then put it back by assigning `HTMLElement.prototype.scrollIntoView = original`. When the browser test environment had no such property yet, `original` was `undefined`, and the assignment left an own `scrollIntoView: undefined` on `HTMLElement.prototype`. The shared jsdom test worker (files with no module mocks and no `fake-indexeddb` share one worker, `isolate: false`) then kept that own property for every later test file in the same worker. In `eLegsScreen.render.test.tsx`, the test "brings the Add certificate panel into view, focuses its first field, and returns to the row after saving" set its scroll mock on `Element.prototype.scrollIntoView`; buttons are `HTMLElement`s, so the own `undefined` on `HTMLElement.prototype` shadowed the mock and the component's optional `scrollIntoView?.()` call did nothing. The test then waited 5 seconds for the mock to be called and failed. Which file runs before which in the shared worker depends on scheduling, so the file passed 14/14 alone and failed only under full-suite load.

### Fix

`src/components/__tests__/hubBackupPanel.render.test.tsx` now saves the own-property descriptor of `HTMLElement.prototype.scrollIntoView` and, in `finally`, restores that descriptor if it existed or deletes the own property if it did not. No app component changed, no known-red entry was added, and no gate, workflow, prompt or `AGENTS.md` changed.

### Proof

- Merge Train command: `npm run verify:test-baseline`, which runs `npm run --silent test -- --reporter=json --outputFile=<tmp>`, that is `vitest run --reporter=json`.
- CI evidence: Merge Train run 51876704660 (job 160386223187) quarantined `queue-1798248328320-a1ef051` at 01:31:22Z with `verify:test-baseline: not on known-red list: src/components/__tests__/eLegsScreen.render.test.tsx > ELegsScreen leg ledger brings the Add ce`.
- Deterministic local reproduction on `9e3907b83` with the same runner: `npx vitest run --project jsdom-shared --maxWorkers=1 --no-file-parallelism src/components/__tests__/hubBackupPanel.render.test.tsx src/components/__tests__/eLegsScreen.render.test.tsx` — 1 of 24 tests failed (1 run, 1 failed): `eLegsScreen.render.test.tsx:407`, `AssertionError: expected [] to include <section …>(5)</section>` after 5122 ms. With `eLegsScreen` first or alone it passed.
- Same command after the fix: 24 of 24 tests passed (14/14 in `eLegsScreen.render.test.tsx`, 10/10 in `hubBackupPanel.render.test.tsx`), 1 run, 0 failed.
- Focused file after the fix: `npx vitest run src/components/__tests__/eLegsScreen.render.test.tsx` — 14/14 passed.
- Fresh full-suite train check after the fix: `npm run verify:test-baseline` on the fixed tree — PASS, exit 0, 9,569 tests, none failed.

### Limits

- The 00:45Z quarantine was reported by the owner but its log was not kept in this run; the 01:31Z quarantine log was read directly from the GitHub Actions API.
- This machine has no GitHub-hosted 4-core runner timing, so the full-suite proof is one clean run on the fixed tree plus the deterministic two-file reproduction of the shared-worker order.

## PART 2 — FOR AI / DEVELOPERS

**Change:** `src/components/__tests__/hubBackupPanel.render.test.tsx` lines 95-113: `const original = HTMLElement.prototype.scrollIntoView;` became `Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')`, and the `finally` block restores the descriptor with `Object.defineProperty` when present, else `Reflect.deleteProperty`. Root cause: own-property shadowing across `jsdom-shared` (`isolate: false`) files. `src/components/__tests__/animalEditorFocusOrder.render.test.tsx` already deletes the own property when absent, so only `hubBackupPanel` carried the leak. `eLegsScreen.render.test.tsx` was left unchanged; the earlier timeout widening (`68cbaab7f`) was not the cause.
