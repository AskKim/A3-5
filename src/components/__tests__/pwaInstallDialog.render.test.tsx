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

const IPHONE_LINE =
  'Tap Share, then Add to Home Screen. Opening from the icon helps Safari keep your herd; Safari clears site data for a tab it has not seen for about 7 days. It also works offline. Safari can still clear its storage, so keep an exported backup.';
const ANDROID_PROMPT_LINE =
  'Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.';
const BANNED_WORDS =
  /\b(?:protect\w*|safe\w*|immune|guarantee\w*|prevent\w*|lock\w*|elevated|always)\b|zero cell signal/i;

afterEach(cleanup);

describe('PWAInstallButton — the iOS guide', () => {
  it('opens the instructions and closes them from the Done button', () => {
    renderWithPort(<PWAInstallButton />, basePort({ isIos: true }));

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /install app on iphone \/ ipad/i }));

    const dialog = screen.getByRole('dialog', { name: /install app on iphone \/ ipad/i });
    expect(dialog.textContent).toContain(IPHONE_LINE);
    expect(dialog.textContent).toContain(
      'Open it from the Home Screen icon. It works offline and helps Safari keep your herd.'
    );
    expect(dialog.innerHTML).not.toMatch(BANNED_WORDS);

    fireEvent.click(screen.getByRole('button', { name: /^done$/i }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the instructions from the X in the corner', () => {
    renderWithPort(<PWAInstallButton />, basePort({ isIos: true }));

    fireEvent.click(screen.getByRole('button', { name: /install app on iphone \/ ipad/i }));
    fireEvent.click(screen.getByRole('button', { name: /close install instructions/i }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the instructions on Escape, the dialog hook’s own close path', () => {
    renderWithPort(<PWAInstallButton />, basePort({ isIos: true }));

    fireEvent.click(screen.getByRole('button', { name: /install app on iphone \/ ipad/i }));
    expect(
      screen.getByRole('dialog', { name: /install app on iphone \/ ipad/i })
    ).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing on a browser that offers no way to install', () => {
    const { container } = renderWithPort(<PWAInstallButton />, basePort());

    expect(container.innerHTML).toBe('');
  });

  it('renders the same install offer as a card', () => {
    const port = basePort({ canPromptInstall: true });
    const { container } = renderWithPort(<PWAInstallButton variant="card" />, port);

    fireEvent.click(screen.getByRole('button', { name: 'Install app' }));

    expect(port.promptInstall).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toContain(ANDROID_PROMPT_LINE);
    expect(container.innerHTML).not.toMatch(BANNED_WORDS);
  });
});
