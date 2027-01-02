// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SettingsAndSyncScreen backup, install, launcher and logo flows.
 */

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { resetCloudQuotaCircuitBreaker } from '../../domain/cloudAppFolderSync';
import type { CloudSyncClientState } from '../../app/ports/cloudAppFolderSync';
import { resetSandboxModuleOverridesCache, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import {
  FORCED_OFF,
  openSection,
  optimizerState,
  pendingBackup,
  pwaState,
  renderScreen,
  setupSettingsAndSyncTestHooks,
  snapshotWith,
  waitForPortSettled,
} from './settingsAndSyncScreenFlows.render.helper';

// Every icon in this screen is decorative (aria-hidden SVG paths) and the flows assert text, roles
// and classes, never the icon artwork. Present in each split file so the runner keeps the suite in
// the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupSettingsAndSyncTestHooks();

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

    expect(screen.queryByRole('button', { name: 'Developer' })).toBeNull();
    expect(document.body.textContent).not.toMatch(/For someone helping you/i);
    expect(screen.getByRole('button', { name: 'Rescue Toolbox' }).getAttribute('title')).toBe(
      'Open Rescue Toolbox'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Import/Export' }));
    fireEvent.click(screen.getByRole('button', { name: 'Health Library' }));
    fireEvent.click(screen.getByRole('button', { name: 'Help Guides' }));
    fireEvent.click(screen.getByRole('button', { name: 'Rescue Toolbox' }));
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

  it('hides the Rescue Toolbox launcher when development is hidden', () => {
    setSandboxModuleOverride('development', 'hidden');
    const onOpenDevelopment = vi.fn();
    renderScreen({ onOpenDevelopment });

    expect(screen.queryByRole('button', { name: 'Rescue Toolbox' })).toBeNull();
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
    openSection('App Info');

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
    openSection('App Info');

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
    openSection('App Info');

    expect(screen.queryByText('Install app to Home Screen')).toBeNull();
  });

  it('lists only shortcuts whose screens are enabled, with an honest count', () => {
    renderScreen({ onOpenImportExportHub: vi.fn(), onOpenHealthReference: vi.fn() });
    openSection('App Info');

    const section = screen
      .getByRole('heading', { name: 'App Info' })
      .closest('section') as HTMLElement;
    expect(within(section).getByRole('heading', { name: 'Backup, Sync & Health Library' })).toBeTruthy();
    expect(section.textContent).toContain('8 shortcuts');
    expect(within(section).queryByText("Judge's Notebook")).toBeNull();
    expect(within(section).queryByText('Reports')).toBeNull();
    cleanup();

    setSandboxModuleOverride('judge', 'active');
    resetSandboxModuleOverridesCache();
    renderScreen({ onOpenImportExportHub: vi.fn(), onOpenHealthReference: vi.fn() });
    openSection('App Info');

    const activeSection = screen
      .getByRole('heading', { name: 'App Info' })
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
    openSection('App Info');

    const heading = screen.getByRole('heading', { name: 'App Info' });
    const section = heading.closest('section') as HTMLElement;
    expect(within(section).getByRole('heading', { name: 'App Info' })).toBeTruthy();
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
    openSection('Contacts & Sharing');

    const file = new File([new Uint8Array([1, 2, 3])], 'herd-logo.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Upload farm logo'), {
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

  it('reports an optimizer failure beside the upload control', async () => {
    optimizerState.optimizeImageFile.mockRejectedValue(new Error('That image is 40 MB.'));
    const { onUpdateSettings } = renderScreen();
    openSection('Contacts & Sharing');
    const optimizerCalls = optimizerState.optimizeImageFile.mock.calls.length;

    fireEvent.change(screen.getByLabelText('Upload farm logo'), {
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
    openSection('Contacts & Sharing');

    const optimizerCalls = optimizerState.optimizeImageFile.mock.calls.length;
    fireEvent.change(screen.getByLabelText('Upload farm logo'), {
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
    openSection('Contacts & Sharing');

    expect(screen.getByAltText(/logo$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove farm logo' }));

    expect(onUpdateSettings).toHaveBeenCalledWith(
      { breederLogoDataUrl: undefined },
      { silent: true }
    );
    expect(screen.getByText('Logo removed.')).toBeTruthy();
  });
});
