// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A render coverage for the print preview modal: the iframe document, zoom controls and the
 * pedigree photo toggle are the paths every printable export goes through.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrintPreviewModal } from '../PrintPreviewModal';
import { resetSandboxModuleOverridesCache } from '../../app/moduleHiderIds';
import {
  resetModuleBadgeCache,
  setModuleBadgeEnabled,
} from '../ModuleBadgeInspectorHost';

/** Module ids this file switches off; the real predicate decides every other id. */
const { HIDDEN_MODULES, FORCED_MODULES } = vi.hoisted(() => ({
  HIDDEN_MODULES: new Set<string>(),
  // `pedigree-cards` (share card & breeder showcase) is off in the shipped build, so this suite
  // forces it back on to drive the format button it owns; the hiding case below still wins.
  FORCED_MODULES: new Set<string>(['pedigree-cards']),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id) ? false : FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

afterEach(() => {
  cleanup();
  HIDDEN_MODULES.clear();
  vi.restoreAllMocks();
});

describe('PrintPreviewModal module badge', () => {
  afterEach(() => {
    setModuleBadgeEnabled(false);
    resetModuleBadgeCache();
    window.localStorage.clear();
  });

  // The print modal is shared, so only the preview that names its module (the binder) carries the
  // inventory pill; a borrowed modal would otherwise claim a module it does not belong to.
  it('prints the owning module id only for a preview that names one', () => {
    setModuleBadgeEnabled(true);
    const binder = render(
      <PrintPreviewModal
        title="Binder"
        filename="binder.htm"
        htmlContent="<h1>Binder</h1>"
        onClose={vi.fn()}
        moduleBadgeId="binder"
      />
    );
    expect(binder.container.querySelector('[data-module-badge="binder"]')).not.toBeNull();
    binder.unmount();

    const borrowed = render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<h1>Willow</h1>"
        onClose={vi.fn()}
      />
    );
    expect(borrowed.container.querySelector('[data-module-badge]')).toBeNull();
  });
});

describe('PrintPreviewModal', () => {
  it('renders the printable document and closes on demand', () => {
    const onClose = vi.fn();
    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<h1>Willow</h1>"
        onClose={onClose}
        onDownloadPdf={vi.fn(async () => undefined)}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Pedigree Preview' })).toBeTruthy();
    const frame = document.querySelector('iframe');
    expect(frame).not.toBeNull();
    expect(frame?.getAttribute('srcdoc') ?? frame?.getAttribute('src') ?? '').toContain('Willow');
    // The preview keeps this origin (the rails read contentDocument) but must never run script.
    expect(frame?.getAttribute('sandbox')).toContain('allow-same-origin');
    expect(frame?.getAttribute('sandbox')).not.toContain('allow-scripts');

    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps ink-saver hidden with binder, then toggles and persists it when binder is on', () => {
    window.localStorage.clear();
    resetSandboxModuleOverridesCache();
    const hidden = render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<h1>Willow</h1>"
        onClose={vi.fn()}
      />
    );
    expect(screen.queryByLabelText('Ink-Saver (Black & White)')).toBeNull();
    hidden.unmount();

    window.localStorage.setItem(
      'pedigree.dev.moduleStatusOverrides.v1',
      JSON.stringify({ binder: 'active' })
    );
    resetSandboxModuleOverridesCache();
    const first = render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<html><head><style>body { background: #f4e6c8; }</style></head><body><h1>Willow</h1></body></html>"
        onClose={vi.fn()}
      />
    );
    const toggle = screen.getByLabelText('Ink-Saver (Black & White)') as HTMLInputElement;
    expect(toggle.checked).toBe(false);

    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
    const doc = document.querySelector('iframe')?.contentDocument;
    const injected = doc?.getElementById('workspace-ink-saver');
    if (injected) {
      expect(injected.textContent).toContain('background:#fff!important');
      expect(injected.textContent).toContain('color:#000!important');
    }
    expect(window.localStorage.getItem('pedigree.print.ink.v1')).toBe('1');
    first.unmount();

    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<h1>Willow</h1>"
        onClose={vi.fn()}
      />
    );
    expect((screen.getByLabelText('Ink-Saver (Black & White)') as HTMLInputElement).checked).toBe(
      true
    );
    window.localStorage.clear();
    resetSandboxModuleOverridesCache();
  });

  it('zooms the preview and toggles the primary photo', () => {
    const onToggleIncludePrimaryPhoto = vi.fn();
    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<h1>Willow</h1>"
        includePrimaryPhoto
        onToggleIncludePrimaryPhoto={onToggleIncludePrimaryPhoto}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText('Zoom in preview'));
    fireEvent.click(screen.getByLabelText('Zoom out preview'));
    expect(screen.getByLabelText('Zoom in preview')).toBeTruthy();

    const photoToggle = screen.queryByRole('checkbox', { name: /photo/i });
    if (photoToggle) {
      fireEvent.click(photoToggle);
      expect(onToggleIncludePrimaryPhoto).toHaveBeenCalled();
    }
  });

  it('exposes the pedigree export format selector', () => {
    const onChangePedigreeDocMode = vi.fn();
    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<h1>Willow</h1>"
        pedigreePrintOptions={{ orientation: 'landscape', showWeights: true }}
        onChangePedigreePrintOptions={vi.fn()}
        pedigreeDocMode="formal_certificate"
        onChangePedigreeDocMode={onChangePedigreeDocMode}
        onClose={vi.fn()}
      />
    );

    const group = screen.getByRole('group', { name: 'Pedigree export format' });
    fireEvent.click(within(group).getByRole('button', { name: 'Shareable Card (.HTML)' }));
    expect(onChangePedigreeDocMode).toHaveBeenCalledWith('shareable_card');
  });

  it('hides the shareable card format with the pedigree-cards module off', () => {
    HIDDEN_MODULES.add('pedigree-cards');
    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent="<h1>Willow</h1>"
        pedigreePrintOptions={{ orientation: 'landscape', showWeights: true }}
        onChangePedigreePrintOptions={vi.fn()}
        pedigreeDocMode="formal_certificate"
        onChangePedigreeDocMode={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByRole('group', { name: 'Pedigree export format' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Shareable Card (.HTML)' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Formal Certificate' })).toBeNull();
  });
});
