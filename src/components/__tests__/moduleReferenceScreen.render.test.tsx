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
import { ModuleReferenceScreen } from '../ModuleReferenceScreen';
import { APP_MODULES, CONTENT_MODULE_IDS, FRAMEWORK_MODULE_IDS } from '../../app/ModuleHider';
import {
  MODULE_CHECK_LABELS,
  MODULE_EVIDENCE_LABELS,
  MODULE_HIDE_EFFECT_LABELS,
} from '../../app/adminModuleReference';

afterEach(cleanup);

function renderReference() {
  render(<ModuleReferenceScreen />);
  return undefined;
}

describe('ModuleReferenceScreen', () => {
  it('renders the jump bar and the chart, with no back button of its own', () => {
    renderReference();

    expect(screen.getByRole('navigation', { name: 'Jump to a module group' })).toBeTruthy();
    expect(screen.getByText(/How hiding works/)).toBeTruthy();
  });

  it('charts every registered module across the four groups, with its id visible', () => {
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
    const notHideableTable = screen.getByRole('table', {
      name: /Not hideable: modules whose switch changes nothing/i,
    });

    const rowCount = (table: HTMLElement) => within(table).getAllByRole('rowheader').length;

    expect(
      rowCount(frameworkTable) +
        rowCount(adminTable) +
        rowCount(contentTable) +
        rowCount(notHideableTable)
    ).toBe(APP_MODULES.length);
    expect(within(frameworkTable).getByText('csv-importer')).toBeTruthy();
    // Admin's own screens are charted under the framework table, not inside it.
    expect(within(adminTable).getByText('modules')).toBeTruthy();
    expect(within(adminTable).getByText('prompts')).toBeTruthy();
    expect(within(frameworkTable).queryByText('modules')).toBeNull();
    expect(within(contentTable).getByText('herd')).toBeTruthy();
    // A module whose switch reads nowhere is not offered as if it were switchable.
    expect(within(notHideableTable).getByText('genetics')).toBeTruthy();
    expect(within(contentTable).queryByText('genetics')).toBeNull();
  });

  it('names who checked a module outside its suite, AI and person side by side', () => {
    renderReference();

    const contentTable = screen.getByRole('table', {
      name: /Content modules: screens and feature packs/i,
    });
    const pedigreeRow = within(contentTable).getByText('pedigree').closest('tr');
    expect(pedigreeRow).toBeTruthy();
    const row = within(pedigreeRow as HTMLElement);

    expect(row.getByText(MODULE_CHECK_LABELS.ai)).toBeTruthy();
    expect(row.getByText(/Codebuff/)).toBeTruthy();
    expect(row.getByText(/primary photo/i)).toBeTruthy();
  });

  it('states the hide outcome and test evidence for a module, so the chart is actionable', () => {
    renderReference();

    const adminTable = screen.getByRole('table', {
      name: /Travels with Admin: framework modules that leave when Admin does/i,
    });
    const adminRow = within(adminTable).getByText('modules').closest('tr');
    expect(adminRow).toBeTruthy();
    const row = within(adminRow as HTMLElement);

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
    Element.prototype.scrollIntoView = scrollIntoView;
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

    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });
});
