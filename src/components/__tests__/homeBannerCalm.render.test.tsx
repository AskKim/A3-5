// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HOME-BANNER-CALM-1: a later Home load keeps one calm stack. The backup reminder, sample data
 * notice and real-beside-sample warning are compact rows inside Home notices, the warning stays
 * visible, and the device capability card starts collapsed on every Home width and opens on tap.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeSpeciesScreen } from '../HomeSpeciesScreen';
import { DeviceCapabilityCard } from '../DeviceCapabilityCard';
import { evaluateBackupStatus } from '../../domain/backupStatus';
import {
  assessBrowserCompatibility,
  classifyDeviceCapability,
  type BrowserFeatureSignals,
  type DeviceHardwareSignals,
} from '../../domain/deviceCapability';
import type { DeviceCapabilityController } from '../../storage/deviceCapabilityDetector';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

function desktopController(): DeviceCapabilityController {
  const hardware: DeviceHardwareSignals = {
    deviceMemoryGb: 8,
    hardwareConcurrency: 4,
    jsHeapLimitBytes: 768 * 1024 * 1024,
    usedHeapBytes: null,
    userAgent: DESKTOP_UA,
    maxTouchPoints: 0,
    coarsePointer: false,
    screenWidthPx: 1920,
    screenHeightPx: 1080,
    devicePixelRatio: 1,
  };
  const browser: BrowserFeatureSignals = {
    userAgent: DESKTOP_UA,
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
  const assessment = classifyDeviceCapability(hardware);
  return {
    assessment,
    browserCompatibility: assessBrowserCompatibility(browser, assessment.tier),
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
  };
}

function laterLoadSnapshot() {
  return makeEmptySnapshot({
    settings: makeSettings({ workspaceNameOnboarded: true, workspaceName: 'Calm Home' }),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      makeAnimal('seed-rabbit-1', { species: 'Rabbit', name: 'Sample One' }),
      makeAnimal('seed-rabbit-2', { species: 'Rabbit', name: 'Sample Two' }),
      makeAnimal('real-rabbit-1', { species: 'Rabbit', name: 'Real One' }),
    ],
  });
}

type HomeProps = ComponentProps<typeof HomeSpeciesScreen>;

function renderHome(overrides: Partial<HomeProps> = {}) {
  const snapshot = laterLoadSnapshot();
  const rawBackup = evaluateBackupStatus(snapshot, null, Date.now(), 0);
  const handlers = {
    onOpenSpecies: vi.fn(),
    onMoveSpeciesCard: vi.fn(),
    onReorderSpeciesCards: vi.fn(),
    onSaveWorkspaceName: vi.fn(),
    onHideSummaryGrid: vi.fn(),
    onIgnoreTaskAlerts: vi.fn(),
    onClearTaskAlertGroup: vi.fn(),
    onNavigateToAddSpecies: vi.fn(),
    onOpenImportExportHub: vi.fn(),
    onRemoveAllSampleData: vi.fn(),
    onRemoveSpeciesSampleData: vi.fn(),
    onLoadSampleData: vi.fn(),
    onSaveVaultBackup: vi.fn(),
    onSnoozeBackupReminder: vi.fn(),
  };
  const props: HomeProps = {
    snapshot,
    ...handlers,
    deviceCapability: desktopController(),
    backupStatus: rawBackup,
    opfsSupported: true,
    ...overrides,
  };
  const utils = render(<HomeSpeciesScreen {...props} />);
  return { ...utils, handlers, rawBackup };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HOME-BANNER-CALM-1 home notices', () => {
  it('renders the backup reminder as one compact Home row with its actions', () => {
    const { handlers, rawBackup } = renderHome();

    expect(rawBackup.showDismissibleBanner).toBe(true);
    const notices = screen.getByRole('region', { name: 'Home notices' });
    const backupRow = within(notices).getByRole('status', { name: 'Backup reminder' });
    expect(within(backupRow).getByText(rawBackup.headline)).toBeTruthy();
    expect(within(backupRow).queryByText(rawBackup.detail)).toBeNull();

    fireEvent.click(within(backupRow).getByRole('button', { name: 'Save a backup' }));
    expect(handlers.onSaveVaultBackup).toHaveBeenCalledTimes(1);

    fireEvent.click(within(backupRow).getByRole('button', { name: 'Open Backups' }));
    expect(handlers.onOpenImportExportHub).toHaveBeenCalledWith('backup');

    fireEvent.click(within(backupRow).getByRole('button', { name: 'Remind me in 24 hours' }));
    expect(handlers.onSnoozeBackupReminder).toHaveBeenCalledWith(24);
  });

  it('keeps sample notices compact and the real-beside-sample warning visible in one stack', () => {
    const { handlers } = renderHome();

    const notices = screen.getByRole('region', { name: 'Home notices' });
    const sample = within(notices).getByLabelText('Sample data');
    expect(within(sample).getByText(/Sample data: \d+ records across 1 species/)).toBeTruthy();
    expect(within(sample).getByRole('button', { name: 'Open Rabbit herd' })).toBeTruthy();
    expect(
      within(sample).getByRole('button', { name: /Remove sample data — choose a species or all/i }),
    ).toBeTruthy();
    expect(within(sample).queryByText(/These are demo records, not your own/)).toBeNull();

    const warning = within(notices).getByLabelText('Sample data beside real records');
    expect(within(warning).getByText('Real records sit beside sample animals')).toBeTruthy();
    expect(within(warning).getByText(/Rabbit: 1 real record, 2 sample animals/)).toBeTruthy();
    expect(within(warning).getByRole('button', { name: /Remove sample data/i })).toBeTruthy();
    expect(within(warning).getByRole('button', { name: /Hide this sample-data reminder/i })).toBeTruthy();
    expect(within(warning).queryByText(/Sample data is demo-only/)).toBeNull();

    fireEvent.click(within(sample).getByRole('button', { name: 'Open Rabbit herd' }));
    expect(handlers.onOpenSpecies).toHaveBeenCalledWith('Rabbit', 'herd');

    expect(within(notices).queryByLabelText('Device Capability & Memory Profile')).toBeNull();
  });

  it('keeps the Home device notice only while setup is unfinished', () => {
    const { unmount } = renderHome();
    const notices = screen.getByRole('region', { name: 'Home notices' });
    expect(within(notices).queryByLabelText('Device Capability & Memory Profile')).toBeNull();
    unmount();

    renderHome({
      snapshot: makeEmptySnapshot({
        settings: makeSettings({ workspaceNameOnboarded: false, workspaceName: '' }),
        speciesProfiles: [makeSpeciesProfile('Rabbit')],
      }),
    });
    const setupNotices = screen.getByRole('region', { name: 'Home notices' });
    const device = within(setupNotices).getByLabelText('Device Capability & Memory Profile');
    expect(within(device).getByRole('button', { name: 'Details' })).toBeTruthy();
  });

  it('never auto-expands the tier card on a fresh Home view; Details opens it on tap', () => {
    const controller = desktopController();
    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={makeSettings({ workspaceNameOnboarded: true })}
        totalWorkspaceRecords={328}
      />,
    );

    const details = screen.getByRole('button', { name: 'Details' });
    expect(details.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: 'See All 5 Tiers' })).toBeNull();
    expect(screen.queryByText(controller.assessment.definition.title)).toBeNull();

    fireEvent.click(details);
    expect(screen.getByText(controller.assessment.definition.title)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See All 5 Tiers' })).toBeTruthy();
  });

  it('keeps the onboarding device card unchanged on Home setup', () => {
    const controller = desktopController();
    render(
      <DeviceCapabilityCard
        location="home"
        controller={controller}
        settings={makeSettings({ workspaceNameOnboarded: false })}
        totalWorkspaceRecords={0}
        isOnboardingActive
      />,
    );

    expect(screen.queryByText('Device Setup Check')).toBeNull();
    expect(screen.queryByText(controller.assessment.definition.title)).toBeNull();
    expect(screen.getByRole('button', { name: 'Details' })).toBeTruthy();
  });
});
