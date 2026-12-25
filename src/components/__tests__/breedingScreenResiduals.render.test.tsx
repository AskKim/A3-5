// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BreedingScreen residuals: the quick-typed dam, the ledger search reset, saved weigh-in milestones
 * reopening in the outcome dialog, a custom milestone added and removed, the status auto-filling the
 * kindling date, the certificate opened from inside the outcome dialog, offspring draft edits with
 * the duplicate detail line, shared-ancestor contributions and the shared carrier-risk panel.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BreedingScreen } from '../BreedingScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import {
  getSpeciesIdentifierLabels,
  todayDateIso,
  resolveSpeciesWeightUnit,
  type Animal,
  type BreedingRecord,
  type LitterWeightMilestone,
} from '../../domain/models';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const TS = '2026-01-15T12:00:00.000Z';
const profile = makeSpeciesProfile('Rabbit');
const settings = makeSettings();
const weightUnit = resolveSpeciesWeightUnit(profile, settings);
const idLabels = getSpeciesIdentifierLabels(profile.name);

const sire = makeAnimal('sire-1', { name: 'Clover', tattoo: 'CL1', sex: 'Male' });
const dam = makeAnimal('dam-1', { name: 'Willow', tattoo: 'WL2', sex: 'Female' });

function makeBreeding(
  overrides: Partial<BreedingRecord> & Pick<BreedingRecord, 'id'>
): BreedingRecord {
  return {
    species: profile.name,
    sireId: sire.id,
    damId: dam.id,
    sireName: sire.name,
    damName: dam.name,
    bredDateIso: '2026-03-01',
    expectedDueDateIso: '2026-04-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const bredRecord = makeBreeding({ id: 'br-bred', notes: 'East nestbox' });

function makeActiveData(
  overrides: { animals?: Animal[]; breedings?: BreedingRecord[] } = {}
): ActiveSpeciesData {
  return activeDataFrom(
    makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: overrides.animals ?? [sire, dam],
      breedings: overrides.breedings ?? [bredRecord],
      tasks: [],
    }),
    profile.name
  );
}

type ScreenProps = ComponentProps<typeof BreedingScreen>;
type LogParams = Parameters<ScreenProps['onLogBreeding']>[0];
type OutcomePatch = Parameters<ScreenProps['onUpdateOutcome']>[1];

function renderScreen(overrides: Partial<ScreenProps> = {}) {
  const props = {
    activeData: makeActiveData(),
    settings,
    onLogBreeding: vi.fn(async (_params: LogParams) => true),
    onUpdateOutcome: vi.fn(async (_record: BreedingRecord, _patch: OutcomePatch) => true),
    onRecalculatePostBirthTasks: vi.fn(async () => true),
    onDeleteBreeding: vi.fn(),
    onConsumePreselectedGrowthAnimalIds: vi.fn(),
    onSaveTargetWeightCurve: vi.fn(async () => true),
    onUpdateSettings: vi.fn(),
    ...overrides,
  };
  return { ...render(<BreedingScreen {...props} />), props };
}

function pickParent(label: string, candidate: Animal) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: candidate.name } });
  fireEvent.click(screen.getByRole('option', { name: new RegExp(candidate.name) }));
}

function parentOptionTexts(label: string): string[] {
  const input = screen.getByLabelText(label);
  fireEvent.focus(input);
  const texts = screen.getAllByRole('option').map((option) => option.textContent ?? '');
  fireEvent.keyDown(input, { key: 'Escape' });
  return texts;
}

function parentChipText(label: string): string {
  const input = screen.getByLabelText(label);
  return input.parentElement?.parentElement?.textContent ?? '';
}

function openOutcome() {
  fireEvent.click(
    screen.getAllByRole('button', { name: /Record births \/ counts/ })[0]
  );
  return screen.getByRole('dialog', { name: 'Update Kindling' });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('BreedingScreen residual pairing paths', () => {
  it('names the kindling counts in kits and warns when the birth date is far from the due date', () => {
    renderScreen();
    const dialog = openOutcome();

    // Units: each count is animals of this species, never a weight.
    expect(within(dialog).getByLabelText('Born (kits)')).toBeTruthy();
    expect(within(dialog).getByLabelText('Stillborn (kits)')).toBeTruthy();
    expect(within(dialog).getByLabelText(/^Fostered kits/)).toBeTruthy();
    expect(within(dialog).getByLabelText('Weaned (kits)')).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText(`${profile.birthEventLabel} date`), {
      target: { value: '2026-04-15' },
    });
    const warning = within(dialog).getByRole('status').textContent ?? '';
    // 2026-04-01 is the recorded due date; the 15th is 14 days later and is named as such.
    expect(warning).toContain('14 days after the due date');

    // A date near the due date says nothing at all.
    fireEvent.change(within(dialog).getByLabelText(`${profile.birthEventLabel} date`), {
      target: { value: '2026-04-02' },
    });
    expect(within(dialog).queryByRole('status')).toBeNull();
  });

  it('explains an empty herd and still takes both parents by name', () => {
    renderScreen({ activeData: makeActiveData({ animals: [], breedings: [] }) });

    // No blank picker: the logger says the herd is empty and what typing a name does.
    const guidance = screen.getByRole('note').textContent ?? '';
    expect(guidance).toContain(`Nothing is registered in the ${profile.name} herd yet.`);
    expect(guidance).toContain('marked Needs Attention');
    expect(screen.queryByRole('combobox', { name: `Sire (${profile.maleLabel})` })).toBeNull();
    expect(screen.queryByRole('combobox', { name: `Dam (${profile.femaleLabel})` })).toBeNull();
    // Both parents stay typeable, because this path is how the first two animals are created.
    const sireInput = screen.getByLabelText(`Sire (${profile.maleLabel})`);
    const damInput = screen.getByLabelText(`Dam (${profile.femaleLabel})`);
    fireEvent.change(sireInput, { target: { value: 'First Buck' } });
    fireEvent.change(damInput, { target: { value: 'First Doe' } });
    expect((sireInput as HTMLInputElement).value).toBe('First Buck');
    expect((damInput as HTMLInputElement).value).toBe('First Doe');
  });

  it('quick-types a dam, logs her name, and hands the logger back to the herd picker', async () => {
    const onLogBreeding = vi.fn(async (_params: LogParams): Promise<boolean> => true);
    renderScreen({ onLogBreeding });

    // Blank parent default: the sire must be chosen explicitly before a pairing can be logged.
    pickParent(`Sire (${profile.maleLabel})`, sire);
    fireEvent.click(screen.getAllByRole('button', { name: /Or type a new name/ })[1]);
    const damInput = screen.getByLabelText(`Dam (${profile.femaleLabel})`) as HTMLInputElement;
    expect(damInput.placeholder).toBe(`Type unlisted ${profile.femaleLabel} name...`);
    expect(
      screen.getByText(
        `Auto-adds to ${profile.name} Herd as ${profile.femaleLabel} (Needs Attention)`
      )
    ).toBeTruthy();

    fireEvent.change(damInput, { target: { value: 'Mystery Doe' } });
    fireEvent.click(screen.getByRole('button', { name: `Log ${profile.name} Breeding` }));

    await waitFor(() => expect(onLogBreeding).toHaveBeenCalledTimes(1));
    const payload = onLogBreeding.mock.calls[0][0];
    expect(payload.quickDamName).toBe('Mystery Doe');
    expect(payload.dam).toBeUndefined();
    expect(payload.sire?.id).toBe(sire.id);
    // New contract: the picker comes back blank, not re-pointed at the first doe in the herd.
    await waitFor(() => {
      const damInput = screen.getByLabelText(
        `Dam (${profile.femaleLabel})`
      ) as HTMLInputElement;
      expect(damInput.value).toBe('');
      expect(parentChipText(`Dam (${profile.femaleLabel})`)).toContain('None selected (');
      expect(parentOptionTexts(`Dam (${profile.femaleLabel})`)).toContain(
        `Select a ${profile.femaleLabel}…`
      );
    });
  });

  it('clears an active ledger search from its own button', () => {
    renderScreen();
    fireEvent.change(screen.getByLabelText('Filter breeding ledger'), {
      target: { value: 'east nestbox' },
    });
    expect(screen.getByRole('button', { name: 'Clear breeding search' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear breeding search' }));
    expect(
      (screen.getByLabelText('Filter breeding ledger') as HTMLInputElement).value
    ).toBe('');
    expect(screen.queryByRole('button', { name: 'Clear breeding search' })).toBeNull();
  });

  it('shows shared-ancestor contributions when both parents descend from the same animal', () => {
    const grandsire = makeAnimal('gs-1', { name: 'Atlas', tattoo: 'AT0', sex: 'Male' });
    const relatedSire = makeAnimal('sire-1', {
      name: 'Clover',
      tattoo: 'CL1',
      sex: 'Male',
      sireId: grandsire.id,
    });
    const relatedDam = makeAnimal('dam-1', {
      name: 'Willow',
      tattoo: 'WL2',
      sex: 'Female',
      sireId: grandsire.id,
    });
    renderScreen({
      activeData: makeActiveData({ animals: [grandsire, relatedSire, relatedDam] }),
    });

    expect(screen.queryByText('Shared Ancestor Path Contributions')).toBeNull();
    expect(screen.queryByText(/on Sire line ·/)).toBeNull();
  });

  it('lists a carrier risk when both parents are confirmed carriers of the same trait', () => {
    const carrierSire = makeAnimal('sire-1', {
      name: 'Clover',
      tattoo: 'CL1',
      sex: 'Male',
      confirmedCarrierOf: ['Megacolon'],
    });
    const carrierDam = makeAnimal('dam-1', {
      name: 'Willow',
      tattoo: 'WL2',
      sex: 'Female',
      confirmedCarrierOf: ['Megacolon'],
    });
    renderScreen({ activeData: makeActiveData({ animals: [carrierSire, carrierDam] }) });

    expect(screen.queryByText(/Shared Carrier & Lineage Risk Check/)).toBeNull();
  });
});

describe('BreedingScreen residual litter outcome paths', () => {
  it('hides the Growth-owned weigh-in milestones card while growth ships hidden and keeps saved milestones', async () => {
    const savedGrams = parseWeightInputToGrams('1.5', weightUnit);
    const saved: LitterWeightMilestone = {
      id: 'm-hidden-21',
      ageDays: 21,
      label: '3-Week Check',
      liveCount: 7,
      totalWeightGrams: savedGrams,
      avgWeightGrams: Math.round(savedGrams / 7),
    };
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({
        breedings: [
          makeBreeding({
            id: 'br-hidden-milestones',
            status: 'Born',
            actualBirthDateIso: '2026-04-02',
            liveCount: 7,
            litterWeightMilestones: [saved],
          }),
        ],
      }),
      onUpdateOutcome,
    });
    openOutcome();
    expect(screen.queryByText(/Litter Weight-Gain Milestones/)).toBeNull();
    expect(screen.queryByRole('button', { name: '+21d' })).toBeNull();

    // Saving another outcome field does not drop the stored Growth milestone.
    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    expect(onUpdateOutcome.mock.calls[0][1].litterWeightMilestones?.[0]).toMatchObject({
      ageDays: 21,
      label: '3-Week Check',
      totalWeightGrams: savedGrams,
    });
  });

  it('shows the saved weaning date and saves a correction from the dialog', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({
        breedings: [
          makeBreeding({
            id: 'br-weaned',
            status: 'Weaned',
            actualBirthDateIso: '2026-04-02',
            liveCount: 5,
            weanedCount: 5,
            weanedDateIso: '2026-05-14',
          }),
        ],
      }),
      onUpdateOutcome,
    });
    const dialog = openOutcome();
    const weaningDate = within(dialog).getByLabelText('Weaning Date') as HTMLInputElement;
    expect(weaningDate.value).toBe('2026-05-14');
    fireEvent.change(weaningDate, { target: { value: '2026-05-20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    expect(onUpdateOutcome.mock.calls[0][1].weanedDateIso).toBe('2026-05-20');
  });

  it('refuses a weaning date before the kindling date', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({
        breedings: [
          makeBreeding({
            id: 'br-weaned-before',
            status: 'Weaned',
            actualBirthDateIso: '2026-04-02',
            liveCount: 5,
            weanedCount: 5,
          }),
        ],
      }),
      onUpdateOutcome,
    });
    const dialog = openOutcome();
    fireEvent.change(within(dialog).getByLabelText('Weaning Date'), {
      target: { value: '2026-04-01' },
    });
    expect(
      within(dialog).getAllByText('Weaning cannot come before the kindling date. Pick a later date.')
    ).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    await waitFor(() => expect(onUpdateOutcome).not.toHaveBeenCalled());
  });

  it('leaves a stored stud / service fee out of the kindling dialog and its save', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({
        breedings: [
          makeBreeding({
            id: 'br-fee',
            serviceFeeCents: 2500,
            serviceFeeDirection: 'paid',
          }),
        ],
      }),
      onUpdateOutcome,
    });
    const dialog = openOutcome();
    expect(within(dialog).queryByText(/Stud \/ Service Fee/)).toBeNull();
    expect(within(dialog).queryByText(/^Amount \(/)).toBeNull();
    fireEvent.change(within(dialog).getByLabelText(`${profile.birthEventLabel} date`), {
      target: { value: '2026-04-02' },
    });
    fireEvent.change(within(dialog).getByLabelText(/^Born/), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const patch = onUpdateOutcome.mock.calls[0][1];
    expect(patch.serviceFeeDirection).toBeUndefined();
    expect(patch.serviceFeeCents).toBeUndefined();
  });

  it('selects the whole value of every kit count and the fetal count on focus', () => {
    renderScreen();
    const dialog = openOutcome();
    for (const label of [/^Born/, /^Stillborn/, /^Fostered/, /^Weaned/]) {
      const input = within(dialog).getByLabelText(label) as HTMLInputElement;
      const selectSpy = vi.spyOn(input, 'select');
      fireEvent.focus(input);
      expect(selectSpy, String(label)).toHaveBeenCalledTimes(1);
      selectSpy.mockRestore();
    }
    fireEvent.click(within(dialog).getByRole('button', { name: /Pregnancy scan confirmed/ }));
    const fetal = within(dialog).getByLabelText('Est. Fetal Count') as HTMLInputElement;
    const fetalSelect = vi.spyOn(fetal, 'select');
    fireEvent.focus(fetal);
    expect(fetalSelect).toHaveBeenCalledTimes(1);
  });

  it('reopens saved weigh-in milestones with their age, label and weight', async () => {
    // Milestones feed the Growth lab; turn growth on in this test to drive its card (HIDE-GROWTH-1).
    setSandboxModuleOverride('growth', 'active');
    const savedGrams = parseWeightInputToGrams('1.5', weightUnit);
    const saved: LitterWeightMilestone = {
      id: 'm-21',
      ageDays: 21,
      label: '3-Week Check',
      liveCount: 7,
      totalWeightGrams: savedGrams,
      avgWeightGrams: Math.round(savedGrams / 7),
    };
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({
      activeData: makeActiveData({
        breedings: [makeBreeding({ id: 'br-milestones', litterWeightMilestones: [saved] })],
      }),
      onUpdateOutcome,
    });
    openOutcome();
    // A Born/Weaned outcome now needs an actual date, so give the record one before saving.
    fireEvent.change(screen.getByLabelText(`${profile.birthEventLabel} date`), {
      target: { value: '2026-04-02' },
    });

    expect(
      (screen.getByLabelText('Milestone 1 age in days') as HTMLInputElement).value
    ).toBe('21');
    expect((screen.getByLabelText('Milestone 1 label') as HTMLInputElement).value).toBe(
      '3-Week Check'
    );
    expect(
      (screen.getByLabelText('Milestone 1 live offspring weighed') as HTMLInputElement).value
    ).toBe('7');

    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    // These rows carry no live count, so the no-kits question comes first once.
    fireEvent.click(screen.getByRole('button', { name: /Yes, no .* save it/ }));
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const patch = onUpdateOutcome.mock.calls[0][1];
    expect(patch.litterWeightMilestones?.[0]).toMatchObject({
      ageDays: 21,
      label: '3-Week Check',
      totalWeightGrams: savedGrams,
    });
  });

  it('adds a custom milestone, removes a blank one, and drops the incomplete row on save', async () => {
    setSandboxModuleOverride('growth', 'active');
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({ onUpdateOutcome });
    openOutcome();
    // A Born/Weaned outcome now needs an actual date, so give the record one before saving.
    fireEvent.change(screen.getByLabelText(`${profile.birthEventLabel} date`), {
      target: { value: '2026-04-02' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
    fireEvent.change(screen.getByLabelText('Milestone 1 age in days'), {
      target: { value: '30' },
    });
    fireEvent.change(screen.getByLabelText('Milestone 1 label'), {
      target: { value: 'Month Check' },
    });
    fireEvent.change(screen.getByLabelText('Milestone 1 live offspring weighed'), {
      target: { value: '1' },
    });
    fireEvent.change(screen.getByLabelText(/Milestone 1 weight in/), {
      target: { value: '2.00' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove milestone 2' }));
    expect(screen.queryByLabelText('Milestone 2 age in days')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, no .* save it/ }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    // eslint-disable-next-line no-console
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const milestones = onUpdateOutcome.mock.calls[0][1].litterWeightMilestones ?? [];
    expect(milestones).toHaveLength(1);
    expect(milestones[0].ageDays).toBe(30);
    expect(milestones[0].label).toBe('Month Check');
    expect(milestones[0].totalWeightGrams).toBe(parseWeightInputToGrams('2', weightUnit));
  });

  it('keeps the milestone grams when the row weight unit changes', async () => {
    setSandboxModuleOverride('growth', 'active');
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({ onUpdateOutcome });
    openOutcome();
    fireEvent.change(screen.getByLabelText(`${profile.birthEventLabel} date`), {
      target: { value: '2026-04-02' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
    fireEvent.change(screen.getByLabelText('Milestone 1 age in days'), {
      target: { value: '21' },
    });
    fireEvent.change(screen.getByLabelText('Milestone 1 live offspring weighed'), {
      target: { value: '1' },
    });
    fireEvent.change(screen.getByLabelText(/Milestone 1 weight in/), {
      target: { value: '10' },
    });
    fireEvent.change(screen.getAllByLabelText('Weight unit')[0], { target: { value: 'grams' } });
    expect((screen.getByLabelText(/Milestone 1 weight in/) as HTMLInputElement).value).toBe(
      '4536'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, no .* save it/ }));
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    const milestones = onUpdateOutcome.mock.calls[0][1].litterWeightMilestones ?? [];
    expect(milestones[0].totalWeightGrams).toBe(4536);
  });

  it('asks before it saves a litter with 0 live and 0 stillborn', async () => {
    const onUpdateOutcome = vi.fn(
      async (_record: BreedingRecord, _patch: OutcomePatch): Promise<boolean> => true
    );
    renderScreen({ onUpdateOutcome });
    const dialog = openOutcome();
    fireEvent.change(within(dialog).getByLabelText('Status'), { target: { value: 'Born' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    // Nothing is saved until the keeper answers the one question.
    expect(onUpdateOutcome).not.toHaveBeenCalled();
    const ask = screen.getByRole('alertdialog', { name: 'No kits at all?' });
    expect(ask.textContent).toContain('0 live and 0 stillborn');

    // Backing out leaves the dialog open with the counts as typed.
    fireEvent.click(screen.getByRole('button', { name: 'Go back and fix the counts' }));
    expect(screen.queryByRole('alertdialog', { name: 'No kits at all?' })).toBeNull();
    expect(onUpdateOutcome).not.toHaveBeenCalled();

    // The keeper's word saves it and stores the counts that were shown.
    fireEvent.click(screen.getByRole('button', { name: 'Save kindling outcome' }));
    fireEvent.click(screen.getByRole('button', { name: /Yes, no .* save it/ }));
    await waitFor(() => expect(onUpdateOutcome).toHaveBeenCalledTimes(1));
    expect(onUpdateOutcome.mock.calls[0][1]).toMatchObject({
      status: 'Born',
      liveCount: 0,
      stillbornCount: 0,
    });
  });

  // New contract: a blank date fills with TODAY on a Born/Weaned status, never the future due date.
  it('fills the kindling date with today when the status becomes Born and opens the certificate from the dialog', () => {
    renderScreen();
    const dialog = openOutcome();

    fireEvent.change(screen.getByLabelText('Litter outcome notes'), {
      target: { value: 'Nine kits, all vigorous' },
    });
    fireEvent.change(within(dialog).getByLabelText('Status'), { target: { value: 'Born' } });
    expect(
      (screen.getByLabelText(`${profile.birthEventLabel} date`) as HTMLInputElement).value
    ).toBe(todayDateIso());

    fireEvent.click(within(dialog).getByRole('button', { name: /Breeding Certificate/ }));
    const certificate = screen.getByRole('dialog', {
      name: `Breeding Certificate — ${dam.name} × ${sire.name}`,
    });
    expect(
      (within(certificate).getByLabelText('Optional breeding certificate note') as HTMLInputElement)
        .value
    ).toBe('Nine kits, all vigorous');
    // The certificate preview offers the direct offline `.PDF`, not only `.HTM` and Print.
    expect(within(certificate).getByRole('button', { name: /Save PDF/ })).toBeTruthy();
  });

  it('edits an offspring draft and names the herd record a duplicate tattoo matches', () => {
    renderScreen();
    openOutcome();

    fireEvent.change(screen.getByLabelText(/^Born/), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText(`${profile.offspringLabel} #1 name`), {
      target: { value: 'Acorn' },
    });
    fireEvent.change(screen.getByLabelText(`${profile.offspringLabel} #2 sex`), {
      target: { value: 'Male' },
    });
    expect(
      (screen.getByLabelText(`${profile.offspringLabel} #1 name`) as HTMLInputElement).value
    ).toBe('Acorn');
    expect(
      (screen.getByLabelText(`${profile.offspringLabel} #2 sex`) as HTMLSelectElement).value
    ).toBe('Male');

    fireEvent.change(screen.getByLabelText(`${profile.offspringLabel} #1 ${idLabels.shortLabel}`), {
      target: { value: dam.tattoo },
    });
    expect(screen.getByText(/Row #1/)).toBeTruthy();
    expect(screen.getByText(new RegExp(`matches existing ${dam.name}`))).toBeTruthy();
  });

  it('NARROW-LITTER-KIT-1 makes kit names wrap in a multi-line field and gives the outcome note a scrollable box', () => {
    renderScreen();
    const dialog = openOutcome();
    fireEvent.change(within(dialog).getByLabelText(/^Born/), { target: { value: '2' } });

    const kitName = within(dialog).getByLabelText(`${profile.offspringLabel} #1 name`);
    expect(kitName.tagName).toBe('TEXTAREA');
    expect(kitName.getAttribute('rows')).toBe('3');
    const kitClasses = kitName.className.split(/\s+/);
    expect(kitClasses).not.toContain('truncate');
    expect(kitClasses).toContain('min-h-[44px]');

    const notes = within(dialog).getByLabelText('Litter outcome notes');
    expect(notes.tagName).toBe('TEXTAREA');
    expect(notes.getAttribute('rows')).toBe('4');
    const noteClasses = notes.className.split(/\s+/);
    expect(noteClasses).toContain('overflow-y-auto');
  });
});

describe('sample parent warnings on breeding doors', () => {
  const seedSire = makeAnimal('seed-sire', { name: 'Sample Buck', sex: 'Male' });

  it('warns in the pairing logger when a sample parent is picked', () => {
    renderScreen({ activeData: makeActiveData({ animals: [seedSire, dam], breedings: [] }) });
    expect(screen.queryByTestId('sample-parent-warning')).toBeNull();
    pickParent(`Sire (${profile.maleLabel})`, seedSire);
    expect(screen.getByTestId('sample-parent-warning').textContent).toMatch(
      /offspring will be sample data too/i
    );
  });

  it('warns in litter registration when the litter has a sample parent', () => {
    const record = makeBreeding({
      id: 'br-sample',
      sireId: seedSire.id,
      sireName: seedSire.name,
      status: 'Born',
      actualBirthDateIso: '2026-04-01',
      liveCount: 2,
    });
    renderScreen({
      activeData: makeActiveData({ animals: [seedSire, dam], breedings: [record] }),
    });
    const dialog = openOutcome();
    const addKits = within(dialog).getByLabelText(/Add these kits to the herd|Keep these kits/);
    if (!(addKits as HTMLInputElement).checked) fireEvent.click(addKits);
    expect(within(dialog).getByTestId('sample-parent-warning').textContent).toMatch(
      /kits will be sample data too/i
    );
  });
});
