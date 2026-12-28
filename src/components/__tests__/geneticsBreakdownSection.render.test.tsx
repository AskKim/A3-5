// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The live Wright COI and coat-color Punnett breakdown: empty prompts, COI metrics with shared
 * ancestors and carrier risks, custom-species fallback, and genotype locus breakdowns.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GeneticsBreakdownSectionProps } from '../breeding/GeneticsBreakdownSection';

vi.mock('../ColorGeneticsNotice', () => ({
  ColorGeneticsNotice: () => <span data-testid="color-notice" />,
}));

import { GeneticsBreakdownSection } from '../breeding/GeneticsBreakdownSection';

const speciesProfile = { name: 'Rabbit', maleLabel: 'Buck', femaleLabel: 'Doe' };

function baseProps(overrides: Record<string, unknown> = {}): GeneticsBreakdownSectionProps {
  return {
    coiAnalysis: null,
    damProvenance: null,
    geneticsPreview: null,
    pairingCarrierRisks: [],
    selectedDam: null,
    selectedSire: null,
    sireProvenance: null,
    speciesProfile,
    usingQuickDam: false,
    usingQuickSire: false,
    ...overrides,
  } as unknown as GeneticsBreakdownSectionProps;
}

function coi(overrides: Record<string, unknown> = {}) {
  return {
    hasPedigreeCycle: false,
    coiPercent: 12.345,
    risk: { label: 'Moderate', guidance: 'Watch closely.' },
    knownAncestorsIn3Gen: 10,
    knownAncestorsIn4Gen: 20,
    sharedAncestors: [],
    breakdownTruncated: false,
    ...overrides,
  };
}

afterEach(() => cleanup());

describe('GeneticsBreakdownSection', () => {
  it('asks for a pair, or explains a quick-added parent, when there is no analysis', () => {
    const { rerender } = render(<GeneticsBreakdownSection {...baseProps()} />);
    expect(screen.getByText(/Pick a Buck and Doe on the left/)).toBeTruthy();

    rerender(<GeneticsBreakdownSection {...baseProps({ usingQuickSire: true })} />);
    expect(screen.getByText(/Quick-added parent records start with unknown lineage/)).toBeTruthy();
    expect(screen.getByTestId('color-notice')).toBeTruthy();
  });

  it('shows the COI percent, completeness, and the incomplete zero-outcross note', () => {
    const { rerender } = render(
      <GeneticsBreakdownSection {...baseProps({ coiAnalysis: coi() })} />
    );
    expect(screen.getByText('12.35%')).toBeTruthy();
    expect(screen.getByText('Moderate — Watch closely.')).toBeTruthy();
    expect(screen.getByText('3-Gen Known: 10 / 14 (71%)')).toBeTruthy();
    expect(screen.getByText('4-Gen Known: 20 / 30')).toBeTruthy();
    expect(screen.queryByText(/Incomplete pedigree/)).toBeNull();

    rerender(
      <GeneticsBreakdownSection
        {...baseProps({
          coiAnalysis: coi({ coiPercent: 0, knownAncestorsIn3Gen: 4 }),
        })}
      />
    );
    expect(screen.getByText(/Incomplete pedigree \(4\/14 3-gen ancestors recorded\)/)).toBeTruthy();

    cleanup();
    render(<GeneticsBreakdownSection {...baseProps({ coiAnalysis: coi({ hasPedigreeCycle: true }) })} />);
    expect(screen.getByText('—')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Moderate — Watch closely.');
  });

  it('lists shared ancestors and carrier risks with severity styling', () => {
    render(
      <GeneticsBreakdownSection
        {...baseProps({
          coiAnalysis: coi({
            breakdownTruncated: true,
            sharedAncestors: [
              {
                ancestor: { id: 'a1', name: 'Maple', tattoo: 'M1' },
                sireAppearances: 2,
                damAppearances: 1,
                coiContributionPercent: 6.25,
              },
            ],
          }),
          pairingCarrierRisks: [
            {
              trait: 'French Lop dwarf',
              severity: 'danger',
              sireStatus: 'Carrier',
              damStatus: 'Carrier',
              summary: '25% lethal risk.',
            },
            {
              trait: 'Blue dilution',
              severity: 'warning',
              sireStatus: 'Carrier',
              damStatus: 'Unknown',
              summary: 'Some risk.',
            },
            {
              trait: 'Harlequin',
              severity: 'info',
              sireStatus: 'Clear',
              damStatus: 'Clear',
              summary: 'No risk.',
            },
          ],
        })}
      />
    );
    expect(screen.getByText(/Evaluated to depth of 8 generations — deeper shared ancestors/)).toBeTruthy();
    expect(screen.getByText('Maple')).toBeTruthy();
    expect(screen.getByText('2× on Sire line · 1× on Dam line')).toBeTruthy();
    expect(screen.getByText('+6.25%')).toBeTruthy();
    expect(screen.getByText('Shared Carrier & Lineage Risk Check (3)')).toBeTruthy();
    expect(screen.getByText('French Lop dwarf')).toBeTruthy();
    expect(screen.getByText('Carrier × Carrier')).toBeTruthy();
    expect(screen.getByText('Harlequin')).toBeTruthy();
  });

  it('shows the custom-species fallback raw genotypes and the no-genotype prompt', () => {
    const { rerender } = render(
      <GeneticsBreakdownSection
        {...baseProps({
          coiAnalysis: coi(),
          geneticsPreview: {
            isCustomSpeciesFallback: true,
            speciesName: 'Rabbit',
            sireRaw: 'A_ B_',
            damRaw: '',
          },
        })}
      />
    );
    expect(screen.getByText(/uses custom species rules/)).toBeTruthy();
    expect(screen.getByText('A_ B_')).toBeTruthy();
    expect(screen.getByText('Not recorded')).toBeTruthy();

    rerender(
      <GeneticsBreakdownSection
        {...baseProps({
          coiAnalysis: coi(),
          geneticsPreview: {
            isCustomSpeciesFallback: false,
            speciesName: 'Rabbit',
            locusBreakdowns: [],
            lethalOrHealthAlerts: [],
            uncertainLociNotes: [],
            predictedPhenotypes: [],
            hasUnknownAlleles: false,
          },
        })}
      />
    );
    expect(screen.getByText(/Record coat color genotype loci on both parents/)).toBeTruthy();
  });

  it('renders Punnett locus outcomes, sex splits, alerts, uncertainty notes and predicted phenotypes', () => {
    render(
      <GeneticsBreakdownSection
        {...baseProps({
          coiAnalysis: coi(),
          selectedSire: { name: 'Sire A', genotypeRaw: 'BB' },
          selectedDam: { name: 'Dam B', genotypeRaw: 'bb' },
          geneticsPreview: {
            isCustomSpeciesFallback: false,
            speciesName: 'Rabbit',
            hasUnknownAlleles: true,
            lethalOrHealthAlerts: [
              { title: 'Danger alert', detail: 'Lethal combo', severity: 'danger' },
              { title: 'Warn alert', detail: 'Careful combo', severity: 'warning' },
              { title: 'Info alert', detail: 'Note', severity: 'info' },
            ],
            uncertainLociNotes: ['C locus is provisional'],
            predictedPhenotypes: [
              {
                sexGroup: 'Male',
                label: 'Black',
                genotypeSummary: 'B_',
                hasUnknownCarrier: true,
                probabilityPercent: 62.5,
              },
              {
                sexGroup: '',
                label: 'Blue',
                genotypeSummary: 'bb dd',
                hasUnknownCarrier: false,
                probabilityPercent: 37.5,
              },
            ],
            locusBreakdowns: [
              {
                locus: 'B',
                locusName: 'Black',
                sirePair: 'BB',
                damPair: 'bb',
                uncertaintyNote: 'Assumes B is dominant.',
                outcomes: [
                  { genotype: 'Bb', displayLabel: 'Black', probabilityPercent: 100 },
                  { genotype: 'bb', displayLabel: '', probabilityPercent: 0 },
                ],
              },
              {
                locus: 'D',
                locusName: 'Dilute',
                sirePair: 'Dd',
                damPair: 'Dd',
                sexSplitOutcomes: {
                  male: [{ genotype: 'D_', displayLabel: 'Dense male', probabilityPercent: 75 }],
                  female: [{ genotype: 'dd', displayLabel: '', probabilityPercent: 25 }],
                },
                outcomes: [],
              },
            ],
          },
          sireProvenance: normalProvenance('sire'),
          damProvenance: normalProvenance('dam'),
        })}
      />
    );
    expect(screen.getByText('Rabbit Coat Color Punnett Predictions')).toBeTruthy();
    expect(screen.getByText(/Contains unverified/)).toBeTruthy();
    expect(screen.getByText('Sire: Sire A')).toBeTruthy();
    expect(screen.getByText('Dam: Dam B')).toBeTruthy();
    expect(screen.getByText('Danger alert')).toBeTruthy();
    expect(screen.getByText('Lethal combo')).toBeTruthy();
    expect(screen.getByText('Warn alert')).toBeTruthy();
    expect(screen.getByText('Info alert')).toBeTruthy();
    expect(screen.getByText(/Provisional .* Loci Uncertainty \(1\)/)).toBeTruthy();
    expect(screen.getByText('C locus is provisional')).toBeTruthy();
    expect(screen.getByText('[Male]')).toBeTruthy();
    expect(screen.getAllByText('Black').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/provisional/i).length).toBeGreaterThan(0);
    expect(screen.getByText('62.5%')).toBeTruthy();
    expect(screen.getByText('Blue')).toBeTruthy();
    expect(screen.getByText('37.5%')).toBeTruthy();
    expect(screen.getByText('Assumes B is dominant.')).toBeTruthy();
    expect(screen.getByText('Male (XY):')).toBeTruthy();
    expect(screen.getByText('Female (XX):')).toBeTruthy();
    expect(screen.getByText('Dense male')).toBeTruthy();
    expect(screen.getByText('25%')).toBeTruthy();
  });
});

function normalProvenance(kind: 'sire' | 'dam') {
  const allele = (value: string) => ({
    allele: value,
    source: kind,
    detail: 'inherited',
    isInferredUncommitted: false,
  });
  return {
    isCustomSpeciesFallback: false,
    rawFallback: '',
    loci: [
      {
        locus: 'B',
        locusName: 'Black',
        allele1: allele('B'),
        allele2: allele('b'),
      },
      {
        locus: 'D',
        locusName: 'Dilute',
        allele1: allele('D'),
        allele2: allele('d'),
      },
    ],
  };
}
