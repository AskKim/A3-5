// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * TIER B RENDER COVERAGE — the animal editor's genetics block (`IMP-525`).
 * `AnimalEditorGeneticsSection` is presentational: every value, setter and handler is the
 * modal's own and arrives as a prop. This suite renders the exported component directly and
 * asserts what the breeder reads and what the modal's callbacks receive: the locus list, a
 * suspected carrier chip, an unmatched genotype token, one locus switch, a staged variety
 * preset with its optional modifier, the clearance proof details, and a custom species that
 * keeps plain-text notes instead of the Rabbit locus builder.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AnimalEditorGeneticsSection,
  type AnimalEditorGeneticsSectionProps,
} from '../animalEditor/AnimalEditorGeneticsSection';
import {
  getGeneticsSpecForSpecies,
  parseGenotypeString,
  setLocusInGenotypeString,
} from '../../domain/geneticsEngine';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { RufusLevel } from '../../domain/models';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rabbit = makeSpeciesProfile('Rabbit');
const rabbitSpec = getGeneticsSpecForSpecies('Rabbit');

function locusPairs(raw: string) {
  return new Map(
    parseGenotypeString(raw, 'Rabbit').map((pair) => [
      pair.locus,
      { allele1: pair.allele1, allele2: pair.allele2 },
    ])
  );
}

function baseProps(
  overrides: Partial<AnimalEditorGeneticsSectionProps> = {}
): AnimalEditorGeneticsSectionProps {
  const genotypeRaw = overrides.genotypeRaw ?? 'Aa';
  return {
    speciesProfile: rabbit,
    baseId: 'editor',
    sex: 'Female',
    speciesGeneticsSpec: rabbitSpec,
    speciesVarietyPresets: [],
    parsedLocusPairsByCode: locusPairs(genotypeRaw),
    genotypeRaw,
    setGenotypeRaw: vi.fn(),
    showLocusBuilder: false,
    setShowLocusBuilder: vi.fn(),
    rufusLevel: '' as RufusLevel,
    setRufusLevel: vi.fn(),
    stagedPreset: null,
    setStagedPreset: vi.fn(),
    stagedPresetChecks: {},
    setStagedPresetChecks: vi.fn(),
    handleSelectVarietyPreset: vi.fn(),
    handleApplyStagedPreset: vi.fn(),
    carrierTraitSuggestions: ['CVM', 'ELB', 'FGF5'],
    suspectedCarrierOf: [],
    setSuspectedCarrierOf: vi.fn(),
    confirmedCarrierOf: [],
    setConfirmedCarrierOf: vi.fn(),
    clearedCarrierOf: [],
    setClearedCarrierOf: vi.fn(),
    handleClearedTraitsChange: vi.fn(),
    updateClearedProof: vi.fn(),
    liveHomozygousClearances: [],
    ...overrides,
  };
}

/** The genotype text and the builder toggle are real state, so a locus change is observable. */
function StatefulSection(props: AnimalEditorGeneticsSectionProps) {
  const [genotypeRaw, setGenotypeRaw] = useState(props.genotypeRaw);
  const [showLocusBuilder, setShowLocusBuilder] = useState(props.showLocusBuilder);
  return (
    <AnimalEditorGeneticsSection
      {...props}
      genotypeRaw={genotypeRaw}
      parsedLocusPairsByCode={locusPairs(genotypeRaw)}
      setGenotypeRaw={(next) => {
        setGenotypeRaw(typeof next === 'function' ? next(genotypeRaw) : next);
      }}
      showLocusBuilder={showLocusBuilder}
      setShowLocusBuilder={setShowLocusBuilder}
    />
  );
}

describe('AnimalEditorGeneticsSection', () => {
  it('names the Rabbit loci and shows a suspected carrier with its trait chip', () => {
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({ showLocusBuilder: true, suspectedCarrierOf: ['CVM'] })}
      />
    );

    expect(
      screen.getByText('Rabbit Coat Color Genotype Loci (A, B, C, D, E, W, En, V, Du)')
    ).toBeTruthy();
    expect(screen.getAllByText('CVM').length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        'A = Agouti/Red/Chestnut, at = Tan/Otter/Silver Marten, a = Self (Black/Blue/Chocolate)'
      )
    ).toBeTruthy();
    expect((screen.getByLabelText('Agouti allele 1') as HTMLSelectElement).value).toBe('A');
  });

  it('shows an unmatched genotype token as not tested and keeps it in the field', () => {
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({ genotypeRaw: 'Zz', showLocusBuilder: true })}
      />
    );

    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain('Not matched to a Rabbit locus:');
    expect(notice.textContent).toContain('Zz');
    expect(
      (screen.getByLabelText(/Coat Color Genotype Loci/) as HTMLInputElement).value
    ).toBe('Zz');
    expect((screen.getByLabelText('Agouti allele 1') as HTMLSelectElement).value).toBe('_');
    expect(screen.getAllByText('_ (Unverified)').length).toBeGreaterThan(0);
  });

  it('writes one chosen allele back through the section setter', () => {
    render(
      <StatefulSection {...baseProps({ genotypeRaw: 'Aa Bb', showLocusBuilder: true })} />
    );

    const expected = setLocusInGenotypeString('Aa Bb', 'A', 'a', 'a', 'Rabbit', 'Female');
    fireEvent.change(screen.getByLabelText('Agouti allele 1'), { target: { value: 'a' } });

    expect(
      (screen.getByLabelText(/Coat Color Genotype Loci/) as HTMLInputElement).value
    ).toBe(expected);
  });

  it('confirms a staged preset modifier and hands it to the apply handler', () => {
    const setStagedPreset = vi.fn();
    const handleApplyStagedPreset = vi.fn();
    const preset = {
      variety: 'Chestnut Agouti',
      conservativeGenotype: 'Aa Bb C D E',
      optionalConfirmations: [
        {
          locus: 'E',
          suggestedAlleles: 'e',
          label: 'Rufus modifier',
          explanation: 'Warm red without a full extension change.',
        },
      ],
      note: 'Check the modifier against the actual coat.',
    };
    function PresetSection() {
      const [checks, setChecks] = useState<Record<string, boolean>>({});
      return (
        <AnimalEditorGeneticsSection
          {...baseProps({
            speciesVarietyPresets: [preset],
            stagedPreset: preset,
            setStagedPreset,
            stagedPresetChecks: checks,
            setStagedPresetChecks: setChecks,
            handleApplyStagedPreset,
          })}
        />
      );
    }
    render(<PresetSection />);

    expect(screen.getByText(/Verify Optional Modifiers for/)).toBeTruthy();
    expect(screen.getByText('Check the modifier against the actual coat.')).toBeTruthy();

    const modifier = screen.getByRole('checkbox') as HTMLInputElement;
    expect(modifier.checked).toBe(false);
    fireEvent.click(modifier);
    expect(modifier.checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Apply Preset' }));
    expect(handleApplyStagedPreset).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(setStagedPreset).toHaveBeenCalledWith(null);
  });

  it('shows the clearance proof details and updates the proof the modal stores', () => {
    const updateClearedProof = vi.fn();
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({
          clearedCarrierOf: [
            { trait: 'ELB', proofType: 'test_bred', testBreedingCount: 2 },
          ],
          updateClearedProof,
          liveHomozygousClearances: [{ trait: 'CVM', locus: 'C', pair: 'CC' }],
        })}
      />
    );

    expect(screen.getByText('Clearance Verification Details')).toBeTruthy();
    expect(screen.getByText('CVM (CC)')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Proof type for ELB'), {
      target: { value: 'dna_tested' },
    });
    expect(updateClearedProof).toHaveBeenCalledWith('ELB', { proofType: 'dna_tested' });

    fireEvent.change(screen.getByLabelText('Test breedings count for ELB'), {
      target: { value: '3' },
    });
    expect(updateClearedProof).toHaveBeenCalledWith('ELB', { testBreedingCount: 3 });
  });

  it('keeps a custom species as plain-text notes with no locus builder', () => {
    const customSpecies = makeSpeciesProfile('Custom Longhorn Goat');
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({
          speciesProfile: customSpecies,
          speciesGeneticsSpec: getGeneticsSpecForSpecies('Custom Longhorn Goat'),
          genotypeRaw: 'Warm chocolate roan, DNA clear',
        })}
      />
    );

    expect(screen.getByText('Custom Longhorn Goat Color / DNA Genotype Notes')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Locus Builder/ })).toBeNull();
    expect(
      screen.getByText(
        'Custom species stores genotypes as plain-text breeder notes without Rabbit locus assumptions.'
      )
    ).toBeTruthy();
  });
});
