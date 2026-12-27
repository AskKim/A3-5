// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Module Maintenance section is the owner's release-time surface for the Module Hider, so the
 * suite checks the three things that would make it lie: the table must be the registry (every
 * framework and content id, with its live status), the filter must narrow to the status it names,
 * and the badge switch must reach a mounted badge and survive a reload. The copy helper is checked
 * against the block it claims to copy, not against a hand-written string.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildModuleStatusRows,
  buildModuleStatusSnippet,
  MODULE_BRACKET_LABELS,
  ModuleMaintenanceSection,
  moduleBracketFor,
} from '../ModuleMaintenanceSection';
import {
  getModuleBadgeEnabled,
  MODULE_BADGE_STORAGE_KEY,
  ModuleBadge,
  resetModuleBadgeCache,
} from '../ModuleBadgeInspectorHost';
import {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  MODULE_STATUS,
} from '../../app/ModuleHider';
import { buildAdminHiderHelperProps } from '../../app/adminViewHost';
import { UiItemSwitchesSection } from '../UiItemSwitchesSection';
import type { UiItemSwitchSpec } from '../../app/uiItemSwitches';

// Folded in from `uiItemSwitchesSection.render.test.tsx`: the one-off switch table next to the
// module table it complements.
const SAMPLE_SWITCHES: Readonly<Record<string, UiItemSwitchSpec>> = {
  'dev-reset-banner': {
    where: 'Development',
    description: 'Banner for resetting local cache.',
    status: 'hidden',
  },
  'settings-export-hint': {
    where: 'Settings',
    description: 'Inline export reminder.',
    status: 'active',
  },
};

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  window.localStorage.clear();
  resetModuleBadgeCache();
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  resetModuleBadgeCache();
  delete (navigator as { clipboard?: unknown }).clipboard;
});

function renderSection() {
  render(
    <>
      <ModuleMaintenanceSection hiderHelper={buildAdminHiderHelperProps()} />
      <ModuleBadge moduleId="herd" placement="screen" />
    </>
  );
}

describe('ModuleMaintenanceSection', () => {
  it('lists every registered module, framework first, with its live status', () => {
    renderSection();

    // The contents sit inside Admin's "Hide Module Helper" group, so they carry no heading of
    // their own; the registry counts are what proves the whole set rendered.
    expect(
      screen.getByText(
        `${FRAMEWORK_MODULE_IDS.length + CONTENT_MODULE_IDS.length} modules · ${
          Object.values(MODULE_STATUS).filter((status) => status === 'active').length
        } active · ${
          Object.values(MODULE_STATUS).filter((status) => status === 'hidden').length
        } hidden`
      )
    ).toBeTruthy();

    const table = screen.getByRole('table', {
      name: /every module in this build/i,
    });
    const rows = within(table).getAllByRole('rowheader');
    expect(rows.length).toBe(FRAMEWORK_MODULE_IDS.length + CONTENT_MODULE_IDS.length);

    // Framework first, alphabetical by id inside the group, so the list is readable in place.
    const firstFrameworkId = [...FRAMEWORK_MODULE_IDS].sort()[0];
    const firstRow = rows[0];
    expect(firstRow.textContent).toBe(firstFrameworkId);
    expect(firstRow.closest('tr')?.textContent).toContain(
      MODULE_STATUS[firstFrameworkId] === 'hidden' ? 'Hidden' : 'Active'
    );

    // A hidden module in the registry must read as hidden, not as a generic state.
    const hiddenRow = within(table).getByText('herdboss').closest('tr');
    expect(hiddenRow?.textContent).toContain('Hidden');
    const activeRow = within(table).getByText('herd').closest('tr');
    expect(activeRow?.textContent).toContain('Active');
  });

  it('filters the table to the status it names without changing the counts', () => {
    renderSection();

    expect(
      screen.getByText(
        `${FRAMEWORK_MODULE_IDS.length + CONTENT_MODULE_IDS.length} modules · ${
          Object.values(MODULE_STATUS).filter((status) => status === 'active').length
        } active · ${
          Object.values(MODULE_STATUS).filter((status) => status === 'hidden').length
        } hidden`
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Hidden \d+$/ }));
    const table = screen.getByRole('table', { name: /every module in this build/i });
    const rows = within(table).getAllByRole('rowheader');
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(MODULE_STATUS[row.textContent as keyof typeof MODULE_STATUS]).toBe('hidden');
    }
    expect(within(table).queryByText('herd')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^All \d+$/ }));
    expect(
      within(screen.getByRole('table', { name: /every module in this build/i })).getAllByRole(
        'rowheader'
      ).length
    ).toBe(FRAMEWORK_MODULE_IDS.length + CONTENT_MODULE_IDS.length);
  });

  it('turns the badge inspector on for a mounted screen and remembers it on this device', () => {
    renderSection();

    const toggle = screen.getByRole('checkbox', { name: /Show Module Badges/i });
    expect((toggle as HTMLInputElement).checked).toBe(false);
    expect(document.querySelector('[data-module-badge="herd"]')).toBeNull();

    fireEvent.click(toggle);

    expect(getModuleBadgeEnabled()).toBe(true);
    expect(window.localStorage.getItem(MODULE_BADGE_STORAGE_KEY)).toBe('1');
    const badge = document.querySelector('[data-module-badge="herd"]');
    expect(badge?.textContent).toBe('herd');

    fireEvent.click(toggle);
    expect(getModuleBadgeEnabled()).toBe(false);
    expect(window.localStorage.getItem(MODULE_BADGE_STORAGE_KEY)).toBe('0');
    expect(document.querySelector('[data-module-badge="herd"]')).toBeNull();
  });

  it('never badges a shell route that is not a registered module', () => {
    window.localStorage.setItem(MODULE_BADGE_STORAGE_KEY, '1');
    render(<ModuleBadge moduleId="home" placement="screen" />);

    expect(document.querySelector('[data-module-badge]')).toBeNull();
  });

  it('keeps an inline pill in the header flow instead of over a panel control', () => {
    window.localStorage.setItem(MODULE_BADGE_STORAGE_KEY, '1');
    render(<ModuleBadge moduleId="backup-vault" placement="inline" />);

    const pill = document.querySelector('[data-module-badge="backup-vault"]');
    expect(pill?.textContent).toBe('backup-vault');
    // An inline pill sits in the header row: it must not be lifted onto the corner button.
    expect(pill?.className).not.toContain('absolute');
    expect(pill?.className).not.toContain('fixed');
  });

  it('copies the MODULE_STATUS block the page shows', async () => {
    renderSection();

    const helper = buildAdminHiderHelperProps();
    const snippet = buildModuleStatusSnippet(
      buildModuleStatusRows(helper.modules),
      helper.uiItems.uiItemKey
    );
    expect(snippet).toContain('export const MODULE_STATUS');
    expect(snippet).toContain("  'ocr-parser': 'hidden',");
    expect(snippet).toContain("  importExport: 'active',");

    fireEvent.click(screen.getByRole('button', { name: /Copy MODULE_STATUS/i }));

    expect(writeText).toHaveBeenCalledWith(snippet);
    expect(await screen.findByText(/Copied — paste over MODULE_STATUS/i)).toBeTruthy();
  });

  it('charts each row in the reference bracket it is drawn under', () => {
    renderSection();

    const table = screen.getByRole('table', { name: /every module in this build/i });
    const bracketCell = (id: string) => {
      const row = within(table).getByText(id).closest('tr');
      expect(row).toBeTruthy();
      return (row as HTMLElement).children[1].textContent;
    };

    // The two brackets the chart added: Admin's own screens travel with it, and the rest are their
    // registry category.
    expect(bracketCell('hider-helper')).toBe(MODULE_BRACKET_LABELS.admin);
    expect(bracketCell('hide-module')).toBe(MODULE_BRACKET_LABELS['not-hideable']);
    expect(bracketCell('herd')).toBe(MODULE_BRACKET_LABELS.content);
    expect(bracketCell('csv-importer')).toBe(MODULE_BRACKET_LABELS.framework);
  });

  it('moves a module into the not-hideable bracket when its switch reads nowhere', () => {
    expect(moduleBracketFor('content', undefined, 'none')).toBe('not-hideable');
    expect(moduleBracketFor('framework', 'admin', 'none')).toBe('not-hideable');
    expect(moduleBracketFor('framework', 'admin', 'screen')).toBe('admin');
    expect(moduleBracketFor('content', undefined, 'launcher')).toBe('content');

    // `hide-module` is the switchboard itself, so it is the one non-hideable infrastructure row.
    expect(
      buildModuleStatusRows(buildAdminHiderHelperProps().modules)
        .filter((row) => row.bracket === 'not-hideable')
        .map((row) => row.id)
    ).toEqual(['hide-module']);
  });
});

describe('UiItemSwitchesSection', () => {
  it('renders an honest empty state when no one-off switches are registered', () => {
    render(<UiItemSwitchesSection hiderHelper={buildAdminHiderHelperProps()} switches={{}} />);

    expect(screen.getByText(/0 items · 0 active · 0 hidden/)).toBeTruthy();
    expect(screen.getByText(/No one-off UI item switches registered yet/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Copy UI_ITEM_SWITCHES/i })).toBeTruthy();
  });

  it('filters tracked items by status and copies the snippet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<UiItemSwitchesSection hiderHelper={buildAdminHiderHelperProps()} switches={SAMPLE_SWITCHES} />);

    expect(screen.getByText(/2 items · 1 active · 1 hidden/)).toBeTruthy();
    const table = screen.getByRole('table', { name: /One-off UI item switches in this build/i });
    expect(within(table).getByText('dev-reset-banner')).toBeTruthy();
    expect(within(table).getByText('settings-export-hint')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hidden 1' }));
    expect(within(table).getByText('dev-reset-banner')).toBeTruthy();
    expect(within(table).queryByText('settings-export-hint')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Active 1' }));
    expect(within(table).getByText('settings-export-hint')).toBeTruthy();
    expect(within(table).queryByText('dev-reset-banner')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Copy UI_ITEM_SWITCHES/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Copied — paste over UI_ITEM_SWITCHES/i)).toBeTruthy();
  });
});
