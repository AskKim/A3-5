// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The About window keeps its help, developer and backup doors. The Prompts Directory is Admin's,
 * so it is not reachable from here any more — Settings -> Admin is the only way in. The
 * Documentation & Guides door follows the `documentation` module, which ships hidden.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AboutModal } from '../AboutModal';
import { getDefaultPedigreeBridge } from '../../app/pedigreeAppWiring';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  vi.restoreAllMocks();
  // A sandbox override is browser-local state: clear it so one test cannot switch a module on for the next.
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('AboutModal', () => {
  it('offers the non-admin system pages and no Prompts Directory door', () => {
    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /Development/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Prompts Directory/i })).toBeNull();
  });

  it('hides the Development door while development is switched off', () => {
    setSandboxModuleOverride('development', 'hidden');
    resetSandboxModuleOverridesCache();

    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /Development/i })).toBeNull();
  });

  it('hides the Documentation & Guides door while the guides are switched off', () => {
    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /Documentation & Guides/i })).toBeNull();
  });

  it('offers the Documentation & Guides door once the guides are switched on', () => {
    setSandboxModuleOverride('documentation', 'active');
    resetSandboxModuleOverridesCache();

    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /Documentation & Guides/i })).toBeTruthy();
  });

  it('renders every section heading and the AGPL licence line while open', () => {
    render(
      <AboutModal
        isOpen
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        onOpenDevelopment={vi.fn()}
        onOpenImportExportHub={vi.fn()}
      />
    );

    expect(screen.getByRole('dialog', { name: 'The Free Pedigree Project' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'The Free Pedigree Project' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'How this app works' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Help, tools and backups' })).toBeTruthy();
    for (const pillar of [
      'Your records stay on this device',
      'No account or tracking',
      'Backups you can keep',
    ]) {
      expect(screen.getByText(pillar)).toBeTruthy();
    }
    expect(screen.getByText(`v${CURRENT_APP_VERSION}`)).toBeTruthy();
    const licence = screen.getByText(/Free and Open Source under the/);
    expect(licence.textContent).toContain(
      'License: Free and Open Source under the GNU Affero General Public License v3.0 (AGPL-3.0-or-later). You have the right to inspect, modify, run, and host the software independently.'
    );
  });

  it('uses keeper words and never names developer tools', () => {
    render(<AboutModal isOpen onClose={vi.fn()} />);
    const text = screen.getByRole('dialog', { name: 'The Free Pedigree Project' }).textContent ?? '';

    for (const jargon of [
      /\bPWA\b/i,
      /\bWASM\b/i,
      /\bES2018\b/i,
      /\bReact\b/i,
      /\bVite\b/i,
      /\bTypeScript\b/i,
      /\bSQLite\b/i,
      /\btelemetry\b/i,
      /\block-in\b/i,
    ]) {
      expect(text).not.toMatch(jargon);
    }
    expect(text).not.toContain('Architecture & Platform Invariants');
    expect(text).not.toContain('Storage Subsystem');
    expect(text).not.toContain('Direct System Pages & Tooling');
  });

  it('explains where records stay and how a backup leaves the browser', () => {
    render(<AboutModal isOpen onClose={vi.fn()} />);
    const text = screen.getByRole('dialog', { name: 'The Free Pedigree Project' }).textContent ?? '';

    expect(text).toContain('in this browser on this device');
    expect(text).toContain('do not go to a company');
    expect(text).toContain('backup file is a full copy of your records and photos');
    expect(text).toContain('Import/Export');
    expect(text).toContain('Complete Backup (.ZIP)');
    expect(text).toContain('Timestamped Full Backup (.JSON)');
    expect(text).toContain("device's Downloads or Files area");
    expect(text).toContain('move it somewhere safe');
    expect(text).toContain('free, open-source');
  });

  it('renders nothing while closed', () => {
    const { container } = render(<AboutModal isOpen={false} onClose={vi.fn()} />);

    expect(container.innerHTML).toBe('');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on a backdrop click but not on a click inside the dialog', () => {
    const onClose = vi.fn();
    const { container } = render(<AboutModal isOpen onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: 'The Free Pedigree Project' });

    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = container.firstElementChild;
    if (!backdrop) throw new Error('About dialog has no backdrop');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes and runs the matching action from each quick link', () => {
    setSandboxModuleOverride('documentation', 'active');
    resetSandboxModuleOverridesCache();
    const onClose = vi.fn();
    const onOpenHelpDocs = vi.fn();
    const onOpenDevelopment = vi.fn();
    const onOpenImportExportHub = vi.fn();

    render(
      <AboutModal
        isOpen
        onClose={onClose}
        onOpenHelpDocs={onOpenHelpDocs}
        onOpenDevelopment={onOpenDevelopment}
        onOpenImportExportHub={onOpenImportExportHub}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Documentation & Guides/i }));
    expect(onOpenHelpDocs).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /^Development/i }));
    expect(onOpenDevelopment).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Import\/Export/i }));
    expect(onOpenImportExportHub).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('opens GitHub releases through the bridge, or the browser when the bridge declines', () => {
    const openExternalUrl = vi.spyOn(getDefaultPedigreeBridge(), 'openExternalUrl');
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null);
    const onClose = vi.fn();

    render(<AboutModal isOpen onClose={onClose} />);
    const releases = screen.getByRole('button', { name: /Project releases and app updates/i });

    openExternalUrl.mockReturnValueOnce(false);
    fireEvent.click(releases);
    expect(openWindow).toHaveBeenCalledWith(
      'https://github.com/AskKim/Pedigree/releases',
      '_blank',
      'noopener,noreferrer'
    );
    expect(onClose).not.toHaveBeenCalled();

    openWindow.mockClear();
    openExternalUrl.mockReturnValueOnce(true);
    fireEvent.click(releases);
    expect(openWindow).not.toHaveBeenCalled();
  });

  it('opens the releases link while Pause App Updates is on and the browser is online', () => {
    setManualOfflineMode(true);
    const openExternalUrl = vi
      .spyOn(getDefaultPedigreeBridge(), 'openExternalUrl')
      .mockReturnValueOnce(true);
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<AboutModal isOpen onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Project releases and app updates/i }));

    expect(openExternalUrl).toHaveBeenCalledWith('https://github.com/AskKim/Pedigree/releases');
    expect(openWindow).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the releases link closed with the old sentence while the browser is offline', () => {
    setManualOfflineMode(true);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const openExternalUrl = vi.spyOn(getDefaultPedigreeBridge(), 'openExternalUrl');
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null);
    try {
      render(<AboutModal isOpen onClose={vi.fn()} />);
      fireEvent.click(screen.getByRole('button', { name: /Project releases and app updates/i }));

      expect(openExternalUrl).not.toHaveBeenCalled();
      expect(openWindow).not.toHaveBeenCalled();
      expect(screen.getByRole('alert').textContent).toBe(
        'Turn off Pause App Updates to open links.'
      );
    } finally {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    }
  });
});
