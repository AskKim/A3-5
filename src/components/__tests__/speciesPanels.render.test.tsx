// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Mount coverage for four species workspaces that carried zero executable statements: the memo pad,
 * the wool harvest panel, the mileage/tax panel and the founder & heritability panel. Each mount
 * renders the real component against the predefined sample workspace, so the summary maths, empty-state
 * branches and form-open transitions run instead of being skipped as unimported modules.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesMemoScreen } from '../SpeciesMemoScreen';
import { WoolHarvestPanel } from '../WoolHarvestPanel';
import { MileageTaxPanel } from '../MileageTaxPanel';
import { FounderAndHeritabilityPanel } from '../FounderAndHeritabilityPanel';

import { activeDataFrom } from './activeSpeciesDataFixture';
import type { WoolHarvest } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;
const activeData = activeDataFrom(snapshot, speciesName);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeciesMemoScreen', () => {
  it('saves edited notes on blur and clears them through the confirmation gate', () => {
    const onSaveMemo = vi.fn();
    render(
      <SpeciesMemoScreen
        speciesProfile={activeData.speciesProfile}
        onSaveMemo={onSaveMemo}
        onBackToHub={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: `${speciesName} Memo Pad` })).toBeTruthy();
    const notes = screen.getByLabelText(`${speciesName} Memo Pad`);
    fireEvent.change(notes, { target: { value: '## Feed plan\n- pellets at dusk' } });
    fireEvent.blur(notes);
    expect(onSaveMemo).toHaveBeenCalledWith(
      activeData.speciesProfile.id,
      expect.stringContaining('Feed plan'),
      { silent: true }
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear Pad' }));
    expect(screen.getByText(new RegExp(`Clear all entries in the ${speciesName} Memo Pad`))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Clear' }));
    expect(onSaveMemo).toHaveBeenCalledWith(activeData.speciesProfile.id, '', { silent: false });
  });

  it('switches a readable note into the formatted preview', () => {
    render(
      <SpeciesMemoScreen
        speciesProfile={{ ...activeData.speciesProfile, memoText: '## Kindling prep\n**Breeder:** Kim' }}
        onSaveMemo={vi.fn()}
        onBackToHub={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Formatted View' }));
    expect(screen.queryByLabelText(`${speciesName} Memo Pad`)).toBeNull();
    expect(screen.getByText('Kindling prep')).toBeTruthy();
    expect(screen.getByText('Breeder:')).toBeTruthy();
  });
});

describe('WoolHarvestPanel', () => {
  it('summarises the fibre record and opens the harvest form', () => {
    const animal = activeData.animals[0];
    const harvest: WoolHarvest = {
      id: 'wool-test-1',
      species: activeData.speciesProfile.name,
      animalId: animal.id,
      harvestDateIso: '2026-04-02',
      shearingIntervalDays: 90,
      primeWeightGrams: 410,
      gradeWeightGrams: 180,
      harvestMethod: 'Shear',
      stapleLengthMm: 92,
      notes: 'Spring clip',
      createdAt: '2026-04-02T09:00:00.000Z',
      updatedAt: '2026-04-02T09:00:00.000Z',
    };
    render(
      <WoolHarvestPanel
        speciesProfile={activeData.speciesProfile}
        animalId={animal.id}
        animalWoolHarvests={[harvest]}
        onSaveWoolHarvest={vi.fn()}
        onDeleteWoolHarvest={vi.fn()}
      />
    );

    expect(screen.getByText('Lifetime Total')).toBeTruthy();
    expect(screen.getByText(/590 g \(1 clip\)/)).toBeTruthy();
    expect(screen.getByText(/≥325g Pass/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Log Wool Harvest/ }));
    expect(screen.getByRole('button', { name: 'Save Harvest' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Save Harvest' })).toBeNull();
  });
});

describe('MileageTaxPanel', () => {
  it('renders the deduction summary and opens then closes the trip modal', () => {
    render(
      <MileageTaxPanel
        activeData={activeData}
        settings={snapshot.settings}
        onSaveMileageLog={vi.fn()}
        onDeleteMileageLog={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Log Business Trip/ }));
    const close = screen.getByRole('button', { name: 'Close mileage modal' });
    expect(close).toBeTruthy();
    fireEvent.click(close);
    expect(screen.queryByRole('button', { name: 'Close mileage modal' })).toBeNull();
  });
});

describe('FounderAndHeritabilityPanel', () => {
  it('renders the heritability trends and switches to the founder-loss ledger', () => {
    render(
      <FounderAndHeritabilityPanel
        mode="pedigree"
        speciesProfile={activeData.speciesProfile}
        animals={activeData.animals}
        herdById={activeData.herdById}
        breedings={activeData.breedings}
        careLogs={activeData.careLogs}
      />
    );

    expect(screen.getAllByText(/Heritability \(h²\) Trends/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Adult \/ Recorded Weight/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Founder-Loss Ledger/ }));
    expect(screen.getByRole('columnheader', { name: 'Pool Status' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Active Desc.' })).toBeTruthy();
  });

  it('renders the breeding view with a selected subject', () => {
    render(
      <FounderAndHeritabilityPanel
        mode="breeding"
        speciesProfile={activeData.speciesProfile}
        animals={activeData.animals}
        herdById={activeData.herdById}
        breedings={activeData.breedings}
        careLogs={activeData.careLogs}
        subject={activeData.animals[0]}
        selectedSire={activeData.animals[1] ?? null}
        selectedDam={activeData.animals[2] ?? null}
      />
    );

    expect(screen.getAllByRole('button', { pressed: true }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Founder-Loss Ledger/).length).toBeGreaterThan(0);
  });

  it('says how to add a founder when there are no active founder lines', () => {
    render(
      <FounderAndHeritabilityPanel
        mode="pedigree"
        speciesProfile={activeData.speciesProfile}
        animals={[]}
        herdById={new Map()}
        breedings={[]}
        careLogs={[]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Founder-Loss Ledger/ }));
    expect(
      screen.getByText('No active founder lines yet. Add an animal in Herd to add a founder.')
    ).toBeTruthy();
  });

  it('says how to record parent-offspring trait pairs when none exist', () => {
    render(
      <FounderAndHeritabilityPanel
        mode="pedigree"
        speciesProfile={activeData.speciesProfile}
        animals={[]}
        herdById={new Map()}
        breedings={[]}
        careLogs={[]}
      />
    );

    expect(
      screen.getAllByText(
        'No parent-offspring trait pairs recorded yet. Log weights or litter outcomes for parents and offspring in Herd and Breeding Record to see heritability.'
      ).length
    ).toBeGreaterThan(0);
  });
});
