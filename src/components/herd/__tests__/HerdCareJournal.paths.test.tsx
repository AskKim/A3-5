// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the herd care journal: form open/close and focus,
 * every care type panel, weight/date refusals, show-leg locking and notices,
 * rich history rows, delete confirmation, edit handoff and pagination.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { makeAnimal } from '../../../domain/__tests__/testFixtures';
import { OLD_BODY_CONDITION_NOTE } from '../../../domain/bodyConditionScale';
import { todayDateIso } from '../../../domain/models';
import type { CareLog, CareLogType, UltrasoundResult } from '../../../domain/models';
import type { ShowLegRecordResult } from '../HerdCareJournal';

const routeState = vi.hoisted(() => ({ enabled: true }));

vi.mock('@app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@app/ModuleHider')>();
  return {
    ...actual,
    isAppRouteEnabled: () => routeState.enabled,
  };
});

import { HerdCareJournal } from '../HerdCareJournal';

type CareJournalProps = ComponentProps<typeof HerdCareJournal>;

const TS = '2026-02-02T12:00:00.000Z';
const TODAY = todayDateIso();
const animal = makeAnimal('a-1', {
  name: 'Bella',
  birthDateIso: '2024-01-01',
  tattoo: 'B12',
});

function makeLog(id: string, overrides: Partial<CareLog> = {}): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId: animal.id,
    dateIso: '2026-02-02',
    type: 'Weight Check',
    title: 'Weight check',
    weightGrams: 4000,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

interface HarnessOverrides {
  logs?: CareLog[];
  initialShowLogForm?: boolean;
  initialLogType?: CareLogType;
  initialDateIso?: string;
  initialWeightInput?: string;
  initialWithdrawalDays?: string;
  initialUltrasoundResult?: UltrasoundResult;
  editingCareLogId?: string | null;
  visibleCareLogCount?: number;
  onRecordShowLeg?: () => Promise<ShowLegRecordResult>;
  onEditCareLog?: (log: CareLog) => void;
  onDeleteCareLog?: (id: string) => void;
  onCompareGrowthForAnimals?: (animalIds: string[]) => void;
  onOpenHealthReference?: (section?: 'all' | 'wikis' | 'pdfs') => void;
  submitCareLog?: (event: React.FormEvent) => Promise<void>;
  resetLogFields?: () => void;
}

function Harness({
  logs = [],
  initialShowLogForm = false,
  initialLogType = 'Weight Check',
  initialDateIso = TODAY,
  initialWeightInput = '',
  initialWithdrawalDays = '',
  initialUltrasoundResult = '',
  editingCareLogId = null,
  visibleCareLogCount = 30,
  onRecordShowLeg = async () => ({ ok: true, legCount: 1 }),
  onEditCareLog,
  onDeleteCareLog = vi.fn(),
  onCompareGrowthForAnimals,
  onOpenHealthReference,
  submitCareLog = async () => {},
  resetLogFields = () => {},
}: HarnessOverrides) {
  const [showLogForm, setShowLogForm] = useState(initialShowLogForm);
  const [logType, setLogType] = useState<CareLogType>(initialLogType);
  const [logDateIso, setLogDateIso] = useState(initialDateIso);
  const [logWeightInput, setLogWeightInput] = useState(initialWeightInput);
  const [logWeightUnit, setLogWeightUnit] = useState<CareJournalProps['effectiveWeightUnit'] | null>(
    null
  );
  const [logTitle, setLogTitle] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [logMedicationName, setLogMedicationName] = useState('');
  const [logDosage, setLogDosage] = useState('');
  const [logAdministrationRoute, setLogAdministrationRoute] = useState('');
  const [logWithdrawalDays, setLogWithdrawalDays] = useState(initialWithdrawalDays);
  const [logBodyConditionScore, setLogBodyConditionScore] = useState('');
  const [logFamachaScore, setLogFamachaScore] = useState('');
  const [logFecalEggCount, setLogFecalEggCount] = useState('');
  const [logUltrasoundResult, setLogUltrasoundResult] = useState<UltrasoundResult>(
    initialUltrasoundResult
  );
  const [logUltrasoundFetalCount, setLogUltrasoundFetalCount] = useState('');
  const [visible, setVisible] = useState(visibleCareLogCount);
  const careLogSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 0 });

  return (
    <HerdCareJournal
      activeAnimal={animal}
      activeAnimalLogs={logs}
      weightPoints={logs.filter((log) => log.weightGrams > 0)}
      effectiveWeightUnit="lbs_oz"
      showLogForm={showLogForm}
      setShowLogForm={setShowLogForm}
      logType={logType}
      setLogType={setLogType}
      logDateIso={logDateIso}
      setLogDateIso={setLogDateIso}
      logWeightInput={logWeightInput}
      setLogWeightInput={setLogWeightInput}
      logWeightUnit={logWeightUnit ?? undefined}
      setLogWeightUnit={(next) =>
        setLogWeightUnit(typeof next === 'function' ? next(logWeightUnit) : next)
      }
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
      editingCareLogId={editingCareLogId}
      onEditCareLog={onEditCareLog}
      logFecalEggCount={logFecalEggCount}
      setLogFecalEggCount={setLogFecalEggCount}
      logUltrasoundResult={logUltrasoundResult}
      setLogUltrasoundResult={setLogUltrasoundResult}
      logUltrasoundFetalCount={logUltrasoundFetalCount}
      setLogUltrasoundFetalCount={setLogUltrasoundFetalCount}
      careLogSubmitLock={careLogSubmitLock}
      resetLogFields={resetLogFields}
      submitCareLog={submitCareLog}
      visibleCareLogCount={visible}
      setVisibleCareLogCount={setVisible}
      onDeleteCareLog={onDeleteCareLog}
      onCompareGrowthForAnimals={onCompareGrowthForAnimals}
      onOpenHealthReference={onOpenHealthReference}
    />
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  routeState.enabled = true;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdCareJournal header and empty state', () => {
  it('renders the empty message, singular/plural entry count and header actions', () => {
    const onOpenHealthReference = vi.fn();
    const onCompareGrowthForAnimals = vi.fn();
    const { rerender } = render(
      <Harness
        onOpenHealthReference={onOpenHealthReference}
        onCompareGrowthForAnimals={onCompareGrowthForAnimals}
      />
    );

    expect(screen.getByText(/Weights, Show Legs & Care Journal/)).toBeTruthy();
    expect(screen.getByText(/\(0 entries\)/)).toBeTruthy();
    expect(screen.getByText(/No care or weight entries yet/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Health Wikis & Vet PDFs/ }));
    expect(onOpenHealthReference).toHaveBeenCalledWith('all');

    fireEvent.click(screen.getByRole('button', { name: /Growth Chart/ }));
    expect(onCompareGrowthForAnimals).toHaveBeenCalledWith([animal.id]);

    rerender(<Harness logs={[makeLog('one')]} />);
    expect(screen.getByText(/\(1 entry\)/)).toBeTruthy();
  });

  it('hides show/leg and action buttons when routes are disabled', () => {
    routeState.enabled = false;
    render(
      <Harness
        initialShowLogForm
        onOpenHealthReference={vi.fn()}
        onCompareGrowthForAnimals={vi.fn()}
      />
    );
    expect(screen.getByText(/Weights & Care Journal/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Health Wikis & Vet PDFs/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Growth Chart/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Earned Official Show Leg/ })).toBeNull();
    const typeSelect = screen.getByLabelText('Care or weight log entry type') as HTMLSelectElement;
    expect(Array.from(typeSelect.options).map((o) => o.value)).not.toContain('Show / Leg');
  });
});

describe('HerdCareJournal form', () => {
  it('opens the form, focuses the weight box, and closes from Cancel and Escape', () => {
    const resetLogFields = vi.fn();
    render(<Harness resetLogFields={resetLogFields} />);

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    const weight = screen.getByLabelText('Weight');
    expect(document.activeElement).toBe(weight);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(resetLogFields).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('form', { name: 'Log weight or care' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.keyDown(screen.getByRole('form', { name: 'Log weight or care' }), {
      key: 'Escape',
    });
    expect(resetLogFields).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('form', { name: 'Log weight or care' })).toBeNull();
  });

  it('renders every type-specific panel and wires its inputs', () => {
    render(<Harness initialShowLogForm initialWithdrawalDays="5" />);

    fireEvent.change(screen.getByPlaceholderText('Short note (e.g. 12-week weight check)'), {
      target: { value: 'Weekly weigh-in' },
    });
    fireEvent.change(screen.getByPlaceholderText('Anything else to remember'), {
      target: { value: 'Calm' },
    });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2 lb 8 oz' } });
    expect(screen.getByText(/2 lb 8 oz =/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Weight unit'), { target: { value: 'kg' } });
    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health / Vet' },
    });

    expect(screen.getByText(/Medication & Withdrawal Details/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Medication or vaccine name'), {
      target: { value: 'Penicillin' },
    });
    fireEvent.change(screen.getByLabelText('Dosage'), { target: { value: '0.5 mL' } });
    fireEvent.change(screen.getByLabelText('Administration route'), { target: { value: 'SubQ' } });
    fireEvent.change(screen.getByLabelText('Withdrawal days'), { target: { value: '7' } });
    expect(screen.getByText(/Withdrawal clears:/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    expect(screen.getByText(/Body Condition & Parasite Scores/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Body condition score'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('FAMACHA eye score'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Fecal Egg Count (EPG)'), {
      target: { value: '120' },
    });

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Ultrasound' },
    });
    expect(screen.getByText('Ultrasound Scan Result')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Scan or palpation result'), {
      target: { value: 'Positive' },
    });
    fireEvent.change(screen.getByLabelText('Estimated offspring count'), {
      target: { value: '4' },
    });

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Palpation' },
    });
    expect(screen.getByText('Palpation Finding')).toBeTruthy();
  });

  it('shows the ounces overflow message live and focuses the weight box on refusal', () => {
    const submitCareLog = vi.fn(async () => {});
    const { rerender } = render(
      <Harness key="ounce" initialShowLogForm initialWeightInput="2 lb 20 oz" submitCareLog={submitCareLog} />
    );
    expect(screen.getByRole('alert').textContent).toContain('Ounces must be 15 or less');

    rerender(
      <Harness key="blank" initialShowLogForm initialWeightInput="" submitCareLog={submitCareLog} />
    );
    const form = screen.getByRole('form', { name: 'Log weight or care' });
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain('Type a weight in');
    expect(submitCareLog).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByLabelText('Weight'));

    rerender(
      <Harness
        key="valid"
        initialShowLogForm
        initialWeightInput="2 lb 8 oz"
        submitCareLog={submitCareLog}
      />
    );
    fireEvent.submit(screen.getByRole('form', { name: 'Log weight or care' }));
    expect(submitCareLog).toHaveBeenCalledTimes(1);
  });

  it('refuses a date before the animal was born and keeps the caret on the date row', () => {
    const submitCareLog = vi.fn(async () => {});
    render(
      <Harness
        initialShowLogForm
        initialLogType="Journal Note"
        initialDateIso="2020-01-01"
        submitCareLog={submitCareLog}
      />
    );

    fireEvent.submit(screen.getByRole('form', { name: 'Log weight or care' }));
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toMatch(/before|birth|date/i);
    expect(submitCareLog).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByLabelText('Entry date'));

    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: TODAY } });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('HerdCareJournal show-leg action', () => {
  it('records a successful leg, shows the success notice, and dismisses it', async () => {
    const onRecordShowLeg = vi.fn(async () => ({ ok: true as const, legCount: 2 }));
    render(<Harness initialShowLogForm onRecordShowLeg={onRecordShowLeg} />);

    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));
    await waitFor(() => expect(onRecordShowLeg).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/now has 2 legs/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/now has 2 legs/)).toBeNull();
  });

  it('shows the refusal reason when the leg is not recorded', async () => {
    const onRecordShowLeg = vi.fn(async () => ({
      ok: false as const,
      reason: 'This show leg was already recorded.',
    }));
    render(<Harness initialShowLogForm onRecordShowLeg={onRecordShowLeg} />);

    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));
    await waitFor(() =>
      expect(screen.getByText('This show leg was already recorded.')).toBeTruthy()
    );
  });

  it('locks a second leg press while the first save is pending', async () => {
    const pending = deferred<ShowLegRecordResult>();
    const onRecordShowLeg = vi.fn(() => pending.promise);
    render(<Harness initialShowLogForm onRecordShowLeg={onRecordShowLeg} />);

    const button = screen.getByRole('button', { name: /Earned Official Show Leg/ });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onRecordShowLeg).toHaveBeenCalledTimes(1);

    pending.resolve({ ok: true, legCount: 2 });
    await waitFor(() => expect(screen.getByText(/now has 2 legs/)).toBeTruthy());
  });

  it('hides the show-leg button while editing a care log', () => {
    render(<Harness initialShowLogForm editingCareLogId="log-edit" />);
    expect(screen.queryByRole('button', { name: /Earned Official Show Leg/ })).toBeNull();
  });
});

describe('HerdCareJournal history', () => {
  it('renders every optional detail, the old BCS note, and edit/delete controls', () => {
    const onEditCareLog = vi.fn();
    const logs = [
      makeLog('rich', {
        type: 'Health / Vet',
        title: 'Vet visit',
        showLegEarned: true,
        medicationName: 'Penicillin',
        dosage: '0.5 mL',
        administrationRoute: 'SubQ',
        withdrawalDays: 5,
        withdrawalClearDateIso: '2026-02-07',
        famachaScore: 2,
        fecalEggCount: 150,
        ultrasoundResult: 'Positive',
        ultrasoundFetalCount: 3,
        notes: 'Note here',
      }),
      makeLog('bcs-old', {
        type: 'Health Score / BCS',
        title: 'Body Condition Score (4)',
        bodyConditionScore: 4,
        weightGrams: 0,
      }),
      makeLog('plain-note', {
        type: 'Journal Note',
        title: '',
        weightGrams: 0,
        notes: 'Quiet afternoon',
      }),
    ];
    render(<Harness logs={logs} onEditCareLog={onEditCareLog} />);

    expect(screen.getByText(/Penicillin \(0\.5 mL\) via SubQ/)).toBeTruthy();
    expect(screen.getByText(/Withdrawal 5d/)).toBeTruthy();
    expect(screen.getByText(/FAMACHA 2/)).toBeTruthy();
    expect(screen.getByText(/FEC 150 EPG/)).toBeTruthy();
    expect(screen.getByText(/Scan: Positive \(est\. 3\)/)).toBeTruthy();
    expect(screen.getByText(/Note here/)).toBeTruthy();
    expect(screen.getByText(/Quiet afternoon/)).toBeTruthy();
    expect(screen.getByText('+1 leg')).toBeTruthy();
    expect(screen.getByText('Body Condition Score (4/5)')).toBeTruthy();
    expect(screen.getByText(OLD_BODY_CONDITION_NOTE)).toBeTruthy();
    expect(screen.getByText('Journal Note')).toBeTruthy();

    const edit = screen.getAllByRole('button', { name: /^Edit / })[0];
    fireEvent.click(edit);
    expect(onEditCareLog).toHaveBeenCalledWith(logs[0]);
  });

  it('confirms delete with Escape/Keep and deletes on Yes with focus return', () => {
    const onDeleteCareLog = vi.fn();
    const logs = [makeLog('log-1'), makeLog('log-2', { title: 'Second check' })];
    render(<Harness logs={logs} onDeleteCareLog={onDeleteCareLog} />);

    const firstDelete = screen.getAllByRole('button', { name: /^Delete / })[0];
    fireEvent.click(firstDelete);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Delete this weight check entry');
    fireEvent.keyDown(alert, { key: 'Escape' });
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: /^Delete / })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.activeElement).toBe(screen.getAllByRole('button', { name: /^Delete / })[0]);

    fireEvent.click(screen.getAllByRole('button', { name: /^Delete / })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(onDeleteCareLog).toHaveBeenCalledWith('log-1');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Log weight or care/ }));
  });

  it('pages the history with Show Next 30 and Show All', () => {
    const logs = Array.from({ length: 65 }, (_, index) =>
      makeLog(`page-${index}`, { dateIso: '2026-02-02', title: `Entry ${index}` })
    );
    render(<Harness logs={logs} />);

    expect(screen.getByText('Showing 30 of 65 care logs')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show Next 30' }));
    expect(screen.getByText('Showing 60 of 65 care logs')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show All' }));
    expect(screen.queryByText(/Showing \d+ of 65 care logs/)).toBeNull();
  });

  it('closes the delete prompt on Escape inside the row action container', () => {
    const logs = [makeLog('log-1')];
    render(<Harness logs={logs} />);
    fireEvent.click(screen.getByRole('button', { name: /^Delete / }));
    const container = screen.getByRole('alert').parentElement;
    if (!container) throw new Error('Delete prompt container missing');
    fireEvent.keyDown(container, { key: 'a' });
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.keyDown(container, { key: 'Escape' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('renders a care log with no title or extra details', () => {
    const logs = [makeLog('minimal', { type: 'Journal Note', title: '', weightGrams: 0, notes: '' })];
    const { container } = render(<Harness logs={logs} />);
    expect(within(container).getByText('Journal Note')).toBeTruthy();
  });
});
