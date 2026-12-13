/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one open database handle, kept in a small box beside the storage layer so
 * the owner's Storage Stress page can reach it without the main app paying for a new store key on
 * every cold start.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The open workspace adapter, as a handle for the one owner-only screen that writes in bulk.
 *
 * `useWorkspaceStore` is the only writer: it sets this in the one place it already builds the
 * adapter. `@app/ports/storageStress` is the only reader, and the Storage Stress page reaches the
 * adapter through that port, so a component never imports the storage layer itself.
 *
 * Two importers, and no more: `npm run verify:active-adapter` fails when any other module imports
 * this file, so the handle cannot quietly grow into a second store. It lives in the storage layer
 * rather than beside the store because the app layer may not import `src/hooks/*`
 * (`verify:layers`), and the port is what the page is allowed to read.
 *
 * It holds no React state, opens nothing and calls nothing: a setter and a getter, so the boot path
 * pays for one assignment and one call, not a subscription.
 */
let activeAdapter: unknown = null;

/** Record the adapter the workspace store has open. Called once, where the store builds it. */
export function setActiveWorkspaceAdapter(adapter: unknown): void {
  activeAdapter = adapter;
}

/** The open adapter as the caller's own shape, or `null` before the store has opened one. */
export function getActiveWorkspaceAdapter<T>(): T | null {
  return activeAdapter as T | null;
}
