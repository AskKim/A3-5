// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The iPhone install guide — opening it, closing it twice over, and the card
 * variant of the install button.
 * PART 2 — FOR AI / DEVELOPERS: Interaction suite for `PWAInstallButton`'s iOS dialog and card variant.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstallPromptPortProvider, type InstallPromptPort } from '../../app/ports/installPrompt';
import { PWAInstallButton } from '../PWAInstallButton';

const basePort = (over: Partial<InstallPromptPort> = {}): InstallPromptPort => ({
  canPromptInstall: false,
  isInstalled: false,
  isIos: false,
  isOnline: true,
  promptInstall: vi.fn(async () => {}),
  ...over,
});

const renderWithPort = (ui: ReactElement, port: InstallPromptPort) =>
  render(<InstallPromptPortProvider value={port}>{ui}</InstallPromptPortProvider>);

afterEach(cleanup);

describe('PWAInstallButton — the iOS guide', () => {
  it('opens the instructions and closes them from the Done button', () => {
    renderWithPort(<PWAInstallButton />, basePort({ isIos: true }));

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /install on ios/i }));

    expect(screen.getByRole('dialog', { name: /install on iphone or ipad/i })).toBeTruthy();
    expect(screen.getByText(/add to home screen/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^done$/i }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the instructions from the X in the corner', () => {
    renderWithPort(<PWAInstallButton />, basePort({ isIos: true }));

    fireEvent.click(screen.getByRole('button', { name: /install on ios/i }));
    fireEvent.click(screen.getByRole('button', { name: /close install instructions/i }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the instructions on Escape, the dialog hook’s own close path', () => {
    renderWithPort(<PWAInstallButton />, basePort({ isIos: true }));

    fireEvent.click(screen.getByRole('button', { name: /install on ios/i }));
    expect(screen.getByRole('dialog', { name: /install on iphone or ipad/i })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing on a browser that offers no way to install', () => {
    const { container } = renderWithPort(<PWAInstallButton />, basePort());

    expect(container.innerHTML).toBe('');
  });

  it('renders the same install offer as a card', () => {
    const port = basePort({ canPromptInstall: true });
    renderWithPort(<PWAInstallButton variant="card" />, port);

    fireEvent.click(screen.getByRole('button', { name: /install app/i }));

    expect(port.promptInstall).toHaveBeenCalledTimes(1);
  });
});
