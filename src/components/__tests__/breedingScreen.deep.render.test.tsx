// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Deep render coverage for BreedingScreen: the pairing and breeding notes log,
 * quick-added and archived parents, the Wright COI / Punnett rail, ledger
 * filtering, and the litter outcome workflow (drafts, tattoo conflicts,
 * milestones, certificate preview and stale post-birth chore shifting).
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BreedingScreen } from '../BreedingScreen';
import { GrowthAndSurvivalScreen } from '../GrowthAndSurvivalScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import {
  getSpeciesIdentifierLabels,
  resolveSpeciesWeightUnit,
  todayDateIso,
} from '../../domain/models';
import type { Animal, WorkspaceTask, BreedingRecord } from '../../domain/models';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';

// Every icon in the breeding screen and its child panels is decorative; the tests assert text,
// roles and classes, never the SVG artwork. Stubbing the icon components keeps the same DOM hooks
// while avoiding icon trees rebuilt on every render.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

const TS = '2026-01-15T12:00:00.000Z';

const profile = makeSpeciesProfile('Rabbit');
const settings = makeSettings();
const idLabels = getSpeciesIdentifierLabels(profile.name);

const sire = makeAnimal('sire-1', { name: 'Clover', tattoo: 'CL1', sex: 'Male' });
const dam = makeAnimal('dam-1', { name: 'Willow', tattoo: 'WL2', sex: 'Female' });
const rivalBuck = makeAnimal('sire-2', { name: 'Juniper', tattoo: 'JP3', sex: 'Male' });
const rivalDoe = makeAnimal('dam-2', { name: 'Fern', tattoo: 'FN4', sex: 'Female' });
const archivedDoe = makeAnimal('dam-arch', {
  name: 'Hazel',
  tattoo: 'HZ9',
  sex: 'Female',
  status: 'Archived',
});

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

const bredRecord = makeBreeding({ id: 'br-bred', notes: 'East nestbox, 2 fall-offs' });
const bornRecord = makeBreeding({
  id: 'br-born',
  status: 'Born',
  bredDateIso: '2026-03-05',
  expectedDueDateIso: '2026-04-05',
  actualBirthDateIso: '2026-04-02',
  liveCount: 7,
  stillbornCount: 1,
  notes: 'West nestbox litter of 8',
});
const missedRecord = makeBreeding({
  id: 'br-missed',
  status: 'Missed',
  notes: 'Cancelled pairing',
});

const staleWeaningTask: WorkspaceTask = {
  id: 'task-wean',
  species: profile.name,
  title: 'Wean kits: 8-week check',
  category: 'Weaning',
  priority: 'Normal',
  startDateIso: '',
  dueDateIso: '2026-04-20',
  linkedAnimalId: dam.id,
  linkedAnimalName: dam.name,
  linkedBreedingId: bornRecord.id,
  completed: false,
  createdAt: TS,
  updatedAt: TS,
};

const defaultAnimals = [sire, dam, rivalBuck, rivalDoe];
const defaultBreedings = [bredRecord, bornRecord, missedRecord];
const defaultSnapshot = makeEmptySnapshot({
  speciesProfiles: [profile],
  animals: defaultAnimals,
  breedings: defaultBreedings,
  tasks: [],
});
const defaultActiveData = activeDataFrom(defaultSnapshot, profile.name);

function makeActiveData(
  overrides: {
    animals?: Animal[];
    breedings?: BreedingRecord[];
    tasks?: WorkspaceTask[];
  } = {}
): ActiveSpeciesData {
  if (!overrides.animals && !overrides.breedings && !overrides.tasks) {
    return defaultActiveData;
  }
  const animals = overrides.animals ?? defaultAnimals;
  const breedings = overrides.breedings ?? defaultBreedings;
  return activeDataFrom(
    {
      ...defaultSnapshot,
      animals,
      breedings,
      tasks: overrides.tasks ?? [],
    },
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
    onRecalculatePostBirthTasks: vi.fn(async (_id: string) => true),
    onDeleteBreeding: vi.fn(),
    onConsumePreselectedGrowthAnimalIds: vi.fn(),
    onSaveTargetWeightCurve: vi.fn(async () => true),
    onUpdateSettings: vi.fn(),
    ...overrides,
  };
  const view = render(<BreedingScreen {...props} />);
  return { ...view, props };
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

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearSandboxModuleOverrides();
});

describe('BreedingScreen pairing logger', () => {
  it('logs a selected pair with status, fee and notes, then clears the form', async () => {
    const logAnswer = deferAnswer<boolean>();
    const onLogBreeding = vi.fn((_params: LogParams) => logAnswer.promise);
    // The fee controls are a surface gate on the economics route module, off by default.
    setSandboxModuleOverride('economics', 'active');
    renderScreen({ onLogBreeding });
    pickParent(`Sire (${profile.maleLabel})`, rivalBuck);
    pickParent(`Dam (${profile.femaleLabel})`, rivalDoe);
    fireEvent.change(screen.getByLabelText('Breeding Date'), {
      target: { value: '2026-05-01' },
    });
    fireEvent.change(screen.getByLabelText('Initial Status'), {
      target: { value: 'Planned' },
    });
    fireEvent.change(screen.getByLabelText('Stud or service fee direction'), {
      target: { value: 'paid' },
    });
    fireEvent.change(screen.getByLabelText('Fee Amount (USD)'), {
      target: { value: '125.50' },
    });
    expect((screen.getByLabelText('Fee Amount (USD)') as HTMLInputElement).value).toBe('125.50');
    fireEvent.change(screen.getByLabelText('Breeding notes'), {
      target: { value: '2 fall-offs at 7:15 AM' },
    });
    const logButton = screen.getByRole('button', { name: `Log ${profile.name} Breeding` });
    fireEvent.click(logButton);

    await waitFor(() => expect(onLogBreeding).toHaveBeenCalledTimes(1));
    const payload = onLogBreeding.mock.calls[0][0];
    expect(payload.sire?.id).toBe(rivalBuck.id);
    expect(payload.dam?.id).toBe(rivalDoe.id);
    expect(payload.quickSireName).toBeUndefined();
    expect(payload.quickDamName).toBeUndefined();
    expect(payload.bredDateIso).toBe('2026-05-01');
    expect(payload.status).toBe('Planned');
    expect(payload.serviceFeeDirection).toBe('paid');
    expect(payload.serviceFeeCents).toBe(12550);
    expect(payload.notes).toBe('2 fall-offs at 7:15 AM');
    expect(payload.autoScheduleChores).toBe(true);

    // The log port's resolved promise is the save signal; the form clears only after it settles.
    const logPortAnswer = onLogBreeding.mock.results[0]?.value;
    expect(logPortAnswer).toBe(logAnswer.promise);
    expect((screen.getByLabelText('Breeding notes') as HTMLInputElement).value).toBe(
      '2 fall-offs at 7:15 AM'
    );
    logAnswer.resolve(true);
    await expect(logPortAnswer).resolves.toBe(true);

    await waitFor(() =>
      expect(
        (screen.getByLabelText('Breeding notes') as HTMLInputElement).value
      ).toBe('')
    );
    expect(
      (screen.getByLabelText('Stud or service fee direction') as HTMLSelectElement).value
    ).toBe('none');
    // The saved pair and date clear too, so a second tap cannot log the same pairing again.
    expect(
      (screen.getByLabelText(`Sire (${profile.maleLabel})`) as HTMLSelectElement).value
    ).toBe('');
    expect(
      (screen.getByLabelText(`Dam (${profile.femaleLabel})`) as HTMLSelectElement).value
    ).toBe('');
    expect((screen.getByLabelText('Breeding Date') as HTMLInputElement).value).not.toBe(
      '2026-05-01'
    );
    expect((screen.getByLabelText('Initial Status') as HTMLSelectElement).value).toBe('Bred');
    expect((logButton as HTMLButtonElement).disabled).toBe(true);
  });

  it('confirms a logged pairing beside the log button in the success colour', async () => {
    const logAnswer = deferAnswer<boolean>();
    const onLogBreeding = vi.fn((_params: LogParams) => logAnswer.promise);
    renderScreen({ onLogBreeding });
    pickParent(`Sire (${profile.maleLabel})`, sire);
    pickParent(`Dam (${profile.femaleLabel})`, dam);
    fireEvent.change(screen.getByLabelText('Breeding Date'), {
      target: { value: '2026-05-01' },
    });
    const logButton = screen.getByRole('button', { name: `Log ${profile.name} Breeding` });
    fireEvent.click(logButton);

    await waitFor(() => expect(onLogBreeding).toHaveBeenCalledTimes(1));
    // The log port's resolved promise is the save signal; the confirmation is read after it.
    const logPortAnswer = onLogBreeding.mock.results[0]?.value;
    expect(logPortAnswer).toBe(logAnswer.promise);
    logAnswer.resolve(true);
    await expect(logPortAnswer).resolves.toBe(true);
    const notice = await screen.findByRole('status');
    expect(notice.textContent).toContain('Logged');
    expect(notice.textContent).toContain(sire.name);
    expect(notice.textContent).toContain(dam.name);
    expect(notice.getAttribute('data-notice-tone')).toBe('success');
    expect(notice.className).not.toMatch(/terracotta|danger/);
    expect(notice.closest('form')?.contains(logButton)).toBe(true);
  });

  it('keeps the notes when the importer refuses to save the pairing', async () => {
    const logAnswer = deferAnswer<boolean>();
    const onLogBreeding = vi.fn((_params: LogParams) => logAnswer.promise);
    renderScreen({ onLogBreeding });
    // A blank pair is the first-run state (d45c1f48): nothing is logged until both parents are chosen.
    pickParent(`Sire (${profile.maleLabel})`, sire);
    pickParent(`Dam (${profile.femaleLabel})`, dam);
    fireEvent.change(screen.getByLabelText('Breeding notes'), {
      target: { value: 'Retry me' },
    });
    fireEvent.click(screen.getByRole('button', { name: `Log ${profile.name} Breeding` }));

    await waitFor(() => expect(onLogBreeding).toHaveBeenCalledTimes(1));
    // The log port's refused promise settles before the form decides to keep the notes.
    const logPortAnswer = onLogBreeding.mock.results[0]?.value;
    expect(logPortAnswer).toBe(logAnswer.promise);
    logAnswer.resolve(false);
    await expect(logPortAnswer).resolves.toBe(false);
    expect(
      (await screen.findByRole('alert')).textContent
    ).toContain(
      `Could not log the ${profile.name} pairing; your entries were kept, so check your device storage and try again.`
    );
    expect((screen.getByLabelText('Breeding notes') as HTMLInputElement).value).toBe(
      'Retry me'
    );
  });

  it('offers a cull-flagged parent and refuses only a retired one', () => {
    const softBuck = makeAnimal('buck-soft', {
      name: 'Cinder',
      tattoo: 'CN6',
      sex: 'Male',
      culled: true,
      cullKind: 'Soft',
    });
    const hardBuck = makeAnimal('buck-hard', {
      name: 'Ash',
      tattoo: 'AS8',
      sex: 'Male',
      culled: true,
      cullKind: 'Hard',
    });
    const retiredBuck = makeAnimal('buck-ret', {
      name: 'Sorrel',
      tattoo: 'SR1',
      sex: 'Male',
      status: 'Retired',
    });
    renderScreen({
      activeData: makeActiveData({ animals: [sire, dam, softBuck, hardBuck, retiredBuck] }),
    });

    const sireOptions = parentOptionTexts(`Sire (${profile.maleLabel})`);
    expect(sireOptions.some((text) => text.includes(softBuck.name))).toBe(true);
    expect(sireOptions.some((text) => text.includes(hardBuck.name))).toBe(true);
    expect(sireOptions.some((text) => text.includes(retiredBuck.name))).toBe(false);
  });

  it('keeps a kit and a too-young animal out of both parent pickers', () => {
    // DEFECT "A KIT COULD BE A PARENT": after a kindling the pickers listed the litter itself, so a
    // kit could be logged as a buck or a doe. The born date is today, which is under every species'
    // maturity age, and the kit status says the same thing twice.
    const bornToday = todayDateIso();
    const kitBuck = makeAnimal('buck-kit', {
      name: 'Pip',
      tattoo: 'PP1',
      sex: 'Male',
      status: 'Kit',
      birthDateIso: bornToday,
    });
    const kitDoe = makeAnimal('doe-kit', {
      name: 'Poppy',
      tattoo: 'PP2',
      sex: 'Female',
      status: 'Kit',
      birthDateIso: bornToday,
    });
    // Active, but born too recently to breed: the age rule has to hold on its own.
    const youngBuck = makeAnimal('buck-young', {
      name: 'Sprout',
      tattoo: 'SP2',
      sex: 'Male',
      birthDateIso: bornToday,
    });
    renderScreen({
      activeData: makeActiveData({ animals: [sire, dam, kitBuck, kitDoe, youngBuck] }),
    });

    const sireOptions = parentOptionTexts(`Sire (${profile.maleLabel})`);
    const damOptions = parentOptionTexts(`Dam (${profile.femaleLabel})`);
    // The adults stay: the filter must not empty a working herd.
    expect(sireOptions.some((text) => text.includes(sire.name))).toBe(true);
    expect(damOptions.some((text) => text.includes(dam.name))).toBe(true);
    expect(sireOptions.some((text) => text.includes(kitBuck.name))).toBe(false);
    expect(sireOptions.some((text) => text.includes(youngBuck.name))).toBe(false);
    expect(damOptions.some((text) => text.includes(kitDoe.name))).toBe(false);
  });

  it('quick-types an unlisted sire and disables logging until the name is present', async () => {
    const logAnswer = deferAnswer<boolean>();
    const onLogBreeding = vi.fn((_params: LogParams) => logAnswer.promise);
    renderScreen({ onLogBreeding });
    const submit = screen.getByRole('button', { name: `Log ${profile.name} Breeding` });
    // Neither parent is pre-picked: the select sits on its blank placeholder and the submit is shut.
    const initialSirePicker = screen.getByLabelText(`Sire (${profile.maleLabel})`) as HTMLInputElement;
    expect(initialSirePicker.value).toBe('');
    expect(parentOptionTexts(`Sire (${profile.maleLabel})`)[0]?.trim()).toBe(
      `Select a ${profile.maleLabel}…`
    );
    expect((submit as HTMLButtonElement).disabled).toBe(true);

    // The dam comes from the herd picker; the sire is the quick-typed one this case is about.
    pickParent(`Dam (${profile.femaleLabel})`, dam);
    fireEvent.click(screen.getAllByRole('button', { name: /Or type a new name/ })[0]);
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    expect(
      screen.getByText(
        `Auto-adds to ${profile.name} Herd as ${profile.maleLabel} (Needs Attention)`
      )
    ).toBeTruthy();
    expect(screen.queryByText(/Quick-added parent records start with unknown lineage/)).toBeNull();

    fireEvent.change(screen.getByLabelText(`Sire (${profile.maleLabel})`), {
      target: { value: 'Stranger' },
    });
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submit);

    await waitFor(() => expect(onLogBreeding).toHaveBeenCalledTimes(1));
    const payload = onLogBreeding.mock.calls[0][0];
    expect(payload.sire).toBeUndefined();
    expect(payload.quickSireName).toBe('Stranger');
    expect(payload.dam?.id).toBe(dam.id);
    // The log port's resolved promise is the save signal; the picker resets only after it settles.
    const logPortAnswer = onLogBreeding.mock.results[0]?.value;
    expect(logPortAnswer).toBe(logAnswer.promise);
    logAnswer.resolve(true);
    await expect(logPortAnswer).resolves.toBe(true);
    await waitFor(() =>
      expect(document.body.textContent).toContain(
        'Added Stranger to the Herd. Check its details.'
      )
    );
    // A successful quick-add hands the logger back to the herd picker as a blank choice, never a
    // silent pick: only a choice the user made may fill a select.
    await waitFor(() =>
      expect(parentChipText(`Sire (${profile.maleLabel})`)).toContain('None selected (')
    );
  });

  it('falls back to quick-add when the species has no male parent recorded', () => {
    renderScreen({
      activeData: makeActiveData({ animals: [dam, rivalDoe], breedings: [bredRecord] }),
    });
    expect(
      (screen.getByLabelText(`Sire (${profile.maleLabel})`) as HTMLInputElement).placeholder
    ).toBe(`Type unlisted ${profile.maleLabel} name...`);
    expect(
      (screen.getByRole('button', { name: `Log ${profile.name} Breeding` }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('surfaces archived parents through the searchable picker when opted in', () => {
    renderScreen({ activeData: makeActiveData({ animals: [sire, dam, archivedDoe] }) });
    const picker = screen.getByRole('combobox', { name: `Search Dam (${profile.femaleLabel})` });
    fireEvent.change(picker, { target: { value: 'Hazel' } });
    expect(screen.getByText(/No matching dam \(doe\) found for/)).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: /Include Archived \(1\)/ }));
    fireEvent.click(screen.getAllByRole('option', { name: /Hazel/ })[0]);
    expect((picker as HTMLInputElement).value).toBe('');
  });

  it('hides COI completeness and genetics labs while keeping the cascaded chore toggle', () => {
    renderScreen();
    expect(screen.queryByText('Projected Offspring Inbreeding Coefficient')).toBeNull();
    expect(screen.queryByText(/3-Gen Known: \d+ \/ \d+/)).toBeNull();
    expect(screen.queryByText(/Coat Explorer/i)).toBeNull();
    expect(screen.queryByText(/Pairing Comparison Matrix/i)).toBeNull();
    const cascade = screen.getByRole('checkbox', { name: /Schedule/ });
    expect((cascade as HTMLInputElement).checked).toBe(true);
    fireEvent.click(cascade);
    expect((cascade as HTMLInputElement).checked).toBe(false);
  });

  it('words the subtitle from the genetics switch and re-words it on a sandbox override', () => {
    renderScreen();
    const subtitle = screen.getByText(/Pick a/);
    expect(subtitle.textContent).toContain('log the pairing and schedule tasks.');
    expect(screen.queryByText(/coat color chances/)).toBeNull();

    act(() => setSandboxModuleOverride('genetics', 'active'));
    expect(screen.getByText(/coat color chances/)).toBeTruthy();
  });

  it('names the missing parent and date instead of printing a count of zero chores', () => {
    renderScreen({
      activeData: makeActiveData({ animals: [dam, rivalDoe], breedings: [bredRecord] }),
    });
    expect(screen.queryByText(/0 Master Task List chores/)).toBeNull();
    // Both selects start blank, so the first sentence names both parents, not just the missing one.
    expect(screen.getByText('To preview the tasks, pick a Buck and a Doe.')).toBeTruthy();
    pickParent(`Dam (${profile.femaleLabel})`, dam);
    expect(screen.getByText('To preview the tasks, pick a Buck.')).toBeTruthy();
    const cascade = screen.getByRole('checkbox', { name: /Schedule/ }) as HTMLInputElement;
    expect(cascade.disabled).toBe(false);

    fireEvent.change(screen.getByLabelText('Breeding Date'), { target: { value: '' } });
    expect(
      screen.getByText('To preview the tasks, pick a Buck, then set the breeding date.')
    ).toBeTruthy();
  });

  it('never shows the dead no-Master-Task-List sentence when no tasks are generated', () => {
    const noTaskProfile = {
      ...profile,
      weanDaysAfterBirth: 0,
      rebreedDaysAfterBirth: 0,
      milestones: [],
    };
    const activeData = activeDataFrom(
      makeEmptySnapshot({
        speciesProfiles: [noTaskProfile],
        animals: [sire, dam, rivalBuck, rivalDoe],
        breedings: [],
        tasks: [],
      }),
      noTaskProfile.name
    );
    renderScreen({ activeData });
    pickParent(`Sire (${profile.maleLabel})`, sire);
    pickParent(`Dam (${profile.femaleLabel})`, dam);
    fireEvent.change(screen.getByLabelText('Breeding Date'), {
      target: { value: '2026-05-01' },
    });
    expect(
      screen.queryByText('No Master Task List tasks are set up for this species yet.')
    ).toBeNull();
    expect(screen.queryByText(/No Master Task List/)).toBeNull();
    expect(screen.queryByText('To preview the tasks, .')).toBeNull();
  });

  it('keeps the quick-typed parent fields neutral until a name is typed, then marks needs attention', () => {
    renderScreen();
    fireEvent.click(screen.getAllByRole('button', { name: /Or type a new name/ })[0]);
    const input = screen.getByLabelText(`Sire (${profile.maleLabel})`) as HTMLInputElement;
    const helperText = `Auto-adds to ${profile.name} Herd as ${profile.maleLabel} (Needs Attention)`;
    expect(input.className).toContain('border-[var(--workspace-border)]');
    expect(input.className).not.toContain('terracotta');
    expect(screen.getByText(helperText).className).toContain('text-[var(--workspace-muted)]');

    // Whitespace-only counts as blank, so the field still looks neutral.
    fireEvent.change(input, { target: { value: '   ' } });
    expect(input.className).not.toContain('terracotta');

    fireEvent.change(input, { target: { value: 'Stranger' } });
    expect(input.className).toContain('border-[var(--workspace-terracotta)]/70');
    expect(screen.getByText(helperText).className).toContain(
      'text-[var(--workspace-terracotta)]'
    );

    // Toggling back to the herd picker leaves no terracotta class behind.
    fireEvent.click(screen.getByRole('button', { name: 'Pick from herd' }));
    const picker = screen.getByLabelText(`Sire (${profile.maleLabel})`) as HTMLInputElement;
    expect(picker.className).not.toContain('terracotta');
  });

  it('shows the stud / service fee on the pairing logger when economics is on', () => {
    setSandboxModuleOverride('economics', 'active');
    renderScreen();
    expect(screen.getByLabelText('Stud or service fee direction')).toBeTruthy();
    expect(screen.getByText('Stud / Service Fee (Optional)')).toBeTruthy();
  });

  it('hides the stud / service fee on the pairing logger while economics is off', () => {
    // Kim, 2026-12-15 14:08 CST: the fee is a component of the breeding itself, and it is
    // hidden with the economics module like every other money field.
    renderScreen();
    expect(screen.queryByLabelText('Stud or service fee direction')).toBeNull();
    expect(screen.queryByText('Stud / Service Fee (Optional)')).toBeNull();
    // TEN_MINUTES R4: no sentence may tell a keeper to turn on a hidden module's switch.
    expect(screen.queryByText(/Turn on the Economics module/i)).toBeNull();
  });

  it('hides a saved fee in the ledger while economics is off and reads it back when on', () => {
    const feeRecord = makeBreeding({
      id: 'br-fee',
      serviceFeeCents: 2500,
      serviceFeeDirection: 'paid',
    });
    const activeData = makeActiveData({ breedings: [feeRecord] });
    const first = renderScreen({ activeData });
    expect(screen.queryByText(/Fee paid: \$25\.00/)).toBeNull();
    first.unmount();

    setSandboxModuleOverride('economics', 'active');
    renderScreen({ activeData });
    expect(screen.getByText(/Fee paid: \$25\.00/)).toBeTruthy();
  });
});

describe('BreedingScreen ledger', () => {
  it('filters the ledger by query and status, then resets an empty filter', () => {
    renderScreen();
    expect(screen.getByRole('heading', { level: 2, name: /Breeding & Kindling Ledger \(3\)/ })).toBeTruthy();
    expect(screen.getByText(/Showing 1–3 of 3 breeding records/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter breeding ledger'), {
      target: { value: 'east nestbox' },
    });
    expect(
      screen.getByRole('heading', { level: 2, name: /Breeding & Kindling Ledger \(1 of 3\)/ })
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter breeding status'), {
      target: { value: 'Missed' },
    });
    expect(
      screen.getByText(
        `No ${profile.name.toLowerCase()} breeding records matched your filter. Reset the filter or change the search to see your records.`
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Ledger Filter' }));
    expect(screen.getByRole('heading', { level: 2, name: /Breeding & Kindling Ledger \(3\)/ })).toBeTruthy();
  });

  it('names the ledger rows as breeding records, never pairings', () => {
    renderScreen({ activeData: makeActiveData({ breedings: [] }) });
    expect(
      screen.getByText('No rabbit breeding records yet. Use the pairing logger above to log the first one.')
    ).toBeTruthy();
  });

  it('deletes a ledger record and recalculates stale post-birth chores', async () => {
    const onDeleteBreeding = vi.fn();
    const onRecalculatePostBirthTasks = vi.fn(async (_id: string) => true);
    renderScreen({
      activeData: makeActiveData({
        breedings: [bredRecord, bornRecord],
        tasks: [staleWeaningTask],
      }),
      onDeleteBreeding,
      onRecalculatePostBirthTasks,
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Delete breeding record for/ })[0]);
    // One press only arms the delete; the record is untouched until the confirm press.
    expect(onDeleteBreeding).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('This cannot be undone.');
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(onDeleteBreeding).toHaveBeenCalledWith(bredRecord.id);

    const shift = screen.getByRole('button', { name: /Shift 1 Post-Birth Task/ });
    fireEvent.click(shift);
    await waitFor(() =>
      expect(onRecalculatePostBirthTasks).toHaveBeenCalledWith(bornRecord.id)
    );
  });

  it('opens the ledger delete prompt, and Keep or Escape clears it without deleting', () => {
    const onDeleteBreeding = vi.fn();
    renderScreen({ onDeleteBreeding });

    fireEvent.click(screen.getAllByRole('button', { name: /Delete breeding record for/ })[0]);
    expect(screen.getByRole('alert').textContent).toMatch(
      /Delete the pairing of .* This cannot be undone\./
    );
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onDeleteBreeding).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: /Delete breeding record for/ })[0]);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Keep' }), { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onDeleteBreeding).not.toHaveBeenCalled();
  });

  it('moves focus to the ledger heading after a confirmed breeding delete', () => {
    const onDeleteBreeding = vi.fn();
    renderScreen({ onDeleteBreeding });
    fireEvent.click(screen.getAllByRole('button', { name: /Delete breeding record for/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(onDeleteBreeding).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: /Rabbit Breeding & Kindling Ledger/ })
    );
  });

  it('focuses the logger after a hub edit jump and returns focus to the ledger heading on cancel or Escape', () => {
    window.sessionStorage.setItem('pedigree:edit-pairing', bredRecord.id);
    const first = renderScreen();
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: /Rabbit Breeding Record/ })
    );
    const cancel = screen.getByRole('button', { name: 'Cancel edit' });
    cancel.focus();
    fireEvent.click(cancel);
    expect(screen.queryByRole('button', { name: 'Cancel edit' })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: /Rabbit Breeding & Kindling Ledger/ })
    );
    first.unmount();

    window.sessionStorage.setItem('pedigree:edit-pairing', bredRecord.id);
    renderScreen();
    fireEvent.keyDown(screen.getByLabelText('Breeding notes'), { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Cancel edit' })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole('heading', { name: /Rabbit Breeding & Kindling Ledger/ })
    );
    window.sessionStorage.clear();
  });

  it('returns focus to the row Delete button after the prompt is kept or closed with Escape', () => {
    const onDeleteBreeding = vi.fn();
    renderScreen({ onDeleteBreeding });
    const firstDelete = () => screen.getAllByRole('button', { name: /Delete breeding record for/ })[0];

    firstDelete().focus();
    fireEvent.click(firstDelete());
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
    expect(document.activeElement).toBe(firstDelete());

    firstDelete().focus();
    fireEvent.click(firstDelete());
    fireEvent.keyDown(screen.getByRole('button', { name: 'Keep' }), { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
    expect(document.activeElement).toBe(firstDelete());
  });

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

describe('BreedingScreen growth route and calendar modal', () => {
  it('hides the Growth & Survival Lab button while growth ships hidden and shows it when active', () => {
    const onOpenGrowthLab = vi.fn();
    renderScreen({ onOpenGrowthLab });
    expect(screen.queryByRole('button', { name: /Growth & Survival Lab/i })).toBeNull();
    cleanup();

    setSandboxModuleOverride('growth', 'active');
    renderScreen({ onOpenGrowthLab });
    expect(screen.getByRole('button', { name: /Growth & Survival Lab/i })).toBeTruthy();
  });

  it('navigates to the Growth & Survival Lab page via the action button', () => {
    setSandboxModuleOverride('growth', 'active');
    const onOpenGrowthLab = vi.fn();
    renderScreen({ onOpenGrowthLab });
    fireEvent.click(screen.getByRole('button', { name: /Growth & Survival Lab/i }));
    expect(onOpenGrowthLab).toHaveBeenCalledTimes(1);
  });

  it('opens the Breeding Calendar in a modal dialog and closes it cleanly', () => {
    renderScreen();
    expect(screen.queryByRole('dialog', { name: /Breeding Calendar/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Breeding Calendar/i }));
    expect(screen.getByRole('dialog', { name: /Breeding Calendar/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close breeding calendar' }));
    expect(screen.queryByRole('dialog', { name: /Breeding Calendar/i })).toBeNull();
  });

  it('renders GrowthAndSurvivalScreen with a page heading and Back to Breeding button', () => {
    const onBackToBreeding = vi.fn();
    render(
      <GrowthAndSurvivalScreen
        activeData={makeActiveData()}
        onBackToBreeding={onBackToBreeding}
      />
    );
    expect(screen.getByRole('heading', { level: 1, name: /Growth & Survival Lab/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Back to Breeding/i }));
    expect(onBackToBreeding).toHaveBeenCalledTimes(1);
  });
});
