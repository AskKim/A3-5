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
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

afterEach(() => {
  cleanup();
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
    expect(
      screen.getByRole('heading', { level: 3, name: 'Architecture & Platform Invariants' })
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Direct System Pages & Tooling' })
    ).toBeTruthy();
    for (const pillar of ['100% On-Device', 'Zero Telemetry', 'Open & Portable']) {
      expect(screen.getByText(pillar)).toBeTruthy();
    }
    const licence = screen.getByText(/Free and Open Source under the/);
    expect(licence.textContent).toContain(
      'License: Free and Open Source under the GNU Affero General Public License v3.0 (AGPL-3.0-or-later). You have the right to inspect, modify, run, and host the software independently.'
    );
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
    fireEvent.click(screen.getByRole('button', { name: /Import & Export Hub/i }));
    expect(onOpenImportExportHub).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('opens GitHub releases through the bridge, or the browser when the bridge declines', () => {
    const openExternalUrl = vi.spyOn(getDefaultPedigreeBridge(), 'openExternalUrl');
    const openWindow = vi.spyOn(window, 'open').mockImplementation(() => null);
    const onClose = vi.fn();

    render(<AboutModal isOpen onClose={onClose} />);
    const releases = screen.getByRole('button', { name: /GitHub Releases & APK Changelogs/i });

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
});
