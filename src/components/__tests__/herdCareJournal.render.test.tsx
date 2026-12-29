// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The care and show-leg journal on an animal's page: weight validation, every care-log form
 * variant, journal entries with their summaries, delete confirmation, paging, and action buttons.
 */

import { useState, type FormEvent } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal, CareLog, CareLogType, WeightUnit } from '../../domain/models';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { HerdCareJournal } from '../herd/HerdCareJournal';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

function log(id: string, extra: Partial<CareLog> = {}): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId: 'a1',
    dateIso: '2026-06-01',
    type: 'Weight Check',
    title: '',
    weightGrams: 0,
    showLegEarned: false,
    notes: '',
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
    ...extra,
  };
}

interface HarnessOverrides {
  activeAnimal?: Animal;
  activeAnimalLogs?: CareLog[];
  weightPoints?: CareLog[];
  effectiveWeightUnit?: WeightUnit;
  showLogForm?: boolean;
  logType?: CareLogType;
  logDateIso?: string;
  logWeightInput?: string;
  logWeightUnit?: WeightUnit | null;
  editingCareLogId?: string | null;
  onEditCareLog?: (entry: CareLog) => void;
  onRecordShowLeg?: () => Promise<{ ok: true; legCount: number } | { ok: false; reason: string }>;
  onSubmit?: (event: FormEvent) => Promise<void>;
  visibleCareLogCount?: number;
  onDeleteCareLog?: (id: string) => void;
  onCompareGrowthForAnimals?: (animalIds: string[]) => void;
  onOpenHealthReference?: (section?: 'all' | 'wikis' | 'pdfs') => void;
  logWithdrawalDays?: string;
}

function JournalHarness(inputs: HarnessOverrides) {
  const [showLogForm, setShowLogForm] = useState(inputs.showLogForm ?? true);
  const [logType, setLogType] = useState<CareLogType>(inputs.logType ?? 'Weight Check');
  const [logDateIso, setLogDateIso] = useState(inputs.logDateIso ?? '2026-06-01');
  const [logWeightInput, setLogWeightInput] = useState(inputs.logWeightInput ?? '500');
  const [logWeightUnit, setLogWeightUnit] = useState<WeightUnit | null>(inputs.logWeightUnit ?? null);
  const [logTitle, setLogTitle] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [logMedicationName, setLogMedicationName] = useState('');
  const [logDosage, setLogDosage] = useState('');
  const [logAdministrationRoute, setLogAdministrationRoute] = useState('');
  const [logWithdrawalDays, setLogWithdrawalDays] = useState(inputs.logWithdrawalDays ?? '');
  const [logBodyConditionScore, setLogBodyConditionScore] = useState('');
  const [logFamachaScore, setLogFamachaScore] = useState('');
  const [logFecalEggCount, setLogFecalEggCount] = useState('');
  const [logUltrasoundResult, setLogUltrasoundResult] = useState<
    '' | 'Positive' | 'Negative' | 'Inconclusive'
  >('');
  const [logUltrasoundFetalCount, setLogUltrasoundFetalCount] = useState('');
  const [visibleCareLogCount, setVisibleCareLogCount] = useState(inputs.visibleCareLogCount ?? 30);
  const resetLogFields = vi.fn();
  const submitCareLog =
    inputs.onSubmit ??
    vi.fn(async () => {
      /* no-op */
    });
  const onRecordShowLeg =
    inputs.onRecordShowLeg ?? vi.fn(async () => ({ ok: true as const, legCount: 2 }));
  const onDeleteCareLog = inputs.onDeleteCareLog ?? vi.fn();

  return (
    <HerdCareJournal
      activeAnimal={inputs.activeAnimal ?? makeAnimal('a1', { name: 'Maple', birthDateIso: '2024-01-01' })}
      activeAnimalLogs={inputs.activeAnimalLogs ?? []}
      weightPoints={inputs.weightPoints ?? []}
      effectiveWeightUnit={inputs.effectiveWeightUnit ?? 'grams'}
      showLogForm={showLogForm}
      setShowLogForm={setShowLogForm}
      logType={logType}
      setLogType={setLogType}
      logDateIso={logDateIso}
      setLogDateIso={setLogDateIso}
      logWeightInput={logWeightInput}
      setLogWeightInput={setLogWeightInput}
      logWeightUnit={logWeightUnit ?? undefined}
      setLogWeightUnit={setLogWeightUnit}
      logTitle={logTitle}
      setLogTitle={setLogTitle}
      currentLegCount={1}
      onRecordShowLeg={onRecordShowLeg}
      logNotes={logNotes}
      setLogNotes={setLogNotes}
      logMedicationName={logMedicationName}
      setLogMedicationName={setLogMedicationName}
      logDosage={logDosage}
      setLogDosage={setLogDosage}
      logAdministrationRoute={logAdministrationRoute}
      setLogAdministrationRoute={setLogAdministrationRoute}
      logWithdrawalDays={logWithdrawalDays}
      setLogWithdrawalDays={setLogWithdrawalDays}
      logBodyConditionScore={logBodyConditionScore}
      setLogBodyConditionScore={setLogBodyConditionScore}
      logFamachaScore={logFamachaScore}
      setLogFamachaScore={setLogFamachaScore}
      editingCareLogId={inputs.editingCareLogId ?? null}
      onEditCareLog={inputs.onEditCareLog}
      logFecalEggCount={logFecalEggCount}
      setLogFecalEggCount={setLogFecalEggCount}
      logUltrasoundResult={logUltrasoundResult}
      setLogUltrasoundResult={setLogUltrasoundResult}
      logUltrasoundFetalCount={logUltrasoundFetalCount}
      setLogUltrasoundFetalCount={setLogUltrasoundFetalCount}
      careLogSubmitLock={{ isSubmitting: false } as unknown as ReturnType<typeof useAsyncSubmitLock>}
      resetLogFields={resetLogFields}
      submitCareLog={submitCareLog}
      visibleCareLogCount={visibleCareLogCount}
      setVisibleCareLogCount={setVisibleCareLogCount}
      onDeleteCareLog={onDeleteCareLog}
      onCompareGrowthForAnimals={inputs.onCompareGrowthForAnimals}
      onOpenHealthReference={inputs.onOpenHealthReference}
    />
  );
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('HerdCareJournal header, entry form and validation', () => {
  it('shows the empty state, opens and closes the form, and exposes growth and health shortcuts', () => {
    setSandboxModuleOverride('growth', 'active');
    setSandboxModuleOverride('healthReference', 'active');
    resetSandboxModuleOverridesCache();
    const onCompareGrowth = vi.fn();
    const onOpenHealth = vi.fn();
    render(
      <JournalHarness
        showLogForm={false}
        weightPoints={[log('w1'), log('w2', { weightGrams: 510 })]}
        onCompareGrowthForAnimals={onCompareGrowth}
        onOpenHealthReference={onOpenHealth}
      />
    );
    expect(screen.getByText(/No care or weight entries yet/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Growth Chart/ }));
    expect(onCompareGrowth).toHaveBeenCalledWith(['a1']);
    fireEvent.click(screen.getByRole('button', { name: /Health Wikis & Vet PDFs/ }));
    expect(onOpenHealth).toHaveBeenCalledWith('all');

    const toggle = screen.getByRole('button', { name: /Log weight or care/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(screen.getByRole('form', { name: 'Log weight or care' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('form')).toBeNull();
  });

  it('refuses a non-numeric weight and a date before the animal was born, then submits a valid one', async () => {
    const onSubmit = vi.fn(async () => {
      /* saved */
    });
    render(<JournalHarness logWeightInput="abc" onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    expect(screen.getByText(/Type a weight in/)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    cleanup();
    render(<JournalHarness logDateIso="2020-01-01" onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    expect(screen.getByRole('alert').textContent).toMatch(/before|born|date/i);
    expect(onSubmit).not.toHaveBeenCalled();

    cleanup();
    render(<JournalHarness logWeightInput="2 lb" onSubmit={onSubmit} />);
    expect(screen.getByText(/2 lb = /)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it('shows the refusal for ounces over the pounds range and clears it when the field changes', () => {
    render(<JournalHarness logWeightInput="10#20" effectiveWeightUnit="lbs_oz" />);
    expect(screen.getByText(/Ounces must be/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '' } });
    expect(screen.queryByText(/Ounces must be/)).toBeNull();
  });

  it('renders every care-log form variant and the show-leg button outcome', async () => {
    const onRecordShowLeg = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, legCount: 2 })
      .mockResolvedValueOnce({ ok: false, reason: 'No show record found.' });
    setSandboxModuleOverride('shows', 'active');
    resetSandboxModuleOverridesCache();
    render(<JournalHarness logType="Health / Vet" logWithdrawalDays="10" onRecordShowLeg={onRecordShowLeg} />);
    const select = screen.getByLabelText(/Care or weight log entry type/) as HTMLSelectElement;
    expect(screen.getByText('Medication & Withdrawal Details')).toBeTruthy();
    expect(screen.getByText(/Withdrawal clears:/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));
    await screen.findByText(/Show leg recorded/);
    expect(onRecordShowLeg).toHaveBeenCalledTimes(1);

    fireEvent.change(select, { target: { value: 'Health Score / BCS' } });
    expect(screen.getByText('Body Condition & Parasite Scores')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Body condition score'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('FAMACHA eye score'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Fecal Egg Count (EPG)'), { target: { value: '300' } });

    fireEvent.change(select, { target: { value: 'Ultrasound' } });
    expect(screen.getByText('Ultrasound Scan Result')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Scan or palpation result'), {
      target: { value: 'Positive' },
    });
    fireEvent.change(screen.getByLabelText('Estimated offspring count'), { target: { value: '3' } });

    fireEvent.change(select, { target: { value: 'Palpation' } });
    expect(screen.getByText('Palpation Finding')).toBeTruthy();

    fireEvent.keyDown(screen.getByRole('form'), { key: 'Escape' });
    expect(screen.queryByRole('form')).toBeNull();
  });

  it('shows the show-leg refusal message from the handler', async () => {
    setSandboxModuleOverride('shows', 'active');
    resetSandboxModuleOverridesCache();
    const onRecordShowLeg = vi.fn(async () => ({ ok: false as const, reason: 'No show record found.' }));
    render(<JournalHarness logType="Weight Check" onRecordShowLeg={onRecordShowLeg} />);
    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));
    await screen.findByText('No show record found.');
  });

  it('hides the Show / Leg type and show-leg button when the shows module is hidden', () => {
    setSandboxModuleOverride('shows', 'hidden');
    resetSandboxModuleOverridesCache();
    render(<JournalHarness logType="Show / Leg" />);
    const select = screen.getByLabelText(/Care or weight log entry type/) as HTMLSelectElement;
    expect([...select.options].some((option) => option.value === 'Show / Leg')).toBe(false);
    expect(screen.queryByRole('button', { name: /Earned Official Show Leg/ })).toBeNull();
    expect(screen.getByText(/Weights & Care Journal/)).toBeTruthy();
  });
});

describe('HerdCareJournal entries, delete confirmation and paging', () => {
  const entries: CareLog[] = [
    log('l1', {
      title: 'Body Condition Score (5)',
      type: 'Health Score / BCS',
      weightGrams: 1234,
      showLegEarned: true,
      bodyConditionScore: 5,
      bodyConditionScale: 5,
      medicationName: 'Ivermectin',
      dosage: '0.5 mL',
      administrationRoute: 'Oral',
      withdrawalDays: 14,
      withdrawalClearDateIso: '2026-06-15',
      famachaScore: 2,
      fecalEggCount: 200,
      ultrasoundResult: 'Positive',
      ultrasoundFetalCount: 2,
      notes: 'Doing well',
    }),
    log('l2', { type: 'Weight Check', weightGrams: 1300 }),
  ];

  it('renders the full entry summary and pages through a long journal', () => {
    const many = [...entries, ...Array.from({ length: 35 }, (_, i) => log(`extra-${i}`))];
    const { rerender } = render(
      <JournalHarness activeAnimalLogs={many} visibleCareLogCount={2} showLogForm={false} />
    );
    expect(screen.getByText(/Body Condition Score \(5\/5\)/)).toBeTruthy();
    expect(screen.getByText(/Ivermectin \(0\.5 mL\) via Oral/)).toBeTruthy();
    expect(screen.getByText(/Withdrawal 14d/)).toBeTruthy();
    expect(screen.getByText(/FAMACHA 2/)).toBeTruthy();
    expect(screen.getByText(/FEC 200 EPG/)).toBeTruthy();
    expect(screen.getByText(/Scan: Positive \(est\. 2\)/)).toBeTruthy();
    expect(screen.getByText(/Showing 2 of 37 care logs/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show All' }));
    expect(screen.queryByText(/Showing .* care logs/)).toBeNull();
    expect(screen.getAllByRole('button', { name: /Delete .* entry from/ })).toHaveLength(37);
    rerender(
      <JournalHarness activeAnimalLogs={many} visibleCareLogCount={2} showLogForm={false} />
    );
  });

  it('increments the visible count by 30 from the pager', () => {
    const many = Array.from({ length: 35 }, (_, i) => log(`extra-${i}`));
    render(<JournalHarness activeAnimalLogs={many} visibleCareLogCount={2} showLogForm={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show Next 30' }));
    expect(screen.getByText(/Showing 32 of 35 care logs/)).toBeTruthy();
  });

  it('confirms a delete with Yes, cancels with Keep or Escape, and calls edit', () => {
    const onDelete = vi.fn();
    const onEdit = vi.fn();
    render(
      <JournalHarness
        activeAnimalLogs={entries}
        showLogForm={false}
        onDeleteCareLog={onDelete}
        onEditCareLog={onEdit}
      />
    );
    const deleteButtons = screen.getAllByRole('button', { name: /Delete .* entry from/ });
    fireEvent.click(deleteButtons[0]);
    expect(screen.getByRole('alert').textContent).toContain('Delete this');
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();

    fireEvent.click(deleteButtons[0]);
    const confirm = screen.getByRole('button', { name: 'Yes, delete' });
    fireEvent.click(confirm);
    expect(onDelete).toHaveBeenCalledWith('l1');

    fireEvent.click(deleteButtons[1]);
    fireEvent.keyDown(screen.getByText(/Delete this .* cannot be undone/), { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();

    const editButtons = screen.getAllByRole('button', { name: /Edit .* entry from/ });
    fireEvent.click(editButtons[0]);
    expect(onEdit).toHaveBeenCalledWith(entries[0]);
  });
});
