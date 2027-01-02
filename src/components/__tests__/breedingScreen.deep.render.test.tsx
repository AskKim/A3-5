/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BreedingScreen deep render tests (pairing, growth and ledger part 1).
 */

// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  profile,
  sire,
  dam,
  rivalBuck,
  rivalDoe,
  archivedDoe,
  makeBreeding,
  bredRecord,
  bornRecord,
  staleWeaningTask,
  makeActiveData,
  buildScreenProps,
  deferAnswer,
  resetBreedingTestMocks,
} from './breedingScreen.deep.helper';
import type { LogParams, ScreenProps } from './breedingScreen.deep.helper';
import { BreedingScreen } from '../BreedingScreen';
import { GrowthAndSurvivalScreen } from '../GrowthAndSurvivalScreen';
import { todayDateIso, type Animal } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';

function renderScreen(overrides: Partial<ScreenProps> = {}) {
  const props = buildScreenProps(overrides);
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
afterEach(() => {
  cleanup();
  resetBreedingTestMocks();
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
});
