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
import fs from 'node:fs';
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
  resetDatabaseStoreForTests,
  setDatabaseLaneForTests,
} from '../../storage/databaseStore';
import { DeviceCapabilityCard } from '../DeviceCapabilityCard';

afterEach(() => {
  cleanup();
  resetDatabaseStoreForTests();
});

const MB = 1024 * 1024;
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1';
const ANDROID_CHROME_UA =
  'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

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

function browserSignals(
  userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
): BrowserFeatureSignals {
  return {
    userAgent,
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

function makeBoundaryPhoneController(): DeviceCapabilityController {
  const assessment = classifyDeviceCapability({
    ...hardwareSignals(2),
    deviceMemoryGb: 2,
    hardwareConcurrency: 4,
    jsHeapLimitBytes: 756 * MB,
  });
  return { ...makeController(2), assessment };
}

function makeController(
  tier: 1 | 2 | 3,
  overrides: Partial<DeviceCapabilityController> = {},
  userAgent?: string,
): DeviceCapabilityController {
  const assessment = classifyDeviceCapability(hardwareSignals(tier));
  const browserCompatibility = assessBrowserCompatibility(
    browserSignals(userAgent),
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
      screen.queryByText(controller.assessment.definition.title),
    ).toBeNull();
    expect(screen.queryByText('Device Setup Check')).toBeNull();
    // Tier 1 can never be dismissed, so the card shows no close affordance.
    expect(
      screen.queryByLabelText('Close device capability notice'),
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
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

    // A fresh Home visit starts as one compact row; the active protection is inside Details.
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(
      screen.getByText(
        'Low-memory protection active (Photos off · 3-Gen default)',
      ),
    ).toBeTruthy();
    expect(
      screen.queryByText('Apply Recommended Low-Memory Settings'),
    ).toBeNull();
    expect(onApplyLowMemorySettings).not.toHaveBeenCalled();
  });

  it('turns photos off on a low-tier phone, says why, and shows the measured ladder with blank measured numbers', () => {
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(1)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={12}
      />,
    );

    const text = document.body.textContent ?? '';
    expect(text).toContain(
      'Photos are off on this device because it has very little memory, and photos can make the app slow or close.',
    );
    expect(text).toContain(
      'Record limits come from a measured ladder; see the table below.',
    );
    expect(screen.getByText('Measured ladder')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Measured ladder' })).toBeTruthy();
    const row = screen
      .getAllByRole('row')
      .find((candidate) => candidate.textContent?.includes('Tier 1 · Very small phone'));
    expect(row?.textContent).toContain('Not measured');
    expect(row?.textContent).not.toContain('Waiting for the owner row device-real-device-smoke');
    expect(row?.textContent).not.toMatch(/\b\d+\s*(animals?|photos?)\b/i);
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

  it('keeps one reopen control during setup when the Home notice is closed and hides the dead Settings control there', () => {
    const controller = makeController(3, { homeVisible: false });
    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={0}
        isOnboardingActive
        onOpenSettings={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Image & Backup Settings' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reopen Device Capability Details' }));
    expect(controller.reopenOnHome).toHaveBeenCalledTimes(1);
  });

  it('offers Image & Backup Settings on Home after setup and not during onboarding', () => {
    const onOpenSettings = vi.fn();
    const controller = makeController(3);
    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
        isOnboardingActive
        onOpenSettings={onOpenSettings}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(screen.queryByRole('button', { name: 'Image & Backup Settings' })).toBeNull();
    cleanup();
    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
        onOpenSettings={onOpenSettings}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Details' }));
    fireEvent.click(screen.getByRole('button', { name: 'Image & Backup Settings' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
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
    // A fresh Home visit is the compact row only until Details is tapped.
    expect(screen.queryByRole('button', { name: 'See All 5 Tiers' })).toBeNull();
    expect(screen.queryByText(controller.assessment.definition.title)).toBeNull();

    fireEvent.click(details);
    expect(screen.queryByRole('button', { name: 'Details' })).toBeNull();
    expect(screen.getByText(controller.assessment.definition.title)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See All 5 Tiers' })).toBeTruthy();
  });

  it('starts a phone Home visit with what the check found, not just "A phone"', () => {
    render(
      <DeviceCapabilityCard
        location="home"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    const details = screen.getByRole('button', { name: 'Details' });
    const compactRowText = details.parentElement?.textContent ?? '';
    expect(compactRowText).toContain('Phone · up to about 10,000 records');
    expect(compactRowText).not.toContain('A phone');
  });

  it('calls the workspace count records and explains what a record is', () => {
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(2)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={327}
      />,
    );

    const text = () => document.body.textContent ?? '';
    expect(text()).toContain('327 saved records · limit about 3,000 records');
    expect(text()).toContain(
      'A record is one saved entry: an animal, a photo, a breeding, a cage, a task, a care note or a show.',
    );
    expect(text()).not.toContain('rec. max');
    expect(text()).not.toContain('327 /');

    fireEvent.click(screen.getByText('See All 5 Tiers'));
    expect(text()).not.toMatch(/\brec\./);
    expect(text()).not.toContain('base animals');
    expect(text()).toContain('Up to about 1,000 records');
    expect(text()).toContain('roughly 4–5 animals with full 8-generation family trees');
  });

  it('says a 2 GB phone is a guess on the Tier 1 / Tier 2 line', () => {
    const controller = makeBoundaryPhoneController();

    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={327}
      />,
    );

    const details = screen.getByRole('button', { name: 'Details' });
    const compactRowText = details.parentElement?.textContent ?? '';
    expect(compactRowText).toContain('Phone · about 2 GB memory, near the Tier 1/2 line');

    fireEvent.click(details);
    const text = () => document.body.textContent ?? '';
    expect(text()).toContain('Measured about 2 GB of browser memory.');
    expect(text()).toContain('line between Tier 1 and Tier 2');
    expect(text()).toContain('best guess');
    expect(text()).toContain('may belong to either tier');

    fireEvent.click(screen.getByText('See All 5 Tiers'));
    expect(text()).toContain('Best guess');
  });

  it('says where the database is stored in plain words', () => {
    setDatabaseLaneForTests('opfs');

    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    expect(document.body.textContent ?? '').toContain(
      "Database: saved in this browser's private file store (/db)",
    );
    cleanup();

    setDatabaseLaneForTests('indexeddb');
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );
    expect(document.body.textContent ?? '').toContain(
      "Database: saved in this browser's built-in database (IndexedDB)",
    );
  });

  it('shows the new plain tier names and keeps the machinery words off the card', () => {
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(2)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={327}
      />,
    );

    const text = () => document.body.textContent ?? '';
    expect(text()).toContain('Up to about 3,000 records (everyday phone)');
    fireEvent.click(screen.getByText('See All 5 Tiers'));
    expect(text()).toContain('Tier 1 · Very small phone');
    expect(text()).toContain('Tier 2 · Everyday phone');
    expect(text()).toContain('Tier 3 · Main phone or tablet');
    expect(text()).toContain('Tier 4 · Newer phone or tablet');
    expect(text()).toContain('Tier 5 · Desktop or laptop');
    for (const oldWord of [
      'Critical Memory Limit',
      'Survival Mode',
      'Low-Memory Baseline',
      'base animals',
      'JS heap',
      'raw DB',
      'browser-bound shortcut',
      'vault trims',
      'rec.',
    ]) {
      expect(text(), oldWord).not.toContain(oldWord);
    }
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

  it('shows the settled iPhone, Chrome Android and desktop Device Setup install lines', () => {
    const bannedWords =
      /\b(?:protect\w*|safe\w*|immune|guarantee\w*|prevent\w*|lock\w*|elevated|always)\b|zero cell signal/i;
    const text = () => document.body.textContent ?? '';

    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3, {}, IPHONE_UA)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );
    expect(text()).toContain('How to install here — Add to Home Screen');
    expect(text()).toContain('Tap Share, then Add to Home Screen.');
    expect(text()).toContain(
      'Open it from the Home Screen icon. It works offline and helps Safari keep your herd.'
    );
    expect(text()).toContain(
      'Safari can still clear its storage. An exported backup is the copy you control.'
    );
    fireEvent.click(screen.getByText(/Browser Paths$/));
    expect(text()).toContain(
      "The installed app has its own storage and is exempt from Safari's 7-day tab cleanup. Safari still applies its storage rules and can clear it; an export is the only copy you control."
    );
    expect(text()).not.toMatch(bannedWords);
    cleanup();

    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3, {}, ANDROID_CHROME_UA)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );
    expect(text()).toContain('How to install here — Install from Chrome');
    expect(text()).toContain('Tap Install app, or open the menu and choose Add to Home screen → Install.');
    expect(text()).toContain(
      'Open it from the Home screen or app drawer. It works offline and helps Chrome keep your herd.'
    );
    expect(text()).toContain(
      'Chrome can still clear its storage. An exported backup is the copy you control.'
    );
    fireEvent.click(screen.getByText(/Browser Paths$/));
    expect(text()).toContain(
      'An installed Web App (WebAPK) is far less likely to lose its storage to cleanup, but not impossible. The browser still applies its storage rules; an export is the only copy you control.'
    );
    expect(text()).toContain(
      'Firefox, Edge, Opera and Brave can only add a shortcut that opens in this browser.',
    );
    expect(text()).not.toContain('browser-bound shortcut');
    expect(text()).not.toMatch(bannedWords);
    cleanup();

    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );
    expect(text()).toContain(
      'Installing helps this browser keep your herd when it cleans up storage. It is not a backup — export one to keep a copy outside the browser.'
    );
    expect(text()).not.toMatch(bannedWords);
  });

  it('names the backup folder step the same way as the Backup Hub control', () => {
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    const text = document.body.textContent ?? '';
    expect(text).toContain('Connect Backup Folder:');
    expect(text).not.toContain('Connect a backup folder');
  });

  it('calls the backup cap monthly, not yearly', () => {
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={5}
      />,
    );

    expect(document.body.textContent ?? '').toContain(
      'Backups kept for you: 6 monthly copies, 12 copies you save yourself and 3 recent automatic copies in this browser (photos kept small).',
    );
    expect(document.body.textContent ?? '').not.toContain('6 a year');
    fireEvent.click(screen.getByText('See All 5 Tiers'));
    expect(document.body.textContent ?? '').not.toContain('a year');
    expect(document.body.textContent ?? '').toContain(
      'Backups kept: 6 monthly copies',
    );
    expect(document.body.textContent ?? '').toContain('3 recent automatic copies in this browser');
  });

  it('writes one recent copy in the singular for a small phone', () => {
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(1)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={12}
      />,
    );

    const text = document.body.textContent ?? '';
    expect(text).toContain('Backups kept for you: 2 monthly copies, 3 copies you save yourself and 1 recent automatic copy in this browser (photos kept small).');
    expect(text).not.toContain('1 recent copies');
    fireEvent.click(screen.getByText('See All 5 Tiers'));
    expect(text).toContain('1 recent automatic copy in this browser');
    expect(text).not.toContain('1 recent copies');
  });

  it('ZOOM-HOME-DEVICE-CARD-1 keeps Details and Close on the page at 390 px and 400% zoom', () => {
    render(
      <DeviceCapabilityCard
        location="home"
        controller={makeController(2)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={40}
      />,
    );
    const details = screen.getByRole('button', { name: 'Details' });
    const close = screen.getByRole('button', { name: 'Close device capability notice' });
    expect(details.className).toContain('dc-details');
    expect(close.className).toContain('dc-close');
    expect(details.parentElement?.className).toContain('dc-row');
    expect(close.parentElement?.className).toContain('dc-row');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 8rem\)\s*\{[\s\S]*?\.dc-row\s*\{[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.dc-details,\s*\.dc-close\s*\{[^}]*min-width:\s*44px/);
    expect(css).toMatch(/\.dc-details,\s*\.dc-close\s*\{[^}]*min-height:\s*44px/);
  });

  it('ZOOM-SETTINGS-1 keeps the Settings Close button inside the 98 px page at 390 px and 400%', () => {
    render(
      <DeviceCapabilityCard
        location="settings"
        controller={makeController(3)}
        settings={buildEmptyFallbackSettings()}
        totalWorkspaceRecords={40}
      />,
    );
    const close = screen.getByRole('button', { name: 'Close device capability notice' });
    expect(close.className).toContain('settings-dc-close');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.settings-screen \.settings-dc-close\s*\{[^}]*font-size:\s*5px/);
  });
});
