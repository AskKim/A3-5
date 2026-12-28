// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The binder options bar, divider-tab controls, and ink-saver toggle.
 */

import { useRef } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildDefaultBinderOptions } from '../../domain/binder';
import type { Animal } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  BinderOptionsPanel,
  Ink,
  Tabs,
  ink,
  type BinderInkToggleProps,
} from '../print-preview/BinderOptionsPanel';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const baseOptions = buildDefaultBinderOptions(makeEmptySnapshot().settings);

beforeEach(() => {
  setSandboxModuleOverride('binder', 'active');
  resetSandboxModuleOverridesCache();
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  window.localStorage.clear();
});

describe('BinderOptionsPanel', () => {
  it('renders nothing without options or a change handler', () => {
    const { container } = render(<BinderOptionsPanel />);
    expect(container.textContent).toBe('');
    const handler = vi.fn();
    const withOptions = render(<BinderOptionsPanel binderPrintOptions={baseOptions} />);
    expect(withOptions.container.textContent).toBe('');
    const withHandler = render(<BinderOptionsPanel onChangeBinderPrintOptions={handler} />);
    expect(withHandler.container.textContent).toBe('');
    expect(handler).not.toHaveBeenCalled();
  });

  it('changes color mode, archive inclusion, pedigree depth, and section switches', () => {
    const onChange = vi.fn();
    render(
      <BinderOptionsPanel
        binderArchivedCount={3}
        binderPrintOptions={baseOptions}
        onChangeBinderPrintOptions={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ink Saver (B&W)' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...baseOptions, colorMode: 'ink_saver' });

    fireEvent.click(screen.getByRole('button', { name: 'Farm Colors (White Paper)' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...baseOptions, colorMode: 'color' });

    expect(screen.getByText('Include Archived / Sold / Deceased (3)')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Include Archived / Sold / Deceased (3)'));
    expect(onChange).toHaveBeenLastCalledWith({ ...baseOptions, includeArchived: true });

    fireEvent.click(screen.getByRole('button', { name: '5G' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...baseOptions, generations: 5 });

    const toggles: Array<[string, keyof typeof baseOptions]> = [
      ['Cover & Signature Page', 'includeCoverAndSignature'],
      ['Index, Schedule & Memo', 'includeSpeciesOverview'],
      ['Photos & Captions', 'includePhotos'],
      ['Medical & Litters', 'includeHealthAndLitters'],
      ['Shows, Reg # & Relatives', 'includeShowsAndKinship'],
    ];
    for (const [label, key] of toggles) {
      onChange.mockClear();
      fireEvent.click(screen.getByLabelText(label));
      expect(onChange).toHaveBeenLastCalledWith({ ...baseOptions, [key]: !baseOptions[key] });
    }

    const note = screen.getByLabelText('Optional breeder contact or sale transfer note');
    fireEvent.change(note, { target: { value: 'Call Kim' } });
    expect(onChange).toHaveBeenLastCalledWith({ ...baseOptions, breederTransferNote: 'Call Kim' });

    cleanup();
    const inkMode = render(
      <BinderOptionsPanel
        binderPrintOptions={{ ...baseOptions, colorMode: 'ink_saver', generations: 6 }}
        onChangeBinderPrintOptions={vi.fn()}
      />
    );
    expect(inkMode.container.querySelector('[aria-pressed="true"]')).toBeTruthy();
  });

  it('names the cages section only when the cages module is active, and hides the note field when cover is off', () => {
    const onChange = vi.fn();
    render(
      <BinderOptionsPanel
        binderPrintOptions={{ ...baseOptions, includeCoverAndSignature: false }}
        onChangeBinderPrintOptions={onChange}
      />
    );
    expect(screen.getByText('Index, Schedule & Memo')).toBeTruthy();
    expect(screen.queryByLabelText('Optional breeder contact or sale transfer note')).toBeNull();

    setSandboxModuleOverride('cages', 'active');
    resetSandboxModuleOverridesCache();
    cleanup();
    render(
      <BinderOptionsPanel binderPrintOptions={baseOptions} onChangeBinderPrintOptions={onChange} />
    );
    expect(screen.getByText('Index, Schedule, Cages & Memo')).toBeTruthy();
  });
});

describe('Binder divider tabs', () => {
  const animals: Animal[] = [makeAnimal('a1', { sex: 'Female' }), makeAnimal('a2', { sex: 'Male' })];

  it('groups by breed or sex and reports the html fragment; unmount clears it', () => {
    const onHtml = vi.fn();
    const { unmount } = render(<Tabs animals={animals} base="<html><body>Binder</body></html>" onHtml={onHtml} />);
    expect(screen.getByRole('status').textContent).toContain('1 tab · 2 animals');

    const select = screen.getByLabelText('Group divider tabs by');
    expect((select as HTMLSelectElement).value).toBe('breed');
    fireEvent.change(select, { target: { value: 'sex' } });
    expect((select as HTMLSelectElement).value).toBe('sex');

    onHtml.mockClear();
    fireEvent.click(screen.getByLabelText('Print Divider Tabs'));
    expect(onHtml).toHaveBeenLastCalledWith(expect.stringContaining('Binder'));
    expect(screen.getByRole('status').textContent).toMatch(/\((Male: 1, Female: 1|Female: 1, Male: 1)\)/);

    fireEvent.click(screen.getByLabelText('Print Divider Tabs'));
    expect(onHtml).toHaveBeenLastCalledWith('');
    unmount();
    expect(onHtml).toHaveBeenLastCalledWith('');
  });

  it('offers a cage-section group only when the cages route is enabled', () => {
    render(<Tabs animals={animals} base="" onHtml={vi.fn()} />);
    expect(screen.queryByRole('option', { name: 'Cage section' })).toBeNull();
    cleanup();

    setSandboxModuleOverride('cages', 'active');
    resetSandboxModuleOverridesCache();
    render(<Tabs animals={animals} base="" onHtml={vi.fn()} />);
    expect(screen.getByRole('option', { name: 'Cage section' })).toBeTruthy();
  });
});

describe('Binder ink-saver', () => {
  function InkHarness() {
    const frameRef = useRef<HTMLIFrameElement | null>(null);
    const props: BinderInkToggleProps = { frame: frameRef };
    return (
      <>
        <Ink {...props} />
        <iframe title="print-frame" ref={frameRef} />
      </>
    );
  }

  it('adds and removes the ink-saver style on the print document and remembers the choice', () => {
    render(<InkHarness />);
    const frame = screen.getByTitle('print-frame') as HTMLIFrameElement;
    const doc = frame.contentDocument;
    expect(doc).not.toBeNull();
    const checkbox = screen.getByLabelText('Ink-Saver (Black & White)') as HTMLInputElement;
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
    expect(window.localStorage.getItem('pedigree.print.ink.v1')).toBe('1');
    expect(doc?.getElementById('workspace-ink-saver')?.textContent).toContain('print-color-adjust');

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(false);
    expect(window.localStorage.getItem('pedigree.print.ink.v1')).toBe('0');
    expect(doc?.getElementById('workspace-ink-saver')).toBeNull();
  });

  it('starts on from stored preference and survives blocked storage writes', () => {
    window.localStorage.setItem('pedigree.print.ink.v1', '1');
    render(<InkHarness />);
    const checkbox = screen.getByLabelText('Ink-Saver (Black & White)') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);

    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    try {
      fireEvent.click(checkbox);
      expect(checkbox.checked).toBe(false);
    } finally {
      setItem.mockRestore();
    }
  });

  it('alias ink() injects the style only when the print document has it', () => {
    const doc = document.implementation.createHTMLDocument('print');
    expect(ink('<html><head></head><body>x</body></html>', doc)).toBe(
      '<html><head></head><body>x</body></html>'
    );
    const style = doc.createElement('style');
    style.id = 'workspace-ink-saver';
    style.textContent = 'body{color:#000}';
    doc.head.appendChild(style);
    expect(ink('<html><head></head><body>x</body></html>', doc)).toContain(
      '<style id="workspace-ink-saver">body{color:#000}</style></head>'
    );
    expect(ink('<body>x</body>', doc)).toContain('<style id="workspace-ink-saver">');
  });
});
