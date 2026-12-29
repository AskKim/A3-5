// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The device detector runs in odd browser corners: a restricted matchMedia, a
 * worker with no document, a phone inside a native shell, or a canvas that refuses WebP. It must
 * answer "not available" instead of throwing at boot.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Failure and fallback arms of the readers in `src/storage/deviceCapabilityDetector.ts`.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  probeWebpEncodeSupport,
  readBrowserFeatureSignals,
  readBrowserHardwareSignals,
} from '../deviceCapabilityDetector';

function defineValue(target: object, key: string, value: unknown): void {
  Object.defineProperty(target, key, { configurable: true, value });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (window as unknown as { webkit?: unknown }).webkit;
  delete (window as unknown as { pedigreeNative?: unknown }).pedigreeNative;
  delete (navigator as unknown as { standalone?: unknown }).standalone;
});

describe('capability probes without a full DOM', () => {
  it('treats WebP as available when there is no document to probe', () => {
    vi.stubGlobal('document', undefined);
    expect(probeWebpEncodeSupport()).toBe(true);
  });

  it('returns the safe defaults when navigator is absent', () => {
    vi.stubGlobal('navigator', undefined);
    expect(readBrowserHardwareSignals()).toEqual({
      deviceMemoryGb: null,
      hardwareConcurrency: null,
      jsHeapLimitBytes: null,
      usedHeapBytes: null,
      userAgent: '',
      maxTouchPoints: 0,
      coarsePointer: false,
      screenWidthPx: null,
      screenHeightPx: null,
      devicePixelRatio: null,
    });
    const features = readBrowserFeatureSignals();
    expect(features.userAgent).toBe('');
    expect(features.promiseSupported).toBe(true);
    expect(features.indexedDbSupported).toBe(true);
    expect(features.wasmSupported).toBe(true);
    expect(features.moduleWorkerSupported).toBe(true);
    expect(features.opfsSupported).toBe(true);
    expect(features.directoryPickerSupported).toBe(true);
    expect(features.persistStorageSupported).toBe(true);
    expect(features.clipboardWriteSupported).toBe(true);
    expect(features.webShareFilesSupported).toBe(true);
    expect(features.webpEncodeSupported).toBe(true);
    expect(features.createImageBitmapSupported).toBe(true);
    expect(features.workerRuntimeDisabled).toBe(false);
  });
});

describe('standalone and native shell hints', () => {
  it('reads navigator.standalone and falls back to false when matchMedia throws', () => {
    defineValue(window, 'matchMedia', () => {
      throw new Error('restricted media query');
    });
    defineValue(navigator, 'standalone', true);
    expect(readBrowserFeatureSignals().displayModeStandalone).toBe(true);

    delete (navigator as unknown as { standalone?: unknown }).standalone;
    expect(readBrowserFeatureSignals().displayModeStandalone).toBe(false);
  });

  it('detects native shells through webkit message handlers and the pedigree bridge', () => {
    defineValue(window, 'webkit', { messageHandlers: { nativeStorage: {} } });
    expect(readBrowserFeatureSignals().nativeShell).toBe(true);

    defineValue(window, 'webkit', { messageHandlers: {} });
    expect(readBrowserFeatureSignals().nativeShell).toBe(false);

    defineValue(window, 'webkit', undefined);
    defineValue(window, 'pedigreeNative', {});
    expect(readBrowserFeatureSignals().nativeShell).toBe(true);
  });
});

describe('hardware signal fallbacks', () => {
  it('reads performance.memory and tolerates a throwing matchMedia', () => {
    defineValue(performance, 'memory', {
      jsHeapSizeLimit: 2_147_483_648,
      usedJSHeapSize: 123_456,
      totalJSHeapSize: 200_000,
    });
    defineValue(window, 'matchMedia', () => {
      throw new Error('media query blocked');
    });
    defineValue(window, 'screen', { width: 390, height: 844 });

    const signals = readBrowserHardwareSignals();

    expect(signals.jsHeapLimitBytes).toBe(2_147_483_648);
    expect(signals.usedHeapBytes).toBe(123_456);
    expect(signals.coarsePointer).toBe(false);
    expect(signals.screenWidthPx).toBe(390);
    expect(signals.screenHeightPx).toBe(844);
  });

  it('ignores non-numeric heap fields', () => {
    defineValue(performance, 'memory', {
      jsHeapSizeLimit: 'huge',
      usedJSHeapSize: Number.NaN,
    });
    const signals = readBrowserHardwareSignals();
    expect(signals.jsHeapLimitBytes).toBeNull();
    expect(signals.usedHeapBytes).toBeNull();
  });

  it('reports a restricted screen read as absent', () => {
    defineValue(window, 'screen', {
      get width(): number {
        throw new Error('screen blocked');
      },
      height: 844,
    });
    const signals = readBrowserHardwareSignals();
    expect(signals.screenWidthPx).toBeNull();
    expect(signals.screenHeightPx).toBeNull();
  });
});

describe('feature signal fallbacks', () => {
  it('reports an unavailable worker runtime when Worker is missing', () => {
    vi.stubGlobal('Worker', undefined);
    const features = readBrowserFeatureSignals();
    expect(features.moduleWorkerSupported).toBe(false);
    expect(features.workerRuntimeDisabled).toBe(true);
  });

  it('treats a non-callable directory picker property as unavailable', () => {
    defineValue(window, 'showDirectoryPicker', 'not-a-function');
    expect(readBrowserFeatureSignals().directoryPickerSupported).toBe(false);
  });

  it('reports WebP as unavailable when the canvas encoder throws', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => {
      throw new Error('canvas encode unavailable');
    });
    expect(probeWebpEncodeSupport()).toBe(false);
    expect(readBrowserFeatureSignals().webpEncodeSupported).toBe(false);
  });
});
