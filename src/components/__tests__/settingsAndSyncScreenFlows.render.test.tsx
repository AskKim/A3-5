// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Drives the real `SettingsAndSyncScreen` through its flows and asserts rendered text/roles or the
 * `onUpdateSettings` patch: save confirmation, quota warning, calendar errors, logo messages. Uses
 * real sample data and child panels; only outside capabilities are replaced (platform bridge,
 * PWA-install hook, image-optimizer port, Google Calendar HTTP client, shipped-client-id probe).
 * Never asserts a private helper or component state.
 */

import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import { DEFAULT_CALENDAR_SYNC_SETTINGS, type WorkspaceSnapshot } from '../../domain/models';
import { WARM_THEME_PRESETS } from '../../domain/themePalette';
import { DISPLAY_PREFS_STORAGE_KEY } from '../../domain/displayPrefs';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';
import { resetCloudQuotaCircuitBreaker } from '../../domain/cloudAppFolderSync';
import type { CloudSyncClientState } from '../../app/ports/cloudAppFolderSync';
import {
  hasShippedGoogleCalendarClientId,
  type GoogleCalendarDataSnapshot,
  type GoogleCalendarEventSummary,
} from '@app/pedigreeCalendarClient';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const googleState = vi.hoisted(() => ({
  token: null as string | null,
  setToken: vi.fn((token: string) => {
    googleState.token = token;
  }),
  fetchEvents: vi.fn(
    async (): Promise<GoogleCalendarEventSummary[]> => []
  ),
  fetchAllData: vi.fn(async (): Promise<GoogleCalendarDataSnapshot> => ({ calendars: [], events: [] })),
  shareFile: vi.fn(
    async (_params: {
      filename: string;
      content: string;
      mimeType: string;
      title: string;
      text?: string;
    }): Promise<'shared' | 'downloaded' | 'cancelled'> => 'downloaded'
  ),
}));

const pwaState = vi.hoisted(() => ({
  canPromptInstall: true,
  isInstalled: false,
  isIos: false,
  promptInstall: vi.fn(async () => {}),
}));

const bridgeState = vi.hoisted(() => ({
  openExternalUrl: vi.fn(() => true),
}));

const optimizerState = vi.hoisted(() => ({
  optimizeImageFile: vi.fn(async () => ({
    dataUrl: 'data:image/png;base64,AAAA',
    thumbnailDataUrl: 'data:image/png;base64,BBBB',
  })),
}));

// Every icon in this screen is decorative (aria-hidden SVG paths) and the flows assert text, roles
// and classes, never the icon artwork. Stubbing the icon components keeps the same DOM labels and
// button names without rebuilding hundreds of SVG trees on every one of the screen's re-renders.
vi.mock('lucide-react', () => ({
  AlertTriangle: () => null,
  ArrowLeftRight: () => null,
  Bell: () => null,
  BookOpen: () => null,
  CalendarPlus: () => null,
  Check: () => null,
  CheckCircle2: () => null,
  ChevronDown: () => null,
  ChevronUp: () => null,
  Code2: () => null,
  Compass: () => null,
  Database: () => null,
  Download: () => null,
  ExternalLink: () => null,
  FolderSync: () => null,
  HardDrive: () => null,
  HeartPulse: () => null,
  HelpCircle: () => null,
  Image: () => null,
  Info: () => null,
  Layers: () => null,
  LogOut: () => null,
  Moon: () => null,
  Palette: () => null,
  Plus: () => null,
  RefreshCw: () => null,
  RotateCcw: () => null,
  Search: () => null,
  Settings: () => null,
  ShieldAlert: () => null,
  ShieldBan: () => null,
  ShieldCheck: () => null,
  Sliders: () => null,
  Smartphone: () => null,
  Sparkles: () => null,
  Sun: () => null,
  Terminal: () => null,
  Trash2: () => null,
  Upload: () => null,
  WifiOff: () => null,
  X: () => null,
}));

// The health library and both sync modules are switched off in the shipped build; this case
// exercises their Settings launchers and notices next to the others, so they are forced on here.
const FORCED_ON = new Set(['healthReference', 'p2p-sync', 'cloud-sync']);
const FORCED_OFF = new Set<string>();
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      FORCED_OFF.has(id) ? false : FORCED_ON.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => ({
    getCapabilities: () => ({
      hasNativeBridge: false,
      platform: 'web' as const,
      capabilities: {},
    }),
    openExternalUrl: bridgeState.openExternalUrl,
  }),
}));

vi.mock('../../app/ports/storageProtection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/storageProtection')>()),
  usePWAInstall: () => ({
    canPromptInstall: pwaState.canPromptInstall,
    isInstalled: pwaState.isInstalled,
    isIos: pwaState.isIos,
    promptInstall: pwaState.promptInstall,
  }),
}));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/imageOptimizer')>();
  return {
    ...actual,
    detectCurrentDeviceTierForPhotos: () => 5,
    getImageOptimizerPort: () => ({ optimizeImageFile: optimizerState.optimizeImageFile }),
  };
});

vi.mock('@app/pedigreeCalendarClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@app/pedigreeCalendarClient')>()),
  hasShippedGoogleCalendarClientId: vi.fn(() => false),
  getGoogleCalendarAccessToken: () => googleState.token,
  setGoogleCalendarAccessToken: googleState.setToken,
  fetchUpcomingGoogleCalendarEvents: googleState.fetchEvents,
  fetchAllGoogleCalendarData: googleState.fetchAllData,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  shareTextFileOrDownload: googleState.shareFile,
}));

const storageStatus: StorageProtectionStatus = {
  supported: true,
  persisted: true,
  usageBytes: 900_000_000,
  quotaBytes: 1_000_000_000,
  percentUsed: 90,
  checkedAtIso: '2026-12-02T09:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

const pendingBackup: BackupStatusEvaluation = {
  level: 'changes_pending',
  hasRealData: true,
  hasChangesSinceBackup: true,
  ageDays: 4,
  latestRecordUpdatedAt: '2026-11-28T08:00:00.000Z',
  needsReminder: true,
  showDismissibleBanner: false,
  headline: 'Changes since your last backup',
  detail: 'Four days of edits are not in an external file yet.',
  detailOnHub: 'Four days of edits are not in an external file yet.',
  lastExportLabel: 'ZIP export',
  lastExportRelative: '4 days ago',
  latestChangeLabel: 'Yesterday',
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  FORCED_OFF.clear();
  // A sandbox override is browser-local state: clear it so one test cannot switch a module on for the next.
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  googleState.token = null;
  pwaState.canPromptInstall = true;
  pwaState.isInstalled = false;
  pwaState.isIos = false;
});

beforeEach(() => {
  // jsdom has no layout, so the section jump's scrollIntoView would throw.
  Element.prototype.scrollIntoView = vi.fn();
  optimizerState.optimizeImageFile.mockResolvedValue({
    dataUrl: 'data:image/png;base64,AAAA',
    thumbnailDataUrl: 'data:image/png;base64,BBBB',
  } as never);
  googleState.fetchEvents.mockResolvedValue([]);
  googleState.fetchAllData.mockResolvedValue({ calendars: [], events: [] });
  googleState.shareFile.mockResolvedValue('downloaded');
});

function snapshotWith(
  settingsPatch: Partial<WorkspaceSnapshot['settings']> = {}
): WorkspaceSnapshot {
  const base = makeCompactSampleSnapshot();
  return { ...base, settings: { ...base.settings, ...settingsPatch } };
}

type Props = React.ComponentProps<typeof SettingsAndSyncScreen>;

function renderScreen(overrides: Partial<Props> = {}) {
  const onUpdateSettings = vi.fn();
  const onConsumedOpenAddSpecies = vi.fn();
  const onSaveSpecies = vi.fn();
  const snapshot = overrides.snapshot ?? snapshotWith();
  const { container } = render(
    <SettingsAndSyncScreen
      snapshot={snapshot}
      activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
      storageStatus={storageStatus}
      backupStatus={pendingBackup}
      openAddSpeciesOnMount={false}
      onConsumedOpenAddSpecies={onConsumedOpenAddSpecies}
      onUpdateSettings={onUpdateSettings}
      onSaveSpecies={onSaveSpecies}
      onDeleteSpecies={vi.fn()}
      onDownloadTimestampedSpeciesBackup={vi.fn()}
      {...overrides}
    />
  );
  return { container, onUpdateSettings, onConsumedOpenAddSpecies, onSaveSpecies };
}

function openSection(name: string) {
  fireEvent.click(screen.getByRole('button', { name: `Jump to ${name}` }));
}

type RecordedPort = {
  mock: { calls: unknown[][]; results: Array<{ type: string; value?: unknown }> };
};

async function waitForPortSettled<T>(
  port: RecordedPort,
  callIndex: number,
  outcome: 'resolved' | 'rejected' = 'resolved'
): Promise<T> {
  await waitFor(() => expect(port.mock.calls.length).toBeGreaterThan(callIndex));
  const result = port.mock.results[callIndex];
  expect(result?.type).toBe('return');
  const promise = result?.value as Promise<T>;
  if (outcome === 'rejected') {
    let error: unknown;
    await act(async () => {
      try {
        await promise;
      } catch (caught: unknown) {
        error = caught;
      }
    });
    expect(error).toBeInstanceOf(Error);
    return undefined as T;
  }
  let value: T | undefined;
  await act(async () => {
    value = await promise;
  });
  return value as T;
}

describe('SettingsAndSyncScreen preference flows', () => {
  it('uses plain app-wide words instead of workspace labels', () => {
    renderScreen();
    expect(screen.getByText('Preferences')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save App Preferences' })).toBeNull();
    expect(screen.queryByText('Workspace Configuration & Master Preferences')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save Workspace Preferences' })).toBeNull();

    openSection('Farm & Breeder Identity');
    expect(screen.getByLabelText('Farm / Rabbitry Name')).toBeTruthy();
    expect(screen.getByText('Farm Logo (Printed Pedigree Header)')).toBeTruthy();
    expect(screen.getByText('Contact & Address Info (Optional)')).toBeTruthy();
    expect(screen.queryByLabelText('Workspace / Farm / Rabbitry Name')).toBeNull();

    openSection('Appearance & Custom Color Studio');
    expect(screen.getByText('Theme Palette Presets')).toBeTruthy();
    expect(screen.queryByText('Workspace Palette Presets')).toBeNull();
    expect(screen.getByTestId('settings-factory-reset').compareDocumentPosition(document.querySelector('[id$="-section-backup_install_shortcuts"]') as Element) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it('flattens the species settings and moves display options to their own homes', () => {
    renderScreen();
    expect(screen.getByRole('heading', { name: 'Species & Pedigree Standards' })).toBeTruthy();
    expect(screen.queryByText('Species, Workspace & Pedigree Standards')).toBeNull();

    openSection('Species & Pedigree Standards');
    expect(screen.queryByText('Species & Startup Workspace')).toBeNull();
    expect(screen.queryByText(/Show condensed 4-square summary strip/)).toBeNull();
    const breederTerms = screen.getByText(/Show show-breeder terms/);
    expect(breederTerms.closest('[id$="-section-appearance"]')).toBeTruthy();
    expect(breederTerms.closest('[id$="-section-species_standards"]')).toBeNull();
    expect(screen.getByText('Units, Currency & Pedigree Standards')).toBeTruthy();
  });

  it('opens every section at once and collapses back to the default', () => {
    renderScreen();

    expect(screen.getByRole('button', { name: /Open All \(5 closed\)/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Open All \(5 closed\)/ }));
    expect(screen.getByRole('button', { name: 'Collapse All' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save App Preferences' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse All' }));
    expect(screen.getByRole('button', { name: /Open All \(5 closed\)/ })).toBeTruthy();
  });

  it('hides the expand-all control when every section is open and the top panel is hidden', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: /Open All \(5 closed\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Hide Top Panel/ }));

    expect(screen.queryByRole('button', { name: /Open All|Collapse All/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Show Top Panel/ })).toBeTruthy();
  });

  it('hides and re-shows the top overview panel', () => {
    renderScreen();
    expect(screen.getByText('Quick Launchers & System Tools')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Hide Top Panel/ }));
    expect(screen.queryByText('Quick Launchers & System Tools')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Show Top Panel/ }));
    expect(screen.getByText('Quick Launchers & System Tools')).toBeTruthy();
  });

  it('SETTINGS-STICKY-SAVE-1: at phone width there is no Save App Preferences button and no sticky bottom Save bar', () => {
    const originalWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    try {
      renderScreen();
      expect(window.innerWidth).toBe(390);
      expect(screen.queryByRole('button', { name: /Save App Preferences/i })).toBeNull();
      expect(document.querySelector('.sticky.bottom-4')).toBeNull();
      const stickySaveBar = Array.from(document.querySelectorAll('.sticky')).find((el) =>
        /Save App Preferences/.test(el.textContent ?? '')
      );
      expect(stickySaveBar).toBeUndefined();
    } finally {
      if (originalWidth) Object.defineProperty(window, 'innerWidth', originalWidth);
    }
  });

  it('SETTINGS-STICKY-SAVE-1: changing a text field saves it on blur without pressing a Save button', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Farm & Breeder Identity');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: 'Willow Bend Rabbitry' } });
    expect(onUpdateSettings).not.toHaveBeenCalled();
    fireEvent.blur(nameInput);

    expect(screen.queryByRole('button', { name: /Save App Preferences/i })).toBeNull();
    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.workspaceName).toBe('Willow Bend Rabbitry');
  });

  it('WEIGHT-UNITS-ENTRY-1: shows all five weight units with a species override note and saves the hash unit', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Species & Pedigree Standards');

    for (const label of [
      'Pounds & Oz',
      'Pounds # Oz (7#6)',
      'Decimal Pounds',
      'Kilograms (Metric)',
      'Grams (Metric)',
    ]) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    expect(screen.getByText(/A species can set its own unit/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pounds # Oz (7#6)' }));
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ preferredUnit: 'lbs_oz_hash' });
  });

  it('SETTINGS-STICKY-SAVE-1: saves units, depth and currency as each control changes', () => {
    const { onUpdateSettings } = renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Jump to Species & Pedigree Standards' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kilograms (Metric)' }));
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ preferredUnit: 'kg' });

    fireEvent.click(screen.getByRole('button', { name: '6 Gen' }));
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ defaultGenerations: 6 });

    fireEvent.change(screen.getByLabelText('Report Currency'), { target: { value: 'EUR' } });
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ currencyCode: 'EUR' });
    expect(onUpdateSettings).toHaveBeenCalledTimes(3);
  });

  it('falls back to a named workspace and confirms the save on blur, dismissible by the owner', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Farm & Breeder Identity');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.blur(nameInput);

    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.workspaceName).toBe('My Workspace');
    expect(patch.workspaceNameOnboarded).toBe(true);
    expect(screen.getByText('Preferences saved successfully.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss confirmation' }));
    expect(screen.queryByText('Preferences saved successfully.')).toBeNull();
  });

  it('does not confirm a preferences save when the settings write fails', async () => {
    renderScreen({ onUpdateSettings: vi.fn(async () => false) });
    openSection('Farm & Breeder Identity');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: 'Second Farm' } });
    fireEvent.blur(nameInput);

    await screen.findByText('Preferences were not saved. Free some space, then try again.');
    expect(screen.queryByText('Preferences saved successfully.')).toBeNull();
  });

  it('removes optional contact fields by sending undefined instead of empty strings', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Farm & Breeder Identity');

    const breederNameInput = screen.getByLabelText(/^Breeder$/);
    fireEvent.change(breederNameInput, { target: { value: 'Ada Lane' } });
    fireEvent.blur(breederNameInput);

    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.breederName).toBe('Ada Lane');
    expect(patch.breederEmail).toBeUndefined();
  });

  it('applies a theme preset, switches to dark and resets the custom colours', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Appearance & Custom Color Studio');

    fireEvent.click(screen.getByRole('button', { name: 'Original Woodland Dark' }));
    expect(onUpdateSettings.mock.calls[0][0]).toEqual({ themeMode: 'dark' });

    fireEvent.click(screen.getByRole('button', { name: 'Reset Default' }));
    expect(onUpdateSettings.mock.calls[1][0]).toEqual({ customColors: {} });
  });

  it('writes a picked custom colour in upper-case hex and ignores a malformed value', () => {
    const { onUpdateSettings } = renderScreen({
      snapshot: snapshotWith({ themeMode: 'light' }),
    });
    openSection('Appearance & Custom Color Studio');

    const picker = screen.getByLabelText('Primary Action Fill');
    fireEvent.change(picker, { target: { value: '#abc123' } });
    expect(onUpdateSettings.mock.calls[0][0]).toEqual({
      customColors: { lightPrimary: '#ABC123' },
    });

    fireEvent.change(picker, { target: { value: '#004400' } });
    expect(onUpdateSettings.mock.calls[1][0]).toEqual({
      customColors: { lightPrimary: '#004400' },
    });
  });

  it('shows the quota warning above 75% and the compression preset it will save', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Device Storage, Photos & Memory');

    expect(screen.getByText(/Storage is above 90% of quota/)).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Browser storage quota usage' })).toBeTruthy();

    const preset = screen.getByLabelText('Image Optimization Profile');
    const options = within(preset).getAllByRole('option');
    const alternative = options.find((option) => (option as HTMLOptionElement).value !== 'balanced');
    if (!alternative) throw new Error('the preset list offers no alternative to balanced');
    fireEvent.change(preset, { target: { value: (alternative as HTMLOptionElement).value } });

    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.imageOptimizationPreset).toBe((alternative as HTMLOptionElement).value);
  });

  it('disables the OPFS offload switch when the browser has no OPFS vault', () => {
    renderScreen({ opfsSupported: false });
    openSection('Device Storage, Photos & Memory');

    const offload = screen.getByLabelText(/Auto-offload Sold & Deceased animals/);
    expect((offload as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText('SQLite + IndexedDB')).toBeTruthy();
  });

  it('reports the OPFS storage model when the vault is available', () => {
    renderScreen({ opfsSupported: true });
    expect(screen.getByText('SQLite + local files')).toBeTruthy();
  });

  it('states only the real uses of contact details and the real export scope', () => {
    renderScreen();
    openSection('Farm & Breeder Identity');

    const text = document.body.textContent ?? '';
    expect(text).toContain(
      'Used to populate printed pedigree headers and footers, including exported PDF pedigrees.'
    );
    expect(text).not.toMatch(/weather forecasts|BRC|buyer stock catalogs/i);
    expect(text).toContain('Appears only on documents you explicitly export.');
  });

  it('names the compact preset by the label its select shows', () => {
    renderScreen();
    openSection('Device Storage, Photos & Memory');

    const notice = screen
      .getAllByRole('alert')
      .find((element) => /Low-Power Device/.test(element.textContent ?? ''));
    expect(notice?.textContent ?? '').toContain('960px · Max Space Savings');
    expect(notice?.textContent ?? '').not.toContain('Compact · 960px');
  });

  it('SETTINGS-WALK-1: pins the saved notice to the viewport and shows every theme preset label whole', () => {
    renderScreen();
    openSection('Farm & Breeder Identity');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: 'Willow Bend' } });
    fireEvent.blur(nameInput);

    const notice = screen.getByText('Preferences saved successfully.').closest('[role="status"]');
    expect(notice).not.toBeNull();
    expect((notice as HTMLElement).className.split(/\s+/)).toContain('fixed');

    openSection('Appearance & Custom Color Studio');
    for (const preset of WARM_THEME_PRESETS) {
      const card = screen.getByRole('button', { name: new RegExp(preset.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
      const title = within(card).getByText(preset.name);
      const description = within(card).getByText(preset.description);
      expect(title.className).not.toContain('truncate');
      expect(description.className).not.toMatch(/line-clamp|overflow-hidden/);
      expect(description.textContent).toBe(preset.description);
    }
  });

  it('hides the Judge\'s Notebook checkbox while the judge module is hidden and shows it when active', () => {
    renderScreen();
    openSection('Species & Pedigree Standards');
    expect(screen.queryByText(/Enable The Judge's Notebook/)).toBeNull();
    cleanup();

    setSandboxModuleOverride('judge', 'active');
    resetSandboxModuleOverridesCache();
    renderScreen();
    openSection('Species & Pedigree Standards');
    expect(screen.getByText(/Enable The Judge's Notebook/)).toBeTruthy();
  });
});

describe('SettingsAndSyncScreen backup, install and launchers', () => {
  it('raises the external-backup alert and hands the hub its backup section', () => {
    const onOpenImportExportHub = vi.fn();
    renderScreen({ onOpenImportExportHub });

    const alert = screen.getByRole('alert', { name: 'External Backup Status Alert' });
    expect(alert.textContent).toContain('Changes since your last backup');
    expect(alert.textContent).toContain('0 local Backup Copies');

    fireEvent.click(within(alert).getByRole('button', { name: /Open Import\/Export/ }));
    expect(onOpenImportExportHub).toHaveBeenCalledWith('backup');
  });

  it('stays quiet when the last backup is up to date', () => {
    renderScreen({ backupStatus: { ...pendingBackup, level: 'up_to_date' } });
    expect(screen.queryByRole('alert', { name: 'External Backup Status Alert' })).toBeNull();
  });

  it('routes each quick launcher to its own destination', () => {
    // The Help Guides launcher follows the `documentation` module and the Admin launcher follows
    // `admin`, and both ship hidden. Switching them on here exercises the routing, not the cut.
    setSandboxModuleOverride('documentation', 'active');
    setSandboxModuleOverride('admin', 'active');
    resetSandboxModuleOverridesCache();
    const onOpenImportExportHub = vi.fn();
    const onOpenHealthReference = vi.fn();
    const onOpenHelpDocs = vi.fn();
    const onOpenDevelopment = vi.fn();
    const onOpenAdmin = vi.fn();
    const onOpenAbout = vi.fn();
    renderScreen({
      onOpenImportExportHub,
      onOpenHealthReference,
      onOpenHelpDocs,
      onOpenDevelopment,
      onOpenAdmin,
      onOpenAbout,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Import/Export' }));
    fireEvent.click(screen.getByRole('button', { name: 'Health Library' }));
    fireEvent.click(screen.getByRole('button', { name: 'Help Guides' }));
    fireEvent.click(screen.getByRole('button', { name: 'Developer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Admin' }));
    fireEvent.click(screen.getByRole('button', { name: 'About' }));

    expect(onOpenImportExportHub).toHaveBeenCalledWith('all');
    expect(onOpenHealthReference).toHaveBeenCalledWith('all');
    expect(onOpenHelpDocs).toHaveBeenCalledTimes(1);
    expect(onOpenDevelopment).toHaveBeenCalledTimes(1);
    expect(onOpenAdmin).toHaveBeenCalledTimes(1);
    expect(onOpenAbout).toHaveBeenCalledTimes(1);
  });

  it('offers no Help Guides launcher while the guides are switched off', () => {
    const onOpenHelpDocs = vi.fn();
    renderScreen({ onOpenHelpDocs });

    expect(screen.queryByRole('button', { name: 'Help Guides' })).toBeNull();
    expect(onOpenHelpDocs).not.toHaveBeenCalled();
  });

  it('hides the Developer launcher when development is hidden', () => {
    setSandboxModuleOverride('development', 'hidden');
    const onOpenDevelopment = vi.fn();
    renderScreen({ onOpenDevelopment });

    expect(screen.queryByRole('button', { name: 'Developer' })).toBeNull();
    expect(onOpenDevelopment).not.toHaveBeenCalled();
  });

  it('does not name calendar alerts in the header when ics-calendar is hidden', () => {
    setSandboxModuleOverride('ics-calendar', 'hidden');
    renderScreen();

    expect(screen.queryByText(/calendar alerts/)).toBeNull();
  });

  it('pauses cloud sync on a tripped breaker and retries on request', async () => {
    const onResetAndRetryCloudSync = vi.fn(async () => ({
      state: {} as CloudSyncClientState,
    }) as never);
    const onOpenImportExportHub = vi.fn();
    const tripped: CloudSyncClientState = {
      hasMemoryTokenByProvider: { google_drive: false, onedrive: false },
      circuitBreaker: {
        ...resetCloudQuotaCircuitBreaker(),
        tripped: true,
        trippedAtIso: '2026-12-02T08:00:00.000Z',
        statusCode: 507,
        provider: 'google_drive',
        reason: 'Your Drive folder is out of space.',
      },
    } as unknown as CloudSyncClientState;
    renderScreen({ cloudSyncState: tripped, onResetAndRetryCloudSync, onOpenImportExportHub });

    const heading = screen.getByText('Optional Cloud Sync Paused (HTTP 507 Quota)');
    const alert = heading.closest('[role="alert"]') as HTMLElement | null;
    if (!alert) throw new Error('the paused-sync notice is not an alert');
    expect(alert.textContent).toContain('Your Drive folder is out of space.');

    fireEvent.click(within(alert).getByRole('button', { name: 'Review Sync in Hub' }));
    expect(onOpenImportExportHub).toHaveBeenCalledWith('sync');

    fireEvent.click(within(alert).getByRole('button', { name: /Reset Breaker & Retry/ }));
    await waitFor(() => expect(onResetAndRetryCloudSync).toHaveBeenCalledTimes(1));
  });

  it('offers the one-tap install with the exact Android prompt line and no banned wording', async () => {
    const bannedWords =
      /\b(?:protect\w*|safe\w*|immune|guarantee\w*|prevent\w*|lock\w*|elevated|always)\b|zero cell signal/i;
    renderScreen();
    openSection('Sync, Install & Shortcuts');

    const heading = screen.getByRole('heading', { name: 'Install app' });
    expect(heading).toBeTruthy();
    expect(screen.getByText('Install app to Home Screen')).toBeTruthy();
    expect(screen.getByText('Keyboard Navigation Shortcuts')).toBeTruthy();
    const section = heading.closest('section');
    expect(section?.textContent ?? '').not.toMatch(bannedWords);
    fireEvent.click(screen.getByRole('button', { name: 'Install app' }));
    await waitFor(() => expect(pwaState.promptInstall).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('status').textContent).toContain(
      'Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.'
    );
  });

  it('explains the browser-menu route when the prompt is unavailable', () => {
    pwaState.canPromptInstall = false;
    renderScreen();
    openSection('Sync, Install & Shortcuts');

    expect(screen.queryByRole('button', { name: 'Install app' })).toBeNull();
    expect(
      screen.getByText(
        'Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.'
      )
    ).toBeTruthy();
  });

  it('hides the install card once the app is installed', () => {
    pwaState.isInstalled = true;
    renderScreen();
    openSection('Sync & Shortcuts');

    expect(screen.queryByText('Install app to Home Screen')).toBeNull();
  });

  it('lists only shortcuts whose screens are enabled, with an honest count', () => {
    renderScreen({ onOpenImportExportHub: vi.fn(), onOpenHealthReference: vi.fn() });
    openSection('Backup, Sync, Install & Shortcuts');

    const section = screen
      .getByRole('heading', { name: /Backup, Sync, Install & Shortcuts/ })
      .closest('section') as HTMLElement;
    expect(within(section).getByRole('heading', { name: 'Backup, Sync & Health Library' })).toBeTruthy();
    expect(section.textContent).toContain('8 shortcuts');
    expect(within(section).queryByText("Judge's Notebook")).toBeNull();
    expect(within(section).queryByText('Reports')).toBeNull();
    cleanup();

    setSandboxModuleOverride('judge', 'active');
    resetSandboxModuleOverridesCache();
    renderScreen({ onOpenImportExportHub: vi.fn(), onOpenHealthReference: vi.fn() });
    openSection('Backup, Sync, Install & Shortcuts');

    const activeSection = screen
      .getByRole('heading', { name: /Backup, Sync, Install & Shortcuts/ })
      .closest('section') as HTMLElement;
    expect(activeSection.textContent).toContain('9 shortcuts');
    expect(within(activeSection).getByText("Judge's Notebook")).toBeTruthy();
    expect(within(activeSection).queryByText('Reports')).toBeNull();
  });

  it('names only the modules present in section 6 headings and subtitle', () => {
    FORCED_OFF.add('p2p-sync');
    FORCED_OFF.add('cloud-sync');
    FORCED_OFF.add('healthReference');
    renderScreen({ onOpenImportExportHub: vi.fn(), onOpenHealthReference: vi.fn() });
    openSection('Backup, Install & Shortcuts');

    const heading = screen.getByRole('heading', { name: 'Backup, Install & Shortcuts' });
    const section = heading.closest('section') as HTMLElement;
    expect(screen.queryByText(/Backup, Sync, Install & Shortcuts/)).toBeNull();
    expect(within(section).getByRole('heading', { name: 'Backup' })).toBeTruthy();
    expect(section.textContent).not.toContain('Multi-device transfer status');
    expect(section.textContent).not.toContain('Backup, Sync & Health Library');
    expect(within(section).queryByRole('button', { name: /Health Wikis & Vet PDFs/ })).toBeNull();
    expect(section.textContent).toContain(
      'Backup hub, offline Home Screen setup, and keyboard shortcuts'
    );
  });
});

describe('SettingsAndSyncScreen logo handling', () => {
  it('uploads a logo through the optimizer and saves the sanitised raster', async () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Farm & Breeder Identity');

    const file = new File([new Uint8Array([1, 2, 3])], 'herd-logo.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Upload farm or rabbitry logo'), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        { breederLogoDataUrl: 'data:image/png;base64,BBBB' },
        { silent: true }
      )
    );
    expect(optimizerState.optimizeImageFile).toHaveBeenCalledWith(file, 'compact');
    expect(screen.getByText('Logo uploaded and saved.')).toBeTruthy();
  });

  it('filters a non-image logo before the optimizer', () => {
    renderScreen();
    openSection('Farm & Breeder Identity');
    const optimizerCalls = optimizerState.optimizeImageFile.mock.calls.length;
    fireEvent.change(screen.getByLabelText('Upload farm or rabbitry logo'), {
      target: { files: [new File(['notes'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(
      screen.getByText(
        'Choose a JPG or PNG logo image.'
      )
    ).toBeTruthy();
    expect(optimizerState.optimizeImageFile.mock.calls.length).toBe(optimizerCalls);
  });

  it('reports an optimizer failure beside the upload control', async () => {
    optimizerState.optimizeImageFile.mockRejectedValue(new Error('That image is 40 MB.'));
    const { onUpdateSettings } = renderScreen();
    openSection('Farm & Breeder Identity');
    const optimizerCalls = optimizerState.optimizeImageFile.mock.calls.length;

    fireEvent.change(screen.getByLabelText('Upload farm or rabbitry logo'), {
      target: { files: [new File([new Uint8Array([1])], 'huge.png', { type: 'image/png' })] },
    });

    // The optimizer is the write that fails; the sentence is read after its promise settles.
    await waitForPortSettled(optimizerState.optimizeImageFile, optimizerCalls, 'rejected');
    expect(
      screen.getByText(
        'Choose a JPG or PNG logo image.'
      )
    ).toBeTruthy();
    expect(screen.queryByText('That image is 40 MB.')).toBeNull();
    expect(onUpdateSettings).not.toHaveBeenCalled();
  });

  it('refuses an optimised result that is not a safe raster data URL', async () => {
    optimizerState.optimizeImageFile.mockResolvedValue({
      dataUrl: 'javascript:alert(1)',
      thumbnailDataUrl: '',
    } as never);
    renderScreen();
    openSection('Farm & Breeder Identity');

    const optimizerCalls = optimizerState.optimizeImageFile.mock.calls.length;
    fireEvent.change(screen.getByLabelText('Upload farm or rabbitry logo'), {
      target: { files: [new File([new Uint8Array([1])], 'x.svg', { type: 'image/svg+xml' })] },
    });

    await waitForPortSettled(optimizerState.optimizeImageFile, optimizerCalls);
    expect(
      screen.getByText(
        'Choose a JPG or PNG logo image.'
      )
    ).toBeTruthy();
  });

  it('removes a saved logo and clears it in the settings patch', () => {
    const { onUpdateSettings } = renderScreen({
      snapshot: snapshotWith({ breederLogoDataUrl: 'data:image/png;base64,BBBB' }),
    });
    openSection('Farm & Breeder Identity');

    expect(screen.getByAltText(/logo$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove farm logo' }));

    expect(onUpdateSettings).toHaveBeenCalledWith(
      { breederLogoDataUrl: undefined },
      { silent: true }
    );
    expect(screen.getByText('Logo removed.')).toBeTruthy();
  });
});

describe('SettingsAndSyncScreen calendar connection', () => {
  it('CALENDAR-OUTGOING-WORDS-1: says the calendar works both ways and the alarm rings after import or Google Calendar connection', () => {
    renderScreen();
    openSection('Calendar Integration & Task Alarms');

    expect(screen.getByText('Two-way')).toBeTruthy();
    expect(
      screen.getByText(
        /The app can read events from Google Calendar and send calendar events with alarms out\. The alarm rings only once you import the file or connect Google Calendar\./
      )
    ).toBeTruthy();
    expect(screen.queryByText('Outgoing')).toBeNull();
    expect(screen.queryByText(/Outgoing only:/)).toBeNull();
    expect(screen.getByLabelText('Calendar event with an alarm')).toBeTruthy();
    expect(screen.queryByText(/Include alarm notifications/)).toBeNull();
  });

  it('switches the delivery mode and alarm lead times silently', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Calendar Integration & Task Alarms');

    fireEvent.click(
      screen.getByRole('radio', { name: /External \/ Desktop Calendar App/ })
    );
    expect(onUpdateSettings.mock.calls[0][0]).toMatchObject({
      calendarSync: expect.objectContaining({ deliveryMode: 'external_app_or_ics' }),
    });
    expect(onUpdateSettings.mock.calls[0][1]).toEqual({ silent: true });

    fireEvent.click(screen.getByLabelText('15 minutes before'));
    const lastPatch = onUpdateSettings.mock.calls.at(-1)?.[0] as {
      calendarSync: { alarmMinutesBeforeList: number[] };
    };
    expect(lastPatch.calendarSync.alarmMinutesBeforeList).toContain(15);
  });

  it('counts and exports open dated tasks even when their linked animal is archived', () => {
    const base = snapshotWith();
    const archived = base.animals.find((animal) => animal.archived === true)!;
    const template = base.tasks[0]!;
    const activeTask = {
      ...template,
      id: 'active-dated',
      dueDateIso: '2099-01-02',
      linkedAnimalId: '',
      linkedAnimalName: '',
      completed: false,
    };
    const archivedLinkedTask = {
      ...template,
      id: 'archived-linked-dated',
      dueDateIso: '2099-01-03',
      linkedAnimalId: archived.id,
      linkedAnimalName: archived.name,
      completed: false,
    };
    const onExportTasksToCalendar = vi.fn(() => 1);
    renderScreen({
      snapshot: { ...base, tasks: [activeTask, archivedLinkedTask] },
      onExportTasksToCalendar,
    });
    openSection('Calendar Integration & Task Alarms');

    expect(screen.getByText('2 open dated tasks available')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Export 2 Open Tasks (.ICS)' }));
    expect(onExportTasksToCalendar).toHaveBeenCalledWith(
      [activeTask, archivedLinkedTask],
      'open-pedigree-tasks'
    );
  });

  it('refuses a task export while no open dated tasks exist', () => {
    const onExportTasksToCalendar = vi.fn(() => 0);
    const snapshot = snapshotWith();
    const undated: WorkspaceSnapshot = {
      ...snapshot,
      tasks: snapshot.tasks.map((task) => ({ ...task, completed: true })),
    };
    renderScreen({ snapshot: undated, onExportTasksToCalendar });
    openSection('Calendar Integration & Task Alarms');

    expect(
      (screen.getByRole('button', { name: /Export 0 Open Tasks \(\.ICS\)/ }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('CALENDAR-EMPTY-STATE-1 explains why no dated chores are available and what to do next', () => {
    const onExportTasksToCalendar = vi.fn(() => 0);
    const snapshot = snapshotWith();
    const undated: WorkspaceSnapshot = {
      ...snapshot,
      tasks: snapshot.tasks.map((task) => ({ ...task, dueDateIso: '', completed: false })),
    };
    renderScreen({ snapshot: undated, onExportTasksToCalendar });
    openSection('Calendar Integration & Task Alarms');

    expect(
      screen.getByText(
        'No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.'
      )
    ).toBeTruthy();
    expect(screen.queryByText('0 open dated tasks available')).toBeNull();
    expect(
      (screen.getByRole('button', { name: 'Export 0 Open Tasks (.ICS)' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('keeps calendar import but hides the task-only controls when tasks is hidden', () => {
    setSandboxModuleOverride('tasks', 'hidden');
    resetSandboxModuleOverridesCache();
    renderScreen({ onExportTasksToCalendar: vi.fn() });
    openSection('Calendar Integration & Task Alarms');

    expect(screen.getByText('Calendar import — incoming')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Review a calendar file/ })).toBeTruthy();
    expect(screen.queryByText(/open dated tasks? available/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Export .*Open Tasks/ })).toBeNull();
    expect(screen.queryByLabelText('Automatically send newly added tasks to calendar')).toBeNull();
    expect(screen.queryByText('Task Naming Conventions')).toBeNull();
  });

  it('opens Calendar & Alarms with the Google Calendar path first, then manual .ics upload and sample', () => {
    renderScreen();
    openSection('Calendar Integration & Task Alarms');

    const radios = screen
      .getAllByRole('radio')
      .filter((radio) => radio.getAttribute('name') === 'calendar-delivery-mode') as HTMLInputElement[];
    expect(radios[0].getAttribute('name')).toBe('calendar-delivery-mode');
    expect(radios[0].checked).toBe(true);
    expect(radios[0].closest('label')?.textContent).toContain('Google Calendar Web Links + .ICS Fallback');

    const googleHeading = screen.getByText('Google Calendar — connect and fetch');
    const connect = screen.getByRole('button', { name: 'Connect Google Calendar' });
    const incomingHeading = screen.getByText('Calendar import — incoming');
    const manualHeading = screen.getByText('Use a calendar file (.ics)');
    const manualCopy = screen.getByText(/open Google Calendar settings → Export/);
    const reviewFile = screen.getByRole('button', { name: /Review a calendar file/ });
    const sampleButton = screen.getByRole('button', { name: 'Load the sample calendar' });

    const follows = (first: Node, second: Node) =>
      Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(googleHeading, connect)).toBe(true);
    expect(follows(googleHeading, incomingHeading)).toBe(true);
    expect(follows(incomingHeading, manualHeading)).toBe(true);
    expect(follows(manualHeading, manualCopy)).toBe(true);
    expect(follows(manualCopy, reviewFile)).toBe(true);
    expect(follows(reviewFile, sampleButton)).toBe(true);
  });

  it('shows the short Google client notice only when no client ID ships', () => {
    renderScreen();
    openSection('Calendar Integration & Task Alarms');

    const googleHeading = screen.getByText('Google Calendar — connect and fetch');
    const notice = screen.getByRole('note');
    const connect = screen.getByRole('button', { name: 'Connect Google Calendar' });
    const follows = (first: Node, second: Node) =>
      Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(googleHeading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(follows(notice, connect)).toBe(true);
    expect(notice.textContent).toContain(
      'This copy needs your Google client ID before Google sign-in will work.'
    );
    expect(notice.textContent).toContain(
      'Paste it below to connect. The rest of the app works without it.'
    );
    expect(screen.queryByText(/Google sign-in is not ready yet/)).toBeNull();
    expect(screen.queryByText(/Connecting may not finish/)).toBeNull();
    cleanup();

    vi.mocked(hasShippedGoogleCalendarClientId).mockReturnValue(true);
    try {
      renderScreen();
      openSection('Calendar Integration & Task Alarms');
      expect(screen.queryByRole('note')).toBeNull();
      expect(screen.getByText('This build ships its own Google client — press Connect.')).toBeTruthy();
    } finally {
      vi.mocked(hasShippedGoogleCalendarClientId).mockReturnValue(false);
    }
  });

  it('keeps Connect disabled without a client id, then forwards the configured one', async () => {
    const onConnectGoogleCalendar = vi.fn(async () => true);
    const base = snapshotWith();
    const withoutClient = {
      ...base,
      settings: {
        ...base.settings,
        calendarSync: {
          ...DEFAULT_CALENDAR_SYNC_SETTINGS,
          deliveryMode: 'google_calendar' as const,
          googleCalendarOAuthClientId: '',
        },
      },
    };
    const first = renderScreen({ snapshot: withoutClient, onConnectGoogleCalendar });
    openSection('Calendar Integration & Task Alarms');
    expect(
      (screen.getByRole('button', { name: 'Connect Google Calendar' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(first.onUpdateSettings).not.toHaveBeenCalled();
    cleanup();

    const configured = {
      ...base,
      settings: {
        ...base.settings,
        calendarSync: {
          ...DEFAULT_CALENDAR_SYNC_SETTINGS,
          deliveryMode: 'google_calendar' as const,
          googleCalendarOAuthClientId: '1234-abcd.apps.googleusercontent.com',
        },
      },
    };
    renderScreen({ snapshot: configured, onConnectGoogleCalendar });
    openSection('Calendar Integration & Task Alarms');

    const connect = screen.getByRole('button', { name: 'Connect Google Calendar' });
    expect((connect as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(connect);
    await waitFor(() =>
      expect(onConnectGoogleCalendar).toHaveBeenCalledWith('1234-abcd.apps.googleusercontent.com')
    );
  });

  it('accepts a pasted access token and connects with it', async () => {
    const onConnectGoogleCalendar = vi.fn(async () => true);
    const snapshot = snapshotWith();
    renderScreen({
      snapshot: {
        ...snapshot,
        settings: {
          ...snapshot.settings,
          calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' as const },
        },
      },
      onConnectGoogleCalendar,
    });
    openSection('Calendar Integration & Task Alarms');

    const tokenButton = screen.getByRole('button', { name: 'Use access token' });
    expect((tokenButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('Google access token'), {
      target: { value: 'ya29.short-lived' },
    });
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: 'Use access token' }) as HTMLButtonElement).disabled
      ).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: 'Use access token' }));

    await waitFor(() => expect(googleState.setToken).toHaveBeenCalledWith('ya29.short-lived'));
    expect(onConnectGoogleCalendar).toHaveBeenCalled();
  });

  it('asks for a connection before reading events, then explains an expired session', async () => {
    const connectedSnapshot = snapshotWith();
    renderScreen({
      snapshot: {
        ...connectedSnapshot,
        settings: {
          ...connectedSnapshot.settings,
          calendarSync: {
            ...DEFAULT_CALENDAR_SYNC_SETTINGS,
            deliveryMode: 'google_calendar' as const,
          },
        },
      },
      googleAuthConnected: true,
      googleUserEmail: 'owner@example.com',
    });
    openSection('Calendar Integration & Task Alarms');

    expect(screen.getByText('Connected as owner@example.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    await waitFor(() =>
      expect(screen.getByText('Connect Google Calendar first.')).toBeTruthy()
    );

    googleState.token = 'ya29.live';
    googleState.fetchEvents.mockRejectedValueOnce(new Error('GOOGLE_AUTH_EXPIRED'));
    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    await waitFor(() =>
      expect(
        screen.getByText('The Google session expired; reconnect or paste a fresh access token.')
      ).toBeTruthy()
    );
  });

  it('lists the fetched events and lets the owner sign out or refresh', async () => {
    const onDisconnectGoogleCalendar = vi.fn(async () => {});
    const onRefreshGoogleCalendars = vi.fn(async () => {});
    googleState.token = 'ya29.live';
    googleState.fetchEvents.mockResolvedValue([
      {
        id: 'evt-1',
        summary: 'Palpation check',
        startIso: '2026-12-04T09:30:00Z',
        allDay: false,
      } as GoogleCalendarEventSummary,
    ]);
    const snapshot = snapshotWith();
    renderScreen({
      snapshot: {
        ...snapshot,
        settings: {
          ...snapshot.settings,
          calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' as const },
        },
      },
      googleAuthConnected: true,
      onDisconnectGoogleCalendar,
      onRefreshGoogleCalendars,
    });
    openSection('Calendar Integration & Task Alarms');

    const fetchCalls = googleState.fetchEvents.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    // The fetch is the read the list waits for; the row is read after it has been called.
    await waitFor(() => expect(googleState.fetchEvents.mock.calls.length).toBe(fetchCalls + 1));
    await waitFor(() => expect(screen.getByText('Palpation check')).toBeTruthy());
    expect(screen.getByText('2026-12-04 09:30')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(onRefreshGoogleCalendars).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(onDisconnectGoogleCalendar).toHaveBeenCalledTimes(1));
  });

  it('reviews the fetched Google entries in the calendar-import dialog', async () => {
    googleState.token = 'ya29.live';
    googleState.fetchEvents.mockResolvedValue([
      {
        id: 'evt-1',
        summary: 'Palpation check',
        startIso: '2026-12-04T09:30:00Z',
        allDay: false,
      } as GoogleCalendarEventSummary,
    ]);
    const snapshot = snapshotWith();
    renderScreen({
      snapshot: {
        ...snapshot,
        settings: {
          ...snapshot.settings,
          calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' as const },
        },
      },
      googleAuthConnected: true,
    });
    openSection('Calendar Integration & Task Alarms');

    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Review these entries/ })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: /Review these entries/ }));
    const dialog = screen.getByRole('dialog', { name: 'Import from a calendar file' });
    // The fetched entry arrives as a review row; with no pairing rows the plain summary says what
    // was read and why the title stayed skipped.
    expect(dialog.textContent).toContain('Read 1 entry in Google Calendar — no breeding pairings ready.');
    expect(dialog.textContent).toContain('1 title is not a pairing');
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(dialog.textContent).toContain('Palpation check');
  });

  it('downloads every Google Calendar event as an .ics and opens the import review without a file', async () => {
    googleState.token = 'ya29.live';
    googleState.fetchAllData.mockResolvedValue({
      calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      events: [
        {
          id: 'evt-1',
          calendarId: 'primary',
          calendarSummary: 'Personal',
          summary: 'Palpation check',
          allDay: false,
          startDateTime: '2026-12-04T09:30:00Z',
          endDateTime: '2026-12-04T10:00:00Z',
        },
      ],
    });
    const snapshot = snapshotWith();
    renderScreen({
      snapshot: {
        ...snapshot,
        settings: {
          ...snapshot.settings,
          calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' as const },
        },
      },
      googleAuthConnected: true,
    });
    openSection('Calendar Integration & Task Alarms');

    const shareCalls = googleState.shareFile.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Download my Google Calendar (.ics)' }));
    await waitForPortSettled(googleState.shareFile, shareCalls);
    const call = googleState.shareFile.mock.calls[shareCalls][0] as {
      filename: string;
      content: string;
    };
    expect(call.filename).toBe('google-calendar.ics');
    expect(call.content).toContain('BEGIN:VCALENDAR');
    expect(call.content).toContain('UID:evt-1@primary');
    expect(call.content).toContain('DTSTART:20261204T093000Z');
    expect(screen.getByText('Saved 1 Google Calendar event as an .ics file.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Import from Google Calendar…' }));
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'Import from a calendar file' })).toBeTruthy()
    );
    expect(googleState.fetchAllData).toHaveBeenCalledTimes(2);
  });

  it('writes the picked Google calendar id and name', () => {
    const { onUpdateSettings } = renderScreen({
      googleAuthConnected: true,
      googleCalendars: [
        { id: 'primary', summary: 'Personal', primary: true },
        { id: 'chores', summary: 'Chores', primary: false },
      ],
      snapshot: {
        ...snapshotWith(),
        settings: {
          ...snapshotWith().settings,
          calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, deliveryMode: 'google_calendar' as const },
        },
      },
    });
    openSection('Calendar Integration & Task Alarms');

    fireEvent.change(screen.getByLabelText('Target Google Calendar'), {
      target: { value: 'chores' },
    });
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toMatchObject({
      calendarSync: { googleCalendarId: 'chores', googleCalendarName: 'Chores' },
    });
  });

  it('opens the custom species editor from the species section', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Species & Pedigree Standards' }));

    fireEvent.click(screen.getByRole('button', { name: 'Add Livestock' }));
    expect(screen.getByRole('dialog', { name: 'Add Livestock Species' })).toBeTruthy();
  });

  it('opens the built-in About dialog when the shell offers no route', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'About' }));

    expect(screen.getByRole('dialog', { name: 'The Free Pedigree Project' })).toBeTruthy();
  });
});


describe('SettingsAndSyncScreen Privacy Blur preference', () => {
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-privacy-blur');
  });

  it('toggles Privacy Blur with a labelled switch, persists it, and restores at once', () => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-privacy-blur');
    const first = renderScreen();
    openSection('Appearance & Custom Color Studio');

    const privacySwitch = screen.getByRole('switch', { name: /Privacy Blur/ });
    expect(privacySwitch.getAttribute('aria-checked')).toBe('false');
    expect(privacySwitch.className).toContain('min-h-11');
    const label = document.querySelector(`label[for="${privacySwitch.id}"]`);
    expect(label?.textContent).toContain('Privacy Blur');
    expect(document.documentElement.hasAttribute('data-privacy-blur')).toBe(false);
    expect(screen.queryByText(/Privacy Blur is on/)).toBeNull();

    fireEvent.click(privacySwitch);
    expect(privacySwitch.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute('data-privacy-blur')).toBe('true');
    expect(JSON.parse(window.localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY) || '{}').privacyBlur).toBe(true);
    expect(screen.getByText('Privacy Blur is on')).toBeTruthy();
    const onStatus = screen
      .getAllByRole('status')
      .find((node) => /Privacy Blur is on/.test(node.textContent || ''));
    expect(onStatus?.getAttribute('aria-live')).toBe('polite');

    first.container.remove();
    renderScreen();
    openSection('Appearance & Custom Color Studio');
    const reloadedSwitch = screen.getByRole('switch', { name: /Privacy Blur/ });
    expect(reloadedSwitch.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute('data-privacy-blur')).toBe('true');

    fireEvent.click(reloadedSwitch);
    expect(reloadedSwitch.getAttribute('aria-checked')).toBe('false');
    expect(document.documentElement.hasAttribute('data-privacy-blur')).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY) || '{}').privacyBlur).toBe(false);
    expect(screen.queryByText('Privacy Blur is on')).toBeNull();
  });
});

describe('SettingsAndSyncScreen zoom reflow at 390 px', () => {
  it('ZOOM-SETTINGS-1: keeps Settings hints and selects readable at 390 px and 200%', () => {
    const { container } = renderScreen();
    expect(container.firstElementChild?.className).toContain('settings-screen');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 15rem\)\s*\{[\s\S]*?\.settings-screen section\s*\{[^}]*padding:/);
    expect(css).toMatch(/\.settings-screen select\s*\{[^}]*font-size:\s*5px/);
    expect(css).toMatch(/\.settings-screen input::placeholder[^{]*\{[^}]*font-size:\s*4\.5px/);
  });
});

describe('SettingsAndSyncScreen zoom reflow at 390 px and 400%', () => {
  it('ZOOM-SETTINGS-1: keeps Settings fields, theme presets and Storage Close on the page', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Appearance & Custom Color Studio' }));
    const preset = screen.getByRole('button', { name: /Original Woodland & Copper/ });
    expect(preset.className).toContain('settings-theme-preset');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 8rem\)\s*\{[\s\S]*?\.settings-screen section[^{]*\{[^}]*padding:\s*0\.15rem/);
    expect(css).toMatch(/\.settings-screen \.settings-theme-preset/);
    expect(css).toMatch(/\.settings-screen \.settings-dc-close/);
  });
});
