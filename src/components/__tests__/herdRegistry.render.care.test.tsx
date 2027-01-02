// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Herd animal page care log, weight and sample-data flows.
 */

import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { addDaysIso, resolveSpeciesWeightUnit } from '../../domain/models';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { markNetworkUnreachable } from '../../storage/storageProtection';
import { HIDDEN_MODULES, makeLog, renderHerd, rowNames, setupHerdRegistryTestHooks, waitForWrite } from './herdRegistry.render.helper';

// Decorative icon stub (tests assert text, roles and classes only). Kept in each split file so the
// runner keeps this suite in the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupHerdRegistryTestHooks();

describe('HerdScreen animal page care log', () => {
  const weightLabel = () => screen.getByLabelText('Weight');
  const openLogForm = () =>
    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));

  it('renders the animal page with its withdrawal banner, care history and weight trend', () => {
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('button', { name: 'Back' }).getAttribute('data-back-control')).toBe('');
    expect(screen.getByText(/Active Medication Withdrawal/)).toBeTruthy();
    expect(screen.getAllByText(/Oxytetracycline/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/Weight trend chart from/)).toBeTruthy();
    expect(screen.getByText('+1 leg')).toBeTruthy();
    expect(screen.getAllByText('Respiratory check').length).toBeGreaterThan(0);
    expect(screen.getByText(/via SubQ/)).toBeTruthy();
  });

  it('hides the weight trend chart while growth is hidden and keeps the weight entries and log button', () => {
    HIDDEN_MODULES.add('growth');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.queryByRole('img', { name: /Weight trend chart/ })).toBeNull();
    expect(screen.getAllByText('Weigh-in').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Respiratory check').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Log weight or care/ })).toBeTruthy();
    cleanup();

    HIDDEN_MODULES.delete('growth');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('img', { name: /Weight trend chart/ })).toBeTruthy();
    expect(screen.getAllByText('Weigh-in').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Respiratory check').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Log weight or care/ })).toBeTruthy();
  });

  it('hides the show-leg button, count and type when shows and e-legs are hidden', () => {
    HIDDEN_MODULES.add('shows');
    HIDDEN_MODULES.add('e-legs');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('heading', { name: /Weights & Care Journal \(/ })).toBeTruthy();
    openLogForm();
    expect(screen.queryByRole('button', { name: /Earned Official Show Leg/ })).toBeNull();
    expect(screen.queryByText(/\d+ legs? now/)).toBeNull();
    expect(screen.queryByRole('option', { name: 'Show / Leg' })).toBeNull();
  });

  it('hides the show-leg button and count when Shows is hidden even if E-Legs is on', () => {
    HIDDEN_MODULES.add('shows');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('heading', { name: /Weights & Care Journal \(/ })).toBeTruthy();
    openLogForm();
    expect(screen.queryByRole('button', { name: /Earned Official Show Leg/ })).toBeNull();
    expect(screen.queryByText(/\d+ legs? now/)).toBeNull();
  });

  it('records a show leg from the care panel when only Shows is on and says the new count beside the button', async () => {
    HIDDEN_MODULES.add('e-legs');
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    expect(screen.getByRole('option', { name: 'Show / Leg' })).toBeTruthy();
    expect(screen.getByText('1 leg now')).toBeTruthy();
    const showLeg = screen.getByRole('button', { name: /Earned Official Show Leg \(\+1 leg\)/ });
    expect(showLeg.className).toMatch(/min-h-\[44px\]/);
    fireEvent.click(showLeg);

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(true);
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        animalId: 'a-doe',
        type: 'Show / Leg',
        title: 'Show leg — Willow',
        weightGrams: 0,
        showLegEarned: true,
      })
    );
    const message = screen.getByText(/Show leg recorded\. Willow now has 2 legs\./);
    expect(message.closest('[role="status"]')).toBeTruthy();
  });

  it('OFFLINE-SAVE-TRUTH: says an offline show leg is saved on this device only and not sent', async () => {
    markNetworkUnreachable();
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();
    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));
    await waitForWrite<boolean>(harness.onAddCareLog);
    expect(
      screen.getByText(/Show leg saved on this device only\. Not sent\. Willow now has 2 legs\./)
    ).toBeTruthy();
  });

  it('says beside the show-leg button that pressing saves the leg now and leaving it alone adds no leg (C10)', () => {
    renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    const showLeg = screen.getByRole('button', { name: /Earned Official Show Leg/ });
    const noteId = showLeg.getAttribute('aria-describedby');
    expect(noteId).toBe('show-leg-save-note');
    const note = document.getElementById(noteId ?? '');
    expect(note).toBeTruthy();
    expect(note?.parentElement?.contains(showLeg)).toBe(true);
    expect(note?.textContent).toContain('Saves the leg now as its own entry.');
    expect(note?.textContent).toContain(
      'Save Entry saves the form; leaving this alone adds no leg.'
    );
  });

  it('says why a show leg was not added when storage refuses the save', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    harness.onAddCareLog.mockResolvedValueOnce(false);
    openLogForm();

    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(false);
    const message = screen.getByText(/Storage refused the save\. The leg was not added\./);
    expect(message.closest('[role="alert"]')).toBeTruthy();
    expect(screen.getByText('1 leg now')).toBeTruthy();
  });

  it('refuses a show leg with a plain reason when the animal has no breed recorded', async () => {
    const breedless = makeAnimal('a-breedless', {
      name: 'Dough',
      sex: 'Female',
      status: 'Active',
      tattoo: 'D-1',
      breed: '',
    });
    const harness = renderHerd({ selectedAnimalId: 'a-breedless', roster: [breedless], logs: [] });
    openLogForm();

    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));

    const message = await screen.findByText(
      /Dough has no breed recorded, so the leg was not added\./
    );
    expect(message.closest('[role="alert"]')).toBeTruthy();
    expect(harness.onAddCareLog).not.toHaveBeenCalled();
  });

  it('disables the show-leg button while saving so a double tap adds only one leg', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    let release!: (value: boolean) => void;
    const pending = new Promise<boolean>((resolve) => {
      release = resolve;
    });
    harness.onAddCareLog.mockImplementationOnce(() => pending);
    openLogForm();

    const showLeg = screen.getByRole('button', {
      name: /Earned Official Show Leg/,
    }) as HTMLButtonElement;
    fireEvent.click(showLeg);
    await waitFor(() => expect(showLeg.disabled).toBe(true));
    fireEvent.click(showLeg);
    fireEvent.click(showLeg);
    expect(harness.onAddCareLog).toHaveBeenCalledTimes(1);

    await act(async () => {
      release(true);
      await pending;
    });
    await waitFor(() => expect(showLeg.disabled).toBe(false));
    expect(screen.getByText(/Show leg recorded\. Willow now has 2 legs\./)).toBeTruthy();
  });

  it('records a weight check with the parsed weight and closes the form', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    fireEvent.change(weightLabel(), { target: { value: '1800' } });
    fireEvent.change(screen.getByLabelText('Short note (optional)'), { target: { value: 'Week 8' } });
    fireEvent.change(screen.getByLabelText('More details (optional)'), { target: { value: 'steady' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(true);
    const unit = resolveSpeciesWeightUnit(harness.speciesProfile, harness.settings);
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        animalId: 'a-doe',
        type: 'Weight Check',
        title: 'Week 8',
        weightGrams: parseWeightInputToGrams('1800', unit),
        showLegEarned: false,
        notes: 'steady',
        medicationName: '',
        ultrasoundResult: '',
      })
    );
    expect(screen.queryByLabelText('Entry date')).toBeNull();
  });

  it('keeps the health/vet form open when the entry is refused', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    harness.onAddCareLog.mockResolvedValueOnce(false);
    openLogForm();

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health / Vet' },
    });
    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2026-06-01' } });
    fireEvent.change(screen.getByLabelText('Medication or vaccine name'), {
      target: { value: 'Penicillin' },
    });
    fireEvent.change(screen.getByLabelText('Dosage'), { target: { value: '0.5 mL' } });
    fireEvent.change(screen.getByLabelText('Administration route'), { target: { value: 'SubQ' } });
    fireEvent.change(screen.getByLabelText('Withdrawal days'), { target: { value: '300' } });

    expect(screen.getByText(/Withdrawal clears:/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(false);
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Health / Vet',
        dateIso: '2026-06-01',
        medicationName: 'Penicillin',
        dosage: '0.5 mL',
        administrationRoute: 'SubQ',
        withdrawalDays: 300,
        withdrawalClearDateIso: addDaysIso('2026-06-01', 300),
      })
    );
    expect(screen.getByLabelText('Entry date')).toBeTruthy();
    expect(screen.getByLabelText('Medication or vaccine name')).toBeTruthy();
  });

  it('maps health scores and scan results to their own fields', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    fireEvent.change(screen.getByLabelText('Body condition score'), { target: { value: '7.5' } });
    fireEvent.change(screen.getByLabelText('FAMACHA eye score'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Fecal Egg Count (EPG)'), {
      target: { value: '1200' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(harness.onAddCareLog).toHaveBeenCalledTimes(1));
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Health Score / BCS',
        bodyConditionScore: 7.5,
        bodyConditionScale: 9,
        famachaScore: 5,
        fecalEggCount: 1200,
        ultrasoundResult: '',
        ultrasoundFetalCount: 0,
      })
    );
  });

  it('names the 1–9 body condition scale, shows its end meanings and labels a stored score on it', () => {
    renderHerd({
      selectedAnimalId: 'a-doe',
      logs: [
        makeLog('log-bcs', 'a-doe', {
          type: 'Health Score / BCS',
          title: 'Condition check',
          dateIso: '2026-11-10',
          weightGrams: 0,
          bodyConditionScore: 7.5,
          bodyConditionScale: 9,
        }),
      ],
    });
    openLogForm();
    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    const input = screen.getByLabelText('Body condition score');
    expect(input.getAttribute('placeholder')).toMatch(/1–9/);
    expect(input.getAttribute('placeholder')).not.toMatch(/1–5/);
    expect(screen.getByText(/1–9 scale: 1 = thin, 5 = ideal, 9 = obese/)).toBeTruthy();
    expect(screen.queryByText(/1–5/)).toBeNull();
    expect(screen.getByText(/BCS 7\.5\/9/)).toBeTruthy();
    expect(screen.queryByText(/Saved on the old 1–5 scale/)).toBeNull();
  });

  it('labels an old untagged 3 as 3/5 with the quiet line and leaves the stored value alone', () => {
    const oldLog = makeLog('log-old-bcs', 'a-doe', {
      type: 'Health Score / BCS',
      title: 'Body Condition Score (3)',
      dateIso: '2026-11-10',
      weightGrams: 0,
      bodyConditionScore: 3,
    });
    renderHerd({ selectedAnimalId: 'a-doe', logs: [oldLog] });
    expect(screen.getByText('Body Condition Score (3/5)')).toBeTruthy();
    expect(screen.getByText(/BCS 3\/5/)).toBeTruthy();
    expect(screen.queryByText(/BCS 3\/9/)).toBeNull();
    expect(
      screen.getByText('Saved on the old 1–5 scale. Enter a new score to move it to 1–9.')
    ).toBeTruthy();
    expect(oldLog.bodyConditionScore).toBe(3);
    expect(oldLog.bodyConditionScale).toBeUndefined();
  });

  it('saves a new record score as 7 on 1–9 while an old 3 stays 3/5', async () => {
    const oldLog = makeLog('log-old-bcs', 'a-doe', {
      type: 'Health Score / BCS',
      title: 'Body Condition Score (3)',
      dateIso: '2026-11-10',
      weightGrams: 0,
      bodyConditionScore: 3,
    });
    const harness = renderHerd({ selectedAnimalId: 'a-doe', logs: [oldLog] });
    openLogForm();
    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    fireEvent.change(screen.getByLabelText('Body condition score'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(harness.onAddCareLog).toHaveBeenCalledTimes(1));
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({ bodyConditionScore: 7, bodyConditionScale: 9 })
    );
    expect(oldLog.bodyConditionScore).toBe(3);
    expect(oldLog.bodyConditionScale).toBeUndefined();
    expect(screen.getByText(/BCS 3\/5/)).toBeTruthy();
    expect(screen.queryByText(/BCS 3\/9/)).toBeNull();
  });

  it('records a palpation finding with its offspring estimate', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Palpation' },
    });
    fireEvent.change(screen.getByLabelText('Scan or palpation result'), {
      target: { value: 'Positive' },
    });
    fireEvent.change(screen.getByLabelText('Estimated offspring count'), {
      target: { value: '6' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(harness.onAddCareLog).toHaveBeenCalledTimes(1));
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Palpation',
        ultrasoundResult: 'Positive',
        ultrasoundFetalCount: 6,
        bodyConditionScore: 0,
        famachaScore: 0,
      })
    );
  });

  it('moves focus into the care delete confirmation, closes on Escape and returns focus', () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    const deleteButton = screen.getAllByLabelText(/^Delete .* entry from /)[0];
    deleteButton.focus();
    fireEvent.click(deleteButton);
    const keep = screen.getByRole('button', { name: 'Keep' });
    expect(document.activeElement).toBe(keep);
    fireEvent.keyDown(keep, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
    expect(document.activeElement).toBe(screen.getAllByLabelText(/^Delete .* entry from /)[0]);

    fireEvent.click(screen.getAllByLabelText(/^Delete .* entry from /)[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(harness.onDeleteCareLog).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Log weight or care/ }));
  });

  it('cancels the form and deletes an existing care log', () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();
    fireEvent.change(screen.getByLabelText('Short note (optional)'), { target: { value: 'draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Entry date')).toBeNull();

    fireEvent.click(screen.getAllByLabelText(/^Delete .* entry from /)[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(harness.onDeleteCareLog).toHaveBeenCalledWith('log-w-weight-1');
  });

  it('pages through a long care history', () => {
    const logs = Array.from({ length: 32 }, (_, index) =>
      makeLog(`log-${index}`, 'a-doe', { title: `Entry ${index}` })
    );
    renderHerd({ selectedAnimalId: 'a-doe', logs });

    expect(screen.getByText('Showing 30 of 32 care logs')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show Next 30' }));
    expect(screen.queryByText(/Showing 30 of 32 care logs/)).toBeNull();
    expect(screen.getByText('Entry 31')).toBeTruthy();
  });

  it('restores an archived animal and resolves a needs-attention flag', async () => {
    const archived = renderHerd({ selectedAnimalId: 'a-arch' });
    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/ }));
    await waitForWrite<undefined>(archived.onArchiveAnimals);
    expect(archived.onArchiveAnimals).toHaveBeenCalledWith(['a-arch'], false);
    cleanup();

    const attention = renderHerd({ selectedAnimalId: 'a-buck' });
    expect(screen.getByText(/marked for review/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Mark Attention Resolved/ }));
    await waitForWrite<string | null>(attention.onSaveAnimal);
    // The editor's `undefined` second argument is the adapter's, moved verbatim from `App.tsx`.
    expect(attention.onSaveAnimal).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a-buck', needsAttention: false }),
      undefined,
      undefined
    );
  });
});

describe('HerdScreen sample data', () => {
  const seedDoe = makeAnimal('seed-rabbit-1', {
    name: 'Sample Willow',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2025-03-01',
  });
  const seedAncestor = makeAnimal('seed-rabbit-2', {
    name: 'Sample Hazel',
    sex: 'Female',
    status: 'Archived',
    birthDateIso: '2023-04-01',
  });
  const ownDoe = makeAnimal('own-doe-1', {
    name: 'My Doe',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2025-05-01',
  });

  it('names each searched field once in the search phrase', () => {
    renderHerd();
    // The visible hint is short enough for a 356 px phone field; the full sentence stays on the
    // input's aria-label. The species' identifier appears once, as its first name — the old
    // sentence led with a generic "ID" and then repeated the same field as "Ear Tattoo / ID".
    const search = screen.getByPlaceholderText('Name, Ear Number, reg, breed…') as HTMLInputElement;
    expect(search.placeholder).toBe('Name, Ear Number, reg, breed…');
    expect(search.getAttribute('aria-label')).toBe(
      'Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'
    );
  });

  it('marks sample rows with a chip and filters the herd down to them', () => {
    renderHerd({ logs: [], roster: [ownDoe, seedDoe] });
    expect(screen.getAllByText('Sample').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Sample only \(\d+\)$/ }));
    expect(rowNames()).toEqual(['Sample Willow']);
  });

  it('WEIGHT-UNITS-ENTRY-1: Add Rabbit picks up the main Settings weight unit and accepts #', async () => {
    renderHerd({ logs: [], roster: [ownDoe], settings: { preferredUnit: 'lbs_oz_hash' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
    const weight = within(dialog).getByLabelText('Weight') as HTMLInputElement;
    expect(weight.getAttribute('inputmode')).toBe('text');
    expect(weight.placeholder).toMatch(/10#5/);
    expect(weight.placeholder).not.toContain('/');
    fireEvent.change(weight, { target: { value: '10#8' } });
    expect(weight.value).toBe('10#8');
  });

  it('names the grouped controls in the Add dialog once each', async () => {
    renderHerd({ logs: [], roster: [ownDoe] });
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
    const sex = within(dialog).getByRole('group', { name: 'Sex' });
    const ownership = within(dialog).getByRole('group', { name: 'Ownership Classification' });
    // The visible label is the group's name; a second aria-label would say it twice.
    expect(sex.hasAttribute('aria-label')).toBe(false);
    expect(sex.getAttribute('aria-labelledby')).toBeTruthy();
    expect(ownership.hasAttribute('aria-label')).toBe(false);
    expect(ownership.getAttribute('aria-labelledby')).toBeTruthy();
  });

  it('keeps calling an animal a sample once the keeper edits it', () => {
    const editedSeed = makeAnimal('seed-rabbit-3', {
      name: 'Sample Bramble',
      sex: 'Female',
      status: 'Active',
      birthDateIso: '2025-03-01',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-06-01T00:00:00.000Z',
    });
    renderHerd({ logs: [], roster: [editedSeed] });
    // Sample animals are always sample animals: editing one does not make it the keeper's.
    expect(screen.queryByTitle('This animal belongs to the built-in sample herd')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Sample only \(\d+\)$/ })).toBeTruthy();
  });

  it('opens the archived ancestors only after the active herd in a sample-only workspace', () => {
    renderHerd({ logs: [], roster: [seedDoe, seedAncestor] });
    expect(rowNames()).toEqual(['Sample Willow']);
    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });
    expect(rowNames()).toEqual(['Sample Hazel']);
  });

  it('shows a saved draft notice and reopens the matching draft', async () => {
    const draftKey = 'pedigree.formDraft.animal-editor:initial|Rabbit|new';
    const fields = Array<unknown>(31).fill('');
    fields[1] = 'Draft Willow';
    fields[4] = 'Female';
    fields[5] = 'Active';
    fields[6] = false;
    fields[11] = '0';
    fields[13] = 'Breeder';
    fields[14] = 'Owner';
    fields[15] = false;
    fields[16] = 'Soft';
    fields[25] = false;
    fields[30] = 'Saved note';
    window.localStorage.setItem(
      draftKey,
      JSON.stringify({ v: 1, at: Date.now(), data: { version: 2, fields } })
    );
    try {
      renderHerd({ logs: [], roster: [] });
      expect(screen.getByText('Draft waiting: Draft Willow (Rabbit).')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Open draft' }));
      const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
      expect(within(dialog).getByText(/Draft restored/)).toBeTruthy();
      expect((within(dialog).getByLabelText(/Animal Name/) as HTMLInputElement).value).toBe(
        'Draft Willow'
      );
    } finally {
      window.localStorage.removeItem(draftKey);
    }
  });

  it('does not revive a draft for an animal that was deleted', () => {
    const deleted = makeAnimal('deleted-draft', {
      name: 'Deleted Willow',
      deletedAtIso: '2026-12-01T00:00:00.000Z',
    });
    const draftKey = 'pedigree.formDraft.animal-editor:initial|Rabbit|deleted-draft';
    const fields = Array<unknown>(31).fill('');
    fields[1] = 'Deleted Willow';
    window.localStorage.setItem(
      draftKey,
      JSON.stringify({ v: 1, at: Date.now(), data: { version: 2, fields } })
    );
    try {
      renderHerd({ logs: [], roster: [deleted] });
      expect(screen.queryByText(/Draft waiting/)).toBeNull();
      expect(window.localStorage.getItem(draftKey)).toBeNull();
    } finally {
      window.localStorage.removeItem(draftKey);
    }
  });

  it('asks before writing an own animal into a species that still holds sample rows', async () => {
    const view = renderHerd({ logs: [], roster: [seedDoe] });
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    expect(screen.getByRole('dialog', { name: /Sample rabbit data is still here/ })).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /Remove 1 sample record, then add/ })
    );
    await waitForWrite<undefined>(view.onDeleteSpeciesTestingData);
    expect(view.onDeleteSpeciesTestingData).toHaveBeenCalledWith('Rabbit');
    expect(
      screen.queryByRole('dialog', { name: /Sample rabbit data is still here/ })
    ).toBeNull();
    // finishSampleAsk opens the lazy AnimalEditorModal after removing sample rows;
    // wait for it to finish mounting so its dynamic import never aborts during teardown.
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('closes the sample question on Escape and returns focus to Add Rabbit', async () => {
    const view = renderHerd({ logs: [], roster: [seedDoe] });
    const addButton = screen.getByRole('button', { name: /Add Rabbit/ });
    addButton.focus();
    fireEvent.click(addButton);
    const dialog = screen.getByRole('dialog', { name: /Sample rabbit data is still here/ });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /Sample rabbit data is still here/ })).toBeNull()
    );
    await waitFor(() => expect(document.activeElement).toBe(addButton));
    expect(view.onDeleteSpeciesTestingData).not.toHaveBeenCalled();
  });

  it('locks the page and marks the herd inert while the sample question is open', async () => {
    let releaseDelete!: () => void;
    const deleteGate = new Promise<void>((resolve) => {
      releaseDelete = resolve;
    });
    const view = renderHerd({ logs: [], roster: [seedDoe] });
    // Hold the sample delete open, so the dialog closes with no editor behind it yet and the
    // cleanup can be observed on its own.
    view.onDeleteSpeciesTestingData.mockImplementation(async () => {
      await deleteGate;
    });

    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    const dialog = screen.getByRole('dialog', { name: /Sample rabbit data is still here/ });
    expect(document.body.style.overflow).toBe('hidden');
    const inertBefore = Array.from(document.querySelectorAll('[inert]'));
    expect(inertBefore.length).toBeGreaterThan(0);
    expect(inertBefore.every((element) => !element.contains(dialog))).toBe(true);

    fireEvent.click(
      screen.getByRole('button', { name: /Remove 1 sample record, then add/ })
    );
    expect(document.body.style.overflow).toBe('');
    for (const element of inertBefore) expect(element.hasAttribute('inert')).toBe(false);

    await act(async () => {
      releaseDelete();
      await deleteGate;
    });
    await waitForWrite<undefined>(view.onDeleteSpeciesTestingData);
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});
