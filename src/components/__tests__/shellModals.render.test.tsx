// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The two shell overlay groups: `AppShellModals` (calendar sync, wiped-storage recovery, health
 * library, documentation, species picker and shortcuts help) and `AppHeaderOverflowMenu` (the
 * narrow-phone header menu). The app-level lazy dialogs are stubbed so the assertions are about the
 * shell's own decision — which overlay the flags open, and what its dismiss control does — and not
 * about the contents of a dialog that has its own suite.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AppHeaderOverflowMenu,
  AppShellModals,
  type AppShellModalDeps,
  type AppHeaderOverflowDeps,
} from '../ShellModals';
import { makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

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
});

function makeShellDeps(overrides: Partial<AppShellModalDeps> = {}): AppShellModalDeps {
  const snapshot = makeEmptySnapshot({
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
      archivedHerdBundles: [],
      rollingBackups: [],
      restoreLatestOpfsOnWipedRecovery: vi.fn(),
      restoreRollingBackupByKey: vi.fn(),
      restoreArchivedHerdBundle: vi.fn(),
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

function makeHeaderDeps(overrides: Partial<AppHeaderOverflowDeps> = {}): AppHeaderOverflowDeps {
  return {
    setShowHelpDocs: vi.fn(),
    setShowShortcutsHelp: vi.fn(),
    openImportExportHub: vi.fn(),
    route: 'herd',
    setRoute: vi.fn(),
    showHeaderMenu: true,
    setShowHeaderMenu: vi.fn(),
    ...overrides,
  };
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
          opfsArchivesCount: 0,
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

  it('lists the shortcuts and opens the documentation from them', async () => {
    const deps = makeShellDeps({ showShortcutsHelp: true });

    render(<AppShellModals deps={deps} />);

    // The dialog and its table are a lazy chunk, so the first paint is the loading status.
    expect(
      await screen.findByRole('heading', { name: 'Keyboard Shortcuts & Navigation' })
    ).toBeTruthy();
    expect(screen.getByText('Herd Registry')).toBeTruthy();
    expect(screen.getByText('R')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Open Full Documentation/ }));
    expect(deps.setShowShortcutsHelp).toHaveBeenCalledWith(false);
    expect(deps.setShowHelpDocs).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Close keyboard shortcuts help' }));
    expect(deps.setShowShortcutsHelp).toHaveBeenCalledTimes(2);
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

describe('AppHeaderOverflowMenu', () => {
  it('opens the documentation and the shortcuts from the menu', () => {
    const deps = makeHeaderDeps();

    render(<AppHeaderOverflowMenu deps={deps} />);

    fireEvent.click(screen.getByRole('button', { name: /Documentation & Species Guides/ }));
    expect(deps.setShowHeaderMenu).toHaveBeenCalledWith(false);
    expect(deps.setShowHelpDocs).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    expect(deps.setShowShortcutsHelp).toHaveBeenCalledWith(true);
  });

  it('opens the import/export hub, or returns to the species screen when already there', () => {
    const openDeps = makeHeaderDeps();
    const { unmount } = render(<AppHeaderOverflowMenu deps={openDeps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Import / Export Hub' }));
    expect(openDeps.openImportExportHub).toHaveBeenCalledWith('all');
    expect(openDeps.setRoute).not.toHaveBeenCalled();
    unmount();

    const backDeps = makeHeaderDeps({ route: 'importExport' });
    render(<AppHeaderOverflowMenu deps={backDeps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to species' }));
    expect(backDeps.setRoute).toHaveBeenCalledWith('dashboard');
    expect(backDeps.openImportExportHub).not.toHaveBeenCalled();
  });

  it('closes from the backdrop', () => {
    const deps = makeHeaderDeps();

    const { container } = render(<AppHeaderOverflowMenu deps={deps} />);
    const backdrop = container.querySelector('[aria-hidden="true"]');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as Element);

    expect(deps.setShowHeaderMenu).toHaveBeenCalledWith(false);
  });
});
