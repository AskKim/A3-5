// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The module reference is the release-time reference, so the suite checks the three things that
 * would make it lie: both module groups must render with the registry's ids, the legend and the
 * surface-versus-code contract must be on the page, and the quick-jump buttons must actually
 * target the two groups they name.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildAdminHiderHelperProps } from '../../app/adminViewHost';
import { ModuleReferenceScreen } from '../ModuleReferenceScreen';
import { APP_MODULES, CONTENT_MODULE_IDS, FRAMEWORK_MODULE_IDS } from '../../app/ModuleHider';
import {
  MODULE_CHECK_LABELS,
  MODULE_EVIDENCE_LABELS,
  MODULE_HIDE_EFFECT_LABELS,
} from '../../app/adminModuleReference';
import { MODULE_TALKS_TO } from '../../app/moduleCrosstalk';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  SANDBOX_MODULE_OVERRIDES_STORAGE_KEY,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

function renderReference() {
  render(<ModuleReferenceScreen hiderHelper={buildAdminHiderHelperProps()} />);
}

/**
 * The `<tr>` whose row header is exactly `id`. Scoped this way because an id also appears as a
 * neighbour chip on other rows now that the chart has a Talks-to column.
 */
function queryRow(table: HTMLElement, id: string): HTMLElement | undefined {
  // The row header carries the human title above the mono id, so match the id element, not the text.
  const header = within(table)
    .getAllByRole('rowheader')
    .find((cell) => cell.querySelector('.font-mono')?.textContent === id);
  return header?.closest('tr') ?? undefined;
}

function rowFor(table: HTMLElement, id: string): HTMLElement {
  const row = queryRow(table, id);
  expect(row, `no row for ${id}`).toBeTruthy();
  return row as HTMLElement;
}

describe('ModuleReferenceScreen', () => {
  it('renders the jump bar and the chart, with no back button of its own', () => {
    renderReference();

    expect(screen.getByRole('navigation', { name: 'Jump to a module group' })).toBeTruthy();
    expect(screen.getByText(/How hiding works/)).toBeTruthy();
  });

  it('charts every registered module across its groups, with its id visible', () => {
    renderReference();

    const frameworkTable = screen.getByRole('table', {
      name: /Framework modules: plumbing the shell ships/i,
    });
    const adminTable = screen.getByRole('table', {
      name: /Travels with Admin: framework modules that leave when Admin does/i,
    });
    const contentTable = screen.getByRole('table', {
      name: /Content modules: screens and feature packs/i,
    });

    const rowCount = (table: HTMLElement) => within(table).getAllByRole('rowheader').length;

    const notHideableTable = screen.getByRole('table', {
      name: /Not hideable: modules whose switch changes nothing/i,
    });

    expect(
      rowCount(frameworkTable) +
        rowCount(adminTable) +
        rowCount(contentTable) +
        rowCount(notHideableTable)
    ).toBe(APP_MODULES.length);
    expect(rowFor(frameworkTable, 'csv-importer').querySelector('.font-mono')?.textContent).toBe(
      'csv-importer'
    );
    expect(rowFor(notHideableTable, 'hide-module').querySelector('.font-mono')?.textContent).toBe(
      'hide-module'
    );
    // Admin's own screens are charted under the Admin table, not inside framework.
    expect(rowFor(adminTable, 'hider-helper').querySelector('.font-mono')?.textContent).toBe(
      'hider-helper'
    );
    expect(rowFor(adminTable, 'prompts').querySelector('.font-mono')?.textContent).toBe('prompts');
    expect(queryRow(frameworkTable, 'hider-helper')).toBeUndefined();
    expect(rowFor(contentTable, 'herd').querySelector('.font-mono')?.textContent).toBe('herd');
    // Genetics has a screen of its own now, so it is charted with the switchable content modules.
    expect(rowFor(contentTable, 'genetics').querySelector('.font-mono')?.textContent).toBe(
      'genetics'
    );
  });

  it('names who checked a module outside its suite, AI and person side by side', () => {
    renderReference();

    const contentTable = screen.getByRole('table', {
      name: /Content modules: screens and feature packs/i,
    });
    const row = within(rowFor(contentTable, 'pedigree'));

    expect(row.getByText(MODULE_CHECK_LABELS.ai)).toBeTruthy();
    expect(row.getByText(/Codebuff/)).toBeTruthy();
    expect(row.getByText(/primary photo/i)).toBeTruthy();
  });

  it('states the hide outcome and test evidence for a module, so the chart is actionable', () => {
    renderReference();

    const adminTable = screen.getByRole('table', {
      name: /Travels with Admin: framework modules that leave when Admin does/i,
    });
    const row = within(rowFor(adminTable, 'hider-helper'));

    // Read from the table, not from the copy: the badge labels are the chart's own vocabulary.
    expect(row.getByText(MODULE_HIDE_EFFECT_LABELS.screen)).toBeTruthy();
    expect(row.getByText(MODULE_EVIDENCE_LABELS.tested)).toBeTruthy();
    expect(row.getByText('Active')).toBeTruthy();
  });

  it('separates what hiding removes from what it leaves alone, so the chart cannot imply it disables code', () => {
    renderReference();

    expect(screen.getByRole('heading', { name: 'Hiding removes' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Hiding leaves alone' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Chart legend' })).toBeTruthy();
    expect(
      screen.getAllByText(/leaves a hidden screen’s module out of the bundle/i).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/never deletes, rewrites or migrates a record/i)).toBeTruthy();
    expect(screen.getByText(/Hides the screen —/)).toBeTruthy();
    expect(screen.getAllByText(/src\/app\/moduleHiderIds\.ts/).length).toBeGreaterThan(0);
    // The reversal has to be on the page: hiding drops code at build time, not only at runtime.
    expect(screen.getByText(/build plugin is build-only/i)).toBeTruthy();
    expect(screen.queryByText(/chunk still ships in the build/i)).toBeNull();
  });

  it('summarises group sizes, hidden count and inert switches in the jump bar', () => {
    renderReference();

    const summary = screen.getByText(/framework ·/i);
    expect(summary.textContent).toContain(`${FRAMEWORK_MODULE_IDS.length} framework`);
    expect(summary.textContent).toContain(`${CONTENT_MODULE_IDS.length} content`);
    expect(summary.textContent).toContain(
      `${APP_MODULES.filter((module) => module.status === 'hidden').length} hidden`
    );
  });

  it('quick-jumps to the framework and content groups it names', () => {
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    try {
      renderReference();

    const frameworkJump = screen.getByRole('button', { name: /Framework modules \(\d+\)/i });
    const contentJump = screen.getByRole('button', { name: /Content modules \(\d+\)/i });

    const frameworkId = frameworkJump.getAttribute('aria-controls');
    const contentId = contentJump.getAttribute('aria-controls');
    expect(frameworkId).toBeTruthy();
    expect(contentId).toBeTruthy();
    expect(document.getElementById(frameworkId as string)).toBeTruthy();
    expect(document.getElementById(contentId as string)).toBeTruthy();

    fireEvent.click(frameworkJump);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(document.getElementById(frameworkId as string));

    fireEvent.click(contentJump);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView.mock.instances[1]).toBe(document.getElementById(contentId as string));

    } finally {
      if (original) {
        Object.defineProperty(Element.prototype, 'scrollIntoView', original);
      } else {
        Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
      }
    }
  });

  it('shows a sandbox-hidden module and counts it in the summary, matching the switch list', () => {
    setSandboxModuleOverride('memo', 'hidden');
    const baseHidden = APP_MODULES.filter((module) => module.status === 'hidden').length;
    renderReference();

    const contentTable = screen.getByRole('table', {
      name: /Content modules: screens and feature packs/i,
    });
    expect(within(rowFor(contentTable, 'memo')).getByText('Hidden')).toBeTruthy();
    const summary = screen.getByText(/framework ·/i);
    expect(summary.textContent).toContain(`${baseHidden + 1} hidden`);
  });

  it('ignores a sandbox override on the not-hideable hide-module row', () => {
    setSandboxModuleOverride('hide-module', 'hidden');
    renderReference();

    const notHideableTable = screen.getByRole('table', {
      name: /Not hideable: modules whose switch changes nothing/i,
    });
    const row = within(rowFor(notHideableTable, 'hide-module'));
    expect(row.getByText('Active')).toBeTruthy();
    expect(row.queryByText('Hidden')).toBeNull();
  });

  it('ignores a stored sandbox override on the not-hideable hide-module row', () => {
    window.localStorage.setItem(
      SANDBOX_MODULE_OVERRIDES_STORAGE_KEY,
      JSON.stringify({ 'hide-module': 'hidden' })
    );
    resetSandboxModuleOverridesCache();
    renderReference();

    const notHideableTable = screen.getByRole('table', {
      name: /Not hideable: modules whose switch changes nothing/i,
    });
    const row = within(rowFor(notHideableTable, 'hide-module'));
    expect(row.getByText('Active')).toBeTruthy();
    expect(row.queryByText('Hidden')).toBeNull();
  });

  it('maps every registered module and only registered neighbours', () => {
    const registered = new Set<string>(APP_MODULES.map((module) => module.id));

    for (const id of [...FRAMEWORK_MODULE_IDS, ...CONTENT_MODULE_IDS]) {
      const neighbours = MODULE_TALKS_TO[id];
      expect(neighbours, `${id} has no talks-to row`).toBeDefined();
      expect(neighbours).not.toContain(id);
      for (const neighbour of neighbours) {
        expect(registered.has(neighbour), `${id} names an unregistered ${neighbour}`).toBe(true);
      }
    }

    expect(Object.keys(MODULE_TALKS_TO).length).toBe(FRAMEWORK_MODULE_IDS.length + CONTENT_MODULE_IDS.length);
  });

  it('shows a module\'s neighbours on its row, and an em dash when it has none', () => {
    renderReference();

    const frameworkTable = screen.getByRole('table', {
      name: /Framework modules: plumbing the shell ships/i,
    });
    const importExportRow = within(rowFor(frameworkTable, 'importExport'));
    // The hub mounts the CSV importer and names it in `IMPORTER_MODULE_FLAGS`.
    expect(importExportRow.getByText('csv-importer')).toBeTruthy();

    const contentTable = screen.getByRole('table', {
      name: /Content modules: screens and feature packs/i,
    });
    const judgeRow = within(rowFor(contentTable, 'judge'));
    expect(judgeRow.getByText('—')).toBeTruthy();
  });
});
