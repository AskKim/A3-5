// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * LitterOutcomeModal paths: milestone row editing and unit changes, status date
 * filling, weaning and ultrasound fields, herd-kit toggles, offspring draft
 * edits, the zero-kit confirmation return and the breeding-certificate action.
 */

import { useEffect, useRef } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../../domain/sampleData';
import { getSpeciesIdentifierLabels } from '../../../domain/models/helpers/displayText';
import { getWeightInputMeta } from '../../../domain/models/weightInput';
import { litterKitCount } from '../../../domain/litterKitCount';
import type { LitterOffspringDraft } from '../../../domain/animalConflicts';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../../app/moduleHiderIds';
import { LitterOutcomeModal } from '../LitterOutcomeModal';
import { useBreedingOutcomeFormState } from '../useBreedingOutcomeFormState';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const editingRecord = snapshot.breedings[1];
const idLabels = getSpeciesIdentifierLabels(speciesProfile.name);
const weightInputMeta = getWeightInputMeta('grams');

type ModalProps = Parameters<typeof LitterOutcomeModal>[0];
const EMPTY_DRAFTS: LitterOffspringDraft[] = [];

function Harness({
  initialDrafts = EMPTY_DRAFTS,
  setBreedingCertPreview = vi.fn(),
  submitOutcome = vi.fn(async () => undefined),
  hasLitterTattooConflict = false,
  litterTattooConflicts = [],
  fosterCandidates = [],
}: {
  initialDrafts?: LitterOffspringDraft[];
  setBreedingCertPreview?: ModalProps['setBreedingCertPreview'];
  submitOutcome?: ModalProps['submitOutcome'];
  hasLitterTattooConflict?: boolean;
  litterTattooConflicts?: ModalProps['litterTattooConflicts'];
  fosterCandidates?: ModalProps['outFosterCandidates'];
}) {
  const [
    outStatus,
    setOutStatus,
    outBirthIso,
    setOutBirthIso,
    outLive,
    setOutLive,
    outStillborn,
    setOutStillborn,
    outFostered,
    setOutFostered,
    outWeaned,
    setOutWeaned,
    outWeanedDateIso,
    setOutWeanedDateIso,
    outRegisterCount,
    setOutRegisterCount,
    outAddKitsToHerd,
    setOutAddKitsToHerd,
    outUltrasoundDateIso,
    setOutUltrasoundDateIso,
    outUltrasoundResult,
    setOutUltrasoundResult,
    outUltrasoundFetalCount,
    setOutUltrasoundFetalCount,
    outUltrasoundProjectedDueIso,
    setOutUltrasoundProjectedDueIso,
    outNotes,
    setOutNotes,
    outMilestones,
    setOutMilestones,
    outOffspringDrafts,
    setOutOffspringDrafts,
    outOverrideInput,
    setOutOverrideInput,
    outConflictError,
    setOutConflictError,
    outShiftPostBirthTasks,
    setOutShiftPostBirthTasks,
  ] = useBreedingOutcomeFormState();
  const outcomeSubmitLock = useAsyncSubmitLock();
  const outcomeDialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialDrafts.length > 0) setOutOffspringDrafts(initialDrafts);
  }, [initialDrafts, setOutOffspringDrafts]);

  const outKitCount = litterKitCount(
    Number(outLive) || 0,
    Number(outStillborn) || 0,
    Number(outWeaned) || 0,
    Number(outFostered) || 0,
    []
  );

  return (
    <LitterOutcomeModal
      animals={snapshot.animals}
      breedings={snapshot.breedings}
      baseId="litter-test"
      closeOutcomeModal={vi.fn()}
      editingRecord={editingRecord}
      effectiveWeightUnit="grams"
      hasLitterTattooConflict={hasLitterTattooConflict}
      idLabels={idLabels}
      litterTattooConflicts={litterTattooConflicts}
      notes="pairing"
      onGoToHerd={vi.fn()}
      outBirthIso={outBirthIso}
      outConflictError={outConflictError}
      outExistingLitterKitCount={0}
      outFostered={outFostered}
      outFosterCandidates={fosterCandidates}
      setOutFosterLine={vi.fn()}
      outKitCount={outKitCount}
      outKitInheritance="Each kit inherits breed from the dam."
      outLive={outLive}
      outAddKitsToHerd={outAddKitsToHerd}
      setAddKitsToHerd={setOutAddKitsToHerd}
      outMilestones={outMilestones}
      outNotes={outNotes}
      outOffspringDrafts={outOffspringDrafts}
      outOverrideInput={outOverrideInput}
      outRegisterCount={outRegisterCount}
      outShiftPostBirthTasks={outShiftPostBirthTasks}
      outStatus={outStatus}
      outStillborn={outStillborn}
      outUltrasoundDateIso={outUltrasoundDateIso}
      outUltrasoundFetalCount={outUltrasoundFetalCount}
      outUltrasoundProjectedDueIso={outUltrasoundProjectedDueIso}
      outUltrasoundResult={outUltrasoundResult}
      outWeaned={outWeaned}
      outWeanedDateIso={outWeanedDateIso}
      outcomeDialogRef={outcomeDialogRef}
      outcomeMissedCleanupCount={0}
      outcomeStalePostBirth={{ anchorDateIso: '', staleEntries: [] }}
      outcomeSubmitLock={outcomeSubmitLock}
      setBreedingCertPreview={setBreedingCertPreview}
      setOutBirthIso={setOutBirthIso}
      setOutConflictError={setOutConflictError}
      setOutFostered={setOutFostered}
      setOutLive={setOutLive}
      setOutMilestones={setOutMilestones}
      setOutNotes={setOutNotes}
      setOutOffspringDrafts={setOutOffspringDrafts}
      setOutOverrideInput={setOutOverrideInput}
      setOutShiftPostBirthTasks={setOutShiftPostBirthTasks}
      setOutStatus={setOutStatus}
      setOutStillborn={setOutStillborn}
      setOutUltrasoundDateIso={setOutUltrasoundDateIso}
      setOutUltrasoundFetalCount={setOutUltrasoundFetalCount}
      setOutUltrasoundProjectedDueIso={setOutUltrasoundProjectedDueIso}
      setOutUltrasoundResult={setOutUltrasoundResult}
      setOutWeaned={setOutWeaned}
      setOutWeanedDateIso={setOutWeanedDateIso}
      speciesProfile={speciesProfile}
      status="Born"
      submitOutcome={submitOutcome}
      syncOffspringDraftCount={vi.fn()}
      weightInputMeta={weightInputMeta}
    />
  );
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
});

describe('LitterOutcomeModal paths', () => {
  it('adds, edits, converts and removes custom litter milestones', () => {
    setSandboxModuleOverride('growth', 'active');
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Custom' }));
    const age = screen.getByLabelText('Milestone 1 age in days');
    fireEvent.focus(age);
    fireEvent.change(age, { target: { value: '35' } });
    fireEvent.change(screen.getByLabelText('Milestone 1 label'), {
      target: { value: 'Five-week check' },
    });
    fireEvent.change(screen.getByLabelText('Milestone 1 live offspring weighed'), {
      target: { value: '4' },
    });
    fireEvent.change(screen.getByLabelText('Milestone 1 weight in g'), {
      target: { value: '1000' },
    });
    fireEvent.change(screen.getByLabelText('Weight unit'), { target: { value: 'kg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Input: Total Litter' }));

    expect(screen.queryByRole('button', { name: 'Custom' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove milestone 1' }));
    expect(screen.queryByLabelText('Milestone 1 age in days')).toBeNull();
    expect(screen.getByText(/Track litter totals/)).toBeTruthy();
  });

  it('fills the birth date from status, saves weaning date and toggles ultrasound', () => {
    render(<Harness />);

    const status = screen.getByLabelText('Status');
    fireEvent.change(status, { target: { value: 'Weaned' } });
    expect((screen.getByLabelText('Kindling date') as HTMLInputElement).value).toBe(
      editingRecord.actualBirthDateIso || ''
    );

    fireEvent.change(screen.getByLabelText('Weaning Date'), {
      target: { value: '2026-05-01' },
    });
    expect((screen.getByLabelText('Weaning Date') as HTMLInputElement).value).toBe('2026-05-01');

    const toggle = screen.getByRole('button', { name: /Pregnancy scan confirmed/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('edits offspring drafts and toggles adding kits to the herd', () => {
    const draft: LitterOffspringDraft = {
      index: 0,
      name: 'Draft kit',
      tattoo: 'K1',
      sex: 'Female',
    };
    render(<Harness initialDrafts={[draft]} />);

    fireEvent.change(screen.getByLabelText(`${speciesProfile.offspringLabel} #1 name`), {
      target: { value: 'Willow' },
    });
    expect(
      (screen.getByLabelText(`${speciesProfile.offspringLabel} #1 name`) as HTMLTextAreaElement)
        .value
    ).toBe('Willow');

    fireEvent.change(
      screen.getByLabelText(`${speciesProfile.offspringLabel} #1 ${idLabels.shortLabel}`),
      { target: { value: 'K2' } }
    );
    fireEvent.change(screen.getByLabelText(`${speciesProfile.offspringLabel} #1 sex`), {
      target: { value: 'Male' },
    });
    expect(
      (screen.getByLabelText(`${speciesProfile.offspringLabel} #1 sex`) as HTMLSelectElement).value
    ).toBe('Male');

    const checkbox = screen.getByLabelText(/Add these kits to the herd/);
    expect((checkbox as HTMLInputElement).checked).toBe(true);
    fireEvent.click(checkbox);
    expect((checkbox as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText(/No animal records will be added/)).toBeTruthy();
  });

  it('lists both existing matches and peer rows for a duplicate litter ID', () => {
    const draft: LitterOffspringDraft = {
      index: 0,
      name: 'Draft kit',
      tattoo: 'K1',
      sex: 'Female',
    };
    render(
      <Harness
        initialDrafts={[draft]}
        hasLitterTattooConflict
        litterTattooConflicts={[
          {
            rowIndex: 0,
            tattoo: 'K1',
            sex: 'Female',
            existingMatches: [snapshot.animals[0]],
            batchPeerIndices: [1],
          },
        ]}
      />
    );
    expect(screen.getByText(/matches existing/)).toBeTruthy();
    expect(screen.getByText(/duplicates litter row #2/)).toBeTruthy();
  });

  it('asks about zero kits and returns to the counts without saving', () => {
    const submitOutcome = vi.fn(async () => undefined);
    render(<Harness submitOutcome={submitOutcome} />);

    fireEvent.click(screen.getByRole('button', { name: /Save .* outcome/i }));
    expect(screen.getByRole('alertdialog', { name: 'No kits at all?' })).toBeTruthy();
    expect(submitOutcome).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Go back and fix the counts' }));
    expect(screen.queryByRole('alertdialog', { name: 'No kits at all?' })).toBeNull();
  });

  it('reveals the optional foster pair picker only when a foster count is typed', async () => {
    const nurseCandidate = snapshot.animals.find((a) => a.sex === 'Female') ?? snapshot.animals[0];
    render(<Harness fosterCandidates={[nurseCandidate]} />);

    expect(screen.queryByLabelText('Foster Pair (optional)')).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Fostered /), { target: { value: '2' } });

    const select = (await screen.findByLabelText('Foster Pair (optional)')) as HTMLSelectElement;
    expect(Array.from(select.options).map((opt) => opt.value)).toEqual(['', nurseCandidate.id]);
    expect(screen.getByText(/Genetic parents stay unchanged on pedigrees/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^Fostered /), { target: { value: '0' } });
    expect(screen.queryByLabelText('Foster Pair (optional)')).toBeNull();
  });

  it('passes the record and notes to the breeding certificate preview', () => {
    const setBreedingCertPreview = vi.fn();
    render(<Harness setBreedingCertPreview={setBreedingCertPreview} />);

    fireEvent.change(screen.getByLabelText('Litter outcome notes'), {
      target: { value: 'Healthy litter' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Breeding Certificate' }));
    expect(setBreedingCertPreview).toHaveBeenCalledWith({
      breeding: editingRecord,
      customNotes: 'Healthy litter',
    });
  });
});
