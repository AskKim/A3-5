// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The ARBA suggestions in the animal editor: rabbit breeds and mutt types in the breed list, the
 * chosen breed's varieties plus `Broken <base>` in the variety list, and the Broken-parent warning
 * that never blocks a save.
 */

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorSpeciesFields } from '../animalEditor/AnimalEditorSpeciesFields';
import { evaluateSpeciesCagesOccupancy } from '../../domain/alerts';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const speciesProfile = makeSpeciesProfile('Rabbit');
const cageSummary = evaluateSpeciesCagesOccupancy([], [], speciesProfile.name);

function renderFields(overrides: Partial<Parameters<typeof AnimalEditorSpeciesFields>[0]> = {}) {
  return render(
    <AnimalEditorSpeciesFields
      speciesProfile={speciesProfile}
      speciesCages={[]}
      cagesOccupancySummary={cageSummary}
      matchedCageEval={null}
      liveCageCapacityWarning={null}
      baseId="editor"
      breed="Holland Lop"
      setBreed={vi.fn()}
      variety="Broken Black"
      setVariety={vi.fn()}
      cageLocation=""
      setCageLocation={vi.fn()}
      setPendingCapacityWarning={vi.fn()}
      {...overrides}
    />
  );
}

function StatefulBreedFields() {
  const [breed, setBreed] = useState('');
  return (
    <AnimalEditorSpeciesFields
      speciesProfile={speciesProfile}
      speciesCages={[]}
      cagesOccupancySummary={cageSummary}
      matchedCageEval={null}
      liveCageCapacityWarning={null}
      baseId="editor"
      breed={breed}
      setBreed={setBreed}
      variety=""
      setVariety={vi.fn()}
      cageLocation=""
      setCageLocation={vi.fn()}
      setPendingCapacityWarning={vi.fn()}
    />
  );
}

function box(top: number, bottom: number): DOMRect {
  return {
    top,
    bottom,
    height: bottom - top,
    left: 0,
    right: 390,
    width: 390,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

const originalInnerHeight = window.innerHeight;

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty('--kb-inset');
  document.documentElement.style.removeProperty('--kb-offset-top');
  delete document.documentElement.dataset.kbOpen;
  Reflect.deleteProperty(window, 'visualViewport');
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: originalInnerHeight,
  });
});

describe('AnimalEditorSpeciesFields ARBA suggestions', () => {
  it('lists ARBA breeds and every mutt type in the breed listbox', () => {
    renderFields({ breed: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
    const values = screen.getAllByRole('option').map((o) => o.textContent?.trim());

    expect(values).toContain('Holland Lop');
    expect(values).toContain('Mutt - Meat Type');
    expect(values).toContain('Mutt - Wool Type');
  });

  it('MUTT-BREEDS-TOP-1 pins the four Mutt breeds above the named breeds in Add/Edit Rabbit', () => {
    renderFields({ breed: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
    const values = screen.getAllByRole('option').map((option) => option.textContent?.trim());

    expect(values.slice(0, 4)).toEqual([
      'Mutt - Meat Type',
      'Mutt - Pet Type',
      'Mutt - Giant Type',
      'Mutt - Wool Type',
    ]);
    expect(values[4]).toBe('American');
  });

  it('offers the chosen breed varieties and Broken bases in the variety picker', () => {
    renderFields({ variety: '' });
    fireEvent.focus(screen.getByLabelText('Variety / Color'));
    const values = screen.getAllByRole('option').map((o) => o.textContent?.trim());

    expect(values).toContain('Chestnut Agouti');
    expect(values).toContain('Broken Black');
    expect(values.some((value) => /tri-color/i.test(value ?? '') && value?.startsWith('Broken '))).toBe(false);
  });

  it('warns when a Broken animal has two solid parents, and stays silent otherwise', () => {
    renderFields({ sireVariety: 'Black', damVariety: 'Blue' });
    expect(screen.getByText(/Both parents are recorded as non-Broken/)).toBeTruthy();

    cleanup();
    renderFields({ sireVariety: 'Broken Black', damVariety: 'Blue' });
    expect(screen.queryByText(/Both parents are recorded as non-Broken/)).toBeNull();
  });

  it('still renders when the species has no ARBA list', () => {
    renderFields({ speciesProfile: makeSpeciesProfile('Alpaca'), breed: 'Suri', variety: 'White' });
    expect(screen.getByLabelText('Breed')).toBeTruthy();
    expect(screen.queryByText(/Both parents are recorded as non-Broken/)).toBeNull();
  });
});

describe('AnimalEditorSpeciesFields Breed picker', () => {
  it('opens the breed list from the arrow, dismisses it and opens it again', () => {
    renderFields({ breed: '' });
    const input = screen.getByRole('combobox', { name: 'Breed' });
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
    expect(screen.getByRole('listbox', { name: 'Breed options' })).toBeTruthy();
    expect(input.getAttribute('aria-expanded')).toBe('true');

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
    expect(screen.getByRole('listbox', { name: 'Breed options' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close Breed options' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('chooses a breed from the list and closes it', () => {
    const setBreed = vi.fn();
    renderFields({ breed: '', setBreed });
    fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
    fireEvent.click(screen.getByRole('option', { name: 'Holland Lop' }));
    expect(setBreed).toHaveBeenCalledWith('Holland Lop');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes on Escape and opens again from the arrow', () => {
    renderFields({ breed: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
    const input = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
    expect(screen.getByRole('listbox', { name: 'Breed options' })).toBeTruthy();
  });

  it('filters the list as the keeper types', () => {
    render(<StatefulBreedFields />);
    const input = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.change(input, { target: { value: 'Holland' } });
    const listbox = screen.getByRole('listbox', { name: 'Breed options' });
    const options = within(listbox)
      .getAllByRole('option')
      .map((o) => o.textContent?.trim());
    expect(options).toContain('Holland Lop');
    expect(options).not.toContain('Rex');
  });

  it('keeps the open breed options out of the Tab order (R3-3)', () => {
    renderFields({ breed: '' });
    const input = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.focus(input);
    const listbox = screen.getByRole('listbox', { name: 'Breed options' });
    const options = within(listbox).getAllByRole('option');
    expect(options.length).toBeGreaterThan(50);
    expect(listbox.getAttribute('tabindex')).toBe('-1');
    expect(options.every((option) => option.tabIndex === -1)).toBe(true);

    const tabbable = Array.from(
      document.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]'
      )
    ).filter(
      (el) =>
        !el.hasAttribute('disabled') &&
        el.tabIndex >= 0 &&
        !(el.closest('[hidden]') || el.closest('[aria-hidden="true"]'))
    );
    const breedIndex = tabbable.indexOf(input);
    const varietyIndex = tabbable.indexOf(screen.getByLabelText('Variety / Color'));
    expect(
      tabbable
        .slice(breedIndex + 1, varietyIndex)
        .map((el) => el.getAttribute('aria-label') || el.textContent?.trim())
    ).toEqual(['Close Breed options']);
  });

  it('opens from the arrow without focusing the text input (BREED-PICKER-IOS-1)', () => {
    renderFields({ breed: '' });
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const arrow = screen.getByRole('button', { name: 'Open Breed options' });
    fireEvent.pointerDown(arrow);
    fireEvent.click(arrow);
    expect(screen.getByRole('listbox', { name: 'Breed options' })).toBeTruthy();
    expect(document.activeElement).not.toBe(input);
  });

  it('keeps the list in view rather than the input when the keyboard is up (BREED-PICKER-IOS-1)', () => {
    const scrollSpy = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollSpy,
    });
    document.documentElement.style.setProperty('--kb-inset', '300px');
    document.documentElement.dataset.kbOpen = 'true';
    try {
      renderFields({ breed: '' });
      const input = screen.getByRole('combobox', { name: 'Breed' });
      fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
      const listbox = screen.getByRole('listbox', { name: 'Breed options' });
      expect(scrollSpy.mock.instances).toContain(listbox);
      expect(scrollSpy.mock.instances).not.toContain(input);
      expect(scrollSpy).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    } finally {
      if (originalScrollIntoView) {
        Object.defineProperty(Element.prototype, 'scrollIntoView', {
          configurable: true,
          writable: true,
          value: originalScrollIntoView,
        });
      } else {
        delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      }
      document.documentElement.style.removeProperty('--kb-inset');
      delete document.documentElement.dataset.kbOpen;
    }
  });

  it('keeps the Variety list anchored to its field and clear of the footer through keyboard close and dialog scroll (VARIETY-LIST-KEYBOARD-JUMP-1)', async () => {
    const viewportListeners = new Map<string, () => void>();
    const viewport = {
      height: 504,
      offsetTop: 40,
      addEventListener: vi.fn((type: string, listener: () => void) => {
        viewportListeners.set(type, listener);
      }),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    const root = document.documentElement;
    root.style.setProperty('--kb-inset', '300px');
    root.style.setProperty('--kb-offset-top', '40px');
    root.dataset.kbOpen = 'true';

    const { container } = render(
      <div role="dialog" aria-label="Add Rabbit Record">
        <div data-testid="dialog-scroller" style={{ overflowY: 'auto' }}>
          <AnimalEditorSpeciesFields
            speciesProfile={speciesProfile}
            speciesCages={[]}
            cagesOccupancySummary={cageSummary}
            matchedCageEval={null}
            liveCageCapacityWarning={null}
            baseId="editor"
            breed="Holland Lop"
            setBreed={vi.fn()}
            variety="Broken Blue"
            setVariety={vi.fn()}
            cageLocation=""
            setCageLocation={vi.fn()}
            setPendingCapacityWarning={vi.fn()}
          />
        </div>
        <div data-dialog-footer="">
          <button type="button">Cancel</button>
          <button type="button">Save Rabbit</button>
        </div>
      </div>
    );
    const input = screen.getByLabelText('Variety / Color') as HTMLInputElement;
    const field = input.parentElement as HTMLElement;
    const scroller = screen.getByTestId('dialog-scroller');
    const footer = container.querySelector('[data-dialog-footer]') as HTMLElement;
    Object.defineProperty(field, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(360, 402),
    });
    Object.defineProperty(scroller, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(100, 470),
    });
    Object.defineProperty(footer, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(470, 510),
    });

    fireEvent.focus(input);
    const listbox = screen.getByRole('listbox', { name: 'Variety / Color options' });
    expect(listbox.parentElement).toBe(field);
    expect(listbox.getAttribute('data-placement')).toBe('top');

    root.style.removeProperty('--kb-inset');
    root.style.removeProperty('--kb-offset-top');
    delete root.dataset.kbOpen;
    viewport.height = 844;
    viewport.offsetTop = 0;
    scroller.scrollTop = 180;
    Object.defineProperty(field, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(120, 162),
    });
    Object.defineProperty(scroller, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(80, 700),
    });
    Object.defineProperty(footer, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(700, 740),
    });
    act(() => {
      viewportListeners.get('resize')?.();
      fireEvent.scroll(scroller);
    });
    await act(async () => {
      await new Promise<void>((resolve) =>
        window.requestAnimationFrame(() => resolve())
      );
    });

    const after = screen.getByRole('listbox', { name: 'Variety / Color options' });
    expect(after).toBe(listbox);
    expect(after.parentElement).toBe(field);
    expect(after.getAttribute('data-placement')).toBe('bottom');
    expect(after.className).toContain('top-full');
    const maxHeight = Number.parseFloat((after as HTMLElement).style.maxHeight);
    expect(maxHeight).toBeLessThanOrEqual(222);
    expect(162 + 4 + maxHeight).toBeLessThanOrEqual(700);
  });

  it('caps the list at five rows and opens upward when there is no room below (BREED-PICKER-IOS-1)', () => {
    const originalRect = Element.prototype.getBoundingClientRect;
    const rect = {
      top: 250,
      bottom: 292,
      left: 16,
      right: 374,
      width: 358,
      height: 42,
      x: 16,
      y: 250,
      toJSON: () => ({}),
    } as DOMRect;
    Element.prototype.getBoundingClientRect = () => rect;
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });
    try {
      renderFields({ breed: '' });
      fireEvent.click(screen.getByRole('button', { name: 'Open Breed options' }));
      const listbox = screen.getByRole('listbox', { name: 'Breed options' });
      expect(listbox.getAttribute('data-placement')).toBe('top');
      expect(listbox.style.maxHeight).toBe('222px');
      expect(listbox.className).toContain('overflow-y-auto');
      expect(listbox.className).toContain('overscroll-contain');
    } finally {
      Element.prototype.getBoundingClientRect = originalRect;
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }
  });
});
