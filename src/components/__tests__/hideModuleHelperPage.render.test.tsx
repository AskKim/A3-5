// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Hide Module Helper page is one screen for both halves of module hiding, so the suite checks
 * the combination: the chart renders its groups and ids, the maintenance list renders with its
 * controls, and neither half appears twice — one heading each, no second table.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HideModuleHelperPage } from '../HideModuleHelperPage';
import { CONTENT_MODULE_IDS, FRAMEWORK_MODULE_IDS, MODULE_STATUS } from '../../app/ModuleHider';

afterEach(cleanup);

function renderPage() {
  render(<HideModuleHelperPage />);
}

/**
 * Renders and opens both disclosures. The page ships with both halves folded, so any test about
 * their contents has to open them the way the owner would.
 */
function renderPageOpen() {
  renderPage();
  fireEvent.click(screen.getByRole('button', { name: 'Module reference' }));
  fireEvent.click(screen.getByRole('button', { name: 'The switch' }));
}

describe('HideModuleHelperPage', () => {
  it('has one title and one Back to Admin link', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Hide Module Helper' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /Back to Admin/i })
    ).toBeTruthy();
  });

  it('renders the chart groups and the live switch list on the same screen', () => {
    renderPageOpen();

    // Chart: the registry ids, framework first, and the two counts in the jump bar.
    expect(screen.getAllByText(/Framework modules \(\d+\)/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Content modules \(\d+\)/).length).toBeGreaterThan(0);
    for (const id of [FRAMEWORK_MODULE_IDS[0], 'ocr-parser']) {
      expect(screen.getAllByText(id).length).toBeGreaterThan(0);
    }
    const chartTable = screen.getByRole('table', { name: /framework modules: plumbing the shell ships/i });
    expect(within(chartTable).getAllByRole('rowheader').length).toBeGreaterThan(0);
    expect(
      within(chartTable)
        .getAllByRole('rowheader')
        .map((row) => row.textContent?.includes(FRAMEWORK_MODULE_IDS[0]) ?? false)
        .some(Boolean)
    ).toBe(true);

    // Maintenance: the live list, its badge toggle and the copy block.
    expect(screen.getByRole('checkbox', { name: /Show Module Badges/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Copy MODULE_STATUS/i })).toBeTruthy();
    const maintenanceTable = screen.getByRole('table', { name: /every module in this build/i });
    const rows = within(maintenanceTable).getAllByRole('rowheader');
    expect(rows.length).toBe(FRAMEWORK_MODULE_IDS.length + CONTENT_MODULE_IDS.length);
    // Framework first, alphabetical inside the group (the maintenance table's own order).
    expect(rows[0].textContent).toBe([...FRAMEWORK_MODULE_IDS].sort()[0]);
    expect(MODULE_STATUS[rows[0].textContent as keyof typeof MODULE_STATUS]).toBeDefined();
  });

  it('shows each heading exactly once, so nothing is duplicated', () => {
    renderPage();

    const headings = screen.getAllByRole('heading');
    const titles = headings.map((h) => h.textContent);
    expect(titles.filter((t) => t === 'Hide Module Helper')).toHaveLength(1);
    expect(titles.filter((t) => t === 'Module reference')).toHaveLength(1);
    expect(titles.filter((t) => t === 'The switch')).toHaveLength(1);
    expect(titles.filter((t) => t === 'UI item switches')).toHaveLength(1);
    expect(titles.filter((t) => t === 'Engine extraction readiness')).toHaveLength(1);
    expect(screen.getByText(/src\/app\/adminModuleReference\.ts/)).toBeTruthy();
    expect(screen.getByText(/src\/app\/moduleHiderIds\.ts \(MODULE_STATUS\)/)).toBeTruthy();
    expect(screen.getByText(/src\/app\/uiItemSwitches\.ts \(UI_ITEM_SWITCHES\)/)).toBeTruthy();
    expect(screen.getByText(/src\/app\/engineExtractionReport\.ts/)).toBeTruthy();
  });

  it('starts with all disclosures folded, so the headings are what the page shows first', () => {
    renderPage();

    const chartToggle = screen.getByRole('button', { name: 'Module reference' });
    const switchToggle = screen.getByRole('button', { name: 'The switch' });
    const itemsToggle = screen.getByRole('button', { name: 'UI item switches' });
    const extractionToggle = screen.getByRole('button', { name: 'Engine extraction readiness' });
    expect(chartToggle.getAttribute('aria-expanded')).toBe('false');
    expect(switchToggle.getAttribute('aria-expanded')).toBe('false');
    expect(itemsToggle.getAttribute('aria-expanded')).toBe('false');
    expect(extractionToggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /Show Module Badges/i })).toBeNull();
  });

  it('folds either half independently, so both can stay open for comparison', () => {
    renderPage();

    const chartToggle = screen.getByRole('button', { name: 'Module reference' });
    const switchToggle = screen.getByRole('button', { name: 'The switch' });

    // Opening one half leaves the other closed.
    fireEvent.click(chartToggle);
    expect(chartToggle.getAttribute('aria-expanded')).toBe('true');
    expect(switchToggle.getAttribute('aria-expanded')).toBe('false');
    expect(
      screen.getByRole('table', { name: /framework modules: plumbing the shell ships/i })
    ).toBeTruthy();
    expect(screen.queryByRole('table', { name: /every module in this build/i })).toBeNull();

    // Both can be open at once, which is the comparison case.
    fireEvent.click(switchToggle);
    expect(screen.getByRole('table', { name: /every module in this build/i })).toBeTruthy();
    expect(
      screen.getByRole('table', { name: /framework modules: plumbing the shell ships/i })
    ).toBeTruthy();

    // Closing the chart leaves the switch list open.
    fireEvent.click(chartToggle);
    expect(screen.queryByRole('table', { name: /framework modules: plumbing the shell ships/i })).toBeNull();
    expect(screen.getByRole('table', { name: /every module in this build/i })).toBeTruthy();
  });

  it('keeps the maintenance controls working on the page', () => {
    renderPageOpen();

    fireEvent.click(screen.getByRole('checkbox', { name: /Show Module Badges/i }));
    expect(screen.getByRole('checkbox', { name: /Show Module Badges/i })).toHaveProperty(
      'checked',
      true
    );

    fireEvent.click(screen.getByRole('button', { name: /^Hidden \d+$/ }));
    const maintenanceTable = screen.getByRole('table', { name: /every module in this build/i });
    for (const row of within(maintenanceTable).getAllByRole('rowheader')) {
      expect(MODULE_STATUS[row.textContent as keyof typeof MODULE_STATUS]).toBe('hidden');
    }
  });
});
