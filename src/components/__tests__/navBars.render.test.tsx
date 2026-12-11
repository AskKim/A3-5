// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The two navigation bars: the phone bar's track count follows the buttons that actually render, and
 * a nested screen (`/growth/`) keeps its parent button (Breeding) marked as the current page.
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobileBottomNav } from '../MobileBottomNav';
import { PrimaryNav } from '../PrimaryNav';
import { isAppRouteEnabled } from '@app/ModuleHider';

afterEach(cleanup);

const enabledCount = ['home', 'dashboard', 'herd', 'breeding', 'pedigree', 'reports'].filter((id) =>
  isAppRouteEnabled(id)
).length;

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
    expect(within(nav).getAllByRole('link')).toHaveLength(enabledCount);
    expect(within(nav).queryByRole('button')).toBeNull();
  });
});

describe('nav bars — the active parent', () => {
  it('lights Breeding while the Growth lab is open on both bars', () => {
    const { unmount } = render(<PrimaryNav route="growth" onNavigate={vi.fn()} />);
    const desktop = screen.getByRole('navigation', { name: 'Primary Navigation' });
    const breedingLink = within(desktop)
      .getAllByRole('link')
      .find((link) => link.textContent === 'Breeding');
    expect(breedingLink?.getAttribute('aria-current')).toBe('page');
    unmount();

    render(<MobileBottomNav route="growth" onNavigate={vi.fn()} />);
    const phone = screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' });
    const breedingButton = within(phone)
      .getAllByRole('button')
      .find((button) => button.textContent === 'Breeding');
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
