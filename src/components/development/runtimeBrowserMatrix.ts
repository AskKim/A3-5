/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fourteen-signal browser capability matrix the runtime workspace renders, built from the live probes instead of being typed out by hand.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `DevelopmentScreen.tsx` by IMP-577: the same fourteen rows, in the same
 * order, with the same labels, details and fallbacks. A pure function of the probes it is handed,
 * so the runtime workspace can be read — and this list diffed — without the console's state.
 */

import type { StorageProtectionStatus } from '../../app/ports/storageProtection';
import type { detectCurrentBrowserCompatibility } from '../../app/ports/deviceCapabilityDetector';
import type { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { BrowserMatrixEntry, LiveResourceSnapshot } from './developmentTypes';

export interface BrowserMatrixInput {
  activeBrowserCompat: ReturnType<typeof detectCurrentBrowserCompatibility>;
  persistStorageSupported: boolean;
  storageStatus: StorageProtectionStatus | null;
  liveResourceSnapshot: LiveResourceSnapshot;
  platformBridge: ReturnType<typeof usePlatformBridge>;
}

export function buildBrowserMatrixEntries({
  activeBrowserCompat,
  persistStorageSupported,
  storageStatus,
  liveResourceSnapshot,
  platformBridge,
}: BrowserMatrixInput): BrowserMatrixEntry[] {
  return [
    {
      id: 'wasm',
      label: 'WebAssembly (SQLite)',
      supported: activeBrowserCompat.signals.wasmSupported,
      detail: activeBrowserCompat.signals.wasmSupported ? 'SQLite WASM engine' : 'JSON IDB fallback',
    },
    {
      id: 'opfs',
      label: 'OPFS Private FS',
      supported: activeBrowserCompat.signals.opfsSupported,
      detail: activeBrowserCompat.signals.opfsSupported ? '/tmp, /backups, /archives' : 'IDB vault fallback',
    },
    {
      id: 'worker',
      label: 'Module Web Workers',
      supported:
        activeBrowserCompat.signals.moduleWorkerSupported &&
        !activeBrowserCompat.signals.workerRuntimeDisabled,
      detail: activeBrowserCompat.signals.workerRuntimeDisabled
        ? 'Fallback active'
        : activeBrowserCompat.signals.moduleWorkerSupported
        ? 'Off-thread ZIP/OCR'
        : 'Main-thread yielded',
    },
    {
      id: 'dirPicker',
      label: 'Folder Sync Picker',
      supported: activeBrowserCompat.signals.directoryPickerSupported,
      detail: activeBrowserCompat.signals.directoryPickerSupported
        ? 'showDirectoryPicker()'
        : 'Use ZIP / Share sync',
    },
    {
      id: 'persist',
      label: 'Persistent Storage',
      supported: persistStorageSupported,
      detail: storageStatus?.persisted ? 'Granted lock' : persistStorageSupported ? 'Available' : 'OS managed',
    },
    {
      id: 'broadcast',
      label: 'BroadcastChannel',
      supported: liveResourceSnapshot.hasBroadcastChannel,
      detail: liveResourceSnapshot.hasBroadcastChannel ? 'Multi-tab live sync' : 'Storage-event fallback',
    },
    {
      id: 'locks',
      label: 'Web Locks API',
      supported: liveResourceSnapshot.hasWebLocks,
      detail: liveResourceSnapshot.hasWebLocks ? 'Cross-tab mutexes' : 'In-tab FIFO queue',
    },
    {
      id: 'ls',
      label: 'localStorage R/W',
      supported: liveResourceSnapshot.lsProbe.available && liveResourceSnapshot.lsProbe.writable,
      detail: liveResourceSnapshot.lsProbe.writable
        ? 'Writable'
        : liveResourceSnapshot.lsProbe.available
        ? 'Read-only'
        : 'Blocked / Private',
    },
    {
      id: 'ss',
      label: 'sessionStorage',
      supported: liveResourceSnapshot.hasSessionStorage,
      detail: liveResourceSnapshot.hasSessionStorage ? 'Available' : 'Blocked',
    },
    {
      id: 'clipboard',
      label: 'Async Clipboard',
      supported: activeBrowserCompat.signals.clipboardWriteSupported,
      detail: activeBrowserCompat.signals.clipboardWriteSupported ? 'clipboard.writeText' : 'Manual copy fallback',
    },
    {
      id: 'share',
      label: 'Web Share (Files)',
      supported: activeBrowserCompat.signals.webShareFilesSupported,
      detail: activeBrowserCompat.signals.webShareFilesSupported ? 'navigator.share(files)' : 'Direct file download',
    },
    {
      id: 'webp',
      label: 'WebP Canvas Encode',
      supported: activeBrowserCompat.signals.webpEncodeSupported,
      detail: activeBrowserCompat.signals.webpEncodeSupported ? 'WebP photos active' : 'JPEG fallback',
    },
    {
      id: 'bitmap',
      label: 'createImageBitmap',
      supported: activeBrowserCompat.signals.createImageBitmapSupported,
      detail: activeBrowserCompat.signals.createImageBitmapSupported ? 'Worker decode ready' : 'HTMLImage fallback',
    },
    {
      id: 'pwa',
      label: 'Standalone PWA Mode',
      supported:
        liveResourceSnapshot.isStandalone || platformBridge.getCapabilities().hasNativeBridge,
      detail: platformBridge.getCapabilities().hasNativeBridge
        ? `Native ${platformBridge.shellType}`
        : liveResourceSnapshot.isStandalone
        ? 'Installed PWA'
        : 'Browser tab',
    },
  ];
}
