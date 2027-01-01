// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The install offer: one line on a phone, the full sentence at `sm` and up, one dismissal that
 * survives a reload, and the tap line that carries the reason without growing the bar.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PwaInstallBanner,
  isInstallOfferDismissed,
  rememberInstallOfferDismissed,
} from '../PwaInstallBanner';
import { shouldShowInstallReminder } from '../../storage/storageProtection';

const ANDROID_PROMPT_LINE =
  'Installing the app adds it to your Home screen and helps this browser keep your herd. It also works offline. The browser can still clear its storage, so keep an exported backup.';
const IPHONE_LINE =
  'Tap Share, then Add to Home Screen. Opening from the icon helps Safari keep your herd; Safari clears site data for a tab it has not seen for about 7 days. It also works offline. Safari can still clear its storage, so keep an exported backup.';
const ANDROID_MENU_LINE =
  'Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.';
const BANNED_WORDS =
  /\b(?:protect\w*|safe\w*|immune|guarantee\w*|prevent\w*|lock\w*|elevated|always)\b|zero cell signal/i;

function expectNoBannedWording(root: HTMLElement): void {
  expect(root.innerHTML).not.toMatch(BANNED_WORDS);
  for (const element of root.querySelectorAll('[title]')) {
    expect(element.getAttribute('title') ?? '').not.toMatch(BANNED_WORDS);
  }
}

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

  it('mounts a compact row with Install app and the full line from sm up', () => {
    const { container } = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={vi.fn()} />
    );
    const compact = container.querySelector('.sm\\:hidden') as HTMLElement | null;
    const wide = container.querySelector('.hidden.sm\\:flex') as HTMLElement | null;
    expect(compact).toBeTruthy();
    expect(wide).toBeTruthy();
    const compactInstall = within(compact as HTMLElement).getByRole('button', {
      name: 'Install app',
    });
    expect(compactInstall.textContent).toBe('Install app');
    expect(compactInstall.textContent).toHaveLength(11);
    expect(compact?.textContent).not.toContain('Install app for offline use');
    expect(compactInstall.getAttribute('title')).toBe(ANDROID_PROMPT_LINE);
    expect(wide?.textContent).toContain(ANDROID_PROMPT_LINE);
    expect(wide?.textContent).not.toContain('Install Offline Workspace PWA:');
    // One install control and one dismiss control at each width.
    expect(container.querySelectorAll('button')).toHaveLength(4);
    expectNoBannedWording(container);
  });

  it('replaces the bar with the in-flow tap line on tap and still calls onInstall', () => {
    const onInstall = vi.fn();
    const { container } = render(
      <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={onInstall} />
    );
    const compact = container.querySelector('.sm\\:hidden') as HTMLElement;
    fireEvent.click(within(compact).getByRole('button', { name: 'Install app' }));
    expect(onInstall).toHaveBeenCalledTimes(1);
    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain(ANDROID_PROMPT_LINE);
    // The note stays in the page flow under the header and replaces the bar; never two install panels.
    expect(notice.className).not.toMatch(/\b(?:fixed|absolute|sticky)\b/);
    expect(notice.className).not.toMatch(/(?:^|\s)(?:top-|inset-|z-\[)/);
    expect(screen.queryByRole('button', { name: 'Install app' })).toBeNull();
    expect(container.querySelectorAll('.sm\\:hidden').length).toBe(0);
    expect(isInstallOfferDismissed()).toBe(false);
    expectNoBannedWording(container);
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

  it('keeps Share → Add to Home Screen on iPhone and uses the iPhone line and title', () => {
    const { container } = render(
      <PwaInstallBanner visible isIos canPromptInstall={false} onInstall={vi.fn()} />
    );
    const compact = container.querySelector('.sm\\:hidden') as HTMLElement;
    const wide = container.querySelector('.hidden.sm\\:flex') as HTMLElement;
    const share = within(compact).getByRole('button', { name: 'Share → Add to Home Screen' });
    expect(share.getAttribute('title')).toBe(IPHONE_LINE);
    expect(compact.textContent).toContain('Share → Add to Home Screen');
    expect(wide.textContent).toContain(IPHONE_LINE);
    // No install button exists on iOS, where the browser offers no prompt.
    expect(screen.queryByRole('button', { name: /install app/i })).toBeNull();
    fireEvent.click(share);
    expect(screen.getByRole('status').textContent).toContain(IPHONE_LINE);
    expectNoBannedWording(container);
  });

  it('shows the Android menu fallback and its exact tap line without a prompt', () => {
    const androidVisible = shouldShowInstallReminder(false, false, false, false, true);
    const desktopVisible = shouldShowInstallReminder(false, false, false, false, false);
    expect(androidVisible).toBe(true);
    expect(desktopVisible).toBe(false);
    expect(shouldShowInstallReminder(true, false, false, false, true)).toBe(false);
    expect(shouldShowInstallReminder(false, true, false, false, true)).toBe(false);

    const onInstall = vi.fn();
    const android = render(
      <PwaInstallBanner
        visible={androidVisible}
        isIos={false}
        canPromptInstall={false}
        onInstall={onInstall}
      />
    );
    const fallback = screen.getByRole('button', { name: 'Menu → Install app' });
    expect(fallback.textContent).toBe('Menu → Install app');
    expect(fallback.textContent).toHaveLength(18);
    expect(fallback.textContent!.length).toBeLessThanOrEqual(
      'Install from your browser menu'.length
    );
    expect(fallback.className).toContain('truncate');
    expect(fallback.getAttribute('title')).toBe(ANDROID_MENU_LINE);
    const wide = android.container.querySelector('.hidden.sm\\:flex') as HTMLElement;
    expect(wide.textContent).toContain(ANDROID_MENU_LINE);
    expect(screen.queryByRole('button', { name: 'Install app' })).toBeNull();
    fireEvent.click(fallback);
    expect(onInstall).not.toHaveBeenCalled();
    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain(ANDROID_MENU_LINE);
    expect(notice.className).not.toMatch(/\b(?:fixed|absolute|sticky)\b/);
    expect(screen.queryByRole('button', { name: 'Menu → Install app' })).toBeNull();
    expectNoBannedWording(android.container);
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

  it('survives a storage failure without throwing', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => rememberInstallOfferDismissed()).not.toThrow();
    setItem.mockRestore();
    expect(isInstallOfferDismissed()).toBe(false);
  });
});
