// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Admin screen is the release-time reference, so the suite checks the three things that would
 * make it lie: the two tool cards must open the existing screens, both module groups must render
 * with the registry's ids, and the legend for all three hide outcomes must be on the page.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';
import { APP_MODULES, CONTENT_MODULE_IDS, FRAMEWORK_MODULE_IDS } from '../../app/ModuleHider';

afterEach(cleanup);

function renderAdmin() {
  const props = {
    onBackToSettings: vi.fn(),
    onOpenPrompts: vi.fn(),
    onOpenSuggestions: vi.fn(),
  };
  render(<AdminScreen {...props} />);
  return props;
}

describe('AdminScreen', () => {
  it('renders the page title and both admin tool launchers', () => {
    renderAdmin();

    expect(screen.getByRole('heading', { level: 1, name: 'Admin' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Prompts directory/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Suggestion backlog/i })).toBeTruthy();
  });

  it('opens the existing prompts and suggestions screens from their cards', () => {
    const props = renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Prompts directory/i }));
    expect(props.onOpenPrompts).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Suggestion backlog/i }));
    expect(props.onOpenSuggestions).toHaveBeenCalledTimes(1);
  });

  it('returns to Settings from the back button', () => {
    const props = renderAdmin();

    fireEvent.click(screen.getByRole('button', { name: /Back to Settings/i }));
    expect(props.onBackToSettings).toHaveBeenCalledTimes(1);
  });

  it('charts every registered module, framework first, with its id visible', () => {
    renderAdmin();

    const frameworkTable = screen.getByRole('table', {
      name: /Framework modules: plumbing the shell ships/i,
    });
    const contentTable = screen.getByRole('table', {
      name: /Content modules: screens and feature packs/i,
    });

    const frameworkRows = within(frameworkTable).getAllByRole('rowheader');
    const contentRows = within(contentTable).getAllByRole('rowheader');

    expect(frameworkRows.length + contentRows.length).toBe(APP_MODULES.length);
    expect(within(frameworkTable).getByText('csv-importer')).toBeTruthy();
    expect(within(contentTable).getByText('herd')).toBeTruthy();
    expect(within(frameworkTable).getByText('admin')).toBeTruthy();
  });

  it('states the hide outcome and test evidence for a module, so the chart is actionable', () => {
    renderAdmin();

    const frameworkTable = screen.getByRole('table', {
      name: /Framework modules: plumbing the shell ships/i,
    });
    const csvRow = within(frameworkTable).getByText('csv-importer').closest('tr');
    expect(csvRow).toBeTruthy();
    const row = within(csvRow as HTMLElement);

    expect(row.getByText('Is this even a thing?')).toBeTruthy();
    expect(row.getByText('Tested as working')).toBeTruthy();
    expect(row.getByText('Active')).toBeTruthy();
  });

  it('separates what hiding removes from what it leaves alone, so the chart cannot imply it disables code', () => {
    renderAdmin();

    expect(screen.getByRole('heading', { name: 'Hiding removes' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Hiding leaves alone' })).toBeTruthy();
    expect(screen.getByText(/chunk still ships in the build/i)).toBeTruthy();
    expect(screen.getByText(/never deletes, rewrites or migrates a record/i)).toBeTruthy();
  });

  it('explains all three hide outcomes and names the file that owns the hide list', () => {
    renderAdmin();

    expect(screen.getByText(/Hides the screen —/)).toBeTruthy();
    expect(screen.getByText(/Hides its launchers —/)).toBeTruthy();
    expect(screen.getByText(/Is this even a thing\? —/)).toBeTruthy();
    expect(screen.getAllByText(/src\/app\/ModuleHider\.ts/).length).toBeGreaterThan(0);
  });

  it('summarises group sizes, hidden count and inert switches in the header', () => {
    renderAdmin();

    const summary = screen.getByText(/framework ·/i);
    expect(summary.textContent).toContain(`${FRAMEWORK_MODULE_IDS.length} framework`);
    expect(summary.textContent).toContain(`${CONTENT_MODULE_IDS.length} content`);
    expect(summary.textContent).toContain('0 hidden');
  });
});
