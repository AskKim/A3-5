// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the animal editor refusals behind COVERAGE-WEAK-COMPONENTS-2: a new
 * animal with no parents or photo, the validation sentences, a refused save that keeps the form
 * open, the birth-date controls, the discard ask, the sex-change refusal and the archive ask.
 */

import type { ComponentProps } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const optimizer = vi.hoisted(() => ({ optimizeImageFile: vi.fn() }));

vi.mock('../../app/ports/imageOptimizer', () => ({
  getImageOptimizerPort: () => ({ optimizeImageFile: optimizer.optimizeImageFile }),
}));

const speciesProfile = makeSpeciesProfile('Rabbit');
const doe = makeAnimal('a-doe', {
  id: 'a-doe',
  name: 'Willow',
  sex: 'Female',
  tattoo: 'WILLOW',
  breed: 'New Zealand',
  status: 'Active',
});

afterEach(() => {
  cleanup();
  optimizer.optimizeImageFile.mockReset();
  vi.restoreAllMocks();
});

type EditorProps = ComponentProps<typeof AnimalEditorModal>;

function renderEditor(options: {
  animal?: Animal | null;
  speciesAnimals?: Animal[];
  onSave?: EditorProps['onSave'];
  onDelete?: EditorProps['onDelete'];
  onArchive?: EditorProps['onArchive'];
} = {}) {
  const onSave =
    options.onSave ?? vi.fn(async () => options.animal?.id ?? 'a-new');
  const onDelete = options.onDelete ?? vi.fn(async () => true);
  const onClose = vi.fn();
  const snapshot = {
    animals: options.speciesAnimals ?? (options.animal ? [options.animal] : []),
    breedings: [],
    careLogs: [],
    tasks: [],
    shows: [],
    animalPhotos: [],
    ledgerEntries: [],
  } as unknown as WorkspaceSnapshot;
  const view = render(
    <AnimalEditorModal
      initialAnimal={options.animal ?? null}
      speciesProfile={speciesProfile}
      speciesAnimals={options.speciesAnimals ?? [doe]}
      speciesCages={[]}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={onSave}
      onDelete={onDelete}
      onArchive={options.onArchive}
      deleteSnapshot={() => snapshot}
      onClose={onClose}
    />
  );
  return { onSave, onDelete, onArchive: options.onArchive, onClose, view };
}

describe('AnimalEditorModal refusals', () => {
  it('opens a new animal with no parents and no photo, and names the missing name', () => {
    const { onSave, onClose } = renderEditor({ speciesAnimals: [] });

    expect(screen.getByRole('dialog', { name: 'Add Rabbit Record' })).toBeTruthy();
    expect((screen.getByLabelText('Sire (Buck)') as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText('Dam (Doe)') as HTMLSelectElement).value).toBe('');
    expect(screen.queryByRole('button', { name: 'Remove staged photo' })).toBeNull();
    expect(screen.getByLabelText(/Animal Name/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));

    expect(screen.getByRole('alert').textContent).toContain(
      'Enter a name for this animal before saving.'
    );
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('');
  });

  it('edits the birth date parts, chooses a date and refuses a future birth date', async () => {
    const onSave = vi.fn(async (_draft: AnimalSaveDraft) => 'a-new');
    renderEditor({ speciesAnimals: [], onSave });
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Kit' } });

    fireEvent.change(screen.getByLabelText('Birth month'), { target: { value: '02' } });
    fireEvent.change(screen.getByLabelText('Birth day'), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText('Birth year'), { target: { value: '2025' } });
    const hiddenPicker = document.querySelector('input[type="date"]') as HTMLInputElement;
    expect(hiddenPicker.value).toBe('');

    fireEvent.change(hiddenPicker, { target: { value: '2024-01-15' } });
    expect((screen.getByLabelText('Birth month') as HTMLInputElement).value).toBe('01');
    expect((screen.getByLabelText('Birth day') as HTMLInputElement).value).toBe('15');
    expect((screen.getByLabelText('Birth year') as HTMLInputElement).value).toBe('2024');

    const pickerInput = hiddenPicker as HTMLInputElement & { showPicker?: () => void };
    const showPicker = vi.fn();
    pickerInput.showPicker = showPicker;
    fireEvent.click(screen.getByRole('button', { name: 'Choose a birth date' }));
    expect(showPicker).toHaveBeenCalledTimes(1);

    Object.defineProperty(pickerInput, 'showPicker', { configurable: true, value: undefined });
    fireEvent.click(screen.getByRole('button', { name: 'Choose a birth date' }));
    expect(document.activeElement).toBe(pickerInput);

    fireEvent.change(hiddenPicker, { target: { value: '2999-12-31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));
    expect(screen.getByRole('alert').textContent).toContain('Birth date cannot be in the future.');
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(hiddenPicker, { target: { value: '2024-01-15' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].birthDateIso).toBe('2024-01-15');
  });

  it('prehighlights the whole birth date on focus and replaces it cleanly when typing (BIRTH-DATE-SELECT-ALL-1)', () => {
    renderEditor({ speciesAnimals: [] });
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Kit' } });
    const month = screen.getByLabelText('Birth month') as HTMLInputElement;
    const day = screen.getByLabelText('Birth day') as HTMLInputElement;
    const year = screen.getByLabelText('Birth year') as HTMLInputElement;
    const hiddenPicker = document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(hiddenPicker, { target: { value: '2026-12-31' } });
    expect([month.value, day.value, year.value]).toEqual(['12', '31', '2026']);

    month.focus();
    expect([month.selectionStart, month.selectionEnd]).toEqual([0, 2]);

    fireEvent.change(month, { target: { value: '0' } });
    fireEvent.change(month, { target: { value: '01' } });
    expect(document.activeElement).toBe(day);
    expect([day.selectionStart, day.selectionEnd]).toEqual([0, 2]);
    fireEvent.change(day, { target: { value: '1' } });
    fireEvent.change(day, { target: { value: '15' } });
    expect(document.activeElement).toBe(year);
    expect([year.selectionStart, year.selectionEnd]).toEqual([0, 4]);
    fireEvent.change(year, { target: { value: '202' } });
    fireEvent.change(year, { target: { value: '2025' } });
    expect([month.value, day.value, year.value]).toEqual(['01', '15', '2025']);
    expect(hiddenPicker.value).toBe('2025-01-15');

    year.focus();
    fireEvent.change(year, { target: { value: '2024' } });
    expect([month.value, day.value, year.value]).toEqual(['01', '15', '2024']);
    expect(hiddenPicker.value).toBe('2024-01-15');

    month.focus();
    fireEvent.change(month, { target: { value: '' } });
    expect([month.value, day.value, year.value]).toEqual(['', '15', '2024']);
    expect(hiddenPicker.value).toBe('');
    fireEvent.change(month, { target: { value: '0' } });
    fireEvent.change(month, { target: { value: '02' } });
    expect(hiddenPicker.value).toBe('2024-02-15');

    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the form open with the typed name when the store refuses a save', async () => {
    const onSave = vi.fn(async () => {
      throw 'browser storage is full';
    });
    const { onClose } = renderEditor({ speciesAnimals: [], onSave });

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Willow II' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not save record — your typed entries have been kept intact.'
    );
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Willow II');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('asks before closing a form with typed changes and closes on discard', () => {
    const { onClose } = renderEditor();

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Changed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Discard changes' })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Discard changes' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('refuses a sex change that would break an offspring link', async () => {
    const offspring = makeAnimal('a-kit', {
      name: 'Kit',
      sex: 'Male',
      damId: doe.id,
      breed: doe.breed,
    });
    const { onSave } = renderEditor({ animal: doe, speciesAnimals: [doe, offspring] });

    fireEvent.click(screen.getByRole('button', { name: 'Buck' }));
    const alerts = () =>
      screen.getAllByRole('alert').map((node) => node.textContent ?? '').join(' ');
    expect(alerts()).toContain('link this animal as Dam (Doe)');

    fireEvent.click(screen.getByRole('button', { name: 'Save this rabbit' }));
    expect(alerts()).toContain('Cannot change sex to Male');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('asks before removing the animal and follows the archive or keep choice', async () => {
    const onArchive = vi.fn(async () => undefined);
    const { onDelete, onClose } = renderEditor({ animal: doe, onArchive });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Animal' }));
    expect(screen.getByText(`Delete ${doe.name}?`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.queryByText(`Delete ${doe.name}?`)).toBeNull();
    expect(onDelete).not.toHaveBeenCalled();
    expect(onArchive).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Animal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Archive it (recommended)' }));
    await waitFor(() => expect(onArchive).toHaveBeenCalledWith(doe));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDelete).not.toHaveBeenCalled();
  });
});
