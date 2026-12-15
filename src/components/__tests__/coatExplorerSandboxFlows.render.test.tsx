// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Coat explorer sandbox flows: the single-genotype readout, variety presets with and without
 * optional confirmations, the locus picker grid, herd seeding, the what-if cross with its Punnett
 * breakdown and swap/seed actions, the collapse control and the custom-species scratchpad.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CoatExplorerSandbox } from '../CoatExplorerSandbox';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { Animal } from '../../domain/models';

const rabbit = makeSpeciesProfile('Rabbit');

function animal(overrides: Partial<Animal> & Pick<Animal, 'id' | 'name'>): Animal {
  return {
    species: 'Rabbit',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Black',
    tattoo: '',
    genotypeRaw: '',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...overrides,
  } as Animal;
}

const doe = animal({ id: 'a-doe', name: 'Daisy', tattoo: 'D1', genotypeRaw: 'aa B_ C_ D_ E_' });
const buck = animal({
  id: 'a-buck',
  name: 'Buck',
  sex: 'Male',
  tattoo: 'S1',
  genotypeRaw: '__ __ cc __ __',
});

function renderSandbox(
  props: Partial<React.ComponentProps<typeof CoatExplorerSandbox>> = {}
) {
  return render(
    <CoatExplorerSandbox
      speciesProfile={rabbit}
      males={[buck]}
      females={[doe]}
      {...props}
    />
  );
}

const singleInput = () =>
  screen.getByLabelText('Hypothetical Rabbit Genotype shorthand genotype') as HTMLInputElement;

function selectPreset(label: string, variety: string) {
  const select = screen.getByLabelText(`Load variety preset for ${label}`);
  fireEvent.change(select, { target: { value: variety } });
}

afterEach(cleanup);

describe('CoatExplorerSandbox single genotype', () => {
  it('opens in single mode with the first preset predicted and normalized', () => {
    renderSandbox();

    expect(
      screen.getByRole('heading', { name: /Genetic Variety & Coat Explorer Sandbox/i })
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Single Genotype/ }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    expect(screen.getByText('Red / Orange (Wide-Band Unverified)')).toBeTruthy();
    expect(singleInput().value).toBe('A_ B_ C_ D_ ee __');
  });

  it('re-predicts the coat as the shorthand genotype is typed', () => {
    renderSandbox();

    fireEvent.change(singleInput(), { target: { value: 'aa B_ C_ D_ E_' } });
    expect(singleInput().value).toBe('aa B_ C_ D_ E_');
    expect(screen.getByText('Black')).toBeTruthy();

    fireEvent.change(singleInput(), { target: { value: 'aa B_ C_ dd E_' } });
    expect(screen.getByText('Blue')).toBeTruthy();
  });

  it('shows the insufficient-loci message after Clear and hides it for a real genotype', () => {
    renderSandbox();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(singleInput().value).toBe('');
    expect(
      screen.getByText('Insufficient Loci (Select alleles or load a variety preset)')
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();

    fireEvent.change(singleInput(), { target: { value: 'A_ B_ C_ D_ E_ Enen' } });
    expect(screen.getByText('Broken Chestnut Agouti')).toBeTruthy();
    expect(screen.getByText('En: carries en (Enen)')).toBeTruthy();
  });

  it('edits a locus from the picker grid and hides the grid on demand', () => {
    renderSandbox();

    expect(screen.getByRole('button', { name: 'Hide Loci' }).getAttribute('aria-expanded')).toBe(
      'true'
    );
    fireEvent.change(screen.getByLabelText('Hypothetical Rabbit Genotype Agouti allele 1'), {
      target: { value: 'a' },
    });
    expect(singleInput().value.startsWith('a')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Hide Loci' }));
    expect(screen.getByRole('button', { name: 'Edit 9 Loci' })).toBeTruthy();
    expect(screen.queryByLabelText('Hypothetical Rabbit Genotype Agouti allele 1')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Edit 9 Loci' }));
    expect(screen.getByLabelText('Hypothetical Rabbit Genotype Agouti allele 1')).toBeTruthy();
  });

  it('offers the same allele options in both selects of a locus and applies either pick', () => {
    renderSandbox();

    const allele1 = screen.getByLabelText(
      'Hypothetical Rabbit Genotype Agouti allele 1'
    ) as HTMLSelectElement;
    const allele2 = screen.getByLabelText(
      'Hypothetical Rabbit Genotype Agouti allele 2'
    ) as HTMLSelectElement;
    const options = (select: HTMLSelectElement) =>
      Array.from(select.options).map((option) => option.value);

    expect(options(allele2)).toEqual(options(allele1));
    expect(options(allele1)).toContain('a');

    fireEvent.change(allele2, { target: { value: 'a' } });
    expect(singleInput().value.split(' ')[0].endsWith('a')).toBe(true);
  });

  it('seeds the genotype from a herd animal', () => {
    renderSandbox();

    fireEvent.change(
      screen.getByLabelText('Copy genotype from Rabbit herd for Hypothetical Rabbit Genotype'),
      { target: { value: doe.id } }
    );
    expect(singleInput().value).toBe('aa B_ C_ D_ E_');
    expect(screen.getByText('Black')).toBeTruthy();
  });
});

describe('CoatExplorerSandbox variety presets', () => {
  it('applies a preset that needs no confirmation straight away', () => {
    renderSandbox();

    selectPreset('Hypothetical Rabbit Genotype', 'Black');
    expect(singleInput().value).toBe('aa B_ C_ D_ E_');
    expect(screen.getByText('Black')).toBeTruthy();
    expect(screen.queryByText(/Verify Optional Modifiers/)).toBeNull();
  });

  it('stages a preset with optional modifiers until the owner confirms them', () => {
    renderSandbox();

    selectPreset('Hypothetical Rabbit Genotype', 'Red');
    expect(screen.getByText(/Verify Optional Modifiers for “Red”/)).toBeTruthy();
    expect(screen.getByText('Confirm Wide-Band (ww)')).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByText('A_ B_ C_ D_ ee ww')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Apply Preset' }));
    expect(singleInput().value).toBe('A_ B_ C_ D_ ee ww');
    expect(screen.queryByText(/Verify Optional Modifiers/)).toBeNull();
  });

  it('cancels a staged preset without changing the genotype', () => {
    renderSandbox();
    const before = singleInput().value;

    selectPreset('Hypothetical Rabbit Genotype', 'Red');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText(/Verify Optional Modifiers/)).toBeNull();
    expect(singleInput().value).toBe(before);
  });

  it('applies a confirmed preset without the optional modifier when it is left unchecked', () => {
    renderSandbox();

    selectPreset('Hypothetical Rabbit Genotype', 'Red');
    fireEvent.click(screen.getByRole('button', { name: 'Apply Preset' }));
    expect(singleInput().value).toBe('A_ B_ C_ D_ ee __');
  });
});

describe('CoatExplorerSandbox what-if cross', () => {
  it('computes the Punnett breakdown for two same-genotype parents', () => {
    renderSandbox();

    fireEvent.click(screen.getByRole('button', { name: /What-If Cross/ }));
    fireEvent.change(screen.getByLabelText('Hypothetical Sire (Buck) shorthand genotype'), {
      target: { value: 'aa B_ C_ D_ E_' },
    });
    fireEvent.change(screen.getByLabelText('Hypothetical Dam (Doe) shorthand genotype'), {
      target: { value: 'aa B_ C_ D_ E_' },
    });

    expect(
      screen.getByRole('heading', { name: 'What-If Rabbit Offspring Projections' })
    ).toBeTruthy();
    expect(screen.getAllByText('Black').length).toBeGreaterThan(1);
    expect(screen.getByText('100.0%')).toBeTruthy();
    expect(screen.getAllByText(/Agouti/).length).toBeGreaterThan(0);
    expect(screen.getByText(/\(aa × aa\)/)).toBeTruthy();
  });

  it('flags unverified allele slots and lists the uncertain loci', () => {
    renderSandbox();

    fireEvent.click(screen.getByRole('button', { name: /What-If Cross/ }));

    expect(screen.getAllByText(/Contains unverified/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Loci Uncertainty/)).toBeTruthy();
  });

  it('swaps the sire and dam genotypes', () => {
    renderSandbox();
    fireEvent.click(screen.getByRole('button', { name: /What-If Cross/ }));

    const sire = screen.getByLabelText(
      'Hypothetical Sire (Buck) shorthand genotype'
    ) as HTMLInputElement;
    const dam = screen.getByLabelText(
      'Hypothetical Dam (Doe) shorthand genotype'
    ) as HTMLInputElement;
    fireEvent.change(sire, { target: { value: 'aa B_ C_ D_ E_' } });
    fireEvent.change(dam, { target: { value: '__ __ cc __ __' } });

    fireEvent.click(screen.getByRole('button', { name: /Swap Sire & Dam/ }));
    expect(sire.value).toBe('__ __ cc __ __');
    expect(dam.value).toBe('aa B_ C_ D_ E_');
  });

  it('seeds both parents from the active logger and opens the cross', () => {
    renderSandbox({ activeSire: buck, activeDam: doe });

    fireEvent.click(screen.getByRole('button', { name: /What-If Cross/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Copy Active Logger Parents' }));

    expect(
      (screen.getByLabelText('Hypothetical Sire (Buck) shorthand genotype') as HTMLInputElement)
        .value
    ).toBe('__ __ cc __ __');
    expect(
      (screen.getByLabelText('Hypothetical Dam (Doe) shorthand genotype') as HTMLInputElement)
        .value
    ).toBe('aa B_ C_ D_ E_');
    expect(screen.getByRole('button', { name: /What-If Cross/ }).getAttribute('aria-pressed')).toBe(
      'true'
    );
  });

  it('seeds a single parent from the herd pool of its own sex', () => {
    renderSandbox();
    fireEvent.click(screen.getByRole('button', { name: /What-If Cross/ }));

    fireEvent.change(screen.getByLabelText('Copy genotype from Rabbit herd for Hypothetical Sire (Buck)'), {
      target: { value: buck.id },
    });
    expect(
      (screen.getByLabelText('Hypothetical Sire (Buck) shorthand genotype') as HTMLInputElement)
        .value
    ).toBe('__ __ cc __ __');
  });
});

describe('CoatExplorerSandbox shell', () => {
  it('collapses and reopens the sandbox', () => {
    renderSandbox();

    fireEvent.click(screen.getByRole('button', { name: /Collapse/ }));
    expect(screen.getByRole('button', { name: /Open Sandbox/ })).toBeTruthy();
    expect(screen.queryByLabelText('Hypothetical Rabbit Genotype shorthand genotype')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Open Sandbox/ }));
    expect(singleInput().value).toBe('A_ B_ C_ D_ ee __');
  });

  it('offers a scrarchpad instead of loci for a species with custom rules', () => {
    const custom = makeSpeciesProfile('Unicorn');
    renderSandbox({ speciesProfile: custom, males: [], females: [] });

    expect(screen.getByText(/not\s+applied/)).toBeTruthy();
    const notes = screen.getByLabelText('Custom species scratchpad genotype notes');
    fireEvent.change(notes, { target: { value: 'fawn x white' } });
    expect((notes as HTMLInputElement).value).toBe('fawn x white');
    expect(screen.queryByRole('button', { name: /What-If Cross/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hide Loci' })).toBeNull();
  });
});
