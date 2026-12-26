# WO-02: Consistent 8-Second "Undo" Toast on Reversible Barn Edits

- **Bucket:** `Now` (keeper build) | **Slices:** 2
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Extract one reusable **8-second Undo toast** hook + banner (zero livestock terms) and wire it to reversible barn edits: **bulk archive/restore**, **quick Bench saves**, and **inline dashboard toggle** (if one exists).

## Read first
1. `src/components/TasksScreen.tsx` (lines 130–200, 690–720 — existing `Undo` pattern)
2. `src/components/herd/HerdBulkActionBar.tsx` (full file)
3. `src/components/BenchScreen.tsx` (grep `setLoggedSessionMap`, `save`, `toast` — matching windows only)
4. `src/components/SpeciesDashboardScreen.tsx` (grep `archive` / `Undo` / `toast` — matching window only)

## Do NOT
- Do NOT make **permanent Delete** undoable via toast (keep delete confirmation dialog).
- Do NOT refactor `TasksScreen` internals.
- Do NOT invent a partial revert if a flow has no safe inverse (skip that flow and report it).

## Spec
- **Hook `src/hooks/useUndoToast.ts`** (pure, domain-agnostic):
  ```ts
  export interface PendingUndoAction { id: string; message: string; undoLabel?: string; expiresAt: number; onUndo: () => void | Promise<void>; }
  export function useUndoToast(durationMs = 8000): {
    current: PendingUndoAction | null; dismiss: () => void; triggerUndo: () => Promise<void>;
    showUndo: (message: string, onUndo: () => void | Promise<void>, undoLabel?: string) => void;
  };
  ```
  - Use `expiresAt` (`Date.now() + durationMs`) so backgrounded tabs still expire accurately; clear timer on replace and unmount.
  - Double-tap safe: `triggerUndo` clears `current` *before* awaiting `onUndo()`.
  - If `onUndo` throws, surface a plain-English error (never a silent catch).
  - Replacing an active toast makes the prior action non-undoable (clean timer replacement).
- **Concurrency rule:** Every `onUndo` must write through the existing guarded write path — never resurrect a record edited or deleted in another tab during the 8s window; on conflict, keep current state and show a plain-English conflict message.
- **Banner `src/components/common/UndoToastBanner.tsx`** (`src/components/common/` is a new dir):
  - Fixed above `MobileBottomNav` (`bottom-20 md:bottom-6`), centered, `max-w-md`, `z-40` (below dialogs at `z-50`).
  - Plain message + **Undo** + **Dismiss (`×`)**; quiet non-animated countdown bar/text under `prefers-reduced-motion`.
- **Wired flows:**
  1. `HerdBulkActionBar.tsx`/caller: after bulk Archive/Restore → `showUndo("Archived N animal(s)", restorePreviousState)`.
  2. `BenchScreen.tsx`: after quick Bench weight/care/trim save → `showUndo("Saved for <name>", revertLastBenchSave)` (atomic: if save created multiple rows, revert all or none, and clear session checkmark).
  3. `SpeciesDashboardScreen.tsx`: wire only if an inline reversible toggle exists; else leave untouched and note it.
- **Edge case:** undo after species switch must still target the original record safely (or refuse cleanly).

## Slices
- **Slice A:** Create `src/hooks/useUndoToast.ts`, `src/components/common/UndoToastBanner.tsx`, and fake-timer Vitest tests (8s auto-dismiss, double-tap fires once, second `showUndo` resets timer, `expiresAt` across tab hide, unmount cleanup, error surfacing).
- **Slice B:** Wire into `HerdBulkActionBar` caller, `BenchScreen`, and (if applicable) `SpeciesDashboardScreen` with guarded-write conflict test.

## A11y (delta from WO-COMMON)
- Container `role="status"` `aria-live="polite"` (never `assertive`); do NOT steal keyboard focus from Bench inputs on appear.
- Dismiss button: `aria-label="Dismiss notification"`. `Escape` dismisses when focus is inside banner.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:silent-catches && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): banner sits above `MobileBottomNav`, never covers Save buttons, Undo restores Herd bulk Archive and Bench save.
- [ ] Double-tap fires once  [ ] Conflict keeps newer edit + plain message  [ ] No focus steal  [ ] Delete still confirm-only.

## Stop if
A flow has no safe atomic inverse — wire the safe flows, list the skipped one, do not invent a partial revert.
