/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the storage-key encoding that the native bridge adapter sends to the
 * Windows shell, so a key with `:` (or any other character a Windows file name refuses) still
 * writes, reads and deletes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards `TAURI-STORAGE-KEY-COLON-1`: the fake host enforces the same rules as Rust
 * `safe_storage_key` (`desktop-wrapper/src-tauri/src/shell_naming.rs`), and the adapter must use
 * one safe encoding that passes that validator and round-trips through list and delete.
 */
import { describe, expect, it } from 'vitest';
import type {
  IPlatformBridge,
  PlatformCapabilities,
  NativeStorageBridgeOperation,
  NativeStorageBridgeResult,
} from '@engine/bridge';
import { NativeBridgeStorageAdapter } from '../nativeBridgeStorageAdapter';

const RESERVED_NAMES = [
  'CON', 'PRN', 'AUX', 'NUL',
  'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9',
  'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9',
];

/** Mirrors `safe_storage_key` in desktop-wrapper/src-tauri/src/shell_naming.rs. */
function isSafeRustStorageKey(key: string): boolean {
  if (
    key.length === 0 ||
    key.length > 200 ||
    key.startsWith('.') ||
    key.endsWith('.') ||
    key.includes('..') ||
    RESERVED_NAMES.includes(key.split('.')[0].toUpperCase())
  ) {
    return false;
  }
  return /^[A-Za-z0-9._-]+$/.test(key);
}

function createStrictHostBridge(): {
  bridge: IPlatformBridge;
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  const caps: PlatformCapabilities = {
    shell: 'desktop-tauri',
    hasNativeBridge: true,
    hasPersistentStorage: true,
    requiresIosStorageBridge: false,
    supportsOpfs: false,
    supportsIndexedDb: false,
    supportsWebSqlite: false,
    supportsWebWorkers: false,
    canPrintDirect: false,
    canShareBinary: false,
    canAccessFileSystem: true,
    hasHardwareBackNavigation: false,
    hasNfc: false,
  };
  const bridge: IPlatformBridge = {
    shellType: 'desktop-tauri',
    async detectCapabilities() {
      return caps;
    },
    getCapabilities() {
      return caps;
    },
    async exportBinary() {
      return { ok: true, handledBy: 'native-desktop' };
    },
    async printDocument() {
      return true;
    },
    registerBackHandler() {
      return () => undefined;
    },
    async invokeStorageBridge(
      op: NativeStorageBridgeOperation
    ): Promise<NativeStorageBridgeResult> {
      if (op.action === 'write' && op.key) {
        if (!isSafeRustStorageKey(op.key)) return { ok: false, error: 'Invalid storage key' };
        store.set(op.key, String(op.data ?? ''));
        return { ok: true };
      }
      if (op.action === 'read' && op.key) {
        if (!isSafeRustStorageKey(op.key)) return { ok: false, error: 'Invalid storage key' };
        return { ok: true, data: store.get(op.key) ?? null };
      }
      if (op.action === 'delete' && op.key) {
        if (!isSafeRustStorageKey(op.key)) return { ok: false, error: 'Invalid storage key' };
        store.delete(op.key);
        return { ok: true };
      }
      if (op.action === 'list') {
        const prefix = typeof op.options?.prefix === 'string' ? op.options.prefix : '';
        return { ok: true, data: Array.from(store.keys()).filter((key) => key.startsWith(prefix)) };
      }
      return { ok: false, error: 'Unknown op' };
    },
    logDiagnostic() {
      /* noop */
    },
  };
  return { bridge, store };
}

describe('NativeBridgeStorageAdapter safe key encoding', () => {
  it('round-trips a scoped key with a colon through a Rust-validator host', async () => {
    const { bridge, store } = createStrictHostBridge();
    const adapter = new NativeBridgeStorageAdapter(bridge, 'ios_backing');
    await adapter.initialize();

    await adapter.setItem('ios:text', 'hello');
    expect(await adapter.getItem('ios:text')).toBe('hello');
    expect(await adapter.getItem('ios:bin')).toBeNull();

    const keys = await adapter.keys();
    expect(keys).toEqual(['ios:text']);
    const listed = await adapter.keys({ prefix: 'ios:' });
    expect(listed).toEqual(['ios:text']);

    for (const hostKey of store.keys()) {
      expect(isSafeRustStorageKey(hostKey)).toBe(true);
      expect(hostKey).not.toContain(':');
    }

    await adapter.removeItem('ios:text');
    expect(await adapter.getItem('ios:text')).toBeNull();
    expect(await adapter.keys()).toEqual([]);
  });

  it('uses a two-segment encoding that round-trips and stays unique', async () => {
    const samples = [
      ['app_core', 'activeSpeciesData'],
      ['scope__pedigree_db', 'pedigree.snapshot.v2'],
      ['a_b', 'c:d'],
      ['CON', 'key'],
      ['ns', 'a..b'],
      ['ns', 'café_2E/ok'],
    ];
    const seen = new Set<string>();
    for (const [namespace, key] of samples) {
      const { bridge, store } = createStrictHostBridge();
      const adapter = new NativeBridgeStorageAdapter(bridge, namespace);
      await adapter.initialize();
      await adapter.setItem(key, 'value');
      const scoped = [...store.keys()][0];
      expect(isSafeRustStorageKey(scoped)).toBe(true);
      expect(seen.has(scoped)).toBe(false);
      seen.add(scoped);
      expect(await adapter.getItem(key)).toBe('value');
      expect(await adapter.keys()).toEqual([key]);
    }
    const { bridge, store } = createStrictHostBridge();
    const adapter = new NativeBridgeStorageAdapter(bridge, 'ios_backing');
    await adapter.initialize();
    await adapter.setItem('ios:text', 'hello');
    expect([...store.keys()]).toEqual(['sios_5Fbacking.sios_3Atext']);
  });
});
