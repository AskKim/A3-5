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
import {
  buildPedigreeRecordDeepLink,
  decodePedigreeP2pSignal,
  encodePedigreeP2pSignal,
  getDefaultPedigreeBridge,
  initializePedigreeRuntimeDefaults,
  renderPedigreeQrSvg,
} from '../pedigreeAppWiring';
import { extractPedigreeOcrSummary } from '../pedigreeOcrSummary';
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

  it('forwards each diagnostic once after a second init, not twice', () => {
    const bridge = initializePedigreeRuntimeDefaults();
    // A second init must drop the first subscription, or one failure would land in the crash log
    // twice and read as two separate faults.
    initializePedigreeRuntimeDefaults(bridge);
    logDiagnosticEventSpy.mockClear();

    bridge.logDiagnostic('warn', 'SHARE_REFUSED', 'the host refused the share sheet');

    expect(logDiagnosticEventSpy).toHaveBeenCalledTimes(1);
  });

  it('hands back the same default bridge once the runtime defaults exist', () => {
    const first = initializePedigreeRuntimeDefaults();

    expect(getDefaultPedigreeBridge()).toBe(first);
    expect(getDefaultPedigreeBridge()).toBe(first);
  });
});

describe('pedigree app wiring helpers', () => {
  it('builds a deep link that carries the view, species and animal', () => {
    const link = buildPedigreeRecordDeepLink({
      animalId: 'ani-9',
      species: 'Rabbit',
      baseUrl: 'https://example.test/app',
    });

    expect(link).toContain('view=pedigree');
    expect(link).toContain('species=Rabbit');
    expect(link).toContain('animal=ani-9');
    expect(
      buildPedigreeRecordDeepLink({ animalId: 'ani-9', tab: 'breeding', baseUrl: 'https://example.test/app' })
    ).toBe('https://example.test/app?view=breeding&animal=ani-9');
    // A link with no base has nowhere to point, so it answers empty instead of a relative guess.
    expect(buildPedigreeRecordDeepLink({ animalId: 'ani-9' })).toBe('');
  });

  it('round-trips a P2P signal and refuses a token from another wire format', () => {
    const envelope = {
      v: 1 as const,
      type: 'offer' as const,
      deviceId: 'phone-a',
      sdp: 'v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\n',
      createdAtIso: '2026-12-10T00:00:00.000Z',
    };
    const token = encodePedigreeP2pSignal(envelope);

    expect(token.startsWith('PEDIGREE-P2P-V1:')).toBe(true);
    expect(decodePedigreeP2pSignal(token)).toEqual(envelope);
    expect(() => decodePedigreeP2pSignal('PEDIGREE-P2P-V1:not-a-payload')).toThrow(
      /Invalid LAN P2P pairing code/
    );
  });

  it('renders the record QR as an accessible SVG', () => {
    const svg = renderPedigreeQrSvg('https://example.test/app?animal=ani-9');

    expect(svg).toContain('<svg');
    expect(svg).toContain('The Free Pedigree Project QR code');
  });

  it('reads the six summary fields out of a scanned pedigree card', () => {
    const summary = extractPedigreeOcrSummary(
      ['Name: Clover Belle', 'Tattoo: CB-7', 'DOB: 2025-03-01', 'Reg No: ARBA-44', 'Breed: Rex', 'Wt: 4.5 lbs'].join(
        '\n'
      )
    );

    expect(summary.extractedFields).toMatchObject({
      name: 'Clover Belle',
      tattoo: 'CB-7',
      birthDateIso: '2025-03-01',
      registrationNumber: 'ARBA-44',
      breed: 'Rex',
      weight: '4.5 lbs',
    });
  });
});
