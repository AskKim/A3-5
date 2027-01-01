/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Manual service-worker update governor (auto, notify or pinned), uncached version and status gate, and single-reload controllerchange handshake.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Thin entry for the PWA update manager: state, policy and guards live in
 * `pwaUpdateManagerState.ts`; remote checks, worker registration and apply paths live in
 * `pwaUpdateManagerRemote.ts`. This file re-exports the same names in the same order.
 */

export type { PwaUpdatePolicy } from './pwaUpdateManagerState';
export { UPDATE_NOTICE_REARM_MS } from './pwaUpdateManagerState';
export { APPLY_UPDATE_TIMEOUT_MS } from './pwaUpdateManagerRemote';
export { getPwaUpdateState } from './pwaUpdateManagerState';
export { getPwaUpdatePolicy } from './pwaUpdateManagerState';
export { setPwaUpdatePolicy } from './pwaUpdateManagerRemote';
export { markPreUpgradeBackupVerified } from './pwaUpdateManagerState';
export { resetPwaUpdateManagerForTests } from './pwaUpdateManagerRemote';
export { attachControllerChangeReloadGuard } from './pwaUpdateManagerRemote';
export { refreshPrecacheThroughServiceWorker } from './pwaUpdateManagerRemote';
export { fetchUpgradeGateDecision } from './pwaUpdateManagerState';
export { checkForPwaUpdateNow } from './pwaUpdateManagerRemote';
export { unregisterServiceWorkersAndClearCaches } from './pwaUpdateManagerRemote';
export { purgePrecacheCaches } from './pwaUpdateManagerRemote';
export { initPwaUpdater } from './pwaUpdateManagerRemote';
export { dismissPwaUpdateBanner } from './pwaUpdateManagerState';
export { rearmDismissedUpdateNotice } from './pwaUpdateManagerState';
export { hasBlockingModalOpen } from './pwaUpdateManagerState';
export { applyPwaUpdateNow } from './pwaUpdateManagerRemote';
export { usePwaUpdateStatus } from './pwaUpdateManagerRemote';
