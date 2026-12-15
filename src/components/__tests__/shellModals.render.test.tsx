// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The shell overlay group: `AppShellModals` (calendar sync, wiped-storage recovery, health library,
 * documentation, species picker and shortcuts help). The app-level lazy dialogs are stubbed so the
 * assertions are about the shell's own decision — which overlay the flags open, and what its dismiss
 * control does — and not about the contents of a dialog that has its own suite.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AppShellModals,
  type AppShellModalDeps,
} from '../ShellModals';
import { makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

vi.mock('../CalendarIntegrationModals', () => ({
  CalendarSyncConfirmModal: ({
    workspaceName,
    onCancel,
  }: {
    workspaceName: string;
    onCancel: () => void;
  }) => (
    <div role="dialog" aria-label="Calendar Sync">
      <h2>Send these chores to Google Calendar?</h2>
      <p>Workspace: {workspaceName}</p>
      <button type="button" onClick={onCancel}>
        Keep them offline
      </button>
    </div>
  ),
}));

vi.mock('../HelpDocumentationModal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../HelpDocumentationModal')>();
  return {
    ...actual,
    HelpDocumentationModal: ({
    activeSpeciesName,
    onClose,
  }: {
    activeSpeciesName: string;
    onClose: () => void;
  }) => (
    <div role="dialog" aria-label="Documentation">
      <h2>Documentation &amp; Species Guides</h2>
      <p>Guides for {activeSpeciesName}</p>
      <button type="button" onClick={onClose}>
        Close documentation
      </button>
    </div>
    ),
  };
});

vi.mock('../WipedStorageRecoveryModal', () => ({
  WipedStorageRecoveryModal: ({ onStartOverEmpty }: { onStartOverEmpty: () => void }) => (
    <div role="dialog" aria-label="Storage Recovery">
      <h2>Recover your workspace</h2>
      <button type="button" onClick={onStartOverEmpty}>
        Start over empty
      </button>
    </div>
  ),
}));

vi.mock('../HealthReferencePanel', () => ({
  HealthReferenceModal: ({
    speciesName,
    onClose,
  }: {
    speciesName: string;
    onClose: () => void;
  }) => (
    <div role="dialog" aria-label="Health Reference Library">
      <h2>Health Reference Library</h2>
      <p>Reference for {speciesName}</p>
      <button type="button" onClick={onClose}>
        Close reference
      </button>
    </div>
  ),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  // A sandbox override is browser-local state: clear it so one test cannot switch a module on for the next.
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

function makeShellDeps(overrides: Partial<AppShellModalDeps> = {}): AppShellModalDeps {
  const snapshot = makeEmptySnapshot({
    settings: makeSettings({ setupCompletedAt: '2026-01-15T12:00:00.000Z' }),
    speciesProfiles: [makeSpeciesProfile('Rabbits'), makeSpeciesProfile('Sheep')],
  });
  const deps: AppShellModalDeps = {
    activeSpeciesName: 'Rabbits',
    calendarModuleEnabled: false,
    healthReferenceSection: null,
    setHealthReferenceSection: vi.fn(),
    herdPickerModalRef: { current: null },
    isOnline: true,
    openHealthReference: undefined,
    setRoute: vi.fn(),
    shortcutsModalRef: { current: null },
    showHelpDocs: false,
    setShowHelpDocs: vi.fn(),
    showHerdSpeciesPicker: false,
    setShowHerdSpeciesPicker: vi.fn(),
    showShortcutsHelp: false,
    setShowShortcutsHelp: vi.fn(),
    snapshot,
    store: {
      pendingCalendarSync: null,
      cancelPendingCalendarSync: vi.fn(),
      googleAuthConnected: false,
      googleUserEmail: '',
      googleSyncBusy: false,
      connectGoogleCalendar: vi.fn(),
      confirmGoogleCalendarSync: vi.fn(),
      fallbackPendingCalendarSyncToIcs: vi.fn(),
      wipedRecoveryContext: null,
      coldStoreBundles: [],
      rollingBackups: [],
      restoreLatestOpfsOnWipedRecovery: vi.fn(),
      restoreRollingBackupByKey: vi.fn(),
      restoreColdStoreBundle: vi.fn(),
      importJsonBackup: vi.fn(),
      importBackupArchiveBytes: vi.fn(),
      importSqliteBytes: vi.fn(),
      startFreshAfterWipedRecovery: vi.fn(),
      startOverEmptyAfterWipedRecovery: vi.fn(),
      selectSpeciesWorkspace: vi.fn(),
    },
  };
  return { ...deps, ...overrides };
}

describe('AppShellModals', () => {
  it('opens no overlay when every flag is off', () => {
    render(<AppShellModals deps={makeShellDeps()} />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows only the documentation dialog and names the active species', async () => {
    const deps = makeShellDeps({ showHelpDocs: true });

    render(<AppShellModals deps={deps} />);

    expect(await screen.findByRole('heading', { name: 'Documentation & Species Guides' })).toBeTruthy();
    expect(screen.getByText('Guides for Rabbits')).toBeTruthy();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close documentation' }));
    expect(deps.setShowHelpDocs).toHaveBeenCalledTimes(1);
    expect(deps.setShowHelpDocs).toHaveBeenCalledWith(false);
  });

  it('shows the storage recovery gate when the storage state is wiped', async () => {
    const deps = makeShellDeps({
      store: {
        ...makeShellDeps().store,
        wipedRecoveryContext: {
          detected: true,
          reason: 'sentinel',
          sentinel: null,
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
        },
      },
    });

    render(<AppShellModals deps={deps} />);

    expect(await screen.findByRole('heading', { name: 'Recover your workspace' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start over empty' }));
    expect(deps.store.startOverEmptyAfterWipedRecovery).toHaveBeenCalledTimes(1);
  });

  it('asks about the queued calendar sync and keeps the chores offline on cancel', async () => {
    const deps = makeShellDeps({
      calendarModuleEnabled: true,
      store: {
        ...makeShellDeps().store,
        pendingCalendarSync: { tasks: [], filenameHint: 'herd-chores' },
      },
    });

    render(<AppShellModals deps={deps} />);

    expect(await screen.findByText(/^Workspace:/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep them offline' }));
    expect(deps.store.cancelPendingCalendarSync).toHaveBeenCalledTimes(1);
  });

  it('keeps the species picker off the Getting Started screen (C15)', () => {
    const deps = makeShellDeps({
      showHerdSpeciesPicker: true,
      snapshot: makeEmptySnapshot({
        speciesProfiles: [
          makeSpeciesProfile('Rabbit'),
          makeSpeciesProfile('Goat'),
          makeSpeciesProfile('Sheep'),
        ],
      }),
    });

    render(<AppShellModals deps={deps} />);

    expect(screen.queryByRole('heading', { name: 'Select Livestock Herd' })).toBeNull();
    expect(deps.setShowHerdSpeciesPicker).toHaveBeenCalledWith(false);
  });

  it('opens the species picker and opens the chosen herd', () => {
    const deps = makeShellDeps({ showHerdSpeciesPicker: true });

    render(<AppShellModals deps={deps} />);

    expect(screen.getByRole('heading', { name: 'Select Livestock Herd' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Rabbits/ }));

    expect(deps.store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbits', 'herd');
    expect(deps.setShowHerdSpeciesPicker).toHaveBeenCalledWith(false);
  });

  it('closes the species picker from its dismiss button and its backdrop', () => {
    const deps = makeShellDeps({ showHerdSpeciesPicker: true });

    render(<AppShellModals deps={deps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close species picker' }));
    expect(deps.setShowHerdSpeciesPicker).toHaveBeenCalledWith(false);

    const backdrop = screen.getByRole('dialog', { name: 'Select Livestock Herd' });
    fireEvent.click(backdrop);
    expect(deps.setShowHerdSpeciesPicker).toHaveBeenCalledTimes(2);
  });

  it('lists the shortcuts and offers no documentation door while the guides are hidden', async () => {
    const deps = makeShellDeps({ showShortcutsHelp: true });

    render(<AppShellModals deps={deps} />);

    // The dialog and its table are a lazy chunk, so the first paint is the loading status.
    expect(
      await screen.findByRole('heading', { name: 'Keyboard Shortcuts & Navigation' })
    ).toBeTruthy();
    expect(screen.getByText('Herd Registry')).toBeTruthy();
    expect(screen.getByText('R')).toBeTruthy();

    // `documentation` ships hidden, so its own dialog carries no way into it.
    expect(screen.queryByRole('button', { name: /Open Full Documentation/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Close keyboard shortcuts help' }));
    expect(deps.setShowShortcutsHelp).toHaveBeenCalledWith(false);
  });

  it('opens the documentation from the shortcuts dialog once the guides are switched on', async () => {
    setSandboxModuleOverride('documentation', 'active');
    resetSandboxModuleOverridesCache();
    const deps = makeShellDeps({ showShortcutsHelp: true });

    render(<AppShellModals deps={deps} />);

    fireEvent.click(await screen.findByRole('button', { name: /Open Full Documentation/ }));
    expect(deps.setShowShortcutsHelp).toHaveBeenCalledWith(false);
    expect(deps.setShowHelpDocs).toHaveBeenCalledWith(true);
  });

  it('opens the health reference for the active species and closes it', async () => {
    const deps = makeShellDeps({
      healthReferenceSection: 'all',
      openHealthReference: vi.fn(),
    });

    render(<AppShellModals deps={deps} />);

    expect(await screen.findByText('Reference for Rabbits')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close reference' }));
    expect(deps.setHealthReferenceSection).toHaveBeenCalledWith(null);
  });
});
