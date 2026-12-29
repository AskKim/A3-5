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
import type { Animal, CageLocation, CareLog, WorkspaceSnapshot } from '../../domain/models';
import { addDaysIso, todayDateIso } from '../../domain/models';
import { ConcurrentEditConflictError, type AnimalSaveDraft } from '../../domain/animalConflicts';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const optimizer = vi.hoisted(() => ({ optimizeImageFile: vi.fn() }));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/imageOptimizer')>();
  return {
    ...actual,
    detectCurrentDeviceTierForPhotos: () => 5,
    getImageOptimizerPort: () => ({ optimizeImageFile: optimizer.optimizeImageFile }),
  };
});

const speciesProfile = makeSpeciesProfile('Rabbit');

function fillBreed(): void {
  fireEvent.change(screen.getByLabelText('Breed'), { target: { value: 'New Zealand' } });
}

const doe = makeAnimal('a-doe', {
  id: 'a-doe',
  name: 'Willow',
  sex: 'Female',
  tattoo: 'WILLOW',
  breed: 'New Zealand',
  status: 'Active',
});

const dewormingCareLog: CareLog = {
  id: 'log-deworming',
  species: 'Rabbit',
  animalId: 'a-doe',
  dateIso: todayDateIso(),
  type: 'Health / Vet',
  title: 'Deworming',
  medicationName: 'Ivermectin',
  weightGrams: 1600,
  withdrawalDays: 10,
  withdrawalClearDateIso: addDaysIso(todayDateIso(), 10),
  showLegEarned: false,
  notes: '',
  createdAt: '2026-01-15T12:00:00.000Z',
  updatedAt: '2026-01-15T12:00:00.000Z',
};

afterEach(() => {
  cleanup();
  optimizer.optimizeImageFile.mockReset();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

type EditorProps = ComponentProps<typeof AnimalEditorModal>;

function renderEditor(options: {
  animal?: Animal | null;
  speciesAnimals?: Animal[];
  speciesProfile?: EditorProps['speciesProfile'];
  speciesCages?: CageLocation[];
  animalCareLogs?: CareLog[];
  onSave?: EditorProps['onSave'];
  onDelete?: EditorProps['onDelete'];
  onArchive?: EditorProps['onArchive'];
  deleteSnapshot?: Record<string, unknown>;
  onOffloadRetiredAnimal?: EditorProps['onOffloadRetiredAnimal'];
  onSetAutoOffloadRetired?: EditorProps['onSetAutoOffloadRetired'];
  onOpenSpeciesSettings?: EditorProps['onOpenSpeciesSettings'];
  opfsSupported?: boolean;
  autoOffloadRetiredToOpfs?: boolean;
} = {}) {
  const profile = options.speciesProfile ?? speciesProfile;
  const animals = options.speciesAnimals ?? [doe];
  const onSave = vi.fn<EditorProps['onSave']>(
    options.onSave
      ? (draft, pendingPhotos) => options.onSave!(draft, pendingPhotos)
      : async () => options.animal?.id ?? 'a-new'
  );
  const onDelete = options.onDelete ?? vi.fn(async () => true);
  const onClose = vi.fn();
  const snapshot = {
    animals: options.animal ? [options.animal] : [],
    breedings: [],
    careLogs: [],
    tasks: [],
    shows: [],
    animalPhotos: [],
    ledgerEntries: [],
    ...options.deleteSnapshot,
  } as unknown as WorkspaceSnapshot;
  const editor = (animal: Animal | null) => (
    <AnimalEditorModal
      initialAnimal={animal}
      speciesProfile={profile}
      speciesAnimals={animals}
      speciesCages={options.speciesCages ?? []}
      animalCareLogs={options.animalCareLogs}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      opfsSupported={options.opfsSupported}
      autoOffloadRetiredToOpfs={options.autoOffloadRetiredToOpfs}
      onSave={onSave}
      onDelete={onDelete}
      onArchive={options.onArchive}
      onOffloadRetiredAnimal={options.onOffloadRetiredAnimal}
      onSetAutoOffloadRetired={options.onSetAutoOffloadRetired}
      onOpenSpeciesSettings={options.onOpenSpeciesSettings}
      deleteSnapshot={() => snapshot}
      onClose={onClose}
    />
  );
  const view = render(editor(options.animal ?? null));
  const rerenderWith = (animal: Animal) => view.rerender(editor(animal));
  return { onSave, onDelete, onArchive: options.onArchive, onClose, view, rerenderWith };
}

function pickParent(label: string, candidate: Animal) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: candidate.name } });
  fireEvent.click(screen.getByRole('option', { name: new RegExp(candidate.name) }));
}

function parentChipText(label: string): string {
  const input = screen.getByLabelText(label);
  return input.parentElement?.parentElement?.textContent ?? '';
}

function fileOf(name: string, bytes: number): File {
  const file = new File(['photo'], name, { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: bytes });
  return file;
}

function alertsText(): string {
  return screen
    .getAllByRole('alert')
    .map((node) => node.textContent ?? '')
    .join(' ');
}

describe('AnimalEditorModal refusals', () => {
  it('opens a new animal with no parents and no photo, and names the missing name', () => {
    const { onSave, onClose } = renderEditor({ speciesAnimals: [] });

    expect(screen.getByRole('dialog', { name: 'Add Rabbit' })).toBeTruthy();
    expect((screen.getByLabelText('Sire (Buck)') as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText('Dam (Doe)') as HTMLSelectElement).value).toBe('');
    expect(screen.queryByRole('button', { name: 'Remove staged photo' })).toBeNull();
    expect(screen.getByLabelText(/Animal Name/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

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
    expect(screen.getByText(/negative age/i).textContent).toContain(
      'Check the birth date or the species.'
    );
    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Birth date cannot be in the future. Pick today or an earlier date.'
    );
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(hiddenPicker, { target: { value: '2024-01-15' } });
    expect(screen.queryByText(/negative age/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].birthDateIso).toBe('2024-01-15');
  });

  it('PRE-BIRTH-DATE-PARENT-1: refuses a child born before the chosen dam and keeps the typed values', async () => {
    const lateDam = makeAnimal('a-late-doe', {
      id: 'a-late-doe',
      name: 'Late Doe',
      sex: 'Female',
      tattoo: 'LATE',
      breed: 'New Zealand',
      birthDateIso: '2026-06-01',
      status: 'Active',
    });
    const { onSave } = renderEditor({ speciesAnimals: [lateDam] });
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Early Kit' } });
    const picker = document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(picker, { target: { value: '2026-05-01' } });
    pickParent('Dam (Doe)', lateDam);
    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Birth date 2026-05-01 is before its Dam Late Doe (born 2026-06-01). Fix the birth date or choose another parent.'
    );
    expect(onSave).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Early Kit');
    expect((screen.getByLabelText('Birth month') as HTMLInputElement).value).toBe('05');
    expect(parentChipText('Dam (Doe)')).toContain('Late Doe');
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

    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the form open with the typed name when the store refuses a save', async () => {
    const onSave = vi.fn(async () => {
      throw 'browser storage is full';
    });
    const { onClose } = renderEditor({ speciesAnimals: [], onSave });

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Willow II' } });
    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not save this record. Your typed entries are still here. Open Recovery & Backups to export a backup or free space, then try again.'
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

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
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

describe('AnimalEditorModal delete message and unreadable-photo edges', () => {
  async function tapDeleteTwice() {
    fireEvent.click(screen.getByRole('button', { name: 'Delete Animal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
  }

  it('names plural usage counts and descendants, then closes from the header after a delete', async () => {
    const childActive = makeAnimal('a-child-1', {
      name: 'Child One',
      sex: 'Female',
      tattoo: 'C1',
      damId: doe.id,
    });
    const childArchived = makeAnimal('a-child-2', {
      name: 'Child Two',
      sex: 'Male',
      tattoo: 'C2',
      damId: doe.id,
      archived: true,
    });
    const { onClose } = renderEditor({
      animal: doe,
      onDelete: vi.fn(async () => true),
      deleteSnapshot: {
        animals: [doe, childActive, childArchived],
        breedings: [
          { id: 'b1', sireId: 'x', damId: doe.id },
          { id: 'b2', sireId: 'x', damId: doe.id },
        ],
        careLogs: [
          { id: 'cl-1', animalId: doe.id },
          { id: 'cl-2', animalId: doe.id },
        ],
        animalPhotos: [
          { id: 'p1', animalId: doe.id },
          { id: 'p2', animalId: doe.id },
        ],
        ledgerEntries: [
          { id: 'l1', linkedAnimalId: doe.id },
          { id: 'l2', linkedAnimalId: doe.id },
        ],
      },
    });

    await tapDeleteTwice();

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    const text = screen.getByRole('status').textContent ?? '';
    expect(text).toContain('2 photos');
    expect(text).toContain('2 care logs');
    expect(text).toContain('1 weight');
    expect(text).toContain('2 breeding records');
    expect(text).toContain('2 expense records');
    expect(text).toContain('2 animals below it keep a parent marker.');

    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('says none cleared and one descendant in the singular when there is no weight or linked record', async () => {
    const quiet = makeAnimal('a-quiet', {
      name: 'Quiet',
      sex: 'Female',
      tattoo: 'QUIET',
      weightGrams: 0,
    });
    const kit = makeAnimal('a-quiet-kit', {
      name: 'Quiet Kit',
      sex: 'Female',
      tattoo: 'QK',
      damId: quiet.id,
    });
    renderEditor({
      animal: quiet,
      onDelete: vi.fn(async () => true),
      deleteSnapshot: { animals: [quiet, kit] },
    });

    await tapDeleteTwice();

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    const text = screen.getByRole('status').textContent ?? '';
    expect(text).toContain('Cleared with it: none.');
    expect(text).toContain('Still linked to its marker: none.');
    expect(text).toContain('1 animal below it keeps a parent marker.');
  });

  it('names a nameless deleted animal and falls back to zero weight', async () => {
    const nameless = {
      ...makeAnimal('a-nameless', { name: '', sex: 'Female', tattoo: 'NONE' }),
      weightGrams: undefined,
    } as unknown as Animal;
    renderEditor({
      animal: nameless,
      onDelete: vi.fn(async () => true),
      deleteSnapshot: { animals: [nameless] },
    });

    await tapDeleteTwice();

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    const text = screen.getByRole('status').textContent ?? '';
    expect(text).toContain('That animal moved to Deleted. Cleared with it: none.');
  });

  it('names the species in the discard ask when the animal has no name', () => {
    const nameless = makeAnimal('a-nameless', { name: '', sex: 'Female', tattoo: 'NONE' });
    renderEditor({ animal: nameless });

    fireEvent.change(screen.getByLabelText('Rabbit Note'), {
      target: { value: 'A note typed before closing' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('alert').textContent).toContain('this Rabbit');
  });

  it('treats a missing file list as no chosen photos and names a non-Error decode failure', async () => {
    const { view } = renderEditor({ speciesAnimals: [] });
    const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).toBeTruthy();

    fireEvent.change(input!, { target: { files: null } });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(/Staged/)).toBeNull();

    optimizer.optimizeImageFile.mockRejectedValueOnce('not an error');
    fireEvent.change(input!, { target: { files: [fileOf('odd.jpg', 200_000)] } });

    const alert = await screen.findByRole('alert', {}, { timeout: 5_000 });
    expect(alert.textContent).toBe(
      'Could not prepare "odd.jpg" as a photo. Choose a JPG or PNG image.'
    );
    expect(screen.queryByText(/Staged/)).toBeNull();
  });
});

describe('AnimalEditorModal remote updates, offload and duplicate tattoo', () => {
  it('loads a newer record with blank fields and syncs its empty birth date', () => {
    const base = makeAnimal('a-doe', {
      id: 'a-doe',
      name: 'Willow',
      sex: 'Female',
      tattoo: 'WILLOW',
      breed: 'New Zealand',
      status: 'Active',
      _rev: 1,
    });
    const sparseRemote = {
      ...base,
      _rev: 2,
      tattoo: '',
      name: '',
      breed: '',
      variety: '',
      sex: '',
      status: '',
      birthDateIso: '',
      weightGrams: 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: undefined,
      ownerName: undefined,
      ownershipType: undefined,
      culled: false,
      cullKind: undefined,
      cullDateIso: '',
      cullReason: '',
      deceasedDateIso: '',
      deathCause: '',
      soldDateIso: '',
      salePriceCents: 5000,
      purchaseCostCents: 2500,
      buyerName: '',
      forSale: true,
      askingPriceCents: 3000,
      saleNotes: '',
      sireId: '',
      damId: '',
      notes: '',
    } as unknown as Animal;
    const { rerenderWith } = renderEditor({ animal: base, speciesAnimals: [base] });

    rerenderWith(sparseRemote);

    expect(screen.getByText(/Another tab saved newer changes/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Load Latest From Other Tab' }));

    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Birth month') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Birth day') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Birth year') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Breeder') as HTMLInputElement).value).toBe('Breeder');
    expect((screen.getByLabelText('Owner') as HTMLInputElement).value).toBe('Owner');
  });

  it('saves on Overwrite With My Edits after a concurrent-edit conflict', async () => {
    const conflict = new ConcurrentEditConflictError(
      [{ field: 'tattoo', label: 'Tattoo / Ear Tag' }],
      makeAnimal('a-doe', { name: 'Remote Willow', tattoo: 'WILLOW-2' })
    );
    let attempt = 0;
    const onSave = vi.fn(async (_draft: AnimalSaveDraft) => {
      attempt += 1;
      if (attempt === 1) throw conflict;
      return 'a-doe';
    });
    const { onClose } = renderEditor({ animal: doe, onSave });

    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'My Typed Name' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await screen.findByText('This animal changed in another tab.');

    const overwrite = (await screen.findByRole('button', {
      name: 'Overwrite With My Edits',
    })) as HTMLButtonElement;
    await waitFor(() => expect(overwrite.disabled).toBe(false));
    fireEvent.click(overwrite);

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    expect(onSave.mock.calls[1][0]._forceConcurrentOverwrite).toBe(true);
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('auto-offloads a newly retired animal when the preference is on', async () => {
    const onOffloadRetiredAnimal = vi.fn(async () => undefined);
    const { onClose } = renderEditor({
      animal: doe,
      opfsSupported: true,
      autoOffloadRetiredToOpfs: true,
      onOffloadRetiredAnimal,
    });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Sold' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onOffloadRetiredAnimal).toHaveBeenCalledWith('a-doe'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('asks before auto-offloading in future when an animal retires and remembers the choice', async () => {
    const onSetAutoOffloadRetired = vi.fn();
    const onOffloadRetiredAnimal = vi.fn(async () => undefined);
    const { onClose } = renderEditor({
      animal: doe,
      opfsSupported: true,
      autoOffloadRetiredToOpfs: false,
      onOffloadRetiredAnimal,
      onSetAutoOffloadRetired,
    });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Sold' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(await screen.findByText('Offload full photos and care logs?')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Always auto-offload Sold\/Deceased records/ })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Keep in Archived Tab' }));

    expect(onSetAutoOffloadRetired).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOffloadRetiredAnimal).not.toHaveBeenCalled();
  });

  it('closes after a save that returns no id for an edited animal and a new animal', async () => {
    const editSave = vi.fn(async () => undefined);
    const edit = renderEditor({ animal: doe, onSave: editSave });

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(editSave).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(edit.onClose).toHaveBeenCalledTimes(1));
    cleanup();

    const newSave = vi.fn(async () => undefined);
    const created = renderEditor({ speciesAnimals: [], onSave: newSave });
    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'New Kit' } });
    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(newSave).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(created.onClose).toHaveBeenCalledTimes(1));
  });

  it('warns about another animal using the same tattoo and saves on Save anyway', async () => {
    const { onSave } = renderEditor({ speciesAnimals: [doe] });

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Willow Two' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buck' }));
    fireEvent.change(screen.getByLabelText('Ear Number'), {
      target: { value: 'WILLOW' },
    });
    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(screen.getByRole('alert').textContent).toContain(
      'Tattoo WILLOW is already used by Willow. Save anyway?'
    );
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Save anyway' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].tattoo).toBe('WILLOW');
  });

  it('names the peer as another animal when the reused-tattoo peer has no name', () => {
    const unnamed = makeAnimal('a-unnamed', {
      name: '',
      sex: 'Female',
      tattoo: 'WILLOW',
    });
    renderEditor({ speciesAnimals: [unnamed] });

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Willow Two' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buck' }));
    fireEvent.change(screen.getByLabelText('Ear Number'), {
      target: { value: 'WILLOW' },
    });
    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(screen.getByRole('alert').textContent).toContain(
      'Tattoo WILLOW is already used by another animal. Save anyway?'
    );
  });
});

describe('AnimalEditorModal sex lock, ear collision, cages and withdrawal hold', () => {
  const buck = makeAnimal('a-buck', { name: 'Atlas', sex: 'Male', tattoo: 'ATLAS' });

  it('names the first three offspring and the ellipsis when a sire has four linked kits', () => {
    const kits = [1, 2, 3, 4].map((n) =>
      makeAnimal(`a-kit-${n}`, {
        name: `Kit ${n}`,
        sex: 'Unknown',
        tattoo: `KIT${n}`,
        sireId: buck.id,
        damId: doe.id,
      })
    );
    renderEditor({ animal: buck, speciesAnimals: [buck, doe, ...kits] });

    fireEvent.click(screen.getByRole('button', { name: 'Doe' }));
    expect(alertsText()).toContain('4 offspring (Kit 1, Kit 2, Kit 3, ...)');
  });

  it('names the first three offspring and the ellipsis when a dam has four linked kits', () => {
    const kits = [1, 2, 3, 4].map((n) =>
      makeAnimal(`a-kit-${n}`, {
        name: `Kit ${n}`,
        sex: 'Unknown',
        tattoo: `KIT${n}`,
        sireId: buck.id,
        damId: doe.id,
      })
    );
    renderEditor({ animal: doe, speciesAnimals: [buck, doe, ...kits] });

    fireEvent.click(screen.getByRole('button', { name: 'Buck' }));
    expect(alertsText()).toContain('4 offspring (Kit 1, Kit 2, Kit 3, ...)');
  });

  it('keeps the needs-fix-later marker when an already flagged animal saves its same tattoo', async () => {
    const flagged = makeAnimal('a-flag', {
      name: 'Flagged',
      sex: 'Female',
      tattoo: 'FLAG',
      needsFixLater: true,
    });
    const { onSave } = renderEditor({ animal: flagged, speciesAnimals: [flagged] });

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].needsFixLater).toBe(true);
  });

  it('opens species settings from the ear-number collision and closes it again', async () => {
    const onOpenSpeciesSettings = vi.fn();
    const { onSave } = renderEditor({
      speciesAnimals: [buck],
      onOpenSpeciesSettings,
    });

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Atlas Two' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buck' }));
    fireEvent.change(screen.getByLabelText('Ear Number'), {
      target: { value: 'ATLAS' },
    });
    fillBreed();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Open Rabbit settings' }));
    expect(onOpenSpeciesSettings).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Open Rabbit settings' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    expect(await screen.findByRole('button', { name: 'Add anyway' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));

    expect(screen.queryByRole('button', { name: 'Add anyway' })).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('lets the keeper keep editing when a pen is over capacity', async () => {
    setSandboxModuleOverride('cages', 'active');
    const pen: CageLocation = {
      id: 'cage-1',
      species: 'Rabbit',
      label: 'R-1',
      section: 'Growout',
      capacity: 1,
      notes: '',
      createdAt: '2026-01-15T12:00:00.000Z',
      updatedAt: '2026-01-15T12:00:00.000Z',
    };
    const free = makeAnimal('a-free', {
      name: 'Free',
      sex: 'Female',
      tattoo: 'FREE',
      cageLocation: '',
    });
    const occupant = makeAnimal('a-occ', {
      name: 'Occupant',
      sex: 'Female',
      tattoo: 'OCC',
      cageLocation: 'R-1',
    });
    const { onSave } = renderEditor({
      animal: free,
      speciesAnimals: [free, occupant],
      speciesCages: [pen],
    });

    fireEvent.change(screen.getByLabelText('Cage / Pen Location'), {
      target: { value: 'R-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(await screen.findByRole('button', { name: 'Confirm Over-Capacity & Save' })).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Keep Editing' }));

    expect(screen.queryByRole('button', { name: 'Confirm Over-Capacity & Save' })).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('asks before a cull during an active withdrawal and returns to editing', async () => {
    const { onSave } = renderEditor({ animal: doe, animalCareLogs: [dewormingCareLog] });

    fireEvent.click(screen.getByRole('checkbox', { name: /Cull flag — remove from breeding/ }));
    expect(screen.getByText(/Active Medication Withdrawal/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(alertsText()).toContain('Ivermectin');
    expect(alertsText()).toContain('Confirm Cull / Processing');
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Keep Editing' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe('AnimalEditorModal genetics section arms', () => {
  it('gives a custom species plain-text genotype notes instead of loci', () => {
    setSandboxModuleOverride('genetics', 'active');
    const critter = makeSpeciesProfile('Custom Critter');
    renderEditor({ speciesProfile: critter, speciesAnimals: [] });

    const notes = screen.getByLabelText(/Custom Critter Color \/ DNA Genotype Notes/);
    expect(notes.getAttribute('placeholder')).toContain('Custom species plain-text genotype');
  });

  it('builds carrier suggestions, applies both preset kinds and edits cleared-trait proofs', () => {
    setSandboxModuleOverride('genetics', 'active');
    const carrierAnimal = makeAnimal('a-carrier', {
      name: 'Carrier',
      sex: 'Female',
      tattoo: 'CARRIER',
      species: 'Rabbit',
      suspectedCarrierOf: ['Blue-eyed dilution'],
      confirmedCarrierOf: ['Albino'],
      clearedCarrierOf: [
        { trait: 'Angora', proofType: 'test_bred', testBreedingCount: 2 },
      ],
    });
    renderEditor({ animal: doe, speciesAnimals: [doe, carrierAnimal] });

    const presetSelect = screen.getByLabelText('Apply Rabbit variety genotype preset');
    const genotype = screen.getByLabelText(/Coat Color Genotype Loci/) as HTMLInputElement;

    fireEvent.change(presetSelect, { target: { value: 'Black' } });
    expect(genotype.value).toBe('aa B_ C_ D_ E_');

    fireEvent.change(presetSelect, { target: { value: 'Red' } });
    expect(screen.getByText(/Verify Optional Modifiers/)).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: /Confirm Wide-Band/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply Preset' }));
    expect(genotype.value).toContain('ww');

    const clearedInput = screen.getByLabelText(
      'Cleared / Verified Non-Carrier Of (Stops Ancestral Propagation)'
    );
    fireEvent.change(clearedInput, { target: { value: 'My Trait' } });
    fireEvent.keyDown(clearedInput, { key: 'Enter' });
    expect(screen.getAllByText('My Trait').length).toBeGreaterThan(0);

    fireEvent.change(clearedInput, { target: { value: 'Second Trait' } });
    fireEvent.keyDown(clearedInput, { key: 'Enter' });
    expect(screen.getAllByText('Second Trait').length).toBeGreaterThan(0);

    const proofSelect = screen.getByLabelText('Proof type for My Trait') as HTMLSelectElement;
    fireEvent.change(proofSelect, { target: { value: 'dna_tested' } });
    expect(proofSelect.value).toBe('dna_tested');
    expect(screen.getByLabelText('Test breedings count for Second Trait')).toBeTruthy();
  });
});
