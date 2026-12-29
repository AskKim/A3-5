// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The device capability hook reads the device once, remembers "I closed this"
 * per device, and keeps tier rules strict: a low-memory warning cannot be closed on a phone that
 * cannot afford the extra work.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useDeviceCapability` in `src/storage/deviceCapabilityDetector.ts`. The domain classifier is
 * mocked so each tier's closability rules can be exercised directly, while localStorage, the
 * document class toggle and the diagnostic event log run for real.
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeStorageKey } from '../storageNamespace';

const mocks = vi.hoisted(() => ({
  classify: vi.fn(),
  assess: vi.fn(),
  log: vi.fn(),
}));

vi.mock('../../domain/deviceCapability', () => ({
  classifyDeviceCapability: mocks.classify,
  assessBrowserCompatibility: mocks.assess,
}));

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent: mocks.log,
}));

import { useDeviceCapability } from '../deviceCapabilityDetector';

interface AssessmentShape {
  tier: number;
  formFactor: string;
  confidence: number;
  shouldApplyLowMemoryHandling: boolean;
  definition: {
    shortLabel: string;
    homeClosable: boolean;
    settingsClosable: boolean;
  };
  signalSummary: string;
  signals: { deviceMemoryGb: number | null; hardwareConcurrency: number | null; jsHeapLimitBytes: number | null };
}

function assessment(overrides: Partial<AssessmentShape> = {}): AssessmentShape {
  return {
    tier: 3,
    formFactor: 'phone',
    confidence: 0.8,
    shouldApplyLowMemoryHandling: false,
    definition: { shortLabel: 'Tier 3', homeClosable: true, settingsClosable: true },
    signalSummary: '4 cores · 4 GB',
    signals: { deviceMemoryGb: 4, hardwareConcurrency: 4, jsHeapLimitBytes: null },
    ...overrides,
  };
}

function compatibility(overrides: Record<string, unknown> = {}) {
  return {
    isOutdatedBrowser: false,
    wasmFallbackActive: false,
    signals: { wasmSupported: true, opfsSupported: true, directoryPickerSupported: true },
    ...overrides,
  };
}

const HOME_KEY = scopeStorageKey('pedigree.deviceCapability.homeDismissed.v1');
const SETTINGS_KEY = scopeStorageKey('pedigree.deviceCapability.settingsDismissed.v1');

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  document.documentElement.className = '';
  mocks.classify.mockReturnValue(assessment());
  mocks.assess.mockReturnValue(compatibility());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('useDeviceCapability visibility rules', () => {
  it('lets a Tier 3 device close the notice on Home and in Settings and remembers both', () => {
    const { result, unmount } = renderHook(() => useDeviceCapability());

    expect(result.current.canCloseOnHome).toBe(true);
    expect(result.current.canCloseInSettings).toBe(true);
    expect(result.current.homeVisible).toBe(true);

    act(() => result.current.dismissOnHome());
    expect(result.current.homeDismissed).toBe(true);
    expect(result.current.homeVisible).toBe(false);
    expect(window.localStorage.getItem(HOME_KEY)).toBe('1');

    act(() => result.current.dismissInSettings());
    expect(result.current.settingsDismissed).toBe(true);
    expect(result.current.settingsVisible).toBe(false);
    expect(window.localStorage.getItem(SETTINGS_KEY)).toBe('1');

    unmount();
    const remount = renderHook(() => useDeviceCapability());
    expect(remount.result.current.homeDismissed).toBe(true);
    expect(remount.result.current.settingsDismissed).toBe(true);
  });

  it('reopens each notice and clears its stored flag', () => {
    window.localStorage.setItem(HOME_KEY, '1');
    window.localStorage.setItem(SETTINGS_KEY, '1');
    const { result } = renderHook(() => useDeviceCapability());
    expect(result.current.homeDismissed).toBe(true);

    act(() => result.current.reopenOnHome());
    expect(result.current.homeDismissed).toBe(false);
    expect(window.localStorage.getItem(HOME_KEY)).toBeNull();

    act(() => result.current.reopenInSettings());
    expect(result.current.settingsDismissed).toBe(false);
    expect(window.localStorage.getItem(SETTINGS_KEY)).toBeNull();
  });

  it('never closes the Tier 2 settings notice, but lets Home close', () => {
    mocks.classify.mockReturnValue(
      assessment({
        tier: 2,
        shouldApplyLowMemoryHandling: true,
        definition: { shortLabel: 'Tier 2', homeClosable: true, settingsClosable: false },
      })
    );
    window.localStorage.setItem(SETTINGS_KEY, '1');
    const { result } = renderHook(() => useDeviceCapability());

    expect(result.current.canCloseInSettings).toBe(false);
    expect(result.current.settingsDismissed).toBe(false);
    expect(result.current.settingsVisible).toBe(true);

    act(() => result.current.dismissInSettings());
    expect(result.current.settingsDismissed).toBe(false);
    expect(window.localStorage.getItem(SETTINGS_KEY)).toBe('1');

    act(() => result.current.dismissOnHome());
    expect(result.current.homeDismissed).toBe(true);
  });

  it('keeps both notices pinned on a Tier 1 device even when stale flags exist', () => {
    mocks.classify.mockReturnValue(
      assessment({
        tier: 1,
        shouldApplyLowMemoryHandling: true,
        definition: { shortLabel: 'Tier 1', homeClosable: false, settingsClosable: false },
      })
    );
    window.localStorage.setItem(HOME_KEY, '1');
    window.localStorage.setItem(SETTINGS_KEY, '1');
    const { result } = renderHook(() => useDeviceCapability());

    expect(result.current.canCloseOnHome).toBe(false);
    expect(result.current.canCloseInSettings).toBe(false);
    expect(result.current.homeVisible).toBe(true);
    expect(result.current.settingsVisible).toBe(true);

    act(() => result.current.dismissOnHome());
    act(() => result.current.dismissInSettings());
    expect(result.current.homeDismissed).toBe(false);
    expect(result.current.settingsDismissed).toBe(false);
  });
});

describe('useDeviceCapability signals and side effects', () => {
  it('logs one diagnostic event for a healthy device and applies the low-power class only when needed', () => {
    const { result, unmount } = renderHook(() => useDeviceCapability());

    expect(mocks.log).toHaveBeenCalledTimes(1);
    expect(mocks.log).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'info', category: 'lifecycle' })
    );
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(false);

    act(() => result.current.refreshDetection());
    expect(mocks.log).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('warns and marks the document for a low-memory or outdated browser', () => {
    mocks.classify.mockReturnValue(
      assessment({ tier: 1, shouldApplyLowMemoryHandling: true })
    );
    mocks.assess.mockReturnValue(
      compatibility({
        isOutdatedBrowser: true,
        wasmFallbackActive: true,
        signals: { wasmSupported: false, opfsSupported: false, directoryPickerSupported: false },
      })
    );
    const { unmount } = renderHook(() => useDeviceCapability());

    const call = mocks.log.mock.calls[0]?.[0] as {
      level: string;
      category: string;
      message: string;
    };
    expect(call.level).toBe('warn');
    expect(call.category).toBe('memory');
    expect(call.message).toContain('WebAssembly unavailable (JSON fallback)');
    expect(call.message).toContain('Older browser engine detected');
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(true);

    unmount();
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(false);
  });

  it('updates the tier and browser compatibility when detection is refreshed', () => {
    const { result } = renderHook(() => useDeviceCapability());
    expect(result.current.assessment.tier).toBe(3);

    mocks.classify.mockReturnValue(
      assessment({ tier: 5, definition: { shortLabel: 'Tier 5', homeClosable: true, settingsClosable: true } })
    );
    mocks.assess.mockReturnValue(compatibility({ isOutdatedBrowser: true }));
    act(() => result.current.refreshDetection());

    expect(result.current.assessment.tier).toBe(5);
    expect(result.current.browserCompatibility.isOutdatedBrowser).toBe(true);
  });

  it('survives blocked localStorage reads and writes', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    const { result } = renderHook(() => useDeviceCapability());
    expect(result.current.homeDismissed).toBe(false);

    act(() => result.current.dismissOnHome());
    expect(result.current.homeDismissed).toBe(true);
    act(() => result.current.reopenOnHome());
    expect(result.current.homeDismissed).toBe(false);
  });
});
