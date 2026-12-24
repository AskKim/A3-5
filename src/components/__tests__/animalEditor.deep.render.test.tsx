// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Animal editor deep render coverage: the status transitions that open the sold, mortality and
 * cull details, the sale listing and ownership rules, registration and parent links, the retired
 * offload prompt, the sex-change and duplicate-tattoo guards, cage capacity and the delete flow.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import type { Animal, CageLocation, ShowEvent } from '../../domain/models';
import { ConcurrentEditConflictError, type AnimalSaveDraft } from '../../domain/animalConflicts';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

// `pedigree-cards` (share card & breeder showcase) is off in the shipped build, so this suite forces
// it back on to drive the For Sale listing block it owns.
const { FORCED_MODULES, HIDDEN_MODULES } = vi.hoisted(() => ({
  FORCED_MODULES: new Set<string>(['pedigree-cards', 'shows', 'e-legs']),
  HIDDEN_MODULES: new Set<string>(),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id)
        ? false
        : FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

const TS = '2026-01-15T12:00:00.000Z';

const speciesProfile = makeSpeciesProfile('Rabbit');

const buck = makeAnimal('a-buck', { name: 'Atlas', sex: 'Male', tattoo: 'ATLAS', cageLocation: 'R-1' });
const doe = makeAnimal('a-doe', { name: 'Willow', sex: 'Female', tattoo: 'WILLOW', cageLocation: 'R-2' });
const kit = makeAnimal('a-kit', {
  name: 'Clover',
  sex: 'Unknown',
  tattoo: 'CLOVER',
  cageLocation: '',
  sireId: 'a-buck',
  damId: 'a-doe',
  status: 'Junior',
});

const judgeShowForKit: ShowEvent = {
  id: 'show-kit-judge',
  species: 'Rabbit',
  name: 'Fall Classic',
  location: '',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-10-01',
  entryDeadlineIso: '',
  enteredAnimalIds: [kit.id],
  results: [
    {
      animalId: kit.id,
      classPlacement: '1st Sr. Doe',
      awards: ['BOB'],
      judgeName: 'M. Rivera',
      judgeNotes: '',
      legsEarned: 1,
      legCertificateNumber: '',
      eLegAttachments: [],
    },
  ],
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

const pens: CageLocation[] = [
  {
    id: 'cage-1',
    species: 'Rabbit',
    label: 'R-1',
    section: 'Growout',
    capacity: 1,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  },
];

function renderEditor(
  options: {
    animal?: Animal | null;
    shows?: ShowEvent[];
    saveResult?: string | null;
    savePromise?: Promise<string | null>;
    opfsSupported?: boolean;
    autoOffload?: boolean;
    animals?: Animal[];
    workspaceRestoreAtIso?: string;
  } = {}
) {
  const onSave = vi.fn((_draft: AnimalSaveDraft) => {
    if (options.savePromise) return options.savePromise;
    return Promise.resolve(options.saveResult ?? 'a-kit');
  });
  const onClose = vi.fn();
  const onDelete = vi.fn(async () => undefined);
  const onOffloadRetiredAnimal = vi.fn(async () => undefined);
  const onSetAutoOffloadRetired = vi.fn();
  const editor = (animal: Animal | null) => (
    <AnimalEditorModal
      initialAnimal={animal}
      workspaceRestoreAtIso={options.workspaceRestoreAtIso}
      speciesProfile={speciesProfile}
      speciesAnimals={options.animals ?? [buck, doe, kit]}
      speciesCages={pens}
      animalCareLogs={[]}
      animalShows={options.shows ?? []}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      opfsSupported={options.opfsSupported ?? false}
      autoOffloadRetiredToOpfs={options.autoOffload ?? false}
      onSave={onSave}
      onDelete={onDelete}
      onClose={onClose}
      onOffloadRetiredAnimal={onOffloadRetiredAnimal}
      onSetAutoOffloadRetired={onSetAutoOffloadRetired}
    />
  );
  const view = render(editor(options.animal ?? null));
  const rerenderWith = (animal: Animal) => view.rerender(editor(animal));
  return { onSave, onClose, onDelete, onOffloadRetiredAnimal, onSetAutoOffloadRetired, rerenderWith };
}

afterEach(() => {
  cleanup();
  HIDDEN_MODULES.clear();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('AnimalEditorModal status transitions', () => {
  it('records a sale and offers the OPFS cold store of the retired record', async () => {
    let resolveSave!: (value: string | null) => void;
    const saveAttempt = new Promise<string | null>((resolve) => {
      resolveSave = resolve;
    });
    const spies = renderEditor({ animal: kit, opfsSupported: true, savePromise: saveAttempt });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Sold' } });
    expect(screen.getByText('Sold Stock Details')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Sale Price (USD)'), { target: { value: '85.50' } });
    fireEvent.change(screen.getByLabelText('Buyer Name'), { target: { value: 'Fair Acres' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        id: 'a-kit',
        status: 'Sold',
        salePriceCents: 8550,
        buyerName: 'Fair Acres',
      })
    );

    // The offload prompt waits on the saved animal id the save port returns.
    expect(screen.queryByText('Offload full photos and care logs?')).toBeNull();
    resolveSave('a-kit');
    await saveAttempt;
    const offloadButton = await screen.findByRole('button', {
      name: 'Offload photos and logs',
    });
    expect(screen.getByText('Offload full photos and care logs?')).toBeTruthy();
    fireEvent.click(offloadButton);
    await waitFor(() => expect(spies.onOffloadRetiredAnimal).toHaveBeenCalledWith('a-kit'));
    expect(spies.onClose).toHaveBeenCalled();
  });

  it('records a mortality with its date and cause', async () => {
    const spies = renderEditor({ animal: kit });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Deceased' } });
    expect(screen.getByText('Mortality / Loss Details')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Cause / Category'), {
      target: { value: 'Illness' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ status: 'Deceased', deathCause: 'Illness' })
    );
  });

  it('flags a soft cull decision with its kind, date and reason', async () => {
    const spies = renderEditor({ animal: kit });

    fireEvent.click(screen.getByRole('checkbox', { name: /Cull flag — remove from breeding/ }));
    fireEvent.change(screen.getByLabelText('Cull Reason'), {
      target: { value: 'Low Production' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ culled: true, cullKind: 'Soft', cullReason: 'Low Production' })
    );
  });

  it('records a hard (terminal) cull when that kind is chosen', async () => {
    const spies = renderEditor({ animal: kit });

    fireEvent.click(screen.getByRole('checkbox', { name: /Cull flag — remove from breeding/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Hard cull — terminal, butcher/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ culled: true, cullKind: 'Hard' })
    );
  });
});

describe('AnimalEditorModal listing and identity', () => {
  it('lists an owned animal for sale with an asking price and description', async () => {
    const spies = renderEditor({ animal: doe });

    fireEvent.click(screen.getByRole('checkbox', { name: /Mark Available For Sale/ }));
    fireEvent.change(screen.getByLabelText('Asking Price (USD, opt.)'), {
      target: { value: '120' },
    });
    fireEvent.change(screen.getByLabelText('Buyer / Showcase Description (opt.)'), {
      target: { value: 'Show prospect' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        forSale: true,
        askingPriceCents: 12000,
        saleNotes: 'Show prospect',
        ownershipType: 'Owned',
      })
    );
  });

  it('drops the sale listing when the animal is only a reference record', () => {
    renderEditor({ animal: doe });

    fireEvent.click(screen.getByRole('button', { name: 'Reference' }));
    expect(screen.queryByRole('checkbox', { name: /Mark Available For Sale/ })).toBeNull();
  });

  it('hides Show Legs Won and Grand Champion # when Shows is hidden even if E-Legs is on, and keeps stored values', async () => {
    HIDDEN_MODULES.add('shows');
    const recorded = makeAnimal('a-kit', {
      name: 'Clover',
      sex: 'Unknown',
      tattoo: 'CLOVER',
      grandChampionNumber: 'GC-20418',
      legsCount: 3,
    });
    const spies = renderEditor({ animal: recorded });

    expect(screen.queryByLabelText('Show Legs Won')).toBeNull();
    expect(screen.queryByLabelText('Grand Champion #')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ grandChampionNumber: 'GC-20418', legsCount: 3 })
    );
  });

  it('shows Show Legs Won and Grand Champion # when Shows is on even if E-Legs is hidden, and saves them', async () => {
    HIDDEN_MODULES.add('e-legs');
    const spies = renderEditor({ animal: kit, shows: [judgeShowForKit] });

    expect(screen.getByLabelText('Show Legs Won')).toBeTruthy();
    expect(screen.getByLabelText('Grand Champion #')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Grand Champion #'), { target: { value: 'GC-9' } });
    fireEvent.change(screen.getByLabelText('Show Legs Won'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ grandChampionNumber: 'GC-9', legsCount: 3 })
    );
  });

  it('carries registration, identity and parent links into the draft', async () => {
    const spies = renderEditor({ animal: kit, shows: [judgeShowForKit] });

    fireEvent.change(screen.getByLabelText('Registration #'), {
      target: { value: 'ARBA-12345' },
    });
    fireEvent.change(screen.getByLabelText('Grand Champion #'), { target: { value: 'GC-9' } });
    fireEvent.change(screen.getByLabelText('Show Legs Won'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Breed'), { target: { value: 'Holland Lop' } });
    fireEvent.change(screen.getByLabelText('Variety / Color'), { target: { value: 'Broken' } });
    fireEvent.change(screen.getByLabelText('Breeder'), { target: { value: 'Meadowbrook' } });
    fireEvent.change(screen.getByLabelText('Owner'), { target: { value: 'Kim' } });
    fireEvent.change(screen.getByLabelText('Rabbit Note'), { target: { value: 'Calm' } });
    fireEvent.change(screen.getByLabelText(/^Sire \(/), { target: { value: 'a-buck' } });
    fireEvent.change(screen.getByLabelText(/^Dam \(/), { target: { value: 'a-doe' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        registrationNumber: 'ARBA-12345',
        grandChampionNumber: 'GC-9',
        legsCount: 3,
        breed: 'Holland Lop',
        variety: 'Broken',
        breederName: 'Meadowbrook',
        ownerName: 'Kim',
        notes: 'Calm',
        sireId: 'a-buck',
        damId: 'a-doe',
      })
    );
  });

  it('refuses a Grand Champion number with no recorded show and judge, beside the field', async () => {
    const spies = renderEditor({ animal: kit });

    fireEvent.change(screen.getByLabelText('Grand Champion #'), { target: { value: 'GC-20418' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Record a show with a judge before adding a Grand Champion number.'
      )
    );
    expect(screen.getByLabelText('Grand Champion #').getAttribute('aria-invalid')).toBe('true');
    expect(spies.onSave).not.toHaveBeenCalled();
  });

  it('refuses GC Eligible legs with no recorded show and judge, beside the field', async () => {
    const spies = renderEditor({ animal: kit });

    fireEvent.change(screen.getByLabelText('Show Legs Won'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Record a show with a judge before claiming GC Eligible.'
      )
    );
    expect(screen.getByLabelText('Show Legs Won').getAttribute('aria-invalid')).toBe('true');
    expect(spies.onSave).not.toHaveBeenCalled();
  });

  it('allows GC Eligible legs when a show with a judge is recorded', async () => {
    const spies = renderEditor({ animal: kit, shows: [judgeShowForKit] });

    fireEvent.change(screen.getByLabelText('Show Legs Won'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(expect.objectContaining({ legsCount: 3 }));
  });

  it('keeps an existing Grand Champion number and leg count when they are not changed', async () => {
    const recorded = makeAnimal('a-kit', {
      name: 'Clover',
      sex: 'Unknown',
      tattoo: 'CLOVER',
      grandChampionNumber: 'GC-20418',
      legsCount: 3,
    });
    const spies = renderEditor({ animal: recorded });

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ grandChampionNumber: 'GC-20418', legsCount: 3 })
    );
  });
});

describe('AnimalEditorModal genetics warnings', () => {
  it('hides the genetics and carrier entry section when the genetics module is hidden', () => {
    renderEditor({ animal: kit });
    expect(screen.queryByLabelText(/Coat Color Genotype Loci/)).toBeNull();
    expect(screen.queryByText(/Interactive Locus Builder/i)).toBeNull();
    expect(screen.queryByText(/Carrier Disclosures/i)).toBeNull();
  });
});

describe('AnimalEditorModal guards', () => {
  it('offers a retired parent in both parent lists without Include Archived', () => {
    const retiredBuck = makeAnimal('a-ret-buck', {
      name: 'Elder',
      sex: 'Male',
      status: 'Retired',
    });
    const retiredDoe = makeAnimal('a-ret-doe', {
      name: 'Matriarch',
      sex: 'Female',
      status: 'Retired',
    });
    renderEditor({ animal: kit, animals: [buck, doe, kit, retiredBuck, retiredDoe] });

    const optionTexts = (label: RegExp) => {
      const input = screen.getByLabelText(label);
      fireEvent.focus(input);
      const texts = screen.getAllByRole('option').map((option) => option.textContent ?? '');
      fireEvent.keyDown(input, { key: 'Escape' });
      return texts;
    };
    const sireOptions = optionTexts(/^Sire \(/);
    const damOptions = optionTexts(/^Dam \(/);
    expect(sireOptions.some((text) => text.includes(retiredBuck.name))).toBe(true);
    expect(damOptions.some((text) => text.includes(retiredDoe.name))).toBe(true);
  });

  it('blocks a sex change that would orphan recorded offspring', async () => {
    const spies = renderEditor({ animal: buck });

    fireEvent.click(screen.getByRole('button', { name: speciesProfile.femaleLabel }));
    expect(screen.getAllByRole('alert')[0].textContent).toContain('Cannot change sex');

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() =>
      expect(
        screen.getAllByRole('alert').some((node) => node.textContent?.includes('Cannot change sex'))
      ).toBe(true)
    );
    expect(spies.onSave).not.toHaveBeenCalled();
  });

  it('opens the collision dialog for a reused same-sex ear number and saves on Add anyway', async () => {
    const spies = renderEditor();

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Atlas Two' } });
    fireEvent.change(screen.getByLabelText('Ear Number'), { target: { value: 'ATLAS' } });
    fireEvent.click(screen.getByRole('button', { name: speciesProfile.maleLabel }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    // A blank breed is not a warning step: Save Rabbit goes straight to the ear-number check.
    expect(screen.queryByText(/No breed or variety\/color/i)).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Add anyway' })).toBeTruthy()
    );
    expect(spies.onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Edit Ear Number' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Add anyway' }));
    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toMatchObject({ breed: '', variety: '' });
    expect(spies.onSave.mock.calls[0][0].needsFixLater).toBe(true);
  });

  it('returns to the ear number field instead of saving when Edit is chosen', async () => {
    const spies = renderEditor();

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Atlas Two' } });
    fireEvent.change(screen.getByLabelText('Ear Number'), { target: { value: 'ATLAS' } });
    fireEvent.click(screen.getByRole('button', { name: speciesProfile.maleLabel }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    // A blank breed is not a warning step: Save Rabbit goes straight to the ear-number check.
    expect(screen.queryByText(/No breed or variety\/color/i)).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Edit Ear Number' })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit Ear Number' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Add anyway' })).toBeNull());
    expect(spies.onSave).not.toHaveBeenCalled();
  });

  it('asks before saving into a full pen and saves on confirmation', async () => {
    setSandboxModuleOverride('cages', 'active');
    const spies = renderEditor({ animal: kit });

    fireEvent.change(screen.getByLabelText('Cage / Pen Location'), { target: { value: 'R-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Confirm Over-Capacity & Save' })).toBeTruthy()
    );
    expect(spies.onSave).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Over-Capacity & Save' }));
    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ id: 'a-kit', cageLocation: 'R-1' })
    );
  });

  it('hides the cage field while cages are hidden and keeps the stored cage location on save', async () => {
    const stored = makeAnimal('a-stored', {
      name: 'Clover Stored',
      sex: 'Female',
      tattoo: 'CLOVER-S',
      cageLocation: 'R-1',
      status: 'Junior',
    });
    const spies = renderEditor({ animal: stored, saveResult: 'a-stored' });

    expect(screen.queryByLabelText('Cage / Pen Location')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Cage \/ Pen/i);

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('button', { name: 'Confirm Over-Capacity & Save' })).toBeNull();
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ id: 'a-stored', cageLocation: 'R-1' })
    );
  });

  it('deletes the record only after the inline confirmation, then says what happened', async () => {
    const spies = renderEditor({ animal: kit });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Animal' }));
    expect(screen.getByText('Breeding records: 0')).toBeTruthy();
    // The keeper is still reading the uses: nothing is deleted.
    expect(spies.onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
    // The second screen asks again; still nothing is deleted.
    expect(screen.getByText(/^Delete Clover\?/)).toBeTruthy();
    expect(spies.onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));

    await waitFor(() => expect(spies.onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a-kit' })
    ));
    // H4: the editor stays open to say which animal went, and the keeper closes it.
    expect(spies.onClose).not.toHaveBeenCalled();
    expect(screen.getByText(/moved to Deleted/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(spies.onClose).toHaveBeenCalledTimes(1);
  });
});

describe('AnimalEditorModal cross-tab edits', () => {
  it('offers the newer saved record and loads it into the open form', async () => {
    const spies = renderEditor({ animal: kit });
    const newer = makeAnimal('a-kit', {
      name: 'Clover Renamed',
      sex: 'Unknown',
      tattoo: 'CLOVER-2',
      cageLocation: '',
      sireId: 'a-buck',
      damId: 'a-doe',
      status: 'Junior',
      updatedAt: '2026-02-01T09:00:00.000Z',
    });

    spies.rerenderWith(newer);

    expect(screen.getByText(/Another tab saved newer changes to/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Load Latest From Other Tab' }));

    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe(
      'Clover Renamed'
    );
    // The newer tattoo comes across with the rest of the record.
    expect((screen.getByDisplayValue('CLOVER-2') as HTMLInputElement).value).toBe('CLOVER-2');
  });

  it('keeps typed entries when another tab changed the same field, then loads theirs on request', async () => {
    const conflict = new ConcurrentEditConflictError(
      [{ field: 'tattoo', label: 'Tattoo / Ear Tag' }],
      makeAnimal('a-kit', { name: 'Clover Two', tattoo: 'CLOVER-2' }),
      undefined,
      { mergedRemoteFields: [{ field: 'weightGrams', label: 'Weight' }] }
    );
    let rejectSave!: (error: Error) => void;
    const saveAttempt = new Promise<string | null>((_, reject) => {
      rejectSave = reject;
    });
    const spies = renderEditor({ animal: kit, savePromise: saveAttempt });

    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'My Typed Name' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    // The save port's rejected promise is the write signal; the conflict alert is read after it.
    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ name: 'My Typed Name' })
    );
    rejectSave(conflict);
    await expect(saveAttempt).rejects.toBe(conflict);

    expect(await screen.findByText('This animal changed in another tab.')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'Changed here too: Tattoo / Ear Tag, Weight.'
    );
    // Each button has its own line, and the typing is still there before reload.
    expect(screen.getByRole('alert').textContent).toContain(
      'Reload This Animal throws away what you typed and loads the saved copy.'
    );
    expect(screen.getByRole('alert').textContent).toContain(
      'Overwrite With My Edits saves what you typed. Your typed entries are kept.'
    );
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe(
      'My Typed Name'
    );

    const loadLatest = screen.getByRole('button', { name: 'Reload This Animal' });
    await waitFor(() => expect((loadLatest as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(loadLatest);

    await waitFor(() =>
      expect(screen.queryByText('This animal changed in another tab.')).toBeNull()
    );
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Clover Two');
    expect(spies.onClose).not.toHaveBeenCalled();
  });

  it('shows one reload sentence and Reload This Animal when the stored animal changed state or a restore landed', async () => {
    const restored = makeAnimal('a-doe', {
      ...doe,
      name: 'Willow Restored',
      updatedAt: '2026-02-01T10:00:00.000Z',
      _rev: 2,
    });
    const conflict = new ConcurrentEditConflictError(
      [],
      restored,
      'This animal changed in another tab. Reload it to see the saved copy.',
      { reloadOnly: true }
    );
    let rejectSave!: (error: Error) => void;
    const saveAttempt = new Promise<string | null>((_, reject) => {
      rejectSave = reject;
    });
    const spies = renderEditor({ animal: doe, savePromise: saveAttempt });

    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'Willow Unsaved A' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    rejectSave(conflict);

    expect(
      await screen.findByText(
        'This animal changed in another tab. Reload it to see the saved copy.'
      )
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Overwrite With My Edits' })).toBeNull();

    const reloadButton = screen.getByRole('button', {
      name: 'Reload This Animal',
    }) as HTMLButtonElement;
    await waitFor(() => expect(reloadButton.disabled).toBe(false));
    fireEvent.click(reloadButton);
    await waitFor(() =>
      expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe(
        'Willow Restored'
      )
    );
    expect(screen.queryByText(/Reload it to see the saved copy/)).toBeNull();
    expect(spies.onClose).not.toHaveBeenCalled();
  });

  it('carries the workspace restore stamp captured when the form opened into the save draft', async () => {
    const restoredAt = '2026-12-21T12:00:00.000Z';
    const spies = renderEditor({
      animal: doe,
      workspaceRestoreAtIso: restoredAt,
      saveResult: 'a-doe',
    });

    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'Willow Edited' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(spies.onSave).toHaveBeenCalledTimes(1));
    expect(spies.onSave.mock.calls[0][0]._concurrentBase?._openedAtRestoreIso).toBe(restoredAt);
  });
});

describe('AnimalEditorModal crossbreed split stays hidden', () => {
  const rexDoe = makeAnimal('x-rex', {
    name: 'Rusty',
    breed: 'Rex',
    sex: 'Female',
    tattoo: 'RUSTY',
    cageLocation: 'R-3',
  });
  const crossKit = makeAnimal('x-kit', {
    name: 'Ember',
    sex: 'Unknown',
    tattoo: 'EMBER',
    cageLocation: '',
    sireId: 'a-buck',
    damId: 'x-rex',
    status: 'Junior',
  });

  function renderCrossbred(animal: Animal) {
    render(
      <AnimalEditorModal
        initialAnimal={animal}
        speciesProfile={speciesProfile}
        speciesAnimals={[buck, rexDoe, crossKit]}
        speciesCages={pens}
        animalCareLogs={[]}
        preferredUnit="lbs_oz"
        currencyCode="USD"
        defaultBreederName="Breeder"
        defaultOwnerName="Owner"
        opfsSupported={false}
        autoOffloadRetiredToOpfs={false}
        onSave={vi.fn(async () => 'x-kit')}
        onDelete={vi.fn(async () => undefined)}
        onClose={vi.fn()}
        onOffloadRetiredAnimal={vi.fn(async () => undefined)}
        onSetAutoOffloadRetired={vi.fn()}
      />
    );
  }

  it('shows no breed split or crossbreed check for a crossbred animal', () => {
    renderCrossbred(crossKit);
    expect(screen.queryByText(/Crossbreed split:/)).toBeNull();
    expect(screen.queryByText(/Crossbreed check:/)).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/crossbreed/i);
  });
});

describe('AnimalEditorModal pedigree-cards gate', () => {
  it('takes the For Sale listing block away with the module', () => {
    FORCED_MODULES.delete('pedigree-cards');
    try {
      renderEditor({ animal: doe });
      expect(screen.queryByRole('checkbox', { name: /Mark Available For Sale/ })).toBeNull();
    } finally {
      FORCED_MODULES.add('pedigree-cards');
    }
  });
});
