// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The install offer: one line on a phone, the full sentence at `sm` and up, one dismissal that
 * survives a reload.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PwaInstallBanner,
  isInstallOfferDismissed,
  rememberInstallOfferDismissed,
} from '../PwaInstallBanner';
import { shouldShowInstallReminder } from '../../storage/storageProtection';

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(cleanup);

describe('PwaInstallBanner — one line on a phone', () => {
  it('renders nothing when the shell says the offer is not due', () => {
    const { container } = render(
      <PwaInstallBanner visible={false} isIos={false} canPromptInstall onInstall={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('mounts a compact row for phones and the full sentence from sm up', () => {
    const { container } = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={vi.fn()} />
    );
    const compact = container.querySelector('.sm\\:hidden');
    const wide = container.querySelector('.hidden.sm\\:flex');
    expect(compact).toBeTruthy();
    expect(wide).toBeTruthy();
    expect(compact?.textContent).toContain('Install app for offline use');
    expect(compact?.textContent).not.toContain('Install Offline Workspace PWA:');
    expect(wide?.textContent).toContain('Install Offline Workspace PWA:');
    // One install control and one dismiss control at each width.
    expect(container.querySelectorAll('button')).toHaveLength(4);
  });

  it('installs from the compact row without dismissing', () => {
    const onInstall = vi.fn();
    const { container } = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={onInstall} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Install app for offline use' }));
    expect(onInstall).toHaveBeenCalledTimes(1);
    expect(isInstallOfferDismissed()).toBe(false);
    expect(container.querySelectorAll('.sm\\:hidden').length).toBe(1);
  });

  it('dismisses from the compact row and remembers it across a reload', () => {
    render(<PwaInstallBanner visible isIos={false} canPromptInstall onInstall={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss install offer' })[0]);
    expect(isInstallOfferDismissed()).toBe(true);

    // A fresh component on the next launch renders nothing at either width.
    const { container } = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('keeps the iOS Share hint on the wide sentence and names it on the phone', () => {
    const { container } = render(
      <PwaInstallBanner visible isIos canPromptInstall={false} onInstall={vi.fn()} />
    );
    expect(screen.getByText('Share → Add to Home Screen')).toBeTruthy();
    expect(container.textContent).toContain('Add to Home Screen');
    // No install button exists on iOS, where the browser offers no prompt.
    expect(screen.queryByRole('button', { name: /install app/i })).toBeNull();
  });

  it('shows the Android menu fallback without a prompt and keeps desktop hidden', () => {
    const androidVisible = shouldShowInstallReminder(false, false, false, false, true);
    const desktopVisible = shouldShowInstallReminder(false, false, false, false, false);
    expect(androidVisible).toBe(true);
    expect(desktopVisible).toBe(false);
    expect(shouldShowInstallReminder(true, false, false, false, true)).toBe(false);
    expect(shouldShowInstallReminder(false, true, false, false, true)).toBe(false);

    const android = render(
      <PwaInstallBanner
        visible={androidVisible}
        isIos={false}
        canPromptInstall={false}
        onInstall={vi.fn()}
      />
    );
    expect(screen.getByText('Menu → Install app')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /install app/i })).toBeNull();
    cleanup();

    const desktop = render(
      <PwaInstallBanner
        visible={desktopVisible}
        isIos={false}
        canPromptInstall={false}
        onInstall={vi.fn()}
      />
    );
    expect(desktop.container.innerHTML).toBe('');
  });

  it('keeps the Android fallback wording no longer than the old menu line', () => {
    const { container } = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall={false} onInstall={vi.fn()} />
    );
    const fallback = screen.getByText('Menu → Install app');
    const compact = container.querySelector('.sm\\:hidden');
    expect(fallback.textContent).toBe('Menu → Install app');
    expect(fallback.textContent).toHaveLength(18);
    expect(fallback.textContent!.length).toBeLessThanOrEqual(
      'Install from your browser menu'.length
    );
    expect(compact?.textContent).toContain('Menu → Install app');
    expect(fallback.className).toContain('truncate');
  });

  it('survives a storage failure without throwing', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => rememberInstallOfferDismissed()).not.toThrow();
    setItem.mockRestore();
    expect(isInstallOfferDismissed()).toBe(false);
  });
});
