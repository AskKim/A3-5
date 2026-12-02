/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The engine bridge's diagnostics channel has to reach a reader.
 *
 * `PlatformBridge.logDiagnostic` records into a private 50-entry ring, but the class only exposed
 * `getDiagnostics()` — a name its own `IPlatformBridge` contract does not declare — and the pedigree
 * adapter served `getDiagnosticEvents()` / `onDiagnostic()` from the native WebView ring alone. The
 * result was a two-ring channel where the engine half was write-only: a failed OPFS write, a refused
 * share or a dead IndexedDB call was recorded and then never forwarded to the app's crash log.
 *
 * These cases pin the three arms: the engine ring is readable and subscribable, a throwing listener
 * cannot turn a recorded diagnostic into a thrown one, and the app wiring forwards bridge events into
 * the crash log through the adapter production actually uses.
 */
import { describe, expect, it, vi } from 'vitest';
import { createPlatformBridge } from '@engine/bridge/platformBridge';
import { initializePedigreeRuntimeDefaults } from '../pedigreeAppWiring';
import { logDiagnosticEvent } from '../../storage/crashLogger';

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn(actual.logDiagnosticEvent) };
});

const logDiagnosticEventSpy = vi.mocked(logDiagnosticEvent);

describe('PlatformBridge diagnostic channel', () => {
  it('exposes the ring under the interface name and notifies a live listener', () => {
    const bridge = createPlatformBridge();
    const seen: string[] = [];
    const unsubscribe = bridge.onDiagnostic((event) => seen.push(`${event.code}:${event.message}`));

    bridge.logDiagnostic('error', 'OPFS_WRITE_FAILED', 'could not write the vault index');

    expect(bridge.getDiagnosticEvents()).toEqual(bridge.getDiagnostics());
    expect(bridge.getDiagnosticEvents()).toHaveLength(1);
    expect(seen).toEqual(['OPFS_WRITE_FAILED:could not write the vault index']);

    unsubscribe();
    bridge.logDiagnostic('warn', 'SHARE_REFUSED', 'the host refused the share sheet');
    expect(seen).toEqual(['OPFS_WRITE_FAILED:could not write the vault index']);
    expect(bridge.getDiagnosticEvents()).toHaveLength(2);

    bridge.destroy();
  });

  it('keeps recording when a listener throws, and still reaches the other listeners', () => {
    const bridge = createPlatformBridge();
    const healthy = vi.fn();
    bridge.onDiagnostic(() => {
      throw new Error('a listener bug');
    });
    bridge.onDiagnostic(healthy);

    expect(() => bridge.logDiagnostic('error', 'INDEXEDDB_OPEN_FAILED', 'blocked')).not.toThrow();

    expect(healthy).toHaveBeenCalledTimes(1);
    expect(bridge.getDiagnosticEvents()).toHaveLength(1);

    bridge.destroy();
  });

  it('forwards a bridge diagnostic into the crash log through the production adapter', () => {
    const bridge = initializePedigreeRuntimeDefaults();
    logDiagnosticEventSpy.mockClear();

    bridge.logDiagnostic('error', 'OPFS_WRITE_FAILED', 'could not write the vault index');

    // The wiring subscribes to the adapter, and the adapter merges the engine ring with the native
    // one, so an engine-side failure now shows up in the diagnostics panel and the support bundle.
    expect(logDiagnosticEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'error',
        category: 'runtime',
        message: '[OPFS_WRITE_FAILED] could not write the vault index',
      })
    );
    expect(bridge.getDiagnosticEvents?.()).toContainEqual(
      expect.objectContaining({ level: 'error', code: 'OPFS_WRITE_FAILED' })
    );
  });
});
