// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The switcher's one rule: a species workspace shows it, and the Admin room plus every screen that
 * follows Admin does not. The ownership case is the one that used to need a shell edit per route.
 */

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

  it('stays out of the Admin room and every screen Admin owns', () => {
    for (const route of ['admin', 'prompts', 'suggestions', 'hider-helper', 'workflows'] as const) {
      expect(showsSpeciesSwitcher(route)).toBe(false);
      cleanup();
      renderSwitcher(route);
      expect(screen.queryByLabelText('Species:')).toBeNull();
    }
  });

  it('stays out of the species-free shell screens', () => {
    for (const route of ['home', 'settings', 'importExport', 'development'] as const) {
      expect(showsSpeciesSwitcher(route)).toBe(false);
    }
    expect(showsSpeciesSwitcher('dashboard')).toBe(true);
  });
});
