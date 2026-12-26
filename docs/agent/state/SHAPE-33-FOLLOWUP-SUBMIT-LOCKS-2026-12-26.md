SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 33 follow-up — shared submit lock on two state-only paths (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** shape 33 follow-up on `AskKim/A3-5`: check the calendar-import confirm (`applyBusy`) and the Admin quick-add batch (`busy`) for a duplicate write when the save button is pressed twice, add the shared `useAsyncSubmitLock` only where the current code is unsafe, and prove the unsafe path with a failing-first check.

**Base and build stamp:** clean `main` on `AskKim/A3-5` at **`0bb474ab2`**. Build with the fix in the working tree (`npm run build`): entry **`assets/index-CpKgF_ir.js`**, `builtAt` **`2026-12-26T13:14:42.240Z`**, `appVersion` `0.1.0-alpha.4`, `commit` `0bb474ab`, `dev: false`.

## PART 1 — FOR HUMANS

### Result

**Admin quick-add was unsafe. Calendar-import confirm was already safe and was left unchanged.**

- **Admin quick-add (`AdminQuickAddPanel.tsx`) — unsafe.** The Add button was disabled only by React state `busy`, and `busy` clears in `finally` as soon as a fast save settles. A double-tap whose second click lands after that first save has settled but while the button is back on screen called `writeAdminQuickAddBatch` twice and added a second batch. Fixed with `useAsyncSubmitLock({ postSettleCooldownMs: 250 })`: the batch write is wrapped in `submitLock.runLocked`, and the Add button is disabled while `busy || submitLock.isSubmitting`. The lock clears after the cooldown, as on the other keeper forms. No field, module, screen shape or storage lane changed.
- **Calendar-import confirm (`CalendarImportModal.tsx`) — already safe, no edit.** `applyConfirmed` already returns early on `applyBusy` or an empty pending list, the Create button is disabled by `applyBusy`, and a successful save consumes the pending rows and removes the Create button. A failing-first probe on the current code — two clicks on `Create 1 pairing` before a gated `onCreateBreedings` settled — passed with the save called once, and the existing success test shows the button gone after the save. That probe asserted existing safe behaviour, so it was not kept. The file is unchanged.

### Failing check before the fix

Named test: `adds one batch when Add is double-tapped as a fast save settles` in `src/components/__tests__/adminQuickAdd.render.test.tsx`.

- **Before the fix:** the test failed on the current code: `expected "vi.fn()" to be called 1 times, but got 2 times`.
- **After the fix:** the test passes and the full touched test file passes (9 tests).

### Checks

- `npx tsc --noEmit` — PASS.
- Touched tests: `src/components/__tests__/adminQuickAdd.render.test.tsx` — PASS (9 tests). Existing calendar-import confirm success checks were spot-run unchanged — PASS (2 tests).
- `npm run build` — PASS (`assets/index-CpKgF_ir.js`, `builtAt` `2026-12-26T13:14:42.240Z`, `commit` `0bb474ab`, `dev: false`).
- No whole-suite rerun, no gate change, no formatting sweep, no rename, no dependency bump. `AGENTS.md`, the master prompt, workflows and deploy files were not touched. `verify:live-docs` was not run.

### Next job this revealed

Other buttons that share a single React `busy` state across two actions and clear it in `finally` — starting with `AdminQuickAddPanel`'s Clear button and `handleAdd` sharing `busy` — should get the same failing-first double-tap check before deciding whether they need the shared lock.

## PART 2 — FOR AI / DEVELOPERS

**Code changes (1 file):** `src/components/AdminQuickAddPanel.tsx` imports `useAsyncSubmitLock`, creates `submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 })`, wraps the `handleAdd` write body in `submitLock.runLocked`, and adds `submitLock.isSubmitting` to the Add button's `disabled` check and `Working…` label. `handleClear` and the existing busy state are unchanged.

**Test changes (1 file):** `src/components/__tests__/adminQuickAdd.render.test.tsx` adds the named failing-then-passing test with an immediate-resolving `saveAnimalsBatch`, one Add click, a wait for that save to settle, then an immediate second click before the 250 ms cooldown ends; it expects one write.

**Calendar file not changed:** `src/components/CalendarImportModal.tsx` keeps its `applyBusy` state, early return and disabled Create button. No duplicate-write check was kept for it because the current code already passes and clears the Create button on success.

**Files not changed:** no other form, storage lane, module, screen shape, gate, budget, ceiling, prompt, workflow, `AGENTS.md`, deploy file or engine pin. The untracked `shape24-files/` folder is not in this commit.
