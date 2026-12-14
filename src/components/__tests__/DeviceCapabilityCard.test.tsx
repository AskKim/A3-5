// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The capability card decides what a keeper is told about their device, and — on Tier 1/2 — offers
 * the low-memory preset that actually changes how photos and pedigrees are handled. These tests pin
 * the states a keeper can reach: the card on Home, its dismissal (Home renders nothing), the
 * Settings reopen strip, both matrix toggles and the two low-memory outcomes.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyFallbackSettings } from '../../domain/models';
import {
  assessBrowserCompatibility,
  classifyDeviceCapability,
  type BrowserFeatureSignals,
  type DeviceHardwareSignals,
} from '../../domain/deviceCapability';
import type { DeviceCapabilityController } from '../../storage/deviceCapabilityDetector';
import {
  describeDatabaseLane,
  resetDatabaseStoreForTests,
  setDatabaseLaneForTests,
} from '../../storage/databaseStore';
import { DeviceCapabilityCard } from '../DeviceCapabilityCard';

afterEach(() => {
  cleanup();
  resetDatabaseStoreForTests();
});

const MB = 1024 * 1024;

function hardwareSignals(tier: 1 | 2 | 3): DeviceHardwareSignals {
  const ram = tier === 1 ? 1 : tier === 2 ? 2 : 4;
  const cores = tier === 1 ? 2 : 8;
  return {
    deviceMemoryGb: ram,
    hardwareConcurrency: cores,
    jsHeapLimitBytes: tier === 1 ? 96 * MB : tier === 2 ? 220 * MB : 512 * MB,
    usedHeapBytes: null,
    userAgent:
      'Mozilla/5.0 (Linux; Android 13; SM-A155U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
    maxTouchPoints: 5,
    coarsePointer: true,
    screenWidthPx: 412,
    screenHeightPx: 915,
    devicePixelRatio: 2.6,
  };
}

function browserSignals(): BrowserFeatureSignals {
  return {
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    promiseSupported: true,
    indexedDbSupported: true,
    wasmSupported: true,
    moduleWorkerSupported: true,
    opfsSupported: true,
    directoryPickerSupported: true,
    persistStorageSupported: true,
    clipboardWriteSupported: true,
    webShareFilesSupported: false,
    webpEncodeSupported: true,
    createImageBitmapSupported: true,
    workerRuntimeDisabled: false,
  };
}

function makeController(
  tier: 1 | 2 | 3,
  overrides: Partial<DeviceCapabilityController> = {},
): DeviceCapabilityController {
  const assessment = classifyDeviceCapability(hardwareSignals(tier));
  const browserCompatibility = assessBrowserCompatibility(
    browserSignals(),
    assessment.tier,
  );
  return {
    assessment,
    browserCompatibility,
    homeDismissed: false,
    settingsDismissed: false,
    homeVisible: true,
    settingsVisible: true,
    canCloseOnHome: assessment.definition.homeClosable,
    canCloseInSettings: assessment.definition.settingsClosable,
    dismissOnHome: vi.fn(),
    reopenOnHome: vi.fn(),
    dismissInSettings: vi.fn(),
    reopenInSettings: vi.fn(),
    refreshDetection: vi.fn(),
    ...overrides,
  };
}

describe('DeviceCapabilityCard', () => {
  it('offers the low-memory preset on a Tier 1 phone and applies it through the callback', () => {
    const controller = makeController(1);
    const onApplyLowMemorySettings = vi.fn();

    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={12}
        isOnboardingActive
        onApplyLowMemorySettings={onApplyLowMemorySettings}
      />,
    );

    expect(
      screen.getByLabelText('Device Capability & Memory Profile'),
    ).toBeTruthy();
    expect(
      screen.getByText(controller.assessment.definition.title),
    ).toBeTruthy();
    expect(screen.getByText('Device Setup Check')).toBeTruthy();
    // Tier 1 can never be dismissed, so the card shows no close affordance.
    expect(
      screen.queryByLabelText('Close device capability notice'),
    ).toBeNull();

    fireEvent.click(screen.getByText('Apply Recommended Low-Memory Settings'));
    expect(onApplyLowMemorySettings).toHaveBeenCalledWith({
      imageOptimizationPreset: 'compact',
    });
  });

  it('says protection is already active instead of offering the preset twice', () => {
    const controller = makeController(1);
    const onApplyLowMemorySettings = vi.fn();

    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={{
          ...buildEmptyFallbackSettings(),
          imageOptimizationPreset: 'compact',
        }}
        totalWorkspaceRecords={0}
        onApplyLowMemorySettings={onApplyLowMemorySettings}
      />,
    );

    expect(
      screen.getByText(
        'Low-memory protection active (Compact photos · 3-Gen default)',
      ),
    ).toBeTruthy();
    expect(
      screen.queryByText('Apply Recommended Low-Memory Settings'),
    ).toBeNull();
    expect(onApplyLowMemorySettings).not.toHaveBeenCalled();
  });

  it('opens the tier and browser matrices on demand', () => {
    const controller = makeController(2);

    render(
      <DeviceCapabilityCard
        location="settings"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={40}
      />,
    );

    expect(screen.queryByText('Hide All 5 Tiers')).toBeNull();
    fireEvent.click(screen.getByText('See All 5 Tiers'));
    expect(screen.getByText('Hide All 5 Tiers')).toBeTruthy();

    const browserToggle = screen.getByText(/Browser Paths$/);
    fireEvent.click(browserToggle);
    expect(screen.getByText('Hide Browser Paths')).toBeTruthy();
  });

  it('renders nothing on Home once the notice is dismissed there', () => {
    const { container } = render(
      <DeviceCapabilityCard
        location="home"
        controller={makeController(3, { homeVisible: false })}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    expect(container.innerHTML).toBe('');
  });

  it('keeps a compact reopen strip in Settings and reopens the full card from it', () => {
    const controller = makeController(3, { settingsVisible: false });
    const { container } = render(
      <DeviceCapabilityCard
        location="settings"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    expect(screen.getByLabelText('Device Capability Profile')).toBeTruthy();
    fireEvent.click(screen.getByText('Reopen Device Capability Details'));
    expect(controller.reopenInSettings).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).not.toBe('');
  });

  it('starts a phone Home visit as one summary row and opens the full advice from Details', () => {
    const controller = makeController(3);

    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    const details = screen.getByRole('button', { name: 'Details' });
    expect(details.getAttribute('aria-expanded')).toBe('false');
    // The full advice stays mounted for the wider breakpoint that shows it without a tap.
    expect(screen.getByText('See All 5 Tiers')).toBeTruthy();

    fireEvent.click(details);
    expect(screen.queryByRole('button', { name: 'Details' })).toBeNull();
    expect(screen.getByText(controller.assessment.definition.title)).toBeTruthy();
  });

  it('says which database lane the app is on, in its own words', () => {
    setDatabaseLaneForTests('indexeddb');

    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    // The lane shares the measured-facts line, so match the element that holds the whole sentence.
    const laneLine = describeDatabaseLane('indexeddb');
    expect(
      screen.getByText((_, element) => element?.tagName === 'P' && (element.textContent ?? '').includes(laneLine))
    ).toBeTruthy();
  });

  it('closes the full card from Settings on a tier that may be dismissed', () => {
    const controller = makeController(3);

    render(
      <DeviceCapabilityCard
        location="settings"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    fireEvent.click(screen.getByLabelText('Close device capability notice'));
    expect(controller.dismissInSettings).toHaveBeenCalledTimes(1);
    expect(controller.dismissOnHome).not.toHaveBeenCalled();
  });
});
