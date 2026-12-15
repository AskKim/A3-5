// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the three install offers disappear inside the Windows desktop shell,
 * and still show in a normal browser.
 * PART 2 — FOR AI / DEVELOPERS: Render tests for `PwaInstallBanner`, `PWAInstallButton` and the
 * settings install section with `__TAURI_INTERNALS__` mounted and unmounted.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstallPromptPortProvider, type InstallPromptPort } from '../../app/ports/installPrompt';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { PWAInstallButton } from '../PWAInstallButton';
import { PwaInstallBanner } from '../PwaInstallBanner';
import { BackupInstallShortcutsSection } from '../settings-sync/BackupInstallShortcutsSection';
import { createDefaultSubunitOpenMap } from '../settings-sync/settingsSyncTypes';

const port: InstallPromptPort = {
  canPromptInstall: true,
  isInstalled: false,
  isIos: false,
  isOnline: true,
  promptInstall: vi.fn(async () => {}),
};

function settingsProps() {
  const subunitOpen = createDefaultSubunitOpenMap();
  subunitOpen.backup_install_shortcuts = true;
  return {
    baseId: 'desktop-install-test',
    canPromptInstall: true,
    cloudFoldersEnabled: false,
    onOpenHealthReference: vi.fn(),
    onOpenImportExportHub: vi.fn(),
    openAndroidReleases: vi.fn(),
    peerSyncModuleEnabled: false,
    promptInstall: vi.fn(async () => 'unavailable' as const),
    smartInstallEnv: { kind: 'chromium' as const, isAndroid: false },
    snapshot: makeEmptySnapshot(),
    subunitOpen,
    toggleSubunit: vi.fn(),
    totalVaultCount: 0,
  };
}

function setTauriShell(on: boolean): void {
  const target = window as unknown as { __TAURI_INTERNALS__?: { invoke: () => Promise<unknown> } };
  if (on) {
    target.__TAURI_INTERNALS__ = { invoke: vi.fn(async () => undefined) };
  } else {
    delete target.__TAURI_INTERNALS__;
  }
}

afterEach(() => {
  setTauriShell(false);
  cleanup();
});

describe('install prompts inside the desktop-tauri shell', () => {
  it('hides the banner even when the shell prop says it is due', () => {
    setTauriShell(true);
    const { container } = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('hides the header install button', () => {
    setTauriShell(true);
    const { container } = render(
      <InstallPromptPortProvider value={port}>
        <PWAInstallButton />
      </InstallPromptPortProvider>
    );
    expect(container.innerHTML).toBe('');
  });

  it('hides the settings install card and keeps the backup section', () => {
    setTauriShell(true);
    render(<BackupInstallShortcutsSection {...settingsProps()} />);
    expect(screen.getByRole('heading', { name: 'Backup & Shortcuts' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Backup' })).toBeTruthy();
    expect(screen.queryByText(/Backup, Sync, Install & Shortcuts/)).toBeNull();
    expect(screen.getByRole('button', { name: /Open Backup & Export Hub/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Install app' })).toBeNull();
    expect(screen.queryByText(/Install available/i)).toBeNull();
  });

  it('leaves all three offers visible in an ordinary browser', () => {
    const banner = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={vi.fn()} />
    );
    expect(banner.container.textContent).toContain(
      'Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.'
    );
    cleanup();

    render(
      <InstallPromptPortProvider value={port}>
        <PWAInstallButton />
      </InstallPromptPortProvider>
    );
    expect(screen.getByRole('button', { name: /Install App/i })).toBeTruthy();
    cleanup();

    render(<BackupInstallShortcutsSection {...settingsProps()} />);
    expect(screen.getByRole('heading', { name: 'Backup, Install & Shortcuts' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Install app' })).toBeTruthy();
  });

  it('shows the settled iPhone settings install step without banned wording', () => {
    render(
      <BackupInstallShortcutsSection
        {...settingsProps()}
        canPromptInstall={false}
        smartInstallEnv={{ kind: 'safari', isAndroid: false, isIos: true }}
      />
    );
    expect(
      screen.getByText(
        'Open it from the Home Screen icon. It works offline and helps Safari keep your herd.'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/prevent iOS/)).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(
      /\b(?:protect\w*|safe\w*|immune|guarantee\w*|prevent\w*|lock\w*|elevated|always)\b|zero cell signal/i
    );
  });
});
