// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * TIER B RENDER COVERAGE — the animal editor's genetics block state arms (`IMP-525`).
 * Renders the real `AnimalEditorGeneticsSection` with real edge children and drives the remaining
 * controls: a species spec with no loci, a male cat with an X-linked locus and every allele unknown,
 * a genotype the parser rejects, the variety preset picker, a staged preset with no optional
 * confirmations, the locus-builder toggle and Clear all loci, allele 2, the rufus select, the
 * suspected/confirmed carrier comboboxes, and a test-bred clearance with no stored count.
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

type GeneticsSpec = NonNullable<ReturnType<typeof getGeneticsSpecForSpecies>>;

function specFor(name: string): GeneticsSpec {
  const spec = getGeneticsSpecForSpecies(name);
  if (!spec) throw new Error(`Expected a built-in genetics spec for ${name}`);
  return spec;
}

const rabbit = makeSpeciesProfile('Rabbit');
const rabbitSpec = specFor('Rabbit');
const cat = makeSpeciesProfile('Cat');
const catSpec = specFor('Cat');
const goat = makeSpeciesProfile('Goat');
const goatSpec = specFor('Goat');

function locusPairs(raw: string, speciesName = 'Rabbit') {
  return new Map(
    parseGenotypeString(raw, speciesName).map((pair) => [
      pair.locus,
      { allele1: pair.allele1, allele2: pair.allele2 },
    ])
  );
}

function baseProps(
  overrides: Partial<AnimalEditorGeneticsSectionProps> = {}
): AnimalEditorGeneticsSectionProps {
  const genotypeRaw = overrides.genotypeRaw ?? 'Aa';
  const speciesName = overrides.speciesProfile?.name ?? 'Rabbit';
  return {
    speciesProfile: rabbit,
    baseId: 'editor',
    sex: 'Female',
    speciesGeneticsSpec: rabbitSpec,
    speciesVarietyPresets: [],
    parsedLocusPairsByCode: locusPairs(genotypeRaw, speciesName),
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

/** Genotype text and builder toggle are real state, so locus changes are observable. */
function StatefulSection(props: AnimalEditorGeneticsSectionProps) {
  const [genotypeRaw, setGenotypeRaw] = useState(props.genotypeRaw);
  const [showLocusBuilder, setShowLocusBuilder] = useState(props.showLocusBuilder);
  const speciesName = props.speciesProfile.name;
  return (
    <AnimalEditorGeneticsSection
      {...props}
      genotypeRaw={genotypeRaw}
      parsedLocusPairsByCode={locusPairs(genotypeRaw, speciesName)}
      setGenotypeRaw={(next) => {
        setGenotypeRaw(typeof next === 'function' ? next(genotypeRaw) : next);
      }}
      showLocusBuilder={showLocusBuilder}
      setShowLocusBuilder={setShowLocusBuilder}
    />
  );
}

describe('AnimalEditorGeneticsSection state arms', () => {
  it('renders a species spec with no loci and drives the text field and builder toggle', () => {
    const noLociSpec: GeneticsSpec = {
      ...rabbitSpec,
      speciesKey: 'guinea_pig',
      displayName: 'Guinea Pig',
      loci: [],
      corePhenotypeLoci: [],
      varietyPresets: [],
      supportsRufusIntensity: false,
    };
    render(
      <StatefulSection
        {...baseProps({
          speciesProfile: makeSpeciesProfile('Guinea Pig'),
          speciesGeneticsSpec: noLociSpec,
          genotypeRaw: '',
          showLocusBuilder: true,
        })}
      />
    );

    expect(screen.getByText('Guinea Pig Coat Color Genotype Loci ()')).toBeTruthy();
    const input = screen.getByLabelText(/Coat Color Genotype Loci/) as HTMLInputElement;
    expect(input.placeholder).toBe('e.g. ');
    expect(screen.getByText('Guinea Pig Locus Allele Builder')).toBeTruthy();
    expect(screen.queryByLabelText(/allele 1/)).toBeNull();

    fireEvent.change(input, { target: { value: 'plain notes only' } });
    expect(input.value).toBe('plain notes only');

    fireEvent.click(screen.getByRole('button', { name: 'Hide Locus Builder' }));
    expect(screen.queryByText('Guinea Pig Locus Allele Builder')).toBeNull();
    const toggle = screen.getByRole('button', { name: 'Locus Builder (0 Loci)' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(screen.getByText('Guinea Pig Locus Allele Builder')).toBeTruthy();
  });

  it('shows an X-linked locus as Y for a male cat and writes allele 2 back for an unknown locus', () => {
    render(
      <StatefulSection
        {...baseProps({
          speciesProfile: cat,
          speciesGeneticsSpec: catSpec,
          sex: 'Male',
          genotypeRaw: '__',
          showLocusBuilder: true,
        })}
      />
    );

    expect((screen.getByLabelText('Agouti / Tabby allele 1') as HTMLSelectElement).value).toBe('_');
    expect(screen.getAllByText('_ (Unverified)').length).toBeGreaterThan(0);
    expect(screen.getByText('X-linked')).toBeTruthy();
    expect(screen.getByLabelText('Red / Orange (X-Linked) allele 1')).toBeTruthy();
    expect(screen.queryByLabelText('Red / Orange (X-Linked) allele 2')).toBeNull();
    expect(screen.getAllByText('Y').length).toBeGreaterThan(0);

    const expected = setLocusInGenotypeString('__', 'A', '_', 'a', 'Cat', 'Male');
    fireEvent.change(screen.getByLabelText('Agouti / Tabby allele 2'), {
      target: { value: 'a' },
    });
    expect((screen.getByLabelText(/Coat Color Genotype Loci/) as HTMLInputElement).value).toBe(
      expected
    );
  });

  it('labels a codominant locus on a goat', () => {
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({
          speciesProfile: goat,
          speciesGeneticsSpec: goatSpec,
          genotypeRaw: '',
          showLocusBuilder: true,
        })}
      />
    );

    expect(screen.getByText('Codominant')).toBeTruthy();
    expect((screen.getByLabelText('Agouti (Codominant) allele 1') as HTMLSelectElement).value).toBe(
      '_'
    );
    expect((screen.getByLabelText('Agouti (Codominant) allele 2') as HTMLSelectElement).value).toBe(
      '_'
    );
  });

  it('names every token the parser rejects', () => {
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({ genotypeRaw: 'Xx Yy', showLocusBuilder: true })}
      />
    );

    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain('Not matched to a Rabbit locus:');
    expect(notice.textContent).toContain('Xx, Yy');
  });

  it('hands the picked variety preset to the select handler and stages one with no modifiers', () => {
    const handleSelectVarietyPreset = vi.fn();
    const preset = {
      variety: 'Chestnut Agouti',
      conservativeGenotype: 'Aa Bb C D E',
    };
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({
          speciesVarietyPresets: [preset],
          stagedPreset: preset,
          handleSelectVarietyPreset,
        })}
      />
    );

    expect(screen.getByText('Verify Optional Modifiers for “Chestnut Agouti”')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();

    fireEvent.change(screen.getByLabelText('Apply Rabbit variety genotype preset'), {
      target: { value: 'Chestnut Agouti' },
    });
    expect(handleSelectVarietyPreset).toHaveBeenCalledWith('Chestnut Agouti');
  });

  it('clears every locus from the builder', () => {
    render(
      <StatefulSection
        {...baseProps({ genotypeRaw: 'Aa Bb', showLocusBuilder: true })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear all loci' }));
    expect(
      (screen.getByLabelText(/Coat Color Genotype Loci/) as HTMLInputElement).value
    ).toBe('');
  });

  it('normalizes the rufus level picked in the select', () => {
    const setRufusLevel = vi.fn();
    render(<AnimalEditorGeneticsSection {...baseProps({ setRufusLevel })} />);

    fireEvent.change(screen.getByLabelText('Rufus Intensity (Polygenic Pigment Richness)'), {
      target: { value: 'High' },
    });
    expect(setRufusLevel).toHaveBeenCalledWith('High');
  });

  it('reconciles suspected and confirmed carrier traits through the comboboxes', () => {
    const setSuspectedCarrierOf = vi.fn();
    const setConfirmedCarrierOf = vi.fn();
    const setClearedCarrierOf = vi.fn();
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({
          setSuspectedCarrierOf,
          setConfirmedCarrierOf,
          setClearedCarrierOf,
        })}
      />
    );

    const suspected = screen.getByPlaceholderText(
      'Select or type suspected recessive/trait...'
    );
    fireEvent.change(suspected, { target: { value: 'CVM' } });
    fireEvent.keyDown(suspected, { key: 'Enter' });
    expect(setSuspectedCarrierOf).toHaveBeenCalledWith(['CVM']);

    const confirmed = screen.getByPlaceholderText(
      'Select or type confirmed recessive/trait...'
    );
    fireEvent.change(confirmed, { target: { value: 'ELB' } });
    fireEvent.keyDown(confirmed, { key: 'Enter' });
    expect(setConfirmedCarrierOf).toHaveBeenCalledWith(['ELB']);
    expect(setSuspectedCarrierOf).toHaveBeenLastCalledWith([]);
    expect(setClearedCarrierOf).toHaveBeenCalledWith([]);
  });

  it('defaults a test-bred clearance with no stored count to 2 and clamps a blank count to 1', () => {
    const updateClearedProof = vi.fn();
    render(
      <AnimalEditorGeneticsSection
        {...baseProps({
          clearedCarrierOf: [{ trait: 'ELB', proofType: 'test_bred' }],
          updateClearedProof,
        })}
      />
    );

    const count = screen.getByLabelText('Test breedings count for ELB') as HTMLInputElement;
    expect(count.value).toBe('2');
    fireEvent.change(count, { target: { value: '' } });
    expect(updateClearedProof).toHaveBeenCalledWith('ELB', { testBreedingCount: 1 });
  });
});
