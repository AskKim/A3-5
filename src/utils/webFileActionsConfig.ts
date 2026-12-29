/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the small browser file-bridge settings that the app wires at startup, while the file download and share code loads only when needed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Web File Action Configuration.
 *
 * The composition root configures the native export bridge and runtime hooks during boot. Keeping
 * this state in its own tiny module lets `webFileActions.ts` load lazily without losing those
 * callbacks.
 */

/** Native container hooks used instead of a browser download. */
export interface NativeExportBridge {
  isNativeWrapper(): boolean;
  exportOrShareBinary(req: {
    filename: string;
    mimeType: string;
    mode: 'save' | 'share';
    bytes: Uint8Array;
  }): Promise<{ ok: boolean; error?: string }>;
}

/** OPFS scratchpad hooks for staging large exports. */
export interface WebFileOpfsTempHooks {
  isSupported(): boolean;
  markActive(fileName: string): void;
  unmarkActive(fileName: string): void;
  readAsBlob(fileName: string): Promise<Blob | null>;
  remove(fileName: string): Promise<void>;
  write(
    prefix: string,
    payload: string | Uint8Array,
    ext: string,
    options?: { keepActiveAfterWrite?: boolean }
  ): Promise<{ fileName: string } | null>;
  writeStreamed(
    prefix: string,
    ext: string,
    writer: (writeChunk: (chunk: string | Uint8Array) => Promise<void>) => Promise<void>,
    options?: { keepActiveAfterWrite?: boolean }
  ): Promise<{ fileName: string; blob: Blob } | null>;
}

/** Overridable runtime hooks for OPFS staging and iOS detection. */
export interface WebFileRuntimeHooks {
  onDiagnosticEvent?: (entry: {
    level: 'info' | 'warn' | 'error';
    category: 'runtime' | 'storage' | 'memory';
    message: string;
    error?: unknown;
  }) => void;
  acquireForegroundTransferLease?: () => () => void;
  isIosBrowser?: () => boolean;
  isStandalonePwa?: () => boolean;
  opfsTemp?: WebFileOpfsTempHooks;
}

const NOOP_WEB_EXPORT_BRIDGE: NativeExportBridge = {
  isNativeWrapper: () => false,
  exportOrShareBinary: async () => ({ ok: false, error: 'Native export bridge not configured.' }),
};

let activeWebFileBridge: NativeExportBridge = NOOP_WEB_EXPORT_BRIDGE;
let activeWebFileRuntime: WebFileRuntimeHooks = {};

/** Installs the native export bridge. */
export function configureWebFileBridge(bridge: NativeExportBridge): void {
  activeWebFileBridge = bridge;
}

/** Installs runtime hooks; tests reset them afterwards. */
export function configureWebFileRuntime(hooks: WebFileRuntimeHooks): void {
  activeWebFileRuntime = { ...activeWebFileRuntime, ...hooks };
}

/** Restores default browser-only behavior. */
export function resetWebFileConfiguration(): void {
  activeWebFileBridge = NOOP_WEB_EXPORT_BRIDGE;
  activeWebFileRuntime = {};
}

export function getWebFileBridge(): NativeExportBridge {
  return activeWebFileBridge;
}

export function getWebFileRuntime(): WebFileRuntimeHooks {
  return activeWebFileRuntime;
}
