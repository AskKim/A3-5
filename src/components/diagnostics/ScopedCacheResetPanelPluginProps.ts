/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Scoped Cache Reset panel takes from the Developer page.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `scoped-cache-reset` plugin
 * package. The contract needs no imports, so the package keeps no runtime dependency on host code.
 */

export interface ScopedCacheResetPanelProps {
  readonly onRefreshStorageStatus?: () => void | Promise<unknown>;
  readonly refreshDiagnostics?: () => Promise<void>;
}
