// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Species editor, depth. The schedule modal is the only place a breeder can
 * change gestation, weaning and rebreed offsets, the sex/birth vocabulary, the
 * master task milestone rules and per-breed overrides. This suite drives a
 * blank custom species, a preset prefill, both editors, the numeric clamps and
 * the empty-species removal gate.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesEditorModal } from '../SpeciesEditorModal';
import type { SpeciesProfile } from '../../domain/models';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

type ModalProps = ComponentProps<typeof SpeciesEditorModal>;
type SaveProfile = Parameters<ModalProps['onSave']>[0];

function renderModal(overrides: Partial<ModalProps> = {}) {
  const onSave = vi.fn(async (_profile: SaveProfile): Promise<boolean> => true);
  const onDelete = vi.fn();
  const onDownloadTimestampedBackup = vi.fn();
  const onClose = vi.fn();
  render(
    <SpeciesEditorModal
      initialProfile={null}
      existingNames={['Rabbit', 'Sheep']}
      onSave={onSave}
      onDelete={onDelete}
      onDownloadTimestampedBackup={onDownloadTimestampedBackup}
      onClose={onClose}
      {...overrides}
    />
  );
  return { onSave, onDelete, onDownloadTimestampedBackup, onClose };
}

function submitForm() {
  const form = screen.getByRole('dialog').querySelector('form');
  if (!form) throw new Error('Species editor form not found');
  fireEvent.submit(form);
}

function field(label: RegExp | string) {
  return screen.getByLabelText(label) as HTMLInputElement;
}

const horseProfile = (): SpeciesProfile => ({
  ...makeSpeciesProfile('Horse'),
  id: 'species-horse',
  name: 'Horse',
  birthEventLabel: 'Foaling',
  maleLabel: 'Stallion',
  femaleLabel: 'Mare',
  offspringLabel: 'Foal',
  gestationDays: 340,
  weanDaysAfterBirth: 150,
  rebreedDaysAfterBirth: 30,
  exampleBreeds: ['Quarter Horse'],
  milestones: [
    {
      label: 'Preg Check',
      relativeTo: 'AFTER_BRED',
      daysOffset: 18,
      category: 'Palpation',
      priority: 'Normal',
    },
  ],
  memoText: 'Breed notes stay',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeciesEditorModal creation', () => {
  it('WEIGHT-UNITS-ENTRY-1: offers Use main setting as the blank override and saves no override', async () => {
    const { onSave } = renderModal();
    const unit = field(/Species Weight Unit Override/) as unknown as HTMLSelectElement;
    expect(Array.from(unit.options).map((o) => o.textContent)).toContain('Use main setting');
    expect(unit.value).toBe('');
    fireEvent.change(field(/Livestock \/ Species Name/), { target: { value: 'Quail' } });
    submitForm();
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].preferredUnit).toBeUndefined();
  });

  it('rejects a blank name and then creates a normalized custom species', async () => {
    const { onSave, onClose } = renderModal();
    submitForm();
    expect(screen.getByRole('alert').textContent).toMatch(/Please enter a species name/);
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(field(/Livestock \/ Species Name/), { target: { value: '  Mini Donkey  ' } });
    fireEvent.change(field(/Birth \/ Hatch Event Term/), { target: { value: '  Foaling ' } });
    fireEvent.change(field(/Gestation \/ Incubation/), { target: { value: '0' } });
    fireEvent.change(field(/Wean \/ Separate/), { target: { value: '' } });
    fireEvent.change(field(/Rebreed Check/), { target: { value: 'abc' } });
    fireEvent.change(field(/Maturity Cutoff \(Days, opt\.\)/), { target: { value: '0' } });
    fireEvent.change(field(/Male Term/), { target: { value: ' ' } });
    fireEvent.change(field(/Female Term/), { target: { value: '' } });
    fireEvent.change(field(/Offspring Term/), { target: { value: ' ' } });
    fireEvent.change(field(/Common Breeds/), {
      target: { value: 'Miniature Mediterranean, Sardinian, , ' },
    });
    fireEvent.change(field(/Optional Default Animal Name Prefix/), {
      target: { value: ' Willow Creek ' },
    });
    const unit = field(/Species Weight Unit Override/);
    fireEvent.change(unit, { target: { value: 'kg' } });

    expect(screen.getByText(/Custom Master Task List Milestone Dates \(3\)/)).toBeTruthy();
    submitForm();

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0][0];
    expect(saved.id).toBe('species-mini-donkey');
    expect(saved.name).toBe('Mini Donkey');
    expect(saved.birthEventLabel).toBe('Foaling');
    expect(saved.gestationDays).toBe(114);
    expect(saved.weanDaysAfterBirth).toBe(56);
    expect(saved.rebreedDaysAfterBirth).toBe(45);
    expect(saved.maturityDays).toBeUndefined();
    expect(saved.maleLabel).toBe('Male');
    expect(saved.femaleLabel).toBe('Female');
    expect(saved.offspringLabel).toBe('Offspring');
    expect(saved.defaultAnimalPrefix).toBe('Willow Creek');
    expect(saved.preferredUnit).toBe('kg');
    expect(saved.exampleBreeds).toEqual(['Miniature Mediterranean', 'Sardinian']);
    expect(saved.milestones).toHaveLength(3);
    expect(saved.createdAt).toBeTruthy();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('refuses a duplicate species name that already exists in the workspace', () => {
    const { onSave } = renderModal();
    fireEvent.change(field(/Livestock \/ Species Name/), { target: { value: 'rabbit' } });
    submitForm();
    expect(screen.getByRole('alert').textContent).toMatch(
      /"rabbit" is already set up in this app/
    );
    expect(onSave).not.toHaveBeenCalled();
  });

  it('prefills from a preset template and renames a colliding preset', () => {
    const { onSave } = renderModal({ existingNames: ['Rabbit'] });
    fireEvent.click(screen.getByRole('button', { name: 'Start From Preset Template' }));
    expect(screen.getByRole('button', { name: /Rabbit \(31d\)/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Rabbit \(31d\)/ }));

    expect(field(/Livestock \/ Species Name/).value).toBe('Rabbit (Custom)');
    expect(field(/Gestation \/ Incubation/).value).toBe('31');
    expect(field(/Male Term/).value).toBe('Buck');
    expect(field(/Offspring Term/).value).toBe('Kit');
    expect(field(/Common Breeds/).value).toContain('New Zealand');

    // The preset's fourth rule is already an instruction, so the delete button must not say the
    // verb twice to a screen reader.
    expect(screen.getByRole('button', { name: 'Remove & Clean Nestbox' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remove Remove & Clean Nestbox' })).toBeNull();

    submitForm();
    const saved = onSave.mock.calls[0][0];
    expect(saved.name).toBe('Rabbit (Custom)');
    expect(saved.gestationDays).toBe(31);
    expect(saved.milestones.length).toBeGreaterThan(0);
  });

  it('resets every field when the blank custom mode is chosen again', () => {
    renderModal();
    fireEvent.change(field(/Livestock \/ Species Name/), { target: { value: 'Yak' } });
    fireEvent.change(field(/Gestation \/ Incubation/), { target: { value: '280' } });
    fireEvent.click(screen.getByRole('button', { name: /Custom Livestock \(Blank\)/ }));
    expect(field(/Livestock \/ Species Name/).value).toBe('');
    expect(field(/Gestation \/ Incubation/).value).toBe('114');
    expect(field(/Male Term/).value).toBe('Sire');
  });

  it('adds and removes a milestone rule with its chosen timing, category and priority', () => {
    renderModal();
    fireEvent.change(screen.getByLabelText('New milestone label'), {
      target: { value: 'Candling Eggs' },
    });
    fireEvent.change(screen.getByLabelText('Days offset'), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText('Milestone timing relative to event'), {
      target: { value: 'AFTER_BRED' },
    });
    fireEvent.change(screen.getByLabelText('Rule category'), { target: { value: 'Palpation' } });
    fireEvent.change(screen.getByLabelText('Rule priority'), { target: { value: 'Low' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Custom Date Rule/ }));

    expect(screen.getByText(/Custom Master Task List Milestone Dates \(4\)/)).toBeTruthy();
    expect(screen.getAllByText('Candling Eggs').length).toBeGreaterThan(0);
    expect(screen.getByText(/Palpation · Low priority/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Candling Eggs days offset'), { target: { value: '9' } });
    fireEvent.change(screen.getByLabelText('Candling Eggs timing'), {
      target: { value: 'BEFORE_BIRTH' },
    });
    expect((screen.getByLabelText('Candling Eggs days offset') as HTMLInputElement).value).toBe('9');
    expect((screen.getByLabelText('Candling Eggs timing') as HTMLSelectElement).value).toBe(
      'BEFORE_BIRTH'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove Candling Eggs' }));
    expect(screen.getByText(/Custom Master Task List Milestone Dates \(3\)/)).toBeTruthy();
    expect(screen.queryByText('Candling Eggs')).toBeNull();
  });

  it('refuses an empty milestone label without changing the rule count', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: /Add Custom Date Rule/ }));
    expect(screen.getByText(/Custom Master Task List Milestone Dates \(3\)/)).toBeTruthy();
  });

  it('shows a message and disables adding when the 15-milestone cap is reached', () => {
    renderModal();
    const label = screen.getByLabelText('New milestone label');
    const add = screen.getByRole('button', { name: /Add Custom Date Rule/ }) as HTMLButtonElement;
    for (let i = 0; i < 12; i += 1) {
      fireEvent.change(label, { target: { value: `Extra rule ${i + 1}` } });
      fireEvent.click(add);
    }
    expect(screen.getByText(/Custom Master Task List Milestone Dates \(15\)/)).toBeTruthy();
    expect(add.disabled).toBe(true);
    expect(screen.getByText(/Milestone limit reached \(15\)/)).toBeTruthy();
  });
});

describe('SpeciesEditorModal editing', () => {
  it('loads an existing profile and saves edits while keeping its id and memo', async () => {
    const profile = horseProfile();
    const { onSave, onClose } = renderModal({
      initialProfile: profile,
      existingNames: ['Horse', 'Rabbit'],
    });
    expect(screen.getByRole('dialog', { name: 'Configure Horse' })).toBeTruthy();
    expect(screen.getByText('Edit Horse Livestock Schedule')).toBeTruthy();
    expect(field(/Livestock \/ Species Name/).value).toBe('Horse');
    expect(field(/Gestation \/ Incubation/).value).toBe('340');
    expect(field(/Male Term/).value).toBe('Stallion');
    expect(field(/Maturity Cutoff \(Days, opt\.\)/).value).toBe('');

    fireEvent.change(field(/Livestock \/ Species Name/), { target: { value: 'Draft Horse' } });
    fireEvent.change(field(/Rebreed Check/), { target: { value: '35' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Livestock Schedule' }));

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0][0];
    expect(saved.id).toBe(profile.id);
    expect(saved.name).toBe('Draft Horse');
    expect(saved.rebreedDaysAfterBirth).toBe(35);
    expect(saved.memoText).toBe('Breed notes stay');
    expect(saved.createdAt).toBe(profile.createdAt);
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('allows renaming the built-in Rabbit schedule like any other species', () => {
    renderModal({
      initialProfile: makeSpeciesProfile('Rabbit'),
      existingNames: ['Rabbit', 'Sheep'],
    });
    expect(field(/Livestock \/ Species Name/).disabled).toBe(false);
  });

  it('keeps stillborn records off by default for Rabbit and saves the species opt-in', async () => {
    const rabbit = makeSpeciesProfile('Rabbit');
    const { onSave } = renderModal({ initialProfile: rabbit, existingNames: ['Rabbit', 'Sheep'] });
    const checkbox = screen.getByRole('checkbox', {
      name: /Create a record for each stillborn kit/i,
    }) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    submitForm();
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].recordStillbornOffspring).toBe(true);
  });

  it('keeps the modal open when the save is refused', async () => {
    const onSave = vi.fn(async (_profile: SaveProfile): Promise<boolean> => false);
    const { onClose } = renderModal({ onSave });
    fireEvent.change(field(/Livestock \/ Species Name/), { target: { value: 'Quail' } });
    submitForm();

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('adds, edits and removes a per-breed schedule override', () => {
    renderModal({ initialProfile: horseProfile(), existingNames: ['Horse', 'Rabbit'] });

    fireEvent.click(screen.getByRole('button', { name: /Save Breed Override/ }));
    expect(screen.getAllByRole('alert')[0].textContent).toMatch(/Enter a breed name/);

    fireEvent.change(field(/Breed \/ Variety Name/), {
      target: { value: 'Flemish Giant' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Breed Override/ }));
    expect(screen.getAllByRole('alert')[0].textContent).toMatch(
      /Enter at least one gestation, weaning, rebreed, maturity/
    );

    fireEvent.change(field(/^Gestation \(d\)$/), { target: { value: '300' } });
    fireEvent.change(field(/^Wean \(\+d\)$/), { target: { value: '120' } });
    fireEvent.change(field(/Maturity Cutoff \(d, opt\.\)/), { target: { value: '500' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Breed Override/ }));

    expect(screen.getByText(/Per-Breed Schedule Overrides \(1\)/)).toBeTruthy();
    expect(screen.getByText('Flemish Giant')).toBeTruthy();
    expect(
      screen.getByText(/Gestation 300d · Wean \+120d · Maturity 500d/)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(field(/^Gestation \(d\)$/).value).toBe('300');

    fireEvent.change(field(/^Gestation \(d\)$/), { target: { value: '310' } });
    fireEvent.change(field(/^Wean \(\+d\)$/), { target: { value: '' } });
    fireEvent.change(field(/Maturity Cutoff \(d, opt\.\)/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Breed Override/ }));
    expect(screen.getByText(/Gestation 310d/)).toBeTruthy();
    expect(screen.queryByText(/Wean \+120d/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Flemish Giant override' }));
    expect(screen.getByText(/Per-Breed Schedule Overrides \(0\)/)).toBeTruthy();
  });

  it('saves milestone day offsets inside a breed override and clears the draft', () => {
    renderModal({ initialProfile: horseProfile(), existingNames: ['Horse', 'Rabbit'] });
    fireEvent.change(field(/Breed \/ Variety Name/), { target: { value: 'Warmblood' } });
    fireEvent.change(field(/^Gestation \(d\)$/), { target: { value: '330' } });
    fireEvent.change(screen.getByLabelText('Preg Check'), { target: { value: '21' } });
    expect(screen.getByRole('button', { name: 'Clear Draft' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Save Breed Override/ }));

    expect(screen.getByText(/Preg Check: 21d/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear Draft' }));
    expect(field(/Breed \/ Variety Name/).value).toBe('');
    expect(field(/^Gestation \(d\)$/).value).toBe('');
    expect(screen.queryByRole('button', { name: 'Clear Draft' })).toBeNull();
  });
});

describe('SpeciesEditorModal empty-species removal', () => {
  it('walks the backup warning and removes an empty species', () => {
    const profile = horseProfile();
    const { onDelete, onDownloadTimestampedBackup, onClose } = renderModal({
      initialProfile: profile,
      existingNames: ['Horse', 'Rabbit'],
      recordCount: 0,
    });
    const remove = screen.getByRole('button', {
      name: 'Remove Empty Species',
    }) as HTMLButtonElement;
    expect(remove.disabled).toBe(false);

    fireEvent.click(remove);
    fireEvent.click(
      screen.getByRole('button', { name: 'Download Timestamped Horse Backup' })
    );
    expect(onDownloadTimestampedBackup).toHaveBeenCalledWith('Horse');

    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]);
    expect(screen.queryByText(/Recommend Backing Up/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Empty Species' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Remove Horse' }));
    expect(onDelete).toHaveBeenCalledWith(profile);
    expect(onClose).toHaveBeenCalled();
  });

  it('explains why removal is blocked for a populated or last remaining species', () => {
    renderModal({
      initialProfile: horseProfile(),
      existingNames: ['Horse', 'Rabbit'],
      recordCount: 3,
    });
    expect(
      (screen.getByRole('button', { name: 'Remove Empty Species' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      screen.getByText(/Only empty species can be fully removed \(3 records left\)/)
    ).toBeTruthy();
    cleanup();

    renderModal({
      initialProfile: horseProfile(),
      existingNames: ['Horse'],
      recordCount: 0,
    });
    expect(
      screen.getByText(/At least one species must stay in this app/)
    ).toBeTruthy();
  });
});

describe('SpeciesEditorModal calendar code', () => {
  // The host owns the settings map; this stands in for speciesClaimingCode's answer.
  const codeOwner = (code: string, speciesName: string): string | null => {
    const owners: Record<string, string> = { HRS: 'Horse', SHP: 'Sheep' };
    const owner = owners[code];
    return owner && owner.toLowerCase() !== speciesName.toLowerCase() ? owner : null;
  };

  it('reads the species code here instead of Settings and saves a change with the species', async () => {
    const onSaveCalendarCode = vi.fn();
    renderModal({
      initialProfile: horseProfile(),
      existingNames: ['Horse', 'Rabbit'],
      initialCalendarCode: 'HRS',
      calendarCodeOwner: codeOwner,
      onSaveCalendarCode,
    });
    const code = field(/Calendar code/);
    expect(code.value).toBe('HRS');

    fireEvent.change(code, { target: { value: 'hor' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Livestock Schedule' }));
    await vi.waitFor(() => expect(onSaveCalendarCode).toHaveBeenCalledWith('Horse', 'HOR'));
  });

  it('names the species that already owns a code, blocks Save and keeps the form open', async () => {
    const onSaveCalendarCode = vi.fn();
    const onSave = vi.fn(async () => true);
    renderModal({
      initialProfile: horseProfile(),
      existingNames: ['Horse', 'Rabbit'],
      initialCalendarCode: 'HRS',
      calendarCodeOwner: codeOwner,
      onSaveCalendarCode,
      onSave,
    });
    const code = field(/Calendar code/);
    expect(code.getAttribute('autocorrect')).toBe('off');
    expect(code.getAttribute('autocapitalize')).toBe('characters');
    expect(code.getAttribute('spellcheck')).toBe('false');
    fireEvent.change(code, { target: { value: 'shp' } });
    expect(screen.getByText('Used by Sheep')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save Livestock Schedule' }));
    await vi.waitFor(() =>
      expect(screen.getByRole('dialog').textContent).toContain(
        'Calendar code SHP is already used by Sheep. Pick a different code.'
      )
    );
    expect(onSave).not.toHaveBeenCalled();
    expect(onSaveCalendarCode).not.toHaveBeenCalled();
  });

  it('offers no code editor when the host has no settings writer', () => {
    renderModal();
    expect(screen.queryByLabelText(/Calendar code/)).toBeNull();
  });
});

describe('SpeciesEditorModal crossbreed naming stays hidden', () => {
  const storedCrossbreed = {
    naming: 'mutt-type' as const,
    muttBreed: 'Mutt - Meat Type',
    autoPromote: false,
    pedigreeDepth: 4,
  };
  const crossbreedProfile = (): SpeciesProfile => ({
    ...horseProfile(),
    crossbreed: storedCrossbreed,
  });

  it('shows no Crossbreed Naming block for an edited species that stores settings', () => {
    renderModal({ initialProfile: crossbreedProfile(), existingNames: ['Horse', 'Rabbit'] });
    expect(screen.queryByText('Crossbreed Naming')).toBeNull();
    expect(screen.queryByLabelText(/^Naming$/)).toBeNull();
    expect(screen.queryByLabelText(/Mutt breed name/)).toBeNull();
    expect(screen.queryByLabelText(/Pedigree generations/)).toBeNull();
    expect(screen.queryByLabelText(/Promote the offspring into the breed/)).toBeNull();
    expect(screen.queryByText(/two breeds in its pedigree/)).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/crossbreed/i);
  });

  it('saves the stored crossbreed block unchanged when another field is edited', async () => {
    const { onSave } = renderModal({
      initialProfile: crossbreedProfile(),
      existingNames: ['Horse', 'Rabbit'],
    });
    fireEvent.change(field(/Rebreed Check/), { target: { value: '35' } });
    submitForm();

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0][0];
    expect(saved.rebreedDaysAfterBirth).toBe(35);
    expect(saved.crossbreed).toEqual(storedCrossbreed);
  });
});

describe('SpeciesEditorModal dismissal', () => {
  it('closes through the X, the cancel button and the Escape key', () => {
    const { onClose } = renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
