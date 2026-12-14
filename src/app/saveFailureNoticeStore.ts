/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers the last save that failed, so a short line can stand next to the
 * control that was tapped while the full message and its buttons stay in the banner at the top of
 * the page.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useWorkspaceStore.reportPersistenceFailure` is the single writer: every save path in the app
 * reports through it, so one call here covers all of them. `SaveFailureNotice` reads the notice and
 * each screen area mounts it once with the scope that owns that area (`saveFailureScope.ts`), so the
 * short line appears where the save was made and nowhere else.
 *
 * The notice clears when a later save succeeds (a success message runs `clearSaveFailureNotice`) or
 * when the banner is dismissed.
 *
 * Only the action label is kept here: the label -> area table lives in the lazy component, so this
 * module — which sits in the boot chunk with the store — stays a few hundred bytes.
 */
export interface SaveFailureNotice {
  /** The action that failed, as the banner names it. Kept for diagnostics and tests. */
  action: string;
}

let notice: SaveFailureNotice | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) listener();
}

export function subscribeSaveFailureNotice(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current notice; the same object until it changes, as `useSyncExternalStore` requires. */
export function getSaveFailureNotice(): SaveFailureNotice | null {
  return notice;
}

/** Called by the store's persistence-failure reporter; replaces any notice already showing. */
export function recordSaveFailure(actionLabel: string): void {
  notice = { action: actionLabel };
  notifyListeners();
}

/** Called when a later save succeeds, and when the banner's Dismiss is used. */
export function clearSaveFailureNotice(): void {
  if (notice === null) return;
  notice = null;
  notifyListeners();
}
