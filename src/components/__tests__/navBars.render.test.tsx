// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The two navigation bars: the phone bar's track count follows the buttons that actually render, and
 * a nested screen (`/growth/`) keeps its parent button (Breeding) marked as the current page.
 */
import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobileBottomNav } from '../MobileBottomNav';
import { PrimaryNav } from '../PrimaryNav';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { routeHrefFor } from '../../domain/routePaths';
import { PwaInstallBanner } from '../PwaInstallBanner';

afterEach(cleanup);

const enabledCount = ['home', 'dashboard', 'herd', 'breeding', 'pedigree', 'reports'].filter((id) =>
  isAppRouteEnabled(id)
).length;
const addedDesktopCount = ['bench', 'growth', 'memo'].filter((id) => isAppRouteEnabled(id)).length;

describe('nav bars — one track per rendered button', () => {
  it('sizes the phone bar from its buttons, not from a fixed count', () => {
    render(<MobileBottomNav route="herd" onNavigate={vi.fn()} />);
    const bar = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    const buttons = within(bar).getAllByRole('button');
    // The rendered count is the source of the track count; a hidden module leaves no empty track.
    expect(buttons.length).toBeGreaterThan(0);
    // jsdom normalises `0` to `0px`; the track count is the assertion.
    expect(bar.getAttribute('style')).toMatch(
      new RegExp(`repeat\\(${buttons.length}, minmax\\(0(?:px)?, 1fr\\)\\)`)
    );
    expect(bar.className).not.toContain('grid-cols-6');
  });

  it('keeps the desktop nav as links and never a fixed track class', () => {
    render(<PrimaryNav route="herd" onNavigate={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: 'Primary Navigation' });
    expect(within(nav).getAllByRole('link')).toHaveLength(enabledCount + addedDesktopCount);
    expect(within(nav).queryByRole('button')).toBeNull();
  });

  it('gives desktop keepers top-bar doors to Bench and Memo, leaves Growth hidden and the phone bar alone (C21)', () => {
    const onNavigate = vi.fn();
    const { unmount } = render(<PrimaryNav route="home" onNavigate={onNavigate} />);
    const desktop = screen.getByRole('navigation', { name: 'Primary Navigation' });

    for (const [label, id] of [
      ['Bench', 'bench'],
      ['Memo Pad', 'memo'],
    ] as const) {
      const link = within(desktop).getByRole('link', { name: label });
      expect(link.getAttribute('href')).toBe(routeHrefFor(id, import.meta.env.BASE_URL));
      fireEvent.click(link);
      expect(onNavigate).toHaveBeenCalledWith(id);
    }
    // Kim's HIDE-GROWTH-1 ruling hides Growth, so its top-bar link leaves with the module.
    expect(within(desktop).queryByRole('link', { name: 'Growth' })).toBeNull();
    // Import / Export stays out of the top bar: its Settings quick launcher is already a direct
    // door, and a fourth link clips the header at 1024 px.
    expect(within(desktop).queryByRole('link', { name: /Import \/ Export/i })).toBeNull();
    unmount();

    render(<MobileBottomNav route="growth" onNavigate={vi.fn()} />);
    const phone = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    expect(
      within(phone)
        .getAllByRole('button')
        .map((button) => button.textContent?.replace(/\s+/g, ' ').trim())
    ).toEqual([
      'All Species',
      'Dashboard',
      'Herd',
      'Breeding Record',
      'Pedigree',
      'Tasks',
      'Bench',
      'Memo Pad',
      'Import',
      'Settings',
    ]);
    // Growth is hidden (HIDE-GROWTH-1), so its mobile button leaves with the module.
    expect(within(phone).queryByRole('button', { name: 'Growth' })).toBeNull();
  });

  it('keeps Settings pressable in the 1024 header with the Manual Offline pill showing (C21 follow-up)', () => {
    // Measured at 1024 x 768 with Manual Offline on: header content 976 px (24 px side padding),
    // brand 163 px, right zone 391 px (232 px pill + help + Settings) and two 24 px gaps leave
    // 374 px for the nav. The five original links total 302 px text + four 10 px gaps = 342 px,
    // so Settings ends at 1000 px and stays fully visible. The three C21 links start at xl (1280).
    render(<PrimaryNav route="home" onNavigate={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: 'Primary Navigation' });
    expect(nav.className).toContain('md:gap-2.5');
    expect(nav.className).not.toContain('lg:gap-5');
    expect(nav.className).toContain('xl:gap-5');

    for (const label of ['All Species', 'Dashboard', 'Herd', 'Breeding Record', 'Pedigree']) {
      const link = within(nav).getByRole('link', { name: label });
      expect(link.className).not.toContain('hidden');
    }
    for (const label of ['Bench', 'Memo Pad']) {
      const link = within(nav).getByRole('link', { name: label });
      expect(link.className).toContain('hidden xl:inline-block');
    }
    // Growth is hidden (HIDE-GROWTH-1), so its link leaves with the module.
    expect(within(nav).queryByRole('link', { name: 'Growth' })).toBeNull();
  });

  it('keeps Settings pressable and the header uncovered on Home at 390 x 844 while the install note shows', () => {
    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    try {
      const onSettings = vi.fn();
      const { container } = render(
        <div>
          <header className="sticky top-0 z-30 min-h-14">
            <button type="button" aria-label="Settings" onClick={onSettings}>
              Settings
            </button>
          </header>
          <main>
            <PwaInstallBanner visible isIos={false} canPromptInstall onInstall={vi.fn()} />
            <div data-testid="home-content">Home</div>
          </main>
        </div>
      );
      const compact = container.querySelector('.sm\\:hidden') as HTMLElement;
      fireEvent.click(within(compact).getByRole('button', { name: 'Install app' }));
      const note = screen.getByRole('status');
      const header = screen.getByRole('banner');

      // The note takes the bar's place in the flow under the header; it cannot overlay the header box.
      expect(note.closest('header')).toBeNull();
      expect(note.closest('main')).toBeTruthy();
      expect(note.className).not.toMatch(/\b(?:fixed|absolute|sticky)\b/);
      expect(note.className).not.toMatch(/(?:^|\s)(?:top-|inset-|z-\[)/);
      expect(
        header.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      // One install panel at a time: the bar is gone while its note shows.
      expect(screen.queryByRole('button', { name: 'Install app' })).toBeNull();

      // The header's Settings control is reachable and pressing it opens Settings.
      const settings = screen.getByRole('button', { name: 'Settings' }) as HTMLButtonElement;
      expect(settings.disabled).toBe(false);
      expect(settings.getAttribute('aria-disabled')).not.toBe('true');
      fireEvent.click(settings);
      expect(onSettings).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight });
    }
  });
});

describe('app frame at high zoom', () => {
  it('keeps a px unit on every safe-area and keyboard fallback used in calc()', () => {
    const css = fs.readFileSync('src/index.css', 'utf8');
    const envFallbacks = [...css.matchAll(/env\(safe-area-inset-[a-z]+,\s*([^)]+)\)/g)].map(
      (match) => match[1].trim()
    );
    expect(envFallbacks.length).toBeGreaterThan(0);
    for (const fallback of envFallbacks) expect(fallback).toBe('0px');
    const keyboardFallbacks = [
      ...css.matchAll(/var\(--kb-(?:inset|offset-top),\s*([^)]+)\)/g),
    ].map((match) => match[1].trim());
    expect(keyboardFallbacks.length).toBeGreaterThan(0);
    for (const fallback of keyboardFallbacks) expect(fallback).toBe('0px');
  });

  it.each([195, 98])(
    'keeps the phone header and bottom nav usable at %i px',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        render(<MobileBottomNav route="herd" onNavigate={vi.fn()} />);
        const nav = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
        expect(nav.className).toContain('safe-area-nav');
        const buttons = within(nav).getAllByRole('button');
        expect(buttons.length).toBeGreaterThan(0);
        for (const button of buttons) {
          expect(button.className).not.toContain('truncate');
          expect(button.querySelector('span:last-child')?.textContent?.trim()).toBeTruthy();
        }

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.safe-area-header[^{]*\{[^}]*flex-wrap:\s*wrap/);
        expect(css).toMatch(/\.safe-area-header > a\s*\{[^}]*white-space:\s*normal/);
        expect(css).toMatch(/nav\.safe-area-nav\s*\{[^}]*position:\s*static/);
        expect(css).toMatch(/nav\.safe-area-nav\s*\{[^}]*display:\s*flex/);
        expect(css).toMatch(/nav\.safe-area-nav\s*\{[^}]*flex-wrap:\s*wrap/);
        if (width === 98) {
          expect(css).toMatch(/\.safe-area-header > a\s*\{[^}]*flex:\s*100%/);
          expect(css).toMatch(/nav\.safe-area-nav > button\s*\{[^}]*flex-basis:\s*50%/);
        }
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );
});

describe('nav bars — the active parent', () => {
  it('lights Breeding while the Growth lab is open on both bars', () => {
    const { unmount } = render(<PrimaryNav route="growth" onNavigate={vi.fn()} />);
    const desktop = screen.getByRole('navigation', { name: 'Primary Navigation' });
    const breedingLink = within(desktop)
      .getAllByRole('link')
      .find((link) => link.textContent === 'Breeding Record');
    expect(breedingLink?.getAttribute('aria-current')).toBe('page');
    unmount();

    render(<MobileBottomNav route="growth" onNavigate={vi.fn()} />);
    const phone = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    const breedingButton = within(phone)
      .getAllByRole('button')
      .find((button) => button.textContent === 'Breeding Record');
    expect(breedingButton?.getAttribute('aria-current')).toBe('page');
  });

  it('lights only the route itself on a top-level screen', () => {
    render(<PrimaryNav route="herd" onNavigate={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: 'Primary Navigation' });
    const current = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toBe('Herd');
  });

  it('calls the shell handler instead of routing itself', () => {
    const onNavigate = vi.fn();
    render(<MobileBottomNav route="herd" onNavigate={onNavigate} />);
    const nav = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    const herd = within(nav)
      .getAllByRole('button')
      .find((button) => button.textContent === 'Herd');
    herd?.click();
    expect(onNavigate).toHaveBeenCalledWith('herd');
  });
});
