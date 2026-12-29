// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pairing matrix corner paths: species reset while anchored on a sire, an emptied anchor pool,
 * pruning candidates, clearing then choosing an anchor, toggling a selected candidate, a
 * whitespace-only breed shortcut, the active-sire sync button, switching roles both ways and
 * carrier-risk badges plus the expanded carrier breakdown.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';

const rabbit = makeSpeciesProfile('Rabbit');

function makeFixture() {
  const dam = makeAnimal('dam-1', {
    name: 'Amber Rose',
    tattoo: 'AR-10',
    sex: 'Female',
    breed: 'New Zealand',
    genotypeRaw: 'AA BB Cc DD ee ww Enen',
    confirmedCarrierOf: ['Satin Coat (sa)'],
  });
  const sireA = makeAnimal('sire-a', {
    name: 'Shadow Oak',
    tattoo: 'SO-02',
    sex: 'Male',
    breed: 'New Zealand',
    genotypeRaw: 'aa BB CC DD EE ww enen',
    confirmedCarrierOf: ['Satin Coat (sa)'],
  });
  const sireB = makeAnimal('sire-b', {
    name: 'Crimson Echo',
    tattoo: 'CE-03',
    sex: 'Male',
    breed: 'New Zealand',
    genotypeRaw: 'AA BB CC DD ee ww enen',
    suspectedCarrierOf: ['Satin Coat (sa)'],
  });
  const sireC = makeAnimal('sire-c', {
    name: 'Ember Twin',
    tattoo: 'ET-04',
    sex: 'Male',
    breed: 'New Zealand',
    genotypeRaw: 'AA BB Cc DD ee ww Enen',
  });
  const doeB = makeAnimal('doe-b', {
    name: 'Clover Belle',
    tattoo: 'CB-01',
    sex: 'Female',
    breed: 'New Zealand',
  });
  const herd = [dam, sireA, sireB, sireC, doeB];
  return {
    dam,
    sireA,
    sireB,
    sireC,
    doeB,
    males: [sireA, sireB, sireC],
    females: [dam, doeB],
    herdById: new Map(herd.map((a) => [a.id, a])),
  };
}

type Props = Parameters<typeof PairingComparisonMatrix>[0];

function renderMatrix(overrides: Partial<Props> = {}) {
  const fx = makeFixture();
  const props: Props = {
    speciesProfile: rabbit,
    males: fx.males,
    females: fx.females,
    herdById: fx.herdById,
    activeDamId: fx.dam.id,
    onLoadPairingInLogger: vi.fn(),
    ...overrides,
  };
  return { fx, props, ...render(<PairingComparisonMatrix {...props} />) };
}

function tableRows(): HTMLElement[] {
  const table = screen.getByRole('table', { name: 'Pairing comparison matrix' });
  return Array.from(table.querySelectorAll('tbody > tr')).filter(
    (tr) => !tr.querySelector('td[colspan]')
  ) as HTMLElement[];
}

afterEach(cleanup);

describe('PairingComparisonMatrix paths', () => {
  it('resets on species switch while anchored on a sire', () => {
    const { rerender, props } = renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: /1 Buck vs\. Does/ }));
    expect(screen.getByLabelText(/Anchor Sire/)).toBeTruthy();
    rerender(<PairingComparisonMatrix {...props} speciesProfile={makeSpeciesProfile('Goat')} />);
    expect(screen.getByLabelText(/Anchor Sire/)).toBeTruthy();
  });

  it('clears the anchor when the pool empties and prunes removed candidates', () => {
    const { rerender, props, fx } = renderMatrix();
    expect((screen.getByLabelText(/Anchor Dam/) as HTMLSelectElement).value).toBe('dam-1');
    rerender(
      <PairingComparisonMatrix
        {...props}
        males={[fx.sireA]}
        females={[fx.dam, fx.doeB]}
      />
    );
    expect(screen.getByRole('button', { name: /\(1 \/ 1\)/ })).toBeTruthy();

    rerender(<PairingComparisonMatrix {...props} females={[]} />);
    expect(screen.queryByRole('table', { name: 'Pairing comparison matrix' })).toBeNull();
  });

  it('re-defaults candidates when a cleared selection is followed by a new anchor', () => {
    renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.change(screen.getByLabelText(/Anchor Dam/), { target: { value: 'doe-b' } });
    expect(screen.getByRole('button', { name: /\(3 \/ 3\)/ })).toBeTruthy();
  });

  it('toggles a selected candidate off', () => {
    renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: /Crimson Echo/ }));
    expect(screen.getByRole('button', { name: /\(2 \/ 3\)/ })).toBeTruthy();
  });

  it('falls back to the best candidates when the anchor breed is only whitespace', () => {
    const fx = makeFixture();
    const blankBreed = { ...fx.dam, breed: '   ' };
    renderMatrix({
      females: [blankBreed, fx.doeB],
      herdById: new Map([...fx.herdById, [blankBreed.id, blankBreed]]),
    });
    fireEvent.click(screen.getByRole('button', { name: /Same Breed/ }));
    expect(screen.getByRole('button', { name: /Candidate Bucks Selected/ })).toBeTruthy();
  });

  it('syncs a drifted sire anchor from the active logger and switches roles both ways', () => {
    const fx = makeFixture();
    renderMatrix({ activeSireId: fx.sireA.id });
    fireEvent.click(screen.getByRole('button', { name: /1 Buck vs\. Does/ }));
    fireEvent.change(screen.getByLabelText(/Anchor Sire/), { target: { value: fx.sireB.id } });
    fireEvent.click(screen.getByRole('button', { name: 'Use active logger sire' }));
    expect((screen.getByLabelText(/Anchor Sire/) as HTMLSelectElement).value).toBe(fx.sireA.id);

    fireEvent.click(screen.getByRole('button', { name: /1 Doe vs\. Bucks/ }));
    expect((screen.getByLabelText(/Anchor Dam/) as HTMLSelectElement).value).toBe(fx.dam.id);
    fireEvent.click(screen.getByRole('button', { name: /1 Doe vs\. Bucks/ }));
    expect(screen.getByLabelText(/Anchor Dam/)).toBeTruthy();
  });

  it('shows carrier badges and the expanded carrier breakdown across risk severities', () => {
    renderMatrix();
    expect(screen.getAllByText(/Both Confirmed/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Shared/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/1-Side/).length).toBeGreaterThan(0);

    const outcrossRow = tableRows().find((row) => row.textContent?.includes('Shadow Oak'));
    if (!outcrossRow) throw new Error('outcross row missing');
    fireEvent.click(within(outcrossRow).getByRole('button', { name: 'Details' }));
    expect(screen.getByText(/Full Risk Breakdown/)).toBeTruthy();
    expect(screen.getAllByText(/Satin Coat \(sa\)/).length).toBeGreaterThan(0);
  });
});
