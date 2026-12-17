/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets the app talk to a desktop window (Electron or Tauri) using the same calls it already uses on a phone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Content-Agnostic Desktop Shell Bridge Adapter (Electron / Tauri)
 * (`@engine/bridge/desktopBridgeAdapter.ts`).
 *
 * Detects injected `window.electronAPI` or `window.__TAURI_INTERNALS__` / `window.__TAURI__`
 * at runtime without adding any `electron` or `@tauri-apps/*` package dependencies.
 */

import { bytesToBase64Pure } from '../binaryEncoding';
import type {
  NativeStorageBridgeOperation,
  NativeStorageBridgeResult,
  PlatformExportOptions,
  PlatformExportResult,
  PlatformPrintOptions,
  PlatformShellType,
} from './platformBridge.interface';

export interface ElectronApiLike {
  exportBinary?: (payload: {
    filename: string;
    mimeType: string;
    mode: 'save' | 'share';
    base64Data: string;
    byteLength: number;
  }) => Promise<boolean | PlatformExportResult>;
  printDocument?: (options: PlatformPrintOptions) => Promise<boolean>;
  invokeStorageBridge?: (
    operation: NativeStorageBridgeOperation
  ) => Promise<NativeStorageBridgeResult>;
  openExternal?: (url: string) => Promise<boolean> | boolean;
  onBackPressed?: (handler: () => void) => () => void;
}

export interface TauriInvokeContainer {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  /** Tauri v2 always injects this on `__TAURI_INTERNALS__`, even with the global API off. */
  transformCallback?: (callback: (payload: unknown) => void, once?: boolean) => number;
}

export interface DesktopHostLike {
  electronAPI?: ElectronApiLike;
  __TAURI_INTERNALS__?: TauriInvokeContainer;
  __TAURI__?: {
    core?: TauriInvokeContainer;
    invoke?: TauriInvokeContainer['invoke'];
    event?: {
      listen?: (event: string, handler: () => void) => unknown;
    };
  };
}

export interface DesktopBridgeDelegates {
  shell: Extract<PlatformShellType, 'desktop-electron' | 'desktop-tauri'>;
  hasBinaryExport: boolean;
  hasPrintDocument: boolean;
  hasStorageBridge: boolean;
  exportBinary?: (options: PlatformExportOptions) => Promise<PlatformExportResult>;
  printDocument?: (options: PlatformPrintOptions) => Promise<boolean>;
  invokeStorageBridge?: (
    operation: NativeStorageBridgeOperation
  ) => Promise<NativeStorageBridgeResult>;
  openExternalUrl?: (url: string) => Promise<boolean>;
  subscribeBackPressed?: (handler: () => void) => () => void;
}

function toUint8Array(input: Uint8Array | ArrayBuffer): Uint8Array {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}

function getTauriInvokeFn(
  host: DesktopHostLike | undefined
): TauriInvokeContainer['invoke'] | null {
  if (!host) return null;
  if (typeof host.__TAURI_INTERNALS__?.invoke === 'function') {
    return host.__TAURI_INTERNALS__.invoke.bind(host.__TAURI_INTERNALS__);
  }
  if (typeof host.__TAURI__?.core?.invoke === 'function') {
    return host.__TAURI__.core.invoke.bind(host.__TAURI__.core);
  }
  if (typeof host.__TAURI__?.invoke === 'function') {
    return host.__TAURI__.invoke.bind(host.__TAURI__);
  }
  return null;
}

export function detectDesktopShellType(
  host: DesktopHostLike | undefined
): Extract<PlatformShellType, 'desktop-electron' | 'desktop-tauri'> | null {
  if (!host) return null;
  if (host.__TAURI_INTERNALS__ || host.__TAURI__) {
    return 'desktop-tauri';
  }
  if (host.electronAPI) {
    return 'desktop-electron';
  }
  return null;
}

/** True when the app is running inside the Tauri desktop shell. */
export function isDesktopTauriShell(
  host: DesktopHostLike | undefined = typeof window !== 'undefined'
    ? (window as unknown as DesktopHostLike)
    : undefined
): boolean {
  return detectDesktopShellType(host) === 'desktop-tauri';
}

const BACK_PRESS_EVENT = 'app://back-press';

/**
 * Subscribes to the shell's back-press event through `__TAURI_INTERNALS__` alone, so the shell can
 * run with `withGlobalTauri: false` (WIN-CSP-VERSION-1). This is the same `plugin:event|listen`
 * call `@tauri-apps/api` makes, without adding a package dependency to the web bundle.
 */
function subscribeTauriBackPressWithInternals(
  internals: TauriInvokeContainer,
  handler: () => void
): (() => void) | undefined {
  const invoke = internals.invoke;
  const transformCallback = internals.transformCallback;
  if (typeof invoke !== 'function' || typeof transformCallback !== 'function') return undefined;
  try {
    const target = { kind: 'Any' };
    let disposed = false;
    let eventId: number | null = null;
    let unlistened = false;
    const callbackId = transformCallback(() => {
      if (!disposed) handler();
    });
    const remove = (id: number) => {
      if (unlistened) return;
      unlistened = true;
      try {
        void Promise.resolve(
          invoke('plugin:event|unlisten', { event: BACK_PRESS_EVENT, target, eventId: id })
        ).catch(() => {
          // The host may already be gone during teardown.
        });
      } catch {
        // Teardown failure must not throw during bridge destroy().
      }
    };
    const disarm = () => {
      disposed = true;
      if (eventId !== null) remove(eventId);
    };
    const result: unknown = invoke<number>('plugin:event|listen', {
      event: BACK_PRESS_EVENT,
      target,
      handler: callbackId,
    });
    if (result && typeof (result as { then?: unknown }).then === 'function') {
      void (result as Promise<number>)
        .then((id) => {
          if (typeof id === 'number') {
            eventId = id;
            if (disposed) remove(id);
          }
        })
        .catch(() => {
          // A host that cannot register the listener simply has no back-press hook.
        });
    } else if (typeof result === 'number') {
      eventId = result;
      if (disposed) remove(result);
    }
    return disarm;
  } catch {
    // Capability probe: a host without a usable back-press listener simply has no hook.
    return undefined;
  }
}

/**
 * Subscribes to the host's back-press event. Uses `__TAURI_INTERNALS__` (always present in Tauri
 * v2) and falls back to `window.__TAURI__.event.listen` when an older host exposes it. Returns
 * undefined in a browser or Electron.
 */
function subscribeTauriBackPress(
  host: DesktopHostLike,
  handler: () => void
): (() => void) | undefined {
  const internals = host.__TAURI_INTERNALS__;
  if (internals) {
    const viaInternals = subscribeTauriBackPressWithInternals(internals, handler);
    if (viaInternals) return viaInternals;
  }
  const listen = host.__TAURI__?.event?.listen;
  if (typeof listen !== 'function') return undefined;
  let disposed = false;
  let unlisten: (() => void) | null = null;
  try {
    const result = listen(BACK_PRESS_EVENT, () => {
      if (!disposed) handler();
    });
    const disarm = () => {
      disposed = true;
      if (unlisten) {
        try {
          unlisten();
        } catch {
          // Teardown failure must not throw during bridge destroy().
        }
      }
    };
    if (typeof result === 'function') {
      unlisten = result as () => void;
      return disarm;
    }
    if (result && typeof (result as Promise<unknown>).then === 'function') {
      void (result as Promise<unknown>)
        .then((fn) => {
          if (typeof fn === 'function') {
            if (disposed) fn();
            else unlisten = fn as () => void;
          }
        })
        .catch(() => {
          // A host that cannot register the listener simply has no back-press hook.
        });
    }
    return disarm;
  } catch {
    // Capability probe: a host without a usable back-press listener simply has no hook.
    return undefined;
  }
}

export function createDesktopBridgeDelegates(
  host: DesktopHostLike | undefined
): DesktopBridgeDelegates | null {
  const shell = detectDesktopShellType(host);
  if (!shell || !host) {
    return null;
  }

  if (shell === 'desktop-electron' && host.electronAPI) {
    const api = host.electronAPI;
    return {
      shell: 'desktop-electron',
      hasBinaryExport: typeof api.exportBinary === 'function',
      hasPrintDocument: typeof api.printDocument === 'function',
      hasStorageBridge: typeof api.invokeStorageBridge === 'function',
      exportBinary:
        typeof api.exportBinary === 'function'
          ? async (options) => {
              const bytes = toUint8Array(options.bytes);
              const res = await api.exportBinary!({
                filename: options.filename,
                mimeType: options.mimeType,
                mode: options.mode,
                base64Data: bytesToBase64Pure(bytes),
                byteLength: bytes.byteLength,
              });
              if (typeof res === 'boolean') {
                return res
                  ? { ok: true, handledBy: 'native-desktop' }
                  : { ok: false, handledBy: 'error', error: 'Electron export returned false' };
              }
              return {
                ok: Boolean(res?.ok),
                handledBy: res?.ok ? 'native-desktop' : 'error',
                ...(res?.error ? { error: res.error } : {}),
              };
            }
          : undefined,
      printDocument:
        typeof api.printDocument === 'function'
          ? async (options) => Boolean(await api.printDocument!(options))
          : undefined,
      invokeStorageBridge:
        typeof api.invokeStorageBridge === 'function'
          ? async (operation) => {
              const payloadOp: NativeStorageBridgeOperation =
                operation.data instanceof Uint8Array
                  ? {
                      ...operation,
                      data: bytesToBase64Pure(operation.data),
                      options: { ...(operation.options || {}), dataEncoding: 'base64' },
                    }
                  : operation;
              return api.invokeStorageBridge!(payloadOp);
            }
          : undefined,
      openExternalUrl:
        typeof api.openExternal === 'function'
          ? async (url) => Boolean(await api.openExternal!(url))
          : undefined,
      subscribeBackPressed:
        typeof api.onBackPressed === 'function'
          ? (handler) => api.onBackPressed!(handler)
          : undefined,
    };
  }

  const invokeFn = getTauriInvokeFn(host);
  return {
    shell: 'desktop-tauri',
    hasBinaryExport: Boolean(invokeFn),
    hasPrintDocument: Boolean(invokeFn),
    hasStorageBridge: Boolean(invokeFn),
    exportBinary: invokeFn
      ? async (options) => {
          const bytes = toUint8Array(options.bytes);
          const result = await invokeFn<
            boolean | { ok?: boolean; status?: string; error?: string }
          >('bridge_export_binary', {
            filename: options.filename,
            mimeType: options.mimeType,
            mode: options.mode,
            base64Data: bytesToBase64Pure(bytes),
            byteLength: bytes.byteLength,
          });
          if (typeof result === 'boolean') {
            return result
              ? { ok: true, handledBy: 'native-desktop' }
              : { ok: false, handledBy: 'error', error: 'Tauri export returned false' };
          }
          // Cancel is a quiet no-op: the keeper closed the Save dialog, so there is no error and
          // no failed-save message. The browser shows nothing on cancel either.
          if (result?.status === 'canceled') {
            return { ok: true, handledBy: 'native-desktop', canceled: true };
          }
          const ok = result?.ok !== false;
          return {
            ok,
            handledBy: ok ? 'native-desktop' : 'error',
            ...(result?.error ? { error: result.error } : {}),
          };
        }
      : undefined,
    printDocument: invokeFn
      ? async (options) => {
          const result = await invokeFn<boolean | { ok?: boolean; status?: string; error?: string }>(
            'bridge_print_document',
            {
              title: options.title,
              htmlContent: options.htmlContent,
              orientation: options.orientation,
            }
          );
          // The shell returns `{ ok, status }`: true means the print window opened and asked
          // WebView2 to print, not that the keeper pressed Print. An older boolean still maps.
          if (typeof result === 'boolean') return result;
          return Boolean(result?.ok);
        }
      : undefined,
    invokeStorageBridge: invokeFn
      ? async (operation) => {
          const serializedData =
            operation.data instanceof Uint8Array
              ? bytesToBase64Pure(operation.data)
              : operation.data;
          return invokeFn<NativeStorageBridgeResult>('bridge_storage_op', {
            action: operation.action,
            key: operation.key,
            data: serializedData,
            options: operation.options,
          });
        }
      : undefined,
    openExternalUrl: invokeFn
      ? async (url) => Boolean(await invokeFn<boolean>('bridge_open_external', { url }))
      : undefined,
    subscribeBackPressed:
      (typeof host.__TAURI_INTERNALS__?.invoke === 'function' &&
        typeof host.__TAURI_INTERNALS__?.transformCallback === 'function') ||
      typeof host.__TAURI__?.event?.listen === 'function'
        ? (handler) => subscribeTauriBackPress(host, handler) ?? (() => {})
        : undefined,
  };
}
