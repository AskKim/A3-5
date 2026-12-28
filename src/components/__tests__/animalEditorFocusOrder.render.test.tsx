// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * FOCUS-TAB-ORDER-FIX: focus, scroll and Tab reach for the Add/Edit Rabbit dialog warnings and
 * the Breed list.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const speciesProfile = makeSpeciesProfile('Rabbit');

function renderEditor(speciesAnimals: ReturnType<typeof makeAnimal>[] = []) {
  const onSave = vi.fn(async () => 'a-new');
  const onClose = vi.fn();
  render(
    <AnimalEditorModal
      initialAnimal={null}
      speciesProfile={speciesProfile}
      speciesAnimals={speciesAnimals}
      speciesCages={[]}
      animalCareLogs={[]}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={onSave}
      onDelete={vi.fn(async () => undefined)}
      onClose={onClose}
    />
  );
  return { onSave, onClose };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('FOCUS-ADD-RABBIT-1 duplicate ear-number warning', () => {
  it('moves focus and scrolls to the warning, and a second Save press does not save past it', async () => {
    const scrollSpy = vi.fn();
    const originalScrollIntoView = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      'scrollIntoView'
    );
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollSpy,
    });
    try {
      const peer = makeAnimal('a-peer', {
        name: 'Copper Creek Blaze',
        sex: 'Female',
        tattoo: 'NZR-302',
        breed: 'New Zealand',
      });
      const { onSave } = renderEditor([peer]);
      fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'New Kit' } });
      fireEvent.click(screen.getByRole('button', { name: 'Buck' }));
      fireEvent.change(screen.getByLabelText('Ear Number'), { target: { value: 'NZR-302' } });
      fireEvent.change(screen.getByLabelText('Breed'), { target: { value: 'New Zealand' } });
      const save = screen.getByRole('button', { name: 'Save Rabbit' });
      save.focus();
      fireEvent.click(save);

      expect(screen.getByRole('alert').textContent).toContain(
        'Tattoo NZR-302 is already used by Copper Creek Blaze. Save anyway?'
      );
      expect(scrollSpy).toHaveBeenCalled();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Save anyway' }));

      fireEvent.click(save);
      await act(async () => {});
      expect(onSave).not.toHaveBeenCalled();
    } finally {
      if (originalScrollIntoView) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    }
  });
});

describe('FOCUS-ADD-RABBIT-4 blank-breed skeleton save', () => {
  it('saves a blank-breed skeleton in one press without a Go Back choice', async () => {
    const { onSave } = renderEditor();
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Blank Kit' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('button', { name: 'Go Back' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save Anyway' })).toBeNull();
  });
});

describe('FOCUS-ADD-RABBIT-3 unsaved-changes ask', () => {
  it('moves focus into the ask row on Escape and returns it to the edited field on Keep editing', () => {
    const { onClose } = renderEditor();
    const name = screen.getByLabelText('Animal Name *') as HTMLInputElement;
    name.focus();
    fireEvent.change(name, { target: { value: 'Changed' } });
    fireEvent.keyDown(document, { key: 'Escape' });

    const askRow = screen.getByText(/Close without saving\?/).parentElement as HTMLElement;
    expect(askRow.contains(document.activeElement)).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    const keep = screen.getByRole('button', { name: 'Keep editing' });
    keep.focus();
    fireEvent.click(keep);
    expect(document.activeElement).toBe(name);
  });
});

describe('FOCUS-ADD-RABBIT-2 Breed list and Escape', () => {
  it('closes the open Breed list on Escape before the dialog handles Escape', () => {
    const { onClose } = renderEditor();
    const name = screen.getByLabelText('Animal Name *');
    name.focus();
    fireEvent.change(name, { target: { value: 'Changed' } });
    const toggle = document.querySelector('[data-testid$="-breed-toggle"]') as HTMLElement;
    fireEvent.click(toggle);
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.keyDown(document.activeElement ?? name, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.queryByText(/Close without saving\?/)).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document.activeElement ?? name, { key: 'Escape' });
    expect(screen.getByText(/Close without saving\?/)).toBeTruthy();
  });
});
