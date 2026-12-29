// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Engine extraction readiness panel is the one part of the Hide Module Helper page that reports
 * instead of switching, so the suite checks exactly that: it folds away as the page's fourth
 * disclosure, it renders the report module's own rows rather than a copy of them, and it offers no
 * control and no write — nothing to press, copy or flip.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildAdminHiderHelperProps } from '../../app/adminViewHost';
import { EngineExtractionSection } from '../EngineExtractionSection';
import { HideModuleHelperPage } from '../HideModuleHelperPage';
import {
  describeEngineExtraction,
  EXTRACTION_PROOF_GATES,
  EXTRACTION_SURFACES,
  summarizeEngineExtraction,
} from '../../app/engineExtractionReport';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

const PANEL_TABLE = /packages meant to leave this app/i;
const PANEL_LABEL = 'Engine extraction readiness';

describe('EngineExtractionSection', () => {
  it('folds away as the helper page\'s fourth disclosure, closed until asked', () => {
    render(<HideModuleHelperPage hiderHelper={buildAdminHiderHelperProps()} />);

    const toggle = screen.getByRole('button', { name: PANEL_LABEL });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('engine-extraction-body');
    expect(screen.queryByRole('table', { name: PANEL_TABLE })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('table', { name: PANEL_TABLE })).toBeTruthy();

    // Opening the report leaves the three switch surfaces alone: it is a fourth thing, not a mode.
    expect(
      screen.getByRole('button', { name: 'Module reference' }).getAttribute('aria-expanded')
    ).toBe('false');
    expect(
      screen.getByRole('button', { name: 'The switch' }).getAttribute('aria-expanded')
    ).toBe('false');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('table', { name: PANEL_TABLE })).toBeNull();
  });

  it('renders every surface the report names, in its order, with its proving gate', () => {
    render(<EngineExtractionSection engineExtraction={buildAdminHiderHelperProps().engineExtraction} />);

    const table = screen.getByRole('table', { name: PANEL_TABLE });
    const rowHeaders = within(table).getAllByRole('rowheader');
    expect(rowHeaders.map((row) => row.textContent)).toEqual(
      EXTRACTION_SURFACES.map((surface) => surface.path)
    );
    for (const surface of EXTRACTION_SURFACES) {
      expect(within(table).getAllByText(surface.provenBy).length).toBeGreaterThan(0);
    }
  });

  it('counts from the report instead of hard-coding a figure', () => {
    render(<EngineExtractionSection engineExtraction={buildAdminHiderHelperProps().engineExtraction} />);
    const summary = summarizeEngineExtraction();

    // The sentences are the report's, so a count that changes in the chart changes here too.
    for (const sentence of describeEngineExtraction()) {
      expect(screen.getByText(sentence)).toBeTruthy();
    }
    expect(
      screen.getByText(`${summary.surfaceCount} packages are meant to leave`, { exact: false })
    ).toBeTruthy();
    expect(
      screen.getByText(`${summary.reusableModules.length} of the chart's modules`, { exact: false })
    ).toBeTruthy();
    expect(screen.getByText(String(summary.contentModules.length) + ' are livestock screens', { exact: false })).toBeTruthy();
  });

  it('counts sandbox overrides so its hidden figure matches the switch list', () => {
    setSandboxModuleOverride('memo', 'hidden');
    const base = summarizeEngineExtraction();
    render(<EngineExtractionSection engineExtraction={buildAdminHiderHelperProps().engineExtraction} />);

    expect(
      screen.getByText(
        `${base.activeModules - 1} modules are on and ${base.hiddenModules + 1} hidden today`,
        { exact: false }
      )
    ).toBeTruthy();
  });

  it('names the gates, because readiness is a fact about the tree and not about the panel', () => {
    render(<EngineExtractionSection engineExtraction={buildAdminHiderHelperProps().engineExtraction} />);

    for (const gate of EXTRACTION_PROOF_GATES) {
      // A gate also appears in the table's "Proved by" column, so look for the command block.
      expect(
        screen.getAllByText(gate).some((node) => node.tagName === 'CODE')
      ).toBe(true);
    }
    expect(
      screen.getByText(/run them and read their output/i)
    ).toBeTruthy();
  });

  it('offers nothing to press, copy or flip — it is a report', () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<EngineExtractionSection engineExtraction={buildAdminHiderHelperProps().engineExtraction} />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('combobox')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('stays read-only when opened on the page, never reaching the clipboard', () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<HideModuleHelperPage hiderHelper={buildAdminHiderHelperProps()} />);
    fireEvent.click(screen.getByRole('button', { name: PANEL_LABEL }));
    fireEvent.click(screen.getByRole('button', { name: PANEL_LABEL }));

    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
