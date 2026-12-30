// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the binder option bar, divider tabs, ink-saver toggle
 * and print ink helper: every mutating callback, module gate, tab grouping and
 * frame load/unload cleanup.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BinderOptions } from '../../../domain/binder';
import { makeAnimal } from '../../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../../app/moduleHiderIds';

vi.mock('@app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@app/ModuleHider')>();
  return {
    ...actual,
    isAppRouteEnabled: () => true,
  };
});

import {
  BinderOptionsPanel,
  Ink,
  Tabs,
  ink,
  type BinderOptionsPanelProps,
} from '../BinderOptionsPanel';

const INK_KEY = 'pedigree.print.ink.v1';

const base: BinderOptions = {
  colorMode: 'color',
  includeArchived: false,
  generations: 3,
  includePhotos: true,
  includeCoverAndSignature: false,
  includeSpeciesOverview: true,
  includeHealthAndLitters: true,
  includeShowsAndKinship: true,
  breederTransferNote: '',
};

function PanelHarness({ initial = base, onChange }: { initial?: BinderOptions; onChange?: (next: BinderOptions) => void }) {
  const [options, setOptions] = useState(initial);
  return (
    <BinderOptionsPanel
      binderArchivedCount={2}
      binderPrintOptions={options}
      cagesEnabled
      onChangeBinderPrintOptions={(next) => {
        onChange?.(next);
        setOptions(next);
      }}
    />
  );
}

beforeEach(() => {
  localStorage.clear();
  clearSandboxModuleOverrides();
  setSandboxModuleOverride('binder', 'active');
  resetSandboxModuleOverridesCache();
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  localStorage.clear();
});

describe('BinderOptionsPanel', () => {
  it('renders nothing without options or a change handler', () => {
    const props: BinderOptionsPanelProps = {};
    const { container, rerender } = render(<BinderOptionsPanel {...props} />);
    expect(container.innerHTML).toBe('');
    rerender(<BinderOptionsPanel binderPrintOptions={base} />);
    expect(container.innerHTML).toBe('');
  });

  it('names the cages section only when cages are on, hides the note field without the cover, and marks the chosen ink mode pressed', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <BinderOptionsPanel
        binderPrintOptions={{ ...base, colorMode: 'ink_saver', generations: 6 }}
        onChangeBinderPrintOptions={onChange}
      />
    );
    expect(screen.queryByLabelText('Optional breeder contact or sale transfer note')).toBeNull();
    expect(screen.getByText('Index, Schedule & Memo')).toBeTruthy();
    expect(container.querySelector('[aria-pressed="true"]')).toBeTruthy();

    rerender(
      <BinderOptionsPanel
        binderPrintOptions={base}
        cagesEnabled
        onChangeBinderPrintOptions={onChange}
      />
    );
    expect(screen.getByText('Index, Schedule, Cages & Memo')).toBeTruthy();
  });

  it('is module-gated and returns when the binder override is active', () => {
    setSandboxModuleOverride('binder', null);
    resetSandboxModuleOverridesCache();
    const { container, rerender } = render(
      <BinderOptionsPanel binderPrintOptions={base} onChangeBinderPrintOptions={vi.fn()} />
    );
    expect(container.innerHTML).toBe('');

    setSandboxModuleOverride('binder', 'active');
    resetSandboxModuleOverridesCache();
    rerender(
      <BinderOptionsPanel binderPrintOptions={base} onChangeBinderPrintOptions={vi.fn()} />
    );
    expect(screen.getByLabelText(/Include Archived \/ Sold \/ Deceased/)).toBeTruthy();
  });

  it('updates every option through the host callback', () => {
    const onChange = vi.fn();
    render(<PanelHarness onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ink Saver (B&W)' }));
    expect(onChange.mock.calls.at(-1)?.[0]).toMatchObject({ colorMode: 'ink_saver' });

    fireEvent.click(screen.getByRole('button', { name: 'Farm Colors (White Paper)' }));
    expect(onChange.mock.calls.at(-1)?.[0]).toMatchObject({ colorMode: 'color' });

    fireEvent.click(screen.getByLabelText(/Include Archived/));
    expect(onChange.mock.calls.at(-1)?.[0]).toMatchObject({ includeArchived: true });

    fireEvent.click(screen.getByRole('button', { name: '4G' }));
    expect(onChange.mock.calls.at(-1)?.[0]).toMatchObject({ generations: 4 });

    const toggles = [
      ['Cover & Signature Page', 'includeCoverAndSignature', true],
      ['Index, Schedule, Cages & Memo', 'includeSpeciesOverview', false],
      ['Photos & Captions', 'includePhotos', false],
      ['Medical & Litters', 'includeHealthAndLitters', false],
      ['Shows, Reg # & Relatives', 'includeShowsAndKinship', false],
    ] as const;
    for (const [label, key, expected] of toggles) {
      fireEvent.click(screen.getByLabelText(label));
      expect(onChange.mock.calls.at(-1)?.[0][key]).toBe(expected);
    }

    const note = screen.getByLabelText('Optional breeder contact or sale transfer note');
    fireEvent.change(note, { target: { value: 'Contact Ada' } });
    expect(onChange.mock.calls.at(-1)?.[0]).toMatchObject({
      includeCoverAndSignature: true,
      breederTransferNote: 'Contact Ada',
    });
  });
});

describe('Tabs', () => {
  const animals = [
    makeAnimal('a1', { name: 'Bella', breed: 'New Zealand', sex: 'Female', cageLocation: 'A-1' }),
    makeAnimal('a2', { name: 'Thumper', breed: 'Rex', sex: 'Male', cageLocation: 'B-2' }),
  ];

  it('is module-gated, groups animals, inserts divider tabs and clears on unmount', async () => {
    setSandboxModuleOverride('binder', null);
    resetSandboxModuleOverridesCache();
    const { container, rerender } = render(<Tabs animals={animals} base="<html><body><p>x</p></body></html>" onHtml={vi.fn()} />);
    expect(container.innerHTML).toBe('');

    setSandboxModuleOverride('binder', 'active');
    resetSandboxModuleOverridesCache();
    const onHtml = vi.fn();
    rerender(<Tabs animals={animals} base="<html><body><p>x</p></body></html>" onHtml={onHtml} cagesEnabled />);

    expect(screen.getByText('2 tabs · 2 animals')).toBeTruthy();
    expect(onHtml).toHaveBeenLastCalledWith('');

    fireEvent.click(screen.getByLabelText('Print Divider Tabs'));
    await waitFor(() => expect(onHtml.mock.calls.at(-1)?.[0]).toContain('binder-divider-page'));
    expect(screen.getByText(/New Zealand: 1, Rex: 1/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Group divider tabs by'), { target: { value: 'sex' } });
    await waitFor(() => expect(onHtml.mock.calls.at(-1)?.[0]).toContain('Binder Divider &middot; Sex'));
    expect(screen.getByText(/Female: 1, Male: 1/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Group divider tabs by'), { target: { value: 'cageSection' } });
    await waitFor(() => expect(onHtml.mock.calls.at(-1)?.[0]).toContain('Binder Divider &middot; Cage Section'));
    expect(screen.getByText(/A-1: 1, B-2: 1/)).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Print Divider Tabs'));
    expect(onHtml.mock.calls.at(-1)?.[0]).toBe('');
  });

  it('offers a cage-section group only when the cages route is enabled', () => {
    render(<Tabs animals={animals} base="" onHtml={vi.fn()} />);
    expect(screen.queryByRole('option', { name: 'Cage section' })).toBeNull();
    cleanup();

    render(<Tabs animals={animals} base="" onHtml={vi.fn()} cagesEnabled />);
    expect(screen.getByRole('option', { name: 'Cage section' })).toBeTruthy();
  });

  it('handles a single animal and no animals status wording', () => {
    const { rerender } = render(
      <Tabs animals={[animals[0]]} base="<html><body></body></html>" onHtml={vi.fn()} />
    );
    expect(screen.getByText('1 tab · 1 animal')).toBeTruthy();
    rerender(<Tabs animals={[]} base="<html></html>" onHtml={vi.fn()} />);
    expect(screen.getByText('0 tabs · 0 animals')).toBeTruthy();
  });
});

function InkHarness() {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  return (
    <div>
      <iframe title="print-frame" ref={frameRef} />
      <Ink frame={frameRef} />
    </div>
  );
}

describe('Ink and ink helper', () => {
  it('toggles the ink-saver style into the frame document and removes it on cleanup', async () => {
    const { unmount } = render(<InkHarness />);
    const frame = screen.getByTitle('print-frame') as HTMLIFrameElement;
    await waitFor(() => expect(frame.contentDocument?.body).toBeTruthy());

    const toggle = screen.getByLabelText('Ink-Saver (Black & White)') as HTMLInputElement;
    expect(toggle.checked).toBe(false);

    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
    expect(frame.contentDocument?.getElementById('workspace-ink-saver')).toBeTruthy();
    expect(localStorage.getItem('pedigree.print.ink.v1')).toBe('1');

    fireEvent.click(toggle);
    expect(toggle.checked).toBe(false);
    expect(frame.contentDocument?.getElementById('workspace-ink-saver')).toBeNull();
    expect(localStorage.getItem('pedigree.print.ink.v1')).toBe('0');

    fireEvent.click(toggle);
    unmount();
    expect(frame.contentDocument?.getElementById('workspace-ink-saver')).toBeNull();
  });

  it('reads the saved ink preference and survives blocked storage', () => {
    localStorage.setItem('pedigree.print.ink.v1', '1');
    setSandboxModuleOverride('binder', 'active');
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { unmount } = render(<Ink frame={{ current: null }} />);
    expect((screen.getByLabelText('Ink-Saver (Black & White)') as HTMLInputElement).checked).toBe(
      false
    );
    unmount();
    getItem.mockRestore();
  });

  it('handles a missing frame, frame load, and storage write failure', async () => {
    render(<Ink frame={{ current: null }} />);
    const toggle = screen.getByLabelText('Ink-Saver (Black & White)') as HTMLInputElement;
    expect(() => fireEvent.click(toggle)).not.toThrow();
    expect(toggle.checked).toBe(true);
    cleanup();
    localStorage.removeItem(INK_KEY);

    const realSetItem = Storage.prototype.setItem;
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string
    ) {
      if (key === INK_KEY) throw new Error('quota');
      realSetItem.call(this, key, value);
    });
    const { unmount } = render(<InkHarness />);
    const frame = screen.getByTitle('print-frame') as HTMLIFrameElement;
    await waitFor(() => expect(frame.contentDocument?.body).toBeTruthy());
    fireEvent.click(screen.getByLabelText('Ink-Saver (Black & White)'));
    fireEvent.load(frame);
    await waitFor(() =>
      expect(frame.contentDocument?.getElementById('workspace-ink-saver')).toBeTruthy()
    );
    unmount();
    setItem.mockRestore();
  });

  it('injects the ink-saver style before </head> or at the start when no head exists', () => {
    const doc = document.implementation.createHTMLDocument('print');
    expect(ink('<html><head></head><body>x</body></html>', doc)).toBe(
      '<html><head></head><body>x</body></html>'
    );

    const style = doc.createElement('style');
    style.id = 'workspace-ink-saver';
    style.textContent = 'body{color:#000}';
    doc.head.appendChild(style);

    expect(ink('<html><head><title>T</title></head><body></body></html>', doc)).toContain(
      '<style id="workspace-ink-saver">body{color:#000}</style></head>'
    );
    expect(ink('<p>bare</p>', doc)).toMatch(/^<style id="workspace-ink-saver">/);
  });
});
