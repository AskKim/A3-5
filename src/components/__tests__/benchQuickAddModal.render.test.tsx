// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Bench Quick Add modal: the closed state, the draft it saves, the name-or-tattoo guard, the
 * litter picker that fills sire and birth date, the candidate lists, the optional cage select and
 * the failure message.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BenchQuickAddModal } from '../bench/BenchQuickAddModal';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { BreedingRecord, CageLocation } from '../../domain/models';

const TS = '2026-01-10T09:00:00.000Z';

function litter(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'br-1',
    species: 'Rabbit',
    sireId: 's1',
    sireName: 'Bramble',
    damId: 'd1',
    damName: 'Clover',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-02-01',
    actualBirthDateIso: '2026-02-02',
    status: 'Born',
    projectedCoiPercent: 0,
    liveCount: 6,
    stillbornCount: 1,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function cage(id: string, label: string, section = 'Row A'): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label,
    section,
    capacity: 2,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

const animals = [
  makeAnimal('d1', { name: 'Clover', sex: 'Female' }),
  makeAnimal('s1', { name: 'Bramble', sex: 'Male' }),
  makeAnimal('d2', { name: 'Fern', sex: 'Female' }),
  makeAnimal('gone', { name: 'Archived Doe', sex: 'Female', archived: true }),
  makeAnimal('dog1', { name: 'Other Species', sex: 'Female', species: 'Dog' }),
];

function renderModal(
  overrides: Partial<Parameters<typeof BenchQuickAddModal>[0]> = {}
) {
  const onClose = vi.fn();
  const onCreated = vi.fn();
  const onSaveAnimal = vi.fn(
    async (_draft: AnimalSaveDraft): Promise<string | null> => 'new-id'
  );
  const view = render(
    <BenchQuickAddModal
      open
      onClose={onClose}
      speciesProfile={makeSpeciesProfile('Rabbit')}
      animals={animals}
      breedings={[litter(), litter({ id: 'br-2', actualBirthDateIso: '', expectedDueDateIso: '' })]}
      cages={[cage('c1', 'R-1'), cage('c2', 'R-2', 'Row B')]}
      weightUnit="kg"
      onSaveAnimal={onSaveAnimal}
      onCreated={onCreated}
      {...overrides}
    />
  );
  return { ...view, onClose, onCreated, onSaveAnimal };
}

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('BenchQuickAddModal', () => {
  it('renders nothing while it is closed', () => {
    const { container } = renderModal({ open: false });
    expect(container.innerHTML).toBe('');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('saves the draft and hands the new id back to the Bench', async () => {
    const { onSaveAnimal, onCreated, onClose } = renderModal();

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '  Maple  ' } });
    fireEvent.change(screen.getByLabelText('Ear Number'), { target: { value: ' M-1 ' } });
    fireEvent.change(screen.getByLabelText('Sex'), { target: { value: 'Male' } });
    fireEvent.change(screen.getByLabelText('Birth Date'), { target: { value: '2026-02-02' } });
    fireEvent.change(screen.getByLabelText('Dam (Doe)'), { target: { value: 'd1' } });
    fireEvent.change(screen.getByLabelText('Sire (Buck)'), { target: { value: 's1' } });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.change(screen.getByLabelText('Cage / Pen (optional)'), {
      target: { value: 'R-2' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('new-id'));
    expect(onClose).toHaveBeenCalledTimes(1);
    const draft = onSaveAnimal.mock.calls[0][0];
    expect(draft).toMatchObject({
      species: 'Rabbit',
      name: 'Maple',
      tattoo: 'M-1',
      sex: 'Male',
      status: 'Active',
      birthDateIso: '2026-02-02',
      weightGrams: 2200,
      cageLocation: 'R-2',
      damId: 'd1',
      sireId: 's1',
      genotype: [],
      legsCount: 0,
    });
  });

  it('adds one animal when the save is fired twice in the same frame', async () => {
    const { onSaveAnimal, onCreated } = renderModal();

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Double tap kit' } });
    const form = screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    expect(onSaveAnimal).toHaveBeenCalledTimes(1);
  });

  it('falls back to the tattoo when the name is blank', async () => {
    const { onSaveAnimal, onCreated } = renderModal();
    fireEvent.change(screen.getByLabelText('Ear Number'), { target: { value: 'NZR-301' } });
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);

    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    expect(onSaveAnimal.mock.calls[0][0]).toMatchObject({ name: 'NZR-301', tattoo: 'NZR-301' });
  });

  it('refuses a blank name and tattoo', async () => {
    const { onSaveAnimal } = renderModal();
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Enter a name or ID/tattoo.'
    );
    expect(onSaveAnimal).not.toHaveBeenCalled();
  });

  it('PRE-BIRTH-DATE-PARENT-1: refuses a birth date before the chosen dam and keeps the typed values', async () => {
    const lateDam = makeAnimal('d1', {
      name: 'Clover',
      sex: 'Female',
      birthDateIso: '2026-06-01',
    });
    const { onSaveAnimal } = renderModal({ animals: [lateDam] });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Early Kit' } });
    fireEvent.change(screen.getByLabelText('Birth Date'), { target: { value: '2026-05-01' } });
    fireEvent.change(screen.getByLabelText('Dam (Doe)'), { target: { value: 'd1' } });
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Birth date 2026-05-01 is before its Dam Clover (born 2026-06-01). Fix the birth date or choose another parent.'
    );
    expect(onSaveAnimal).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Early Kit');
    expect((screen.getByLabelText('Birth Date') as HTMLInputElement).value).toBe('2026-05-01');
    expect((screen.getByLabelText('Dam (Doe)') as HTMLSelectElement).value).toBe('d1');
  });

  it('reports a refused save without closing', async () => {
    const onSaveAnimal = vi.fn(async (): Promise<string | null> => null);
    const { onClose } = renderModal({ onSaveAnimal, onCreated: vi.fn() });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Maple' } });
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Could not save animal. Please try again.'
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('lists only the dam litters and fills sire and birth date from one tap', () => {
    renderModal();
    fireEvent.change(screen.getByLabelText('Dam (Doe)'), { target: { value: 'd1' } });

    expect(screen.getByText(/Recent Litters for Dam/)).toBeTruthy();
    const litters = screen.getAllByText(/Sire: Bramble · 7 born/);
    expect(litters).toHaveLength(2);
    expect(screen.getByText(/^Bred/)).toBeTruthy();

    fireEvent.click(litters[0]);
    expect((screen.getByLabelText('Sire (Buck)') as HTMLSelectElement).value).toBe('s1');
    expect((screen.getByLabelText('Birth Date') as HTMLInputElement).value).toBe('2026-02-02');
    expect(screen.getByText('Matches date')).toBeTruthy();
  });

  it('keeps archived and other-species animals out of the parent lists', () => {
    renderModal();
    const dam = screen.getByLabelText('Dam (Doe)');
    const sire = screen.getByLabelText('Sire (Buck)');
    const damOptions = Array.from((dam as HTMLSelectElement).options).map((o) => o.textContent);
    const sireOptions = Array.from((sire as HTMLSelectElement).options).map((o) => o.textContent);

    expect(damOptions).toEqual(['Unknown / Unset', 'Clover (D1)', 'Fern (D2)']);
    expect(sireOptions).toEqual(['Unknown / Unset', 'Bramble (S1)']);
  });

  it('hides the cage select when the herd has no cages', () => {
    renderModal({ cages: [] });
    expect(screen.queryByLabelText('Cage / Pen (optional)')).toBeNull();
  });

  it('opens the breed picker from its arrow without focusing the input and saves the chosen breed', async () => {
    const { onSaveAnimal, onCreated } = renderModal();
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const arrow = input.parentElement?.querySelector<HTMLElement>('[data-testid$="-toggle"]');
    if (!arrow) throw new Error('Breed arrow visual missing');
    fireEvent.pointerDown(arrow);
    fireEvent.click(arrow);
    expect(screen.getByRole('listbox', { name: 'Breed options' })).toBeTruthy();
    expect(document.activeElement).not.toBe(input);

    fireEvent.click(screen.getByRole('option', { name: 'Holland Lop' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Maple' } });
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('new-id'));
    expect(onSaveAnimal.mock.calls[0][0]).toMatchObject({ breed: 'Holland Lop' });
  });

  it('MUTT-BREEDS-TOP-1 pins the four Mutt breeds above the named breeds in Bench Quick Add', () => {
    renderModal();
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const arrow = input.parentElement?.querySelector<HTMLElement>('[data-testid$="-toggle"]');
    if (!arrow) throw new Error('Breed arrow visual missing');
    fireEvent.click(arrow);
    const values = screen.getAllByRole('option').map((option) => option.textContent?.trim());

    expect(values.slice(0, 4)).toEqual([
      'Mutt - Meat Type',
      'Mutt - Pet Type',
      'Mutt - Giant Type',
      'Mutt - Wool Type',
    ]);
    expect(values[4]).toBe('American');
  });

  it('closes from the header button and from Cancel', () => {
    const { onClose } = renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Close quick add animal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('clears the form when it is reopened', () => {
    const props = {
      onClose: vi.fn(),
      speciesProfile: makeSpeciesProfile('Rabbit'),
      animals,
      breedings: [],
      cages: [],
      weightUnit: 'kg' as const,
      onSaveAnimal: vi.fn(async (): Promise<string | null> => 'new-id'),
      onCreated: vi.fn(),
    };
    const { rerender } = render(<BenchQuickAddModal open {...props} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Maple' } });
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Maple');

    rerender(<BenchQuickAddModal open={false} {...props} />);
    rerender(<BenchQuickAddModal open {...props} />);
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('');
  });
});

describe('BenchQuickAddModal weight unit', () => {
  it('shows a unit control beside the weight and saves the same grams after a unit change', async () => {
    const { onSaveAnimal, onCreated } = renderModal();
    const unit = screen.getByLabelText('Weight unit') as HTMLSelectElement;
    expect(unit.value).toBe('kg');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Maple' } });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.04' } });
    fireEvent.change(unit, { target: { value: 'grams' } });

    expect((screen.getByLabelText('Weight') as HTMLInputElement).value).toBe('2040');
    fireEvent.submit(screen.getByRole('button', { name: /Add & Open in Clipboard/ }).closest('form')!);
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('new-id'));
    expect(onSaveAnimal.mock.calls[0][0]).toMatchObject({ weightGrams: 2040 });
  });

  it('remembers the last unit used in the session when reopened', () => {
    const first = renderModal();
    fireEvent.change(screen.getByLabelText('Weight unit'), { target: { value: 'lbs' } });
    first.unmount();

    renderModal({ weightUnit: 'kg' });
    expect((screen.getByLabelText('Weight unit') as HTMLSelectElement).value).toBe('lbs');
  });
});

describe('BenchQuickAddModal keyboard access', () => {
  function Host() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open quick add
        </button>
        <BenchQuickAddModal
          open={open}
          onClose={() => setOpen(false)}
          speciesProfile={makeSpeciesProfile('Rabbit')}
          animals={animals}
          breedings={[litter()]}
          cages={[cage('c1', 'R-1')]}
          weightUnit="kg"
          onSaveAnimal={async () => 'new-id'}
          onCreated={vi.fn()}
        />
      </>
    );
  }

  it('moves focus into the dialog and closes on Escape back to the opener', async () => {
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'Open quick add' });
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole('dialog')).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('locks the page behind the dialog and keeps focus inside on Tab', async () => {
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'Open quick add' });
    opener.focus();
    fireEvent.click(opener);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));
    expect(opener.hasAttribute('inert')).toBe(true);
    const submit = screen.getByRole('button', { name: /Add & Open in Clipboard/ });
    submit.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });
});
