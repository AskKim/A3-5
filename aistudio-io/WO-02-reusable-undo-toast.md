# WO-02: Consistent 8-Second "Undo" Toast on Reversible Barn Edits

- **Brainstorm ID:** `#36` (Rank #2 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build)
- **Slices:** 2 small slices

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Extract one tiny, reusable **8-second Undo toast** pattern (matching what `TasksScreen` already does for ticked chores) and wire it to routine reversible barn edits: **archive/restore**, **status changes**, and **quick Bench saves** — so a gloved mis-tap is always one tap away from reverting.

## Read first only
1. `src/components/TasksScreen.tsx` (lines 130–200 and lines 690–720 — existing `Undo` button pattern)
2. `src/components/herd/HerdBulkActionBar.tsx` (full file, ~180 lines)
3. `src/components/BenchScreen.tsx` (search `setLoggedSessionMap`, `save`, `toast` — only read matching windows)
4. `src/components/SpeciesDashboardScreen.tsx` (search `archive` / `Undo` / `toast` — only matching window)

## Do NOT Touch
- Do NOT make **permanent Delete** undoable through this toast (keep delete confirmation dialog!).
- Do NOT refactor working `TasksScreen` internals beyond optional reuse of the shared hook/UI later.

## Design (copy exactly)

### 1. Reusable Undo Toast Hook (`src/hooks/useUndoToast.ts`)
Zero livestock terms — pure reusable hook so future modules (`Facility`, `Shows`, `CRM`, `Feed`) can reuse it directly.
```ts
export interface PendingUndoAction {
  id: string;
  message: string;           // Plain English, e.g., "Archived 3 animals"
  undoLabel?: string;        // Default: "Undo"
  expiresAt: number;         // Date.now() + durationMs
  onUndo: () => void | Promise<void>;
}
export function useUndoToast(durationMs = 8000): {
  current: PendingUndoAction | null;
  showUndo: (message: string, onUndo: () => void | Promise<void>, undoLabel?: string) => void;
  triggerUndo: () => Promise<void>;
  dismiss: () => void;
};
```
Rules:
- Calling `showUndo` replaces any prior timer cleanly (`window.clearTimeout` in cleanup).
- Double-tap safe: `triggerUndo` clears `current` *before* awaiting `onUndo()` so tapping twice cannot fire `onUndo` twice.
- Cleanup timer on unmount (zero leaked timers).
- If `onUndo` throws, surface a brief plain-English error message (never a silent catch).

### 2. Reusable Presentational Banner (`src/components/common/UndoToastBanner.tsx`)
- Fixed above `MobileBottomNav` on phones (`bottom-20 md:bottom-6`), centered, max-w-md, `z-40` (never blocking dialogs at `z-50`).
- Plain text message + **Undo** button + small **Dismiss (`×`)** button.
- Show a quiet non-animated text/bar countdown (no twitchy animations if `prefers-reduced-motion: reduce`).

## Slices

### Slice A — Hook, Banner & Unit Test
1. Create `src/hooks/useUndoToast.ts` and `src/components/common/UndoToastBanner.tsx`.
2. Add Vitest test using fake timers covering: auto-dismiss at `8000ms`, immediate `triggerUndo` runs `onUndo` exactly once, second `showUndo` resets timer, unmount clears timer.

### Slice B — Wire Into 3 Active Reversible Flows
1. `HerdBulkActionBar.tsx` / caller: after bulk **Archive** or **Restore**, call `showUndo(\`Archived ${n} animal(s)\`, restorePreviousState)`.
2. `BenchScreen.tsx`: after saving a quick Bench weight/care/trim log, call `showUndo(\`Saved for ${animalName}\`, revertLastBenchSave)` (reverts the created weight/care entry and removes the session checkmark).
3. `SpeciesDashboardScreen.tsx`: only if an inline reversible toggle exists (e.g., marking a quick task done or archiving); otherwise leave untouched and note it.

## A11y (plus WO-COMMON baseline)
- Container: `role="status"` and `aria-live="polite"` (NOT `assertive`, so screen readers aren't jolted).
- **Undo** and **Dismiss** buttons: `min-h-11 min-w-11` (`>= 44×44px`).
- Dismiss button MUST have `aria-label="Dismiss notification"`.
- Keyboard: **Undo** button reachable by Tab with a visible `focus-visible` ring; pressing `Escape` dismisses toast if focused inside it.
- Do NOT auto-steal keyboard focus away from Bench inputs when the toast appears!
- Respect `prefers-reduced-motion: reduce` (no slide/bounce animation).

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:silent-catches && npm run verify:layers && npm run build
```
Visual check: at **360px** and **1280px**, verify the Undo toast sits cleanly above `MobileBottomNav`, never covers primary Save buttons, and tapping **Undo** restores state in both Herd bulk Archive and Bench save.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, flows wired, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** concurrency batch landed (one-click concurrent-edit guard, mergeable-field rules, atomic delete+stub). Undo must restore through the same guarded write path — never resurrect a record another tab edited/deleted in the 8s window; on conflict, surface it and keep current state.
- **Edge cases:** undo after species switch; second action replaces first (first becomes non-undoable — say so in copy if tested); Bench save that created multiple rows reverts all or none; timer across tab hide (use expiresAt, not tick counting).
- **Acceptance:** [ ] double-tap undo fires once [ ] conflict case keeps newer edit + plain message [ ] no focus steal [ ] delete still confirm-only.
- **Stop if:** a flow has no safe inverse — wire the other flows, list the skipped one, don't invent a partial revert.
