/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BreedingScreen deep render tests (ledger part 2 and litter outcome).
 */

// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  TS,
  profile,
  settings,
  idLabels,
  sire,
  dam,
  makeBreeding,
  bredRecord,
  bornRecord,
  staleWeaningTask,
  makeActiveData,
  buildScreenProps,
  deferAnswer,
  resetBreedingTestMocks,
} from './breedingScreen.deep.helper';
import type { OutcomePatch, ScreenProps } from './breedingScreen.deep.helper';
import { BreedingScreen } from '../BreedingScreen';
import { resolveSpeciesWeightUnit } from '../../domain/models';
import type { Animal, BreedingRecord } from '../../domain/models';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';

function renderScreen(overrides: Partial<ScreenProps> = {}) {
  const props = buildScreenProps(overrides);
  const view = render(<BreedingScreen {...props} />);
  return { ...view, props };
}

function openOutcomeFor(index = 0) {
  const buttons = screen.getAllByRole('button', {
    name: /Record births \/ counts/
  });
  fireEvent.click(buttons[index]);
  return screen.getByRole('dialog', { name: 'Update Kindling' });
}
function submitOutcome() {
  fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
  // A 0-live, 0-stillborn litter asks once before it saves; these tests keep that path moving.
  const confirm = screen.queryByRole('button', { name: /Yes, no .* save it/ });
  if (confirm) fireEvent.click(confirm);
}
afterEach(() => {
  cleanup();
  resetBreedingTestMocks();
});

describe('BreedingScreen ledger', () => {
  it('only the row whose prompt is open can confirm its own delete', () => {
    const onDeleteBreeding = vi.fn();
    renderScreen({ onDeleteBreeding });

    fireEvent.click(screen.getAllByRole('button', { name: /Delete breeding record for/ })[0]);
    expect(screen.getAllByRole('button', { name: 'Yes, delete' })).toHaveLength(1);

    // Tapping another row's trash moves the prompt to that row, and its confirm deletes only it.
    fireEvent.click(screen.getAllByRole('button', { name: /Delete breeding record for/ })[0]);
    expect(screen.getAllByRole('button', { name: 'Yes, delete' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(onDeleteBreeding).toHaveBeenCalledTimes(1);
    expect(onDeleteBreeding).toHaveBeenCalledWith(bornRecord.id);
  });

  it('shows 0 live and 0 stillborn on a recorded empty litter row', () => {
    const emptyLitter = makeBreeding({
      id: 'br-empty',
      status: 'Born',
      actualBirthDateIso: '2026-04-02',
      liveCount: 0,
      stillbornCount: 0,
      weanedCount: 0,
    });
    renderScreen({ activeData: makeActiveData({ breedings: [emptyLitter] }) });

    expect(screen.getByText(/Kindling: Apr 2, 2026/)).toBeTruthy();
    expect(screen.getByText(/0 live \/ 0 stillborn \/ 0 weaned/)).toBeTruthy();
  });

  it('shows the saved weaned count and weaning date on the breeding row', () => {
    const weanedRecord = makeBreeding({
      id: 'br-weaned',
      status: 'Weaned',
      actualBirthDateIso: '2026-04-02',
      liveCount: 5,
      stillbornCount: 1,
      weanedCount: 4,
      weanedDateIso: '2026-06-01',
    });
    renderScreen({ activeData: makeActiveData({ breedings: [weanedRecord] }) });

    expect(screen.getByText(/5 live \/ 1 stillborn \/ 4 weaned/)).toBeTruthy();
    expect(screen.getByText(/Weaned Jun 1, 2026/)).toBeTruthy();
  });

  it('adds the weaned kits to the herd from the breeding row and links to the Herd page', async () => {
    const weanedRecord = makeBreeding({
      id: 'br-weaned',
      status: 'Weaned',
      actualBirthDateIso: '2026-04-02',
      liveCount: 5,
      stillbornCount: 1,
      weanedCount: 4,
      weanedDateIso: '2026-06-01',
    });
    const outcomeAnswer = deferAnswer<boolean>();
    const onUpdateOutcome = vi.fn(
      (_record: BreedingRecord, _patch: OutcomePatch) => outcomeAnswer.promise
    );
    const onGoToHerd = vi.fn();
    renderScreen({
      activeData: makeActiveData({ breedings: [weanedRecord] }),
      onUpdateOutcome,
      onGoToHerd,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add weaned kits to the herd' }));

    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const [record, patch] = onUpdateOutcome.mock.calls[0];
    expect(record.id).toBe(weanedRecord.id);
    expect(patch).toMatchObject({
      status: 'Weaned',
      actualBirthDateIso: '2026-04-02',
      weanedCount: 4,
      weanedDateIso: '2026-06-01',
      registerWeanedKitCount: 4,
    });

    // The outcome port's resolved promise is the save signal; the notice is read after it.
    const outcomePortAnswer = onUpdateOutcome.mock.results[0]?.value;
    expect(outcomePortAnswer).toBe(outcomeAnswer.promise);
    outcomeAnswer.resolve(true);
    await expect(outcomePortAnswer).resolves.toBe(true);

    const notice = await screen.findByRole('status');
    expect(notice.textContent).toContain('Added 4 weaned kits');
    fireEvent.click(screen.getByRole('button', { name: 'Go to the Herd page' }));
    expect(onGoToHerd).toHaveBeenCalledTimes(1);
  });

  it('shows existing kits and offers the missing live-born kits when some were not created yet', () => {
    const existingKits = [1, 2].map(
      (n) =>
        ({
          id: `kit-${n}`,
          tattoo: `WL2-K${n}`,
          name: `Willow Kit #${n}`,
          species: profile.name,
          sex: n === 2 ? 'Male' : 'Female',
          status: 'Kit',
          birthDateIso: '2026-04-02',
          sireId: sire.id,
          damId: dam.id,
          notes: 'Auto-registered from Clover × Willow litter.',
          cageLocation: '',
          breederName: '',
          ownerName: '',
          createdAt: TS,
          updatedAt: TS,
        }) as Animal
    );
    const kindledKits = makeBreeding({
      id: 'br-kits',
      status: 'Weaned',
      actualBirthDateIso: '2026-04-02',
      liveCount: 4,
      weanedCount: 4,
      weanedDateIso: '2026-06-01',
      offspringCreated: true,
    });
    renderScreen({
      activeData: makeActiveData({
        animals: [sire, dam, ...existingKits],
        breedings: [kindledKits],
      }),
    });

    expect(screen.getByText(/2 kit records already in the herd/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add weaned kits to the herd' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
  });

  it('offers to add the missing kits when more were weaned after some already exist', async () => {
    const existingKits = [1].map(
      (n) =>
        ({
          id: `kit-${n}`,
          tattoo: `WL2-K${n}`,
          name: `Willow Kit #${n}`,
          species: profile.name,
          sex: 'Female',
          status: 'Kit',
          birthDateIso: '2026-04-02',
          sireId: sire.id,
          damId: dam.id,
          notes: 'Auto-registered from Clover × Willow litter.',
          cageLocation: '',
          breederName: '',
          ownerName: '',
          createdAt: TS,
          updatedAt: TS,
        }) as Animal
    );
    const weanedRecord = makeBreeding({
      id: 'br-more',
      status: 'Weaned',
      actualBirthDateIso: '2026-04-02',
      liveCount: 4,
      weanedCount: 4,
      weanedDateIso: '2026-06-01',
      offspringCreated: true,
    });
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({
        animals: [sire, dam, ...existingKits],
        breedings: [weanedRecord],
      }),
      onUpdateOutcome,
    });

    expect(screen.getByText(/1 kit record already in the herd/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add weaned kits to the herd' }));
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    expect(onUpdateOutcome.mock.calls[0][1]).toMatchObject({ registerWeanedKitCount: 4 });
  });

  it('opens the printable breeding certificate and edits its note', () => {
    renderScreen();
    fireEvent.click(screen.getAllByRole('button', { name: /Breeding Certificate/ })[0]);
    expect(
      screen.getByRole('dialog', {
        name: `Breeding Certificate — ${dam.name} × ${sire.name}`,
      })
    ).toBeTruthy();
    const note = screen.getByLabelText('Optional breeding certificate note');
    fireEvent.change(note, { target: { value: 'Stud service paid in full' } });
    expect((note as HTMLInputElement).value).toBe('Stud service paid in full');
    fireEvent.click(screen.getAllByRole('button', { name: 'Close preview' })[0]);
    expect(screen.queryByRole('dialog', { name: /Breeding Certificate/ })).toBeNull();
  });
});

describe('BreedingScreen litter outcome modal', () => {
  it('saves counts, ultrasound, milestones and junior drafts without a fee field', async () => {
    // Milestones feed the Growth lab; turn growth on in this test to drive its card (HIDE-GROWTH-1).
    setSandboxModuleOverride('growth', 'active');
    const outcomeAnswer = deferAnswer<boolean>();
    const onUpdateOutcome = vi.fn(
      (_record: BreedingRecord, _patch: OutcomePatch) => outcomeAnswer.promise
    );
    renderScreen({ onUpdateOutcome });
    openOutcomeFor(0);

    fireEvent.change(screen.getByLabelText('Kindling date'), {
      target: { value: '2026-04-02' },
    });
    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText(/^Stillborn/), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText(/^Fostered kits/), { target: { value: '-1' } });
    fireEvent.change(screen.getByLabelText(/^Weaned/), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Scan Date'), {
      target: { value: '2026-03-20' },
    });
    const scanResult = screen.getByLabelText('Scan Result');
    const confirmedOption = Array.from((scanResult as HTMLSelectElement).options).find(
      (option) => option.value !== ''
    );
    expect(confirmedOption).toBeTruthy();
    fireEvent.change(scanResult, { target: { value: confirmedOption?.value } });
    fireEvent.change(screen.getByLabelText('Est. Fetal Count'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Ultrasound Due Date Override'), {
      target: { value: '2026-04-10' },
    });
    // Kim, 2026-12-15 14:08 CST: the stud / service fee is a component of the breeding itself,
    // not the litter, so this kindling dialog never collects it.
    expect(screen.queryByLabelText('Stud / Service Fee')).toBeNull();
    expect(screen.queryByLabelText(/^Amount \(/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Litter outcome notes'), {
      target: { value: 'Litter of 7, one stillborn' },
    });
    // The kit records now follow the live count while "Add these kits to the herd" stays on.
    expect(screen.getByLabelText(`${profile.offspringLabel} #1 name`)).toBeTruthy();
    expect(
      (screen.getByLabelText(`${profile.offspringLabel} #2 sex`) as HTMLSelectElement).value
    ).toBe('Male');

    fireEvent.click(screen.getByRole('button', { name: '+21d' }));
    fireEvent.change(screen.getByLabelText(/Milestone 1 weight/), {
      target: { value: '1.5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Input: Total Litter' }));
    expect(screen.getByText(/Avg\//)).toBeTruthy();

    submitOutcome();

    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const [record, patch] = onUpdateOutcome.mock.calls[0];
    expect(record.id).toBe(bredRecord.id);
    expect(patch.status).toBe('Born');
    expect(patch.actualBirthDateIso).toBe('2026-04-02');
    expect(patch.liveCount).toBe(7);
    expect(patch.stillbornCount).toBe(1);
    expect(patch.fosteredCount).toBe(-1);
    expect(patch.weanedCount).toBe(5);
    expect(patch.ultrasoundResult).toBe(confirmedOption?.value);
    expect(patch.ultrasoundFetalCount).toBe(8);
    expect(patch.ultrasoundProjectedDueIso).toBe('2026-04-10');
    expect(patch.serviceFeeDirection).toBeUndefined();
    expect(patch.serviceFeeCents).toBeUndefined();
    // 7 born minus 1 stillborn is 6 live; 1 fostered out leaves 5 kits in this herd.
    expect(patch.registerJuniorCount).toBe(5);
    expect(patch.offspringDrafts).toHaveLength(5);
    expect(patch.offspringDrafts?.[0].sex).toBe('Female');
    const grams = parseWeightInputToGrams('1.5', resolveSpeciesWeightUnit(profile, settings));
    expect(patch.litterWeightMilestones?.[0].ageDays).toBe(21);
    expect(patch.litterWeightMilestones?.[0].avgWeightGrams).toBe(grams);
    expect(patch.litterWeightMilestones?.[0].totalWeightGrams).toBe(grams * 7);
    expect(patch.shiftPostBirthTasksToActualDate).toBe(false);
    // The outcome port's resolved promise is the save signal; the dialog closes after it settles.
    const outcomePortAnswer = onUpdateOutcome.mock.results[0]?.value;
    expect(outcomePortAnswer).toBe(outcomeAnswer.promise);
    outcomeAnswer.resolve(true);
    await expect(outcomePortAnswer).resolves.toBe(true);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('blocks duplicate litter IDs until the override phrase is typed', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({ activeData: makeActiveData({ breedings: [bredRecord] }), onUpdateOutcome });
    openOutcomeFor(0);
    // The dialog opens on a blank date now, and a Born outcome without a real date is refused
    // before any draft is checked, so give it the kindling date this case is not about.
    fireEvent.change(screen.getByLabelText('Kindling date'), {
      target: { value: '2026-04-02' },
    });
    fireEvent.change(screen.getByLabelText(/^Born/), {
      target: { value: '2' },
    });
    fireEvent.change(
      screen.getByLabelText(`${profile.offspringLabel} #1 ${idLabels.shortLabel}`),
      { target: { value: dam.tattoo } }
    );

    expect(screen.getByText(new RegExp(`Duplicate ${idLabels.shortLabel}`))).toBeTruthy();
    submitOutcome();
    await waitFor(() => expect(screen.getByText(/Type "override" below or change/)).toBeTruthy());
    expect(onUpdateOutcome).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/allow duplicate/), {
      target: { value: 'override' },
    });
    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const patch = onUpdateOutcome.mock.calls[0][1];
    expect(patch.offspringDrafts?.[0].tattoo).toBe(dam.tattoo);
    expect(patch.offspringDrafts).toHaveLength(2);
  });

  it('keeps the dialog open when the outcome save is refused', async () => {
    const outcomeAnswer = deferAnswer<boolean>();
    const onUpdateOutcome = vi.fn(
      (_record: BreedingRecord, _patch: OutcomePatch) => outcomeAnswer.promise
    );
    renderScreen({ onUpdateOutcome });
    openOutcomeFor(0);
    // A blank kindling date is refused before the save reaches the importer, so set it first: this
    // case is about the importer's refusal, not about the date rule.
    fireEvent.change(screen.getByLabelText('Kindling date'), {
      target: { value: '2026-04-02' },
    });
    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    // The outcome port's refused promise settles before the dialog stays open.
    const outcomePortAnswer = onUpdateOutcome.mock.results[0]?.value;
    expect(outcomePortAnswer).toBe(outcomeAnswer.promise);
    outcomeAnswer.resolve(false);
    await expect(outcomePortAnswer).resolves.toBe(false);
    expect(screen.getByRole('dialog', { name: 'Update Kindling' })).toBeTruthy();
  });

  it('shifts stale post-birth chores only while the checkbox is checked', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({
        breedings: [bornRecord],
        tasks: [staleWeaningTask],
      }),
      onUpdateOutcome,
    });
    openOutcomeFor(0);
    const shift = screen.getByRole('checkbox', {
      name: new RegExp(`Shift 1 uncompleted post-birth task`),
    });
    expect((shift as HTMLInputElement).checked).toBe(true);
    fireEvent.click(shift);
    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    expect(onUpdateOutcome.mock.calls[0][1].shiftPostBirthTasksToActualDate).toBe(false);
  });

  it('warns how many linked chores a Missed status will clear', () => {
    renderScreen({
      activeData: makeActiveData({ breedings: [bornRecord], tasks: [staleWeaningTask] }),
    });
    openOutcomeFor(0);
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Missed' } });
    expect(screen.getByText(/will automatically clear/)).toBeTruthy();
  });

  it('closes the outcome dialog through cancel, the close button and the backdrop', () => {
    renderScreen({ activeData: makeActiveData({ breedings: [bredRecord] }) });
    openOutcomeFor(0);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    openOutcomeFor(0);
    fireEvent.click(screen.getByRole('button', { name: 'Close Update Kindling dialog' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    const dialog = openOutcomeFor(0);
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('refuses a future kindling date with one plain sentence instead of saving it', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({ onUpdateOutcome });
    const dialog = openOutcomeFor(0);
    fireEvent.change(within(dialog).getByLabelText('Kindling date'), {
      target: { value: '2099-01-25' },
    });
    expect(within(dialog).getAllByText('Kindling cannot come after today. Pick today or earlier.')).toHaveLength(1);
    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).not.toHaveBeenCalled());
    expect(screen.getByRole('dialog', { name: 'Update Kindling' })).toBeTruthy();
  });

  it('prints the empty-date refusal once beside the field, with aria-invalid', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({ onUpdateOutcome });
    const dialog = openOutcomeFor(0);
    fireEvent.change(within(dialog).getByLabelText(/^Born/), { target: { value: '4' } });
    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).not.toHaveBeenCalled());
    expect(
      within(dialog).getAllByText('Pick the actual kindling date before saving.')
    ).toHaveLength(1);
    expect(
      within(dialog).getByLabelText('Kindling date').getAttribute('aria-invalid')
    ).toBe('true');
  });

  it('reopens a kindled litter with its own kits prefilled and no duplicate-ID alert', async () => {
    const kits = [1, 2, 3, 4].map(
      (n) =>
        ({
          id: `kit-${n}`,
          name: `Willow Kit #${n}`,
          tattoo: `WL2-K${n}`,
          species: profile.name,
          sex: n % 2 === 0 ? 'Male' : 'Female',
          status: 'Kit',
          birthDateIso: '2026-04-02',
          sireId: sire.id,
          damId: dam.id,
          notes: 'Auto-registered from Clover × Willow litter.',
          createdAt: TS,
          updatedAt: TS,
        }) as Animal
    );
    const kindled = makeBreeding({
      id: 'br-kindled',
      status: 'Born',
      actualBirthDateIso: '2026-04-02',
      liveCount: 4,
      offspringCreated: true,
    });
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({ animals: [sire, dam, ...kits], breedings: [kindled] }),
      onUpdateOutcome,
    });
    openOutcomeFor(0);
    expect(
      (screen.getByLabelText(`${profile.offspringLabel} #1 name`) as HTMLInputElement).value
    ).toBe('Willow Kit #1');
    expect(screen.queryByText(new RegExp(`Duplicate ${idLabels.shortLabel}`))).toBeNull();
    expect(screen.queryByText(/kit records will be added/)).toBeNull();
    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const patch = onUpdateOutcome.mock.calls[0][1];
    expect(patch.offspringDrafts?.map((d) => d.tattoo)).toEqual(kits.map((k) => k.tattoo));
  });

  it('offers 10 kits for 12 born with 2 stillborn and asks about 6 live born with 5 weaned', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({ onUpdateOutcome });
    openOutcomeFor(0);
    fireEvent.change(screen.getByLabelText('Kindling date'), {
      target: { value: '2026-04-02' },
    });
    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText(/^Stillborn/), { target: { value: '2' } });
    // 12 born with 2 stillborn is 10 live kits: never 12.
    expect(screen.getByText(/10 kit records will be added to your herd/)).toBeTruthy();
    expect(screen.getByLabelText(`${profile.offspringLabel} #10 name`)).toBeTruthy();
    expect(screen.queryByLabelText(`${profile.offspringLabel} #11 name`)).toBeNull();

    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText(/^Stillborn/), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText(/^Weaned/), { target: { value: '5' } });
    expect(
      screen.getByRole('alert').textContent
    ).toContain('What happened to the missing kit?');
    expect(screen.queryByText(/kit records will be added to your herd/)).toBeNull();

    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).not.toHaveBeenCalled());
  });

  it('says Added 10 kits to the herd with a Herd page button after saving', async () => {
    const outcomeAnswer = deferAnswer<boolean>();
    const onUpdateOutcome = vi.fn(
      (_record: BreedingRecord, _patch: OutcomePatch) => outcomeAnswer.promise
    );
    const onGoToHerd = vi.fn();
    renderScreen({ onUpdateOutcome, onGoToHerd });
    openOutcomeFor(0);
    fireEvent.change(screen.getByLabelText('Kindling date'), {
      target: { value: '2026-04-02' },
    });
    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText(/^Stillborn/), { target: { value: '2' } });
    submitOutcome();

    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    // The outcome port's resolved promise is the save signal; the confirmation is read after it.
    const outcomePortAnswer = onUpdateOutcome.mock.results[0]?.value;
    expect(outcomePortAnswer).toBe(outcomeAnswer.promise);
    outcomeAnswer.resolve(true);
    await expect(outcomePortAnswer).resolves.toBe(true);
    const confirmation = await screen.findByText(/Added 10 kits to the herd/);
    expect(confirmation.closest('[role="status"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Go to the Herd page' }));
    expect(onGoToHerd).toHaveBeenCalledTimes(1);
  });

  it('shows the kit count on the breeding row', () => {
    const kits = [1, 2, 3, 4].map(
      (n) =>
        ({
          id: `kit-count-${n}`,
          name: `Willow Kit #${n}`,
          tattoo: `WL2-K${n}`,
          species: profile.name,
          sex: n % 2 === 0 ? 'Male' : 'Female',
          status: 'Kit',
          birthDateIso: '2026-04-02',
          sireId: sire.id,
          damId: dam.id,
          notes: 'Auto-registered from Clover × Willow litter.',
          createdAt: TS,
          updatedAt: TS,
        }) as Animal
    );
    const kindled = makeBreeding({
      id: 'br-kit-count',
      status: 'Born',
      actualBirthDateIso: '2026-04-02',
      liveCount: 4,
      offspringCreated: true,
    });
    renderScreen({
      activeData: makeActiveData({ animals: [sire, dam, ...kits], breedings: [kindled] }),
    });
    expect(screen.getByText(/4 kits in the herd/)).toBeTruthy();
  });

  it('says the kit list rows are quick placeholders and links to the Herd page', () => {
    const onGoToHerd = vi.fn();
    renderScreen({ onGoToHerd });
    openOutcomeFor(0);
    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '2' } });
    expect(screen.getByText(/quick placeholder/i)).toBeTruthy();
    expect(screen.getByText(/Finish names, breeds, colors and details on the Herd page/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Go to the Herd page' }));
    expect(onGoToHerd).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the breed and colour a kit inherits instead of keeping it silent', () => {
    const purpleSire = { ...sire, breed: 'Californian', variety: 'Purple' };
    const purpleDam = { ...dam, breed: 'New Zealand Red', variety: 'Purple' };
    renderScreen({ activeData: makeActiveData({ animals: [purpleSire, purpleDam] }) });
    openOutcomeFor(0);
    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '1' } });
    expect(screen.getByText(/breed from the dam \(New Zealand Red\)/i)).toBeTruthy();
    expect(screen.getByText(/color \/ variety from the dam \(Purple\)/i)).toBeTruthy();
  });

  it('shows existing kits kept and offers only the missing kits when counts change later', async () => {
    const existingKits = [1, 2].map(
      (n) =>
        ({
          id: `kit-existing-${n}`,
          name: `Willow Kit #${n}`,
          tattoo: `WL2-K${n}`,
          species: profile.name,
          sex: n % 2 === 0 ? 'Male' : 'Female',
          status: 'Kit',
          birthDateIso: '2026-04-02',
          sireId: sire.id,
          damId: dam.id,
          notes: 'Auto-registered from Clover × Willow litter.',
          createdAt: TS,
          updatedAt: TS,
        }) as Animal
    );
    const kindled = makeBreeding({
      id: 'br-existing-kits',
      status: 'Born',
      actualBirthDateIso: '2026-04-02',
      liveCount: 4,
      offspringCreated: true,
    });
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({ animals: [sire, dam, ...existingKits], breedings: [kindled] }),
      onUpdateOutcome,
    });
    openOutcomeFor(0);
    expect(screen.getByText(/2 kit records already in the herd — kept, nothing deleted/)).toBeTruthy();
    expect(
      screen.getByText(/2 kit records in your herd will be updated and 2 added/)
    ).toBeTruthy();
    expect(screen.getByLabelText(`${profile.offspringLabel} #3 name`)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '1' } });
    expect(screen.getByText(/2 kit records already in the herd — kept, nothing deleted/)).toBeTruthy();
    expect(screen.getByText(/1 kit record in your herd will be updated/)).toBeTruthy();
    expect(screen.queryByLabelText(`${profile.offspringLabel} #2 name`)).toBeNull();

    submitOutcome();
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const patch = onUpdateOutcome.mock.calls[0][1];
    expect(patch.registerJuniorCount).toBe(1);
    expect(patch.offspringDrafts).toHaveLength(1);
  });
});
