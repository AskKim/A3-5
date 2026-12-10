// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app asks the phone what it can do before it picks a storage backend or
 * hides a feature. This suite gives the phone the answers a real device gives — 4 cores, 8 GB, a
 * touch screen, a working clipboard, no worker — and checks the detector reports exactly that,
 * including the signals it must report as absent instead of guessing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/deviceCapabilityDetector.ts` — the pure readers behind the hook. Each case stubs the
 * browser globals the reader consults and asserts the returned signals, so a reader that silently
 * defaults instead of reading its input turns the case red. No rendering, no store.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readBrowserFeatureSignals,
  readBrowserHardwareSignals,
} from '../deviceCapabilityDetector';

function defineValue(target: object, key: string, value: unknown): void {
  Object.defineProperty(target, key, { configurable: true, value });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker;
  delete (window as unknown as { AndroidBridge?: unknown }).AndroidBridge;
});

describe('readBrowserHardwareSignals', () => {
  it('reports the cores, memory, screen and pointer the browser exposes', () => {
    defineValue(navigator, 'hardwareConcurrency', 4);
    defineValue(navigator, 'deviceMemory', 8);
    defineValue(navigator, 'maxTouchPoints', 5);
    defineValue(navigator, 'userAgent', 'TestPhone/1.0');
    defineValue(window.screen, 'width', 390);
    defineValue(window.screen, 'height', 844);
    defineValue(window, 'devicePixelRatio', 3);
    defineValue(window, 'matchMedia', (query: string) => ({
      matches: query === '(pointer: coarse)',
    }));

    expect(readBrowserHardwareSignals()).toMatchObject({
      deviceMemoryGb: 8,
      hardwareConcurrency: 4,
      userAgent: 'TestPhone/1.0',
      maxTouchPoints: 5,
      coarsePointer: true,
      screenWidthPx: 390,
      screenHeightPx: 844,
      devicePixelRatio: 3,
    });
  });

  it('reports null for a device memory figure of zero instead of passing it on', () => {
    defineValue(navigator, 'hardwareConcurrency', 0);
    defineValue(navigator, 'deviceMemory', 0);

    const signals = readBrowserHardwareSignals();

    expect(signals.deviceMemoryGb).toBeNull();
    expect(signals.hardwareConcurrency).toBeNull();
  });
});

describe('readBrowserFeatureSignals', () => {
  it('reports the features the browser actually offers', () => {
    defineValue(window, 'showDirectoryPicker', () => undefined);
    defineValue(navigator, 'clipboard', { writeText: vi.fn() });
    defineValue(navigator, 'share', vi.fn());
    defineValue(navigator, 'canShare', vi.fn());
    defineValue(navigator, 'storage', { getDirectory: vi.fn(), persist: vi.fn() });
    vi.stubGlobal('createImageBitmap', vi.fn());
    vi.stubGlobal('Worker', class {});

    expect(readBrowserFeatureSignals()).toMatchObject({
      displayModeStandalone: false,
      nativeShell: false,
      promiseSupported: true,
      moduleWorkerSupported: true,
      opfsSupported: true,
      persistStorageSupported: true,
      directoryPickerSupported: true,
      clipboardWriteSupported: true,
      webShareFilesSupported: true,
      createImageBitmapSupported: true,
      workerRuntimeDisabled: false,
    });
  });

  it('reads a standalone install and a native shell from their host globals', () => {
    defineValue(window, 'matchMedia', (query: string) => ({
      matches: query === '(display-mode: standalone)',
    }));
    defineValue(window, 'AndroidBridge', {});

    const signals = readBrowserFeatureSignals();

    expect(signals.displayModeStandalone).toBe(true);
    expect(signals.nativeShell).toBe(true);
  });

  it('reports absent features as unavailable instead of assuming them', () => {
    vi.stubGlobal('Worker', undefined);
    defineValue(navigator, 'clipboard', undefined);
    defineValue(navigator, 'share', undefined);
    defineValue(navigator, 'canShare', undefined);
    defineValue(navigator, 'storage', undefined);

    const signals = readBrowserFeatureSignals();

    expect(signals.moduleWorkerSupported).toBe(false);
    expect(signals.clipboardWriteSupported).toBe(false);
    expect(signals.webShareFilesSupported).toBe(false);
    expect(signals.opfsSupported).toBe(false);
    expect(signals.persistStorageSupported).toBe(false);
    expect(signals.directoryPickerSupported).toBe(false);
  });
});
