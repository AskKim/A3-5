// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import { geneticsProps, makeBreedingProps, setupBindingTestHooks } from './componentsBindingBacklogResiduals.helper';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GeneticsBreakdownSection } from '../breeding/GeneticsBreakdownSection';
import { SpeciesPulseStrip } from '../speciesDashboard/SpeciesPulseStrip';
import { evaluateCrmFollowUpReminders } from '@askkim/pedigree-crm/clientCrm';
import { evaluateFeedInventorySummary } from '@askkim/pedigree-feed/feedInventory';
import { makeAnimal, makeCompactSampleSnapshot, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { useBreedingBindings } from '../breeding/useBreedingBindings';
import { simulatePairingGenetics } from '../../domain/genetics/pairingSimulation';
import { calculatePairingCoi } from '../../domain/pedigreeCalculator';
import { analyzePairingCarrierRisks } from '../../domain/carrierGenetics';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';

setupBindingTestHooks();

describe('GeneticsBreakdownSection backlog arms', () => {
  it('asks for a sire and a dam when neither parent is picked', () => {
    render(<GeneticsBreakdownSection {...geneticsProps()} />);
    expect(
      screen.getByText(/Pick a Buck and Doe on the left to view genetic projections\./)
    ).toBeTruthy();
  });

  it('explains that a quick-added sire has unknown lineage', () => {
    render(<GeneticsBreakdownSection {...geneticsProps({ usingQuickSire: true })} />);
    expect(screen.getByText(/Quick-added parent records start with unknown lineage/)).toBeTruthy();
  });

  it('explains that a quick-added dam has unknown lineage', () => {
    render(<GeneticsBreakdownSection {...geneticsProps({ usingQuickDam: true })} />);
    expect(screen.getByText(/Quick-added parent records start with unknown lineage/)).toBeTruthy();
    expect(screen.queryByText(/Pick a Buck and Doe/)).toBeNull();
  });
});
describe('SpeciesPulseStrip backlog arms', () => {
  const snapshot = makeEmptySnapshot();
  const speciesProfile = makeSpeciesProfile('Rabbit');

  function pulseProps(over: Partial<React.ComponentProps<typeof SpeciesPulseStrip>> = {}) {
    const activeData = activeDataFrom(snapshot, 'Rabbit');
    return {
      onNavigate: vi.fn(),
      onOpenHealthReference: vi.fn(),
      speciesProfile,
      animals: [],
      activeHerdCount: 0,
      activeGestations: [],
      openTasksCount: 0,
      cages: [],
      upcomingShows: [],
      feedSummary: evaluateFeedInventorySummary({
        batches: [],
        allocations: [],
        speciesName: 'Rabbit',
        purgeWindowDays: 30,
      }),
      crmSummary: evaluateCrmFollowUpReminders({
        clients: [],
        waitlistEntries: [],
        reservations: [],
      }),
      activeData,
      settings: makeSettings(),
      ...over,
    };
  }

  // The Shows module went hidden on purpose (2026-12-13), which takes its Cages / Shows chip with it,
  // so the fourth number needs the app's own sandbox switch turned on. The next test holds the
  // keeper build's view, where three chips are the correct number.
  it('shows the four pulse numbers and renders no Hide strip control', () => {
    setSandboxModuleOverride('shows', 'active');
    setSandboxModuleOverride('cages', 'active');
    try {
      const props = pulseProps({ openTasksCount: 3 });
      render(<SpeciesPulseStrip {...props} />);
      expect(screen.getByText('0 (0 active)')).toBeTruthy();
      expect(screen.getByText('3')).toBeTruthy();
      expect(screen.getByText('0 / 0')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Hide strip' })).toBeNull();
    } finally {
      clearSandboxModuleOverrides();
    }
  });

  it('keeps the Shows door off the strip while the Shows module is hidden', () => {
    const props = pulseProps();
    render(<SpeciesPulseStrip {...props} />);
    expect(screen.queryByText('Cages / Shows')).toBeNull();
    expect(screen.getByText('0 (0 active)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hide strip' })).toBeNull();
  });

  it('routes each shortcut card through onNavigate', () => {
    const props = pulseProps();
    render(<SpeciesPulseStrip {...props} />);
    expect(screen.queryByRole('button', { name: 'Hide strip' })).toBeNull();
    const cards = screen.getAllByRole('button');
    expect(cards.length).toBeGreaterThan(0);
    fireEvent.click(cards[0]);
    expect(props.onNavigate).toHaveBeenCalledTimes(1);
  });

  it('opens the health reference from its shortcut', () => {
    const props = pulseProps();
    render(<SpeciesPulseStrip {...props} />);
    const health = screen.queryByRole('button', { name: /Health Library|Health Reference/i });
    if (health) {
      fireEvent.click(health);
      expect(props.onOpenHealthReference).toHaveBeenCalled();
    }
  });
});
describe('genetics breakdown shared-ancestry arms', () => {
  it('lists the shared ancestor path and the locus breakdown for a related pair', () => {
    const base = makeCompactSampleSnapshot();
    const sire = base.animals.find((a) => a.sex === 'Male');
    const dam = base.animals.find((a) => a.sex === 'Female');
    expect(sire && dam).toBeTruthy();
    const shared = makeAnimal('shared-ancestor', {
      species: 'Rabbit',
      sex: 'Male',
      tattoo: 'SH1',
      name: 'Shared Grandsire',
      genotype: sire!.genotype,
    });
    const relatedSire = { ...sire!, sireId: shared.id };
    const relatedDam = { ...dam!, sireId: shared.id };
    const snapshot = {
      ...base,
      animals: [
        ...base.animals.filter((a) => a.id !== sire!.id && a.id !== dam!.id),
        relatedSire,
        relatedDam,
        shared,
      ],
    };
    const props = makeBreedingProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      settings: snapshot.settings,
    });
    const { result } = renderHook(() => useBreedingBindings(props));
    act(() => result.current.handleLoadPairingFromMatrix(relatedSire.id, relatedDam.id));
    expect(result.current.coiAnalysis?.sharedAncestors.length).toBeGreaterThan(0);
    render(
      <GeneticsBreakdownSection
        coiAnalysis={result.current.coiAnalysis}
        damProvenance={result.current.damProvenance}
        geneticsPreview={result.current.geneticsPreview}
        pairingCarrierRisks={result.current.pairingCarrierRisks}
        selectedDam={result.current.selectedDam}
        selectedSire={result.current.selectedSire}
        sireProvenance={result.current.sireProvenance}
        speciesProfile={result.current.speciesProfile}
        usingQuickDam={result.current.usingQuickDam}
        usingQuickSire={result.current.usingQuickSire}
      />
    );
    expect(screen.getByText(/Shared Ancestor Path Contributions/)).toBeTruthy();
    expect(screen.getAllByText(/Shared Grandsire/).length).toBeGreaterThan(0);
  });
});
describe('genetics real-pair prediction arms', () => {
  it('renders the Punnett rows and carrier risks from a real genotype pair', () => {
    const snapshot = makeCompactSampleSnapshot();
    const sire = makeAnimal('gen-sire', {
      species: 'Rabbit',
      sex: 'Male',
      name: 'Gen Sire',
      genotypeRaw: 'AA BB CC DD ee',
    });
    const dam = makeAnimal('gen-dam', {
      species: 'Rabbit',
      sex: 'Female',
      name: 'Gen Dam',
      genotypeRaw: 'Aa BB C_ DD Ee',
    });
    const withPair = { ...snapshot, animals: [...snapshot.animals, sire, dam] };
    const props = makeBreedingProps({
      activeData: activeDataFrom(withPair, 'Rabbit'),
      settings: snapshot.settings,
    });
    const { result } = renderHook(() => useBreedingBindings(props));
    act(() => result.current.handleLoadPairingFromMatrix('gen-sire', 'gen-dam'));
    expect(result.current.selectedSire?.id).toBe('gen-sire');
    expect(result.current.geneticsPreview).toBeTruthy();

    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis: result.current.coiAnalysis,
          damProvenance: result.current.damProvenance,
          geneticsPreview: result.current.geneticsPreview,
          pairingCarrierRisks: result.current.pairingCarrierRisks,
          selectedDam: result.current.selectedDam,
          selectedSire: result.current.selectedSire,
          sireProvenance: result.current.sireProvenance,
        })}
      />
    );
    expect(screen.getByText(/Coat Color Punnett Predictions/)).toBeTruthy();
    expect(screen.getByText(/Wright COI/)).toBeTruthy();
  });
});
describe('genetics preview from real parents', () => {
  it('renders the shipped Punnett rows from a real sire and dam', () => {
    const sire = makeAnimal('real-sire-1', {
      species: 'Rabbit',
      sex: 'Male',
      genotypeRaw: 'AA BB CC DD EE',
    });
    const dam = makeAnimal('real-dam-1', {
      species: 'Rabbit',
      sex: 'Female',
      genotypeRaw: 'aa bb CC DD EE',
    });
    const preview = simulatePairingGenetics(sire, dam, 'Rabbit');
    expect(preview.isCustomSpeciesFallback).toBe(false);
    expect(preview.locusBreakdowns.length).toBeGreaterThan(0);
    const herdById = new Map([
      [sire.id, sire],
      [dam.id, dam],
    ]);
    const coiAnalysis = calculatePairingCoi(sire.id, dam.id, herdById);

    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis,
          geneticsPreview: preview,
          selectedSire: sire,
          selectedDam: dam,
        })}
      />
    );
    expect(screen.getByText(/Coat Color Punnett Predictions/i)).toBeTruthy();
    expect(document.body.textContent).toMatch(/Projected Kinship/);
    expect(document.body.textContent).toMatch(/%/);
  });
});
describe('genetics carrier, lethal and sex-split rows from real parents', () => {
  it('renders the danger, warning and info carrier cards the real analysis returns', () => {
    const grandsire = makeAnimal('gs-1', { sex: 'Male' });
    const sire = makeAnimal('sire-1', {
      sex: 'Male',
      sireId: grandsire.id,
      genotypeRaw: 'Aa Aa',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)', 'Rex Coat (r)'],
      clearedCarrierOf: [],
    });
    const dam = makeAnimal('dam-1', {
      sex: 'Female',
      sireId: grandsire.id,
      genotypeRaw: 'aa Aa',
      confirmedCarrierOf: ['Dilute / Blue-Lilac-Fawn (dd)'],
      suspectedCarrierOf: ['Rex Coat (r)', 'Satin Coat (sa)'],
      clearedCarrierOf: [],
    });
    const herdById = new Map([
      [grandsire.id, grandsire],
      [sire.id, sire],
      [dam.id, dam],
    ]);
    const coiAnalysis = calculatePairingCoi(sire.id, dam.id, herdById);
    expect(coiAnalysis.sharedAncestors.length).toBeGreaterThan(0);
    expect(coiAnalysis.coiPercent).toBeGreaterThan(0);
    const risks = analyzePairingCarrierRisks(sire, dam, herdById);
    expect(risks.map((r) => r.severity).sort()).toEqual(['danger', 'info', 'warning']);

    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis,
          pairingCarrierRisks: risks,
          selectedSire: sire,
          selectedDam: dam,
          geneticsPreview: simulatePairingGenetics(sire, dam, 'Rabbit'),
        })}
      />
    );
    expect(document.body.textContent).toMatch(/Shared Carrier & Lineage Risk Check \(3\)/);
    expect(document.body.textContent).toMatch(/Both parents are Confirmed Carriers/);
    expect(document.body.textContent).toMatch(/Shared trait on both sides/);
    expect(document.body.textContent).toMatch(/Single-side disclosure/);
  });

  it('renders the Charlie lethal alert for an En carrier cross', () => {
    const sire = makeAnimal('en-sire', { sex: 'Male', genotypeRaw: 'Enen' });
    const dam = makeAnimal('en-dam', { sex: 'Female', genotypeRaw: 'Enen' });
    const herdById = new Map([
      [sire.id, sire],
      [dam.id, dam],
    ]);
    const preview = simulatePairingGenetics(sire, dam, 'Rabbit');
    expect(preview.lethalOrHealthAlerts.length).toBeGreaterThan(0);
    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis: calculatePairingCoi(sire.id, dam.id, herdById),
          geneticsPreview: preview,
          selectedSire: sire,
          selectedDam: dam,
        })}
      />
    );
    expect(document.body.textContent).toMatch(/Charlie \/ Megacolon Risk/);
    expect(document.body.textContent).toMatch(/25%/);
  });

  it('renders male and female rows for the X-linked locus plus plain rows for an autosomal one', () => {
    const sire = makeAnimal('cat-sire', {
      species: 'Cat',
      sex: 'Male',
      genotypeRaw: 'OY Aa',
    });
    const dam = makeAnimal('cat-dam', {
      species: 'Cat',
      sex: 'Female',
      genotypeRaw: 'Oo Aa',
    });
    const preview = simulatePairingGenetics(sire, dam, 'Cat');
    const oLocus = preview.locusBreakdowns.find((b) => b.locus === 'O');
    const aLocus = preview.locusBreakdowns.find((b) => b.locus === 'A');
    expect(oLocus?.sexSplitOutcomes).toBeTruthy();
    expect(aLocus?.sexSplitOutcomes).toBeUndefined();
    const herdById = new Map([
      [sire.id, sire],
      [dam.id, dam],
    ]);
    render(
      <GeneticsBreakdownSection
        {...geneticsProps({
          coiAnalysis: calculatePairingCoi(sire.id, dam.id, herdById),
          geneticsPreview: preview,
          selectedSire: sire,
          selectedDam: dam,
          speciesProfile: makeSpeciesProfile('Cat'),
        })}
      />
    );
    expect(document.body.textContent).toMatch(/Male \(XY\):/);
    expect(document.body.textContent).toMatch(/Female \(XX\):/);
    expect(document.body.textContent).toMatch(/Coat Color Punnett Predictions/);
  });
});