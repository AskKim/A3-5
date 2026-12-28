/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the link to the native phone shell and the optional iPhone store for saved ideas, so other storage code can ask for it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Native platform bridge slot, container info, and the captured-ideas backing store seam.
 * Split unchanged out of `storageProtection.ts`, which re-exports every public symbol.
 */

import type { IPlatformBridge, PlatformContainerInfo } from '@engine/bridge/index';
import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';

/** Native container metadata re-exported for callers of this module. */
export type NativeContainerInfo = PlatformContainerInfo;

let activeStorageProtectionBridge: IPlatformBridge | null = null;

/** Supplies the platform bridge used for persistent-storage and quota calls. */
export function configureStorageProtectionBridge(bridge: IPlatformBridge | null): void {
  activeStorageProtectionBridge = bridge;
}

/**
 * The adapter the captured-ideas store writes through on an Apple `WKWebView`, or `null`.
 *
 * The slot lives here, not in `capturedIdeasStore`, because the composition root is what knows the
 * platform bridge and the store is a lazy module: boot fills the slot at start-up and the store reads
 * it when the Suggestions Backlog opens, so boot no longer imports the store or its parser. This
 * module is already in the boot closure and the store already imports it, so the seam adds no chunk
 * and no second copy.
 */
let activeCapturedIdeasBackingStore: IStorageAdapter | null = null;

/**
 * Installs the optional content-agnostic backing store (such as `NativeBridgeStorageAdapter` on iOS
 * `WKWebView`) so user-authored captured ideas survive 7-day WebKit ITP eviction.
 */
export function configureCapturedIdeasBackingStore(adapter: IStorageAdapter | null): void {
  activeCapturedIdeasBackingStore = adapter;
}

/** The backing store installed for captured ideas, or `null` when the browser chain is enough. */
export function capturedIdeasBackingStore(): IStorageAdapter | null {
  return activeCapturedIdeasBackingStore;
}

export function isWrappedNativeContainer(): boolean {
  return Boolean(activeStorageProtectionBridge?.getCapabilities().hasNativeBridge);
}

export function queryNativeContainerInfo(timeoutMs = 400): Promise<PlatformContainerInfo | null> {
  if (!isWrappedNativeContainer() || !activeStorageProtectionBridge?.getContainerInfo) {
    return Promise.resolve(null);
  }
  return activeStorageProtectionBridge.getContainerInfo(timeoutMs);
}
