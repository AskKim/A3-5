// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Settings checkboxes and radios get a 44 x 44 px input hit area, and every
 * jump link opens a section whose heading is the exact label the link shows.
 * PART 2 — FOR AI / DEVELOPERS: SETTINGS-WALK-44-1; reads the CSS hit-area rule and renders the
 * real Settings screen to compare each jump label with the opened section heading.
 */
import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => ({
    getCapabilities: () => ({ hasNativeBridge: false, platform: 'web' as const, capabilities: {} }),
    openExternalUrl: vi.fn(() => true),
  }),
}));

vi.mock('../../app/ports/storageProtection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/storageProtection')>()),
  usePWAInstall: () => ({
    canPromptInstall: false,
    isInstalled: false,
    isIos: false,
    promptInstall: vi.fn(async () => {}),
  }),
}));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/imageOptimizer')>()),
  detectCurrentDeviceTierForPhotos: () => 5,
  getImageOptimizerPort: () => ({ optimizeImageFile: vi.fn() }),
}));

vi.mock('@app/pedigreeCalendarClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@app/pedigreeCalendarClient')>()),
  hasShippedGoogleCalendarClientId: vi.fn(() => false),
  getGoogleCalendarAccessToken: () => null,
  setGoogleCalendarAccessToken: vi.fn(),
  fetchUpcomingGoogleCalendarEvents: vi.fn(async () => []),
  fetchAllGoogleCalendarData: vi.fn(async () => ({ calendars: [], events: [] })),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  shareTextFileOrDownload: vi.fn(async () => 'downloaded'),
}));

const storageStatus: StorageProtectionStatus = {
  supported: true,
  persisted: true,
  usageBytes: 500,
  quotaBytes: 1000,
  percentUsed: 50,
  checkedAtIso: '2026-12-23T09:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

function renderSettings() {
  const snapshot = makeCompactSampleSnapshot();
  render(
    <SettingsAndSyncScreen
      snapshot={snapshot}
      activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
      storageStatus={storageStatus}
      backupStatus={null}
      openAddSpeciesOnMount={false}
      onConsumedOpenAddSpecies={vi.fn()}
      onUpdateSettings={vi.fn()}
      onSaveSpecies={vi.fn()}
      onDeleteSpecies={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
    />
  );
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SETTINGS-WALK-44-1 Settings targets and jump links', () => {
  it('gives Settings checkboxes and radios a 44 x 44 px hit area without changing the mark', () => {
    const css = fs.readFileSync('src/index.css', 'utf8');
    const rule = /\.settings-screen input\[type='checkbox'\],\s*\.settings-screen input\[type='radio'\]\s*\{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    const block = rule?.[1] ?? '';
    for (const declaration of ['min-width: 44px', 'min-height: 44px']) {
      expect(block, declaration).toContain(declaration);
    }
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: /Open All/ }));
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('.settings-screen input[type="checkbox"], .settings-screen input[type="radio"]')
    );
    expect(inputs.length).toBeGreaterThan(0);
    expect(inputs).toHaveLength(20);
  });

  it('labels every jump link with the exact heading of the section it opens', () => {
    renderSettings();
    const nav = screen.getByRole('navigation', { name: 'Settings section navigation' });
    const buttons = within(nav).getAllByRole('button');
    expect(buttons).toHaveLength(6);
    for (const button of buttons) {
      const label = (button.textContent ?? '').replace(/\s+/g, ' ').trim();
      expect(button.getAttribute('aria-label'), label).toBe(`Jump to ${label}`);
      fireEvent.click(button);
      expect(button.getAttribute('aria-current')).toBe('true');
      const section = Array.from(document.querySelectorAll<HTMLElement>('.settings-screen section')).find(
        (candidate) => {
          const headingId = candidate.getAttribute('aria-labelledby');
          const heading = headingId ? document.getElementById(headingId) : null;
          return (heading?.textContent ?? '').replace(/\s+/g, ' ').trim() === label;
        }
      );
      expect(section, label).toBeTruthy();
      const headerButton = section?.querySelector('button[aria-controls]');
      expect(headerButton?.getAttribute('aria-expanded'), label).toBe('true');
    }
  });
});
