// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the breeding screen's COI and Punnett panel: the empty
 * parent hints, incomplete/cyclic COI states, carrier risk severities, custom
 * species fallback, and the full locus/phenotype breakdown.
 */

import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GeneticsBreakdownSection, type GeneticsBreakdownSectionProps } from '../GeneticsBreakdownSection';
import { makeAnimal, makeSpeciesProfile } from '../../../domain/__tests__/testFixtures';
import type { CoiAnalysis } from '../../../domain/pedigreeCalculator';
import type { PunnettSimulationSummary } from '../../../domain/genetics/pairingSimulation';
import type { AnimalAlleleProvenanceResult } from '../../../domain/genetics/alleleInference';

const profile = makeSpeciesProfile('Rabbit');
const sire = makeAnimal('sire', { name: 'Baron', sex: 'Male' });
const dam = makeAnimal('dam', { name: 'Clover', sex: 'Female' });

const baseProps: GeneticsBreakdownSectionProps = {
  coiAnalysis: null,
  damProvenance: null,
  geneticsPreview: null,
  pairingCarrierRisks: [],
  selectedDam: undefined,
  selectedSire: undefined,
  sireProvenance: null,
  speciesProfile: profile,
  usingQuickDam: false,
  usingQuickSire: false,
};

function coi(overrides: Partial<CoiAnalysis> = {}): CoiAnalysis {
  return {
    coiFraction: 0,
    coiPercent: 0,
    risk: { code: 'OUTCROSS', label: 'Outcross', guidance: 'Zero shared ancestry.' },
    sharedAncestors: [],
    knownAncestorsIn3Gen: 8,
    knownAncestorsIn4Gen: 16,
    ...overrides,
  };
}

function provenance(allele: string, side: 'sire' | 'dam'): AnimalAlleleProvenanceResult {
  return {
    speciesName: 'Rabbit',
    isCustomSpeciesFallback: false,
    rawFallback: '',
    loci: [
      {
        locus: 'A',
        locusName: 'Agouti',
        allele1: { allele, source: side, detail: `from ${side}` },
        allele2: { allele: '_', source: 'unknown', detail: 'Unverified allele slot (_)' },
      },
    ],
    counts: { sire: 0, dam: 0, offspring: 0, manual: 0, unknown: 1 },
    hasAnyProvenance: true,
  };
}

function punnett(overrides: Partial<PunnettSimulationSummary> = {}): PunnettSimulationSummary {
  return {
    speciesName: 'Rabbit',
    isCustomSpeciesFallback: false,
    locusBreakdowns: [],
    predictedPhenotypes: [],
    hasUnknownAlleles: false,
    uncertainLociNotes: [],
    lethalOrHealthAlerts: [],
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe('GeneticsBreakdownSection', () => {
  it('asks for both parents, and explains that quick-added parents have no lineage yet', () => {
    const { rerender } = render(<GeneticsBreakdownSection {...baseProps} />);
    expect(
      screen.getByText('Pick a Buck and Doe on the left to view genetic projections.')
    ).toBeTruthy();

    rerender(<GeneticsBreakdownSection {...baseProps} usingQuickDam />);
    expect(screen.getByText(/Quick-added parent records start with unknown lineage/)).toBeTruthy();
  });

  it('shows an incomplete pedigree warning and a cycle alert for a blocked COI', () => {
    render(
      <GeneticsBreakdownSection
        {...baseProps}
        coiAnalysis={coi({
          coiPercent: 0,
          knownAncestorsIn3Gen: 2,
          knownAncestorsIn4Gen: 4,
        })}
      />
    );
    expect(screen.getByText(/Incomplete pedigree \(2\/14 3-gen ancestors recorded\)/)).toBeTruthy();

    cleanup();
    render(
      <GeneticsBreakdownSection
        {...baseProps}
        coiAnalysis={coi({
          coiPercent: 0,
          hasPedigreeCycle: true,
          risk: { code: 'UNKNOWN', label: 'Unknown', guidance: 'Cycle detected.' },
        })}
      />
    );
    expect(screen.getByRole('alert').textContent).toContain('Cycle detected.');
    expect(screen.queryByText('Incomplete pedigree')).toBeNull();
  });

  it('lists shared ancestors with truncation, and each carrier risk severity', () => {
    render(
      <GeneticsBreakdownSection
        {...baseProps}
        coiAnalysis={coi({
          coiPercent: 12.5,
          breakdownTruncated: true,
          sharedAncestors: [
            {
              ancestor: makeAnimal('anc', { name: 'Old Oak', tattoo: 'OO1' }),
              coiContributionPercent: 6.25,
              sireAppearances: 2,
              damAppearances: 1,
            },
          ],
        })}
        pairingCarrierRisks={[
          { trait: 'Albino', severity: 'danger', sireStatus: 'Confirmed', damStatus: 'Confirmed', summary: 'Risk one.' },
          { trait: 'Dilute', severity: 'warning', sireStatus: 'Suspected', damStatus: 'None', summary: 'Risk two.' },
          { trait: 'Wool', severity: 'info', sireStatus: 'Cleared', damStatus: 'Cleared', summary: 'Risk three.' },
        ]}
      />
    );

    expect(screen.getByText('Old Oak')).toBeTruthy();
    expect(screen.getByText('+6.25%')).toBeTruthy();
    expect(
      screen.getByText(/deeper shared ancestors may be missing from this breakdown/)
    ).toBeTruthy();
    expect(screen.getByText('Shared Carrier & Lineage Risk Check (3)')).toBeTruthy();
    expect(screen.getByText('Risk one.')).toBeTruthy();
    expect(screen.getByText('Risk two.')).toBeTruthy();
    expect(screen.getByText('Risk three.')).toBeTruthy();
  });

  it('uses provenance colors and the full breakdown for both parents', () => {
    const preview = punnett({
      hasUnknownAlleles: true,
      predictedPhenotypes: [
        { label: 'Chestnut', genotypeSummary: 'A_ B_', probabilityPercent: 75, sexGroup: 'Male', hasUnknownCarrier: true },
        { label: 'Self', genotypeSummary: 'aa B_', probabilityPercent: 25 },
      ],
      lethalOrHealthAlerts: [
        { severity: 'danger', title: 'Lethal combo', detail: 'Danger detail.' },
        { severity: 'warning', title: 'Watch combo', detail: 'Warning detail.' },
        { severity: 'info', title: 'Note combo', detail: 'Info detail.' },
      ],
      uncertainLociNotes: ['Agouti (A): one slot unverified.'],
      locusBreakdowns: [
        {
          locus: 'A',
          locusName: 'Agouti',
          sirePair: 'Aa',
          damPair: 'Aa',
          outcomes: [
            { genotype: 'AA', probabilityPercent: 25, hasUnknownCarrier: false },
            { genotype: 'Aa', probabilityPercent: 50, hasUnknownCarrier: false, displayLabel: 'Agouti (Aa)' },
          ],
          uncertaintyNote: 'One unverified slot.',
        },
        {
          locus: 'O',
          locusName: 'Orange',
          inheritanceMode: 'x_linked',
          sirePair: 'OY',
          damPair: 'oo',
          outcomes: [{ genotype: 'oY', probabilityPercent: 100, hasUnknownCarrier: false }],
          sexSplitOutcomes: {
            male: [{ genotype: 'oY', probabilityPercent: 100, hasUnknownCarrier: false }],
            female: [
              { genotype: 'Oo', probabilityPercent: 50, hasUnknownCarrier: false, displayLabel: 'Tort (Oo)' },
              { genotype: 'oo', probabilityPercent: 50, hasUnknownCarrier: false },
            ],
          },
        },
      ],
    });

    render(
      <GeneticsBreakdownSection
        {...baseProps}
        selectedSire={sire}
        selectedDam={dam}
        coiAnalysis={coi()}
        sireProvenance={provenance('A', 'sire')}
        damProvenance={provenance('a', 'dam')}
        geneticsPreview={preview}
      />
    );

    expect(screen.getByText('Contains unverified ‘_’ allele slots')).toBeTruthy();
    expect(screen.getByText('Sire: Baron')).toBeTruthy();
    expect(screen.getByText('Dam: Clover')).toBeTruthy();
    expect(screen.getByLabelText('Allele provenance color key')).toBeTruthy();
    expect(screen.getByText('Lethal combo')).toBeTruthy();
    expect(screen.getByText('Watch combo')).toBeTruthy();
    expect(screen.getByText('Note combo')).toBeTruthy();
    expect(screen.getByText(/Provisional ‘_’ Loci Uncertainty \(1\)/)).toBeTruthy();
    expect(screen.getByText('[Male]')).toBeTruthy();
    expect(screen.getByText('(provisional ‘_’)')).toBeTruthy();
    expect(screen.getByText('Male (XY):')).toBeTruthy();
    expect(screen.getByText('Female (XX):')).toBeTruthy();
    expect(screen.getByText('Tort (Oo)')).toBeTruthy();
    expect(screen.getByText('One unverified slot.')).toBeTruthy();
    expect(screen.getByText('Agouti (Aa)')).toBeTruthy();
  });

  it('renders the empty-loci prompt and the custom-species raw raw fallback block', () => {
    const { rerender } = render(
      <GeneticsBreakdownSection
        {...baseProps}
        coiAnalysis={coi()}
        geneticsPreview={punnett()}
      />
    );
    expect(screen.getByText(/Record coat color genotype loci on both parents/)).toBeTruthy();

    rerender(
      <GeneticsBreakdownSection
        {...baseProps}
        speciesProfile={makeSpeciesProfile('Custom Critter')}
        coiAnalysis={coi()}
        geneticsPreview={punnett({
          speciesName: 'Custom Critter',
          isCustomSpeciesFallback: true,
          sireRaw: '',
          damRaw: 'bb',
        })}
      />
    );
    const section = screen.getByRole('heading', { name: 'Projected Kinship (Wright COI) & Punnett Analysis' }).closest('section');
    if (!section) throw new Error('Genetics section missing');
    expect(within(section).getByText(/Custom Critter uses custom species rules/)).toBeTruthy();
    expect(screen.getByText('Not recorded')).toBeTruthy();
    expect(screen.getAllByText('bb').length).toBeGreaterThan(0);
  });
});
