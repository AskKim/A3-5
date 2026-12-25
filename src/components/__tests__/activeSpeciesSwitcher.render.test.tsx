// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The switcher's one rule: a species workspace shows it, and the Admin room plus every screen that
 * follows Admin does not. The ownership case is the one that used to need a shell edit per route.
 */

import fs from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/storeFacades';
import { ActiveSpeciesSwitcher, showsSpeciesSwitcher } from '../ActiveSpeciesSwitcher';

afterEach(cleanup);

const PROFILE = {
  maleLabel: 'Buck',
  femaleLabel: 'Doe',
  offspringLabel: 'Kit',
  gestationDays: 31,
};

function renderSwitcher(route: WorkspaceRoute) {
  const props = {
    route,
    activeSpeciesName: 'Rabbit',
    speciesProfiles: [
      { id: 'sp-1', name: 'Rabbit' },
      { id: 'sp-2', name: 'Goat' },
    ],
    profile: PROFILE,
    onSelectSpecies: vi.fn(),
    onSwitchSpeciesHome: vi.fn(),
  };
  render(<ActiveSpeciesSwitcher {...props} />);
  return props;
}

describe('ActiveSpeciesSwitcher', () => {
  it('renders on a species workspace and reports a species change', () => {
    const props = renderSwitcher('herd');

    expect(screen.getByLabelText('Species:')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Species:'), { target: { value: 'Goat' } });
    expect(props.onSelectSpecies).toHaveBeenCalledWith('Goat');

    // One switcher: the hub is an entry inside the select, not a second button beside it.
    expect(screen.queryByRole('button', { name: /Switch Species Home/i })).toBeNull();
    const select = screen.getByLabelText('Species:') as HTMLSelectElement;
    const hubOption = [...select.options].find((o) => /All Species/.test(o.textContent || ''));
    expect(hubOption).toBeTruthy();
    fireEvent.change(select, { target: { value: hubOption!.value } });
    expect(props.onSwitchSpeciesHome).toHaveBeenCalledTimes(1);
    expect(props.onSelectSpecies).not.toHaveBeenCalledWith(hubOption!.value);
  });

  it('keeps the label and the select on one row at phone width so the screen below starts higher (C1)', () => {
    renderSwitcher('herd');
    const label = screen.getByText('Species:');
    const row = label.parentElement as HTMLElement;
    const card = row.parentElement as HTMLElement;
    const select = screen.getByLabelText('Species:');

    // jsdom has no layout: the row may not wrap, and the select may shrink into the width the label
    // leaves, so the switcher is one row at 390 px. The measured browser proof is in
    // `docs/agent/state/row-fix-2026-12-14.md`.
    // The card must not carry `flex-wrap`: the global `.flex-wrap > div.flex` rule would wrap the
    // row again over the `flex-nowrap` class. Its phone padding is tighter so a two-line first
    // herd row clears the bottom bar; `sm` and up keep the old padding.
    expect(card.className).not.toContain('flex-wrap');
    expect(row.className).toContain('flex-nowrap');
    expect(select.className).toContain('min-w-0');
    expect(card.className).toContain('py-0');
    expect(card.className).toContain('sm:py-2.5');
  });

  it.each([195, 98])(
    'stacks the species select on its own full-width row at %i px (high zoom)',
    (width) => {
      const originalInnerWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        renderSwitcher('pedigree');
        const select = screen.getByLabelText('Species:');
        const row = select.parentElement as HTMLElement;
        const card = row.parentElement as HTMLElement;
        expect(card.className).toContain('ass');

        const css = fs.readFileSync('src/index.css', 'utf8');
        expect(css).toMatch(/\.ass\s*\{[^}]*padding:\s*0\.25rem/);
        expect(css).toMatch(/\.ass > div[^{]*\{[^}]*flex-wrap:\s*wrap/);
        expect(css).toMatch(/\.ass select\s*\{[^}]*flex:\s*1 1 100%/);
        if (width === 98) {
          expect(css).toMatch(/\.ass select\s*\{[^}]*font-size:\s*10px/);
        }
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
      }
    }
  );

  it('keeps the species select at readable 10px text at 195 and 98 px (high zoom)', () => {
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.ass select\s*\{[^}]*font-size:\s*10px\s*!important/);
  });

  it('stays out of the Admin room and every screen Admin owns', () => {
    for (const route of ['admin', 'prompts', 'suggestions', 'hider-helper', 'workflows'] as const) {
      expect(showsSpeciesSwitcher(route)).toBe(false);
      cleanup();
      renderSwitcher(route);
      expect(screen.queryByLabelText('Species:')).toBeNull();
    }
  });

  it('stays out of the species-free shell screens', () => {
    for (const route of ['home', 'settings', 'importExport', 'development', 'memo'] as const) {
      expect(showsSpeciesSwitcher(route)).toBe(false);
    }
    expect(showsSpeciesSwitcher('dashboard')).toBe(true);
  });
});
