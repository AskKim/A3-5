// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Focused coverage for the wool / fibre harvest panel's form and ledger: what a save sends to the
 * store, how a blank or malformed weight is handled, the summary a two-clip record shows, the empty
 * state, the IAGARB scorecard toggle and the delete button. The mount-level summary lives in
 * `speciesPanels.render.test.tsx`; this suite drives the panel's own form and list.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WoolHarvestPanel } from '../WoolHarvestPanel';
import type { IagarbScorecard, WoolHarvest } from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { activeDataFrom } from './activeSpeciesDataFixture';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;
const activeData = activeDataFrom(snapshot, speciesName);
const animal = activeData.animals[0];

function harvest(overrides: Partial<WoolHarvest> = {}): WoolHarvest {
  const base: WoolHarvest = {
    id: 'wool-test',
    species: speciesName,
    animalId: animal.id,
    harvestDateIso: '2026-04-02',
    shearingIntervalDays: 90,
    primeWeightGrams: 410,
    gradeWeightGrams: 180,
    harvestMethod: 'Shear',
    notes: '',
    createdAt: '2026-04-02T09:00:00.000Z',
    updatedAt: '2026-04-02T09:00:00.000Z',
  };
  const { notes, ...rest } = overrides;
  return { ...base, ...rest, notes: notes ?? base.notes };
}

function scorecard(overrides: Partial<IagarbScorecard>): IagarbScorecard {
  return {
    weightPts: 0,
    bodyTypePts: 0,
    densityLengthPts: 0,
    uniformityPts: 0,
    texturePts: 0,
    furnishingsPts: 0,
    conditionPts: 0,
    totalPts: 0,
    evaluatorName: '',
    evaluationDateIso: '',
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('WoolHarvestPanel form', () => {
  it('saves a harvest with its weight, grade and method', async () => {
    const onSave = vi.fn();
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[]}
        onSaveWoolHarvest={onSave}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Log Wool Harvest/ }));
    fireEvent.change(screen.getByLabelText('Prime Weight (g)'), { target: { value: '285' } });
    fireEvent.change(screen.getByLabelText('Grade / Seconds (g)'), {
      target: { value: '60' },
    });
    fireEvent.change(screen.getByLabelText('Method'), { target: { value: 'Brush / Comb' } });
    expect(screen.getByText(/Total Clip:/).textContent).toContain('345 g');

    fireEvent.click(screen.getByRole('button', { name: 'Save Harvest' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        species: speciesName,
        animalId: animal.id,
        harvestDateIso: todayDateIso(),
        shearingIntervalDays: 90,
        primeWeightGrams: 285,
        gradeWeightGrams: 60,
        harvestMethod: 'Brush / Comb',
        witnessedBy: '',
        notes: '',
      })
    );
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save Harvest' })).toBeNull());
  });

  it('keeps the saved grams when the shown wool weight unit changes', async () => {
    const onSave = vi.fn();
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[]}
        onSaveWoolHarvest={onSave}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Log Wool Harvest/ }));
    const prime = screen.getByLabelText('Prime Weight (g)') as HTMLInputElement;
    fireEvent.change(prime, { target: { value: '4500' } });
    const unitSelect = screen.getAllByLabelText('Weight unit')[0] as HTMLSelectElement;
    fireEvent.change(unitSelect, { target: { value: 'kg' } });

    expect(prime.value).toBe('4.50');
    expect(screen.getByText(/Total Clip:/).textContent).toContain('4500 g');
    fireEvent.click(screen.getByRole('button', { name: 'Save Harvest' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ primeWeightGrams: 4500, gradeWeightGrams: 0 })
    );
  });

  it('sends zero weights for a blank entry and shows the eligibility gap', async () => {
    const onSave = vi.fn();
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[]}
        onSaveWoolHarvest={onSave}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Log Wool Harvest/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Harvest' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ primeWeightGrams: 0, gradeWeightGrams: 0 })
    );
    // A blank entry is accepted as an empty clip, not as an error: the panel says what is missing.
    fireEvent.click(await screen.findByRole('button', { name: /Log Wool Harvest/ }));
    expect(await screen.findByText('Needs Evaluation (min 80 pts)')).toBeTruthy();
    expect(screen.getByText(/Total Clip:/).textContent).toContain('0 g');
  });

  it('caps an oversized weight at the panel maximum', async () => {
    const onSave = vi.fn();
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[]}
        onSaveWoolHarvest={onSave}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Log Wool Harvest/ }));
    fireEvent.change(screen.getByLabelText('Prime Weight (g)'), {
      target: { value: '200000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Harvest' }));

    // The input's own min/max guard a negative or a non-number, so only the upper bound can be
    // reached through the public form; the clamp still runs in the submit path.
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ primeWeightGrams: 100000 })
    );
  });

  it('adds an IAGARB scorecard total and its evaluator to the saved draft', async () => {
    const onSave = vi.fn();
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[]}
        onSaveWoolHarvest={onSave}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Log Wool Harvest/ }));
    fireEvent.click(
      screen.getByRole('button', { name: '+ Add IAGARB 7-Position Judging Scorecard (100-Pt Scale)' })
    );
    fireEvent.change(screen.getByLabelText('Weight (/20)'), { target: { value: '18' } });
    fireEvent.change(screen.getByLabelText('Condition (/5)'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Witnessed By / Judge'), {
      target: { value: 'Registrar Ada' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Harvest' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        iagarbScore: expect.objectContaining({
          weightPts: 18,
          conditionPts: 4,
          totalPts: 22,
          evaluatorName: 'Registrar Ada',
        }),
      })
    );
  });
});

describe('WoolHarvestPanel summary', () => {
  it('totals two clips and shows the latest yield and best score', () => {
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[
          harvest({
            id: 'wool-a',
            iagarbScore: scorecard({ weightPts: 18, bodyTypePts: 18, totalPts: 85 }),
          }),
          harvest({
            id: 'wool-b',
            harvestDateIso: '2026-07-01',
            shearingIntervalDays: 90,
            primeWeightGrams: 500,
            gradeWeightGrams: 0,
          }),
        ]}
        onDeleteWoolHarvest={vi.fn()}
      />
    );

    expect(screen.getByText(/1090 g \(2 clips\)/)).toBeTruthy();
    expect(screen.getByText('Prime vs Grade').parentElement?.textContent).toContain(
      '910g Prime / 180g Grade'
    );
    expect(screen.getAllByText(/500 g\/90d/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/85\/100/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Reg Eligible/)).toBeTruthy();
  });

  it('shows no summary and no delete control for an empty record', () => {
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[]}
        onSaveWoolHarvest={vi.fn()}
      />
    );

    expect(screen.queryByText('Lifetime Total')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete wool harvest' })).toBeNull();
    expect(screen.getByText('Wool / Fiber Harvests & IAGARB Scoring')).toBeTruthy();
  });

  it('deletes a recorded clip through its own control', () => {
    const onDelete = vi.fn();
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[harvest({ id: 'wool-delete' })]}
        onDeleteWoolHarvest={onDelete}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete wool harvest' }));
    expect(onDelete).toHaveBeenCalledWith('wool-delete');
  });
});
