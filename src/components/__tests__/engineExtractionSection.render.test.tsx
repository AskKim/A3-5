// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Engine extraction readiness disclosure is read-only reference, so the suite checks the three
 * things that would make it wrong or worse than read-only: the rows must be the framework inventory
 * joined to the live switch word, the section must offer no control that could write, and the page
 * must ship it folded like its three siblings.
 *
 * It also checks the page admits what is judgement: the folder-to-switch match is editorial, so the
 * column header and the caveat above the table have to say so, and the guard fails if they go.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EngineExtractionSection } from '../EngineExtractionSection';
import { HideModuleHelperPage } from '../HideModuleHelperPage';
import {
  AREA_READINESS_LABELS,
  AREA_SWITCH_MAPPING_NOTE,
  buildEngineExtractionRows,
  FRAMEWORK_AREAS,
  summarizeEngineExtraction,
} from '../../app/engineExtractionReport';
import { MODULE_STATUS } from '../../app/moduleHiderIds';

afterEach(cleanup);

function renderSection() {
  render(<EngineExtractionSection />);
}

function table() {
  return screen.getByRole('table', {
    name: /Engine extraction readiness: framework areas and the module switch this chart matches/i,
  });
}

describe('EngineExtractionSection', () => {
  it('charts every framework area with its layer and switch state', () => {
    renderSection();

    const chart = table();
    const rowHeaders = within(chart).getAllByRole('rowheader');
    expect(rowHeaders.length).toBe(FRAMEWORK_AREAS.length);

    for (const area of FRAMEWORK_AREAS) {
      const header = rowHeaders.find(
        (cell) => cell.querySelector('.font-mono')?.textContent === `${area.layer}/${area.id}`
      );
      expect(header, `no row for ${area.layer}/${area.id}`).toBeTruthy();
    }

    // The always-on rows say so in words, so the empty switch column cannot read as a bug.
    expect(within(chart).getAllByText(/No matched module — always ships/).length).toBe(
      FRAMEWORK_AREAS.filter((area) => area.switchModules.length === 0).length
    );
    // A switchable area prints the module id and its live word, not a hardcoded claim.
    const syncRow = rowHeaders
      .find((cell) => cell.querySelector('.font-mono')?.textContent === 'engine/sync')
      ?.closest('tr') as HTMLElement;
    expect(within(syncRow).getByText('p2p-sync')).toBeTruthy();
    expect(within(syncRow).getByText(MODULE_STATUS['p2p-sync'] === 'hidden' ? 'hidden' : 'active'))
      .toBeTruthy();
  });

  it('derives readiness from the live MODULE_STATUS rather than from prose', () => {
    renderSection();

    const expected = summarizeEngineExtraction(buildEngineExtractionRows());
    const summary = screen.getByText(/areas ·/);
    expect(summary.textContent).toContain(`${expected.areas} areas`);
    expect(summary.textContent).toContain(`${expected.engine} engine`);
    expect(summary.textContent).toContain(`${expected.features} feature packs`);
    expect(summary.textContent).toContain(`${expected.alwaysOn} always on`);

    const chart = table();
    const alwaysOnRows = within(chart)
      .getAllByRole('row')
      .filter((row) => within(row).queryByText(AREA_READINESS_LABELS['always-on']) !== null);
    expect(alwaysOnRows.length).toBe(expected.alwaysOn);
  });

  it('says the switch match is editorial, both in the column and above the table', () => {
    renderSection();

    const chart = table();
    expect(within(chart).getByRole('columnheader', { name: 'Switch (editorial)' })).toBeTruthy();
    expect(screen.getByText(AREA_SWITCH_MAPPING_NOTE)).toBeTruthy();
    expect(screen.getByText(/editorial judgement/)).toBeTruthy();
  });

  it('offers no control that could write or extract', () => {
    renderSection();

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.getByText(/writes nothing/)).toBeTruthy();
  });
});

describe('HideModuleHelperPage engine extraction disclosure', () => {
  it('ships folded, and the toggle opens and closes it like its siblings', () => {
    render(<HideModuleHelperPage />);

    const toggle = screen.getByRole('button', { name: 'Engine extraction readiness' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('table', { name: /Engine extraction readiness/i })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(table()).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('table', { name: /Engine extraction readiness/i })).toBeNull();
  });

  it('names its source and keeps the other three disclosures independent', () => {
    render(<HideModuleHelperPage />);

    expect(screen.getByText(/src\/app\/engineExtractionReport\.ts/)).toBeTruthy();

    const extractionToggle = screen.getByRole('button', { name: 'Engine extraction readiness' });
    fireEvent.click(extractionToggle);
    for (const name of ['Module reference', 'The switch', 'UI item switches']) {
      expect(screen.getByRole('button', { name }).getAttribute('aria-expanded')).toBe('false');
    }
  });

  it('adds no write control to the page', () => {
    render(<HideModuleHelperPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Engine extraction readiness' }));
    const extractionBody = table().closest('div') as HTMLElement;

    expect(within(extractionBody).queryAllByRole('checkbox')).toHaveLength(0);
    expect(within(extractionBody).queryAllByRole('textbox')).toHaveLength(0);
  });
});
