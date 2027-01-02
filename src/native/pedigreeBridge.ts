/**
 * The Free Pedigree Project — Native Wrapper Bridge
 * Copyright (C) 2026 Pedigree Contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The public native-wrapper bridge barrel: lists the native container details and exposes the bridge, its factory, the OAuth redirect helper and the platform adapter.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Public barrel for the native wrapper bridge. Concerns live under `src/native/pedigreeBridge/`:
 * - `shared.ts`: types, constants and helper functions
 * - `bridge.ts`: the `PedigreeBridge` class
 * - `factory.ts`: factory, singleton and OAuth redirect subscription
 * The platform bridge adapter is hosted here so it stays in the boot chunk.
 */

import { randomHexToken } from '@engine/primitives/randomToken';
import { encodeUtf8 } from '../utils/es2018Shims';
import { PedigreeBridge } from './pedigreeBridge/bridge';
import { pedigreeBridge } from './pedigreeBridge/factory';

export type { NativeOAuthRedirectResult } from './pedigreeBridge/shared';

export { MAX_INCOMING_BASE64_CHARS } from './pedigreeBridge/shared';
export { isIncomingBase64WithinLimit } from './pedigreeBridge/shared';

export type { NativeContainerInfo } from './pedigreeBridge/shared';
export type { IncomingExternalFile } from './pedigreeBridge/shared';

export { ANDROID_ASSET_ORIGIN } from './pedigreeBridge/shared';

export { PedigreeBridge } from './pedigreeBridge/bridge';

export { createPedigreeBridge, pedigreeBridge, subscribeOAuthRedirect } from './pedigreeBridge/factory';

export function createPedigreeBridgePlatformAdapter(
  nativeBridge: PedigreeBridge = pedigreeBridge,
  baseBridge?: import('@engine/bridge/index').IPlatformBridge,
  isOnline?: () => boolean
): import('@engine/bridge/index').IPlatformBridge {
  const resolveShellType = (): import('@engine/bridge/index').PlatformShellType => {
    const platform = nativeBridge.getPlatform();
    if (platform === 'android') return 'android-webview';
    if (platform === 'ios') return 'ios-wkwebview';
    return baseBridge ? baseBridge.shellType : 'web-browser';
  };

  const mergeCapabilities = (
    base: import('@engine/bridge/index').PlatformCapabilities
  ): import('@engine/bridge/index').PlatformCapabilities => {
    const nativeWrapped = nativeBridge.isNativeWrapper();
    const shell = nativeWrapped ? resolveShellType() : base.shell;
    return {
      ...base,
      shell,
      hasNativeBridge: nativeWrapped || base.hasNativeBridge,
      hasPersistentStorage: nativeWrapped || base.hasPersistentStorage,
      requiresIosStorageBridge: shell === 'ios-wkwebview' || base.requiresIosStorageBridge,
      canPrintDirect: nativeWrapped || base.canPrintDirect,
      canShareBinary: nativeWrapped || base.canShareBinary,
      hasHardwareBackNavigation: shell === 'android-webview' || base.hasHardwareBackNavigation,
    };
  };

  const fallbackCapabilities = (): import('@engine/bridge/index').PlatformCapabilities => {
    const nativeWrapped = nativeBridge.isNativeWrapper();
    const shell = resolveShellType();
    return {
      shell,
      hasNativeBridge: nativeWrapped,
      hasPersistentStorage: nativeWrapped,
      requiresIosStorageBridge: shell === 'ios-wkwebview',
      supportsOpfs: false,
      supportsIndexedDb: typeof indexedDB !== 'undefined',
      supportsWebSqlite: typeof WebAssembly !== 'undefined',
      supportsWebWorkers: typeof Worker !== 'undefined',
      canPrintDirect: nativeWrapped || (typeof window !== 'undefined' && typeof window.print === 'function'),
      canShareBinary: nativeWrapped,
      canAccessFileSystem: false,
      hasHardwareBackNavigation: shell === 'android-webview',
      hasNfc: false,
    };
  };

  return {
    get shellType() {
      return resolveShellType();
    },
    async detectCapabilities() {
      if (baseBridge) {
        return mergeCapabilities(await baseBridge.detectCapabilities());
      }
      return fallbackCapabilities();
    },
    getCapabilities() {
      if (baseBridge) {
        return mergeCapabilities(baseBridge.getCapabilities());
      }
      return fallbackCapabilities();
    },
    async exportBinary(options) {
      if (nativeBridge.isNativeWrapper() || !baseBridge) {
        const res = await nativeBridge.exportOrShareBinary(options);
        const handledBy: import('@engine/bridge/index').PlatformExportResult['handledBy'] =
          res.handledBy === 'android'
            ? 'native-android'
            : res.handledBy === 'ios'
              ? 'native-ios'
              : res.handledBy;
        return { ok: res.ok, handledBy, error: res.error };
      }
      return baseBridge.exportBinary(options);
    },
    async printDocument(options) {
      if (nativeBridge.isNativeWrapper() || !baseBridge) {
        return nativeBridge.requestPrint(options);
      }
      return baseBridge.printDocument(options);
    },
    openExternalUrl(url, purpose) {
      if (isOnline && !isOnline()) {
        return false;
      }
      if (nativeBridge.isNativeWrapper() || !baseBridge?.openExternalUrl) {
        return nativeBridge.openExternalUrl(url, purpose);
      }
      return baseBridge.openExternalUrl(url, purpose);
    },
    registerBackHandler(handler, priority = 0) {
      if (nativeBridge.isNativeWrapper() || !baseBridge) {
        return nativeBridge.registerBackHandler(handler, priority);
      }
      return baseBridge.registerBackHandler(handler, priority);
    },
    async invokeStorageBridge(operation) {
      if (operation.action === 'vaultSnapshot' && nativeBridge.isNativeWrapper()) {
        const opts = operation.options || {};
        const rawData = operation.data;
        // FIX-181: the shared codec keeps a string snapshot on a device that has no `TextEncoder`.
        const bytes =
          rawData instanceof Uint8Array
            ? rawData
            : typeof rawData === 'string'
              ? encodeUtf8(rawData)
              : new Uint8Array(0);
        const formatCandidate = opts.format;
        const format: 'json' | 'sqlite' | 'zip' =
          formatCandidate === 'sqlite' || formatCandidate === 'zip' ? formatCandidate : 'json';
        const ok = await nativeBridge.syncBackupSnapshotToNative({
          snapshotId:
            typeof opts.snapshotId === 'string'
              ? opts.snapshotId
              : operation.key || `snapshot_${randomHexToken(8)}`,
          createdAt:
            typeof opts.createdAt === 'string' ? opts.createdAt : new Date().toISOString(),
          format,
          bytes,
          metadata:
            opts.metadata && typeof opts.metadata === 'object'
              ? (opts.metadata as Record<string, unknown>)
              : undefined,
        });
        return { ok, requestId: operation.requestId };
      }
      if (baseBridge?.invokeStorageBridge) {
        return baseBridge.invokeStorageBridge(operation);
      }
      return {
        ok: false,
        error: 'Native storage bridge unavailable',
        requestId: operation.requestId,
      };
    },
    logDiagnostic(level, code, message, meta) {
      baseBridge?.logDiagnostic(level, code, message, meta);
    },
    getDiagnosticEvents() {
      const nativeEvents = nativeBridge.getDiagnosticEvents().map((ev) => ({
        timestamp: ev.timestamp,
        level: ev.level,
        code: ev.code,
        message: ev.message,
      }));
      const engineEvents = baseBridge?.getDiagnosticEvents?.() ?? [];
      // Two rings, one list: the native shell records what the WebView host did, the engine bridge
      // records what the app did inside it. A reader that sees only the native ring cannot tell a
      // missing capability from a failed call.
      return [...engineEvents, ...nativeEvents].sort((a, b) =>
        a.timestamp.localeCompare(b.timestamp)
      );
    },
    onDiagnostic(listener) {
      const unsubscribeNative = nativeBridge.onDiagnostic((ev) => {
        listener({
          timestamp: ev.timestamp,
          level: ev.level,
          code: ev.code,
          message: ev.message,
        });
      });
      const unsubscribeEngine = baseBridge?.onDiagnostic?.(listener) ?? (() => {});
      return () => {
        unsubscribeNative();
        unsubscribeEngine();
      };
    },
    openDevPanel() {
      return nativeBridge.openDevPanel();
    },
    async getContainerInfo(timeoutMs) {
      return nativeBridge.getNativeContainerInfo(timeoutMs);
    },
  };
}
