// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pairing matrix coverage: the anchor/candidate direction switch and the anchor picker, the sort
 * and COI filters, the risk-hide toggle, the candidate chips with search/select-all/same-breed/clear,
 * the summary strip, the table's COI and 3-generation completeness figures, the shared-bottleneck
 * and risk cells, the expandable detail row, the In Logger badge, the load-in-logger hand-off, the
 * filtered-out reset and the empty pools.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';

const speciesProfile = makeSpeciesProfile('Rabbit');

/** The shared-lineage fixture: an outcross, a half-sib and a full-sib of the anchor dam. */
function lineageFixture(): {
  dam: Animal;
  outcrossSire: Animal;
  halfSibSire: Animal;
  fullSibSire: Animal;
  herdById: Map<string, Animal>;
  males: Animal[];
  females: Animal[];
} {
  const founderBuck = makeAnimal('founder-buck', {
    name: 'King Crimson',
    tattoo: 'KC-01',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Red',
    genotypeRaw: 'AA BB CC DD ee ww enen',
  });
  const founderDoeA = makeAnimal('founder-doe-a', {
    name: 'Maple Queen',
    tattoo: 'MQ-01',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Red',
    genotypeRaw: 'AA BB CC DD ee ww enen',
  });
  const founderDoeB = makeAnimal('founder-doe-b', {
    name: 'Clover Belle',
    tattoo: 'CB-01',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Red',
    genotypeRaw: 'AA BB CC DD ee ww enen',
  });

  const dam = makeAnimal('dam-1', {
    name: 'Amber Rose',
    tattoo: 'AR-10',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Broken Red',
    sireId: founderBuck.id,
    damId: founderDoeA.id,
    genotypeRaw: 'AA BB Cc DD ee ww Enen',
  });

  const outcrossSire = makeAnimal('sire-outcross', {
    name: 'Shadow Oak',
    tattoo: 'SO-02',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Black',
    genotypeRaw: 'aa BB CC DD EE ww enen',
  });

  const halfSibSire = makeAnimal('sire-half-sib', {
    name: 'Crimson Echo',
    tattoo: 'CE-03',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Red',
    sireId: founderBuck.id,
    damId: founderDoeB.id,
    genotypeRaw: 'AA BB CC DD ee ww enen',
  });

  const fullSibSire = makeAnimal('sire-full-sib', {
    name: 'Ember Twin',
    tattoo: 'ET-04',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Broken Red',
    sireId: founderBuck.id,
    damId: founderDoeA.id,
    genotypeRaw: 'AA BB Cc DD ee ww Enen',
  });

  const herd = [
    founderBuck,
    founderDoeA,
    founderDoeB,
    dam,
    outcrossSire,
    halfSibSire,
    fullSibSire,
  ];
  return {
    dam,
    outcrossSire,
    halfSibSire,
    fullSibSire,
    herdById: new Map(herd.map((a) => [a.id, a])),
    males: [outcrossSire, halfSibSire, fullSibSire],
    females: [dam, founderDoeA, founderDoeB],
  };
}

type MatrixProps = Parameters<typeof PairingComparisonMatrix>[0];

function matrixProps(over: Partial<MatrixProps> = {}): MatrixProps {
  const fx = lineageFixture();
  return {
    speciesProfile,
    males: fx.males,
    females: fx.females,
    herdById: fx.herdById,
    activeDamId: 'dam-1',
    onLoadPairingInLogger: vi.fn(),
    ...over,
  };
}

function renderMatrix(over: Partial<MatrixProps> = {}) {
  const props = matrixProps(over);
  return { props, ...render(<PairingComparisonMatrix {...props} />) };
}

function tableRows(): HTMLElement[] {
  const table = screen.getByRole('table', { name: 'Pairing comparison matrix' });
  return Array.from(table.querySelectorAll('tbody > tr')).filter(
    (tr) => !tr.querySelector('td[colspan]')
  ) as HTMLElement[];
}

afterEach(() => cleanup());

describe('PairingComparisonMatrix — anchor and candidates', () => {
  it('shows the empty-pool guidance when a side has no animals', () => {
    renderMatrix({ males: [] });
    expect(
      screen.getByText(/Add at least one Buck and one Doe in your Rabbit Herd/)
    ).toBeTruthy();
    expect(screen.queryByRole('table', { name: 'Pairing comparison matrix' })).toBeNull();
  });

  it('switches the anchor to a sire and re-aims the candidate pool at the females', () => {
    renderMatrix();
    const anchorSelect = screen.getByLabelText(/Anchor Dam/) as HTMLSelectElement;
    expect(Array.from(anchorSelect.options).map((o) => o.textContent)).toContain(
      'Amber Rose (AR-10) · New Zealand'
    );

    fireEvent.click(screen.getByRole('button', { name: /1 Buck vs\. Does/ }));
    expect(screen.getByLabelText(/Anchor Sire/)).toBeTruthy();
    const sireSelect = screen.getByLabelText(/Anchor Sire/) as HTMLSelectElement;
    expect(sireSelect.value).toBe('sire-outcross');
    expect(screen.getByRole('button', { name: /Candidate Does Selected/ })).toBeTruthy();
    expect(screen.getByText('Candidate Doe', { selector: 'th' })).toBeTruthy();
    expect(document.body.textContent).toContain('Amber Rose');
  });

  it('re-anchors from the active logger once the picker drifts away', () => {
    renderMatrix({ activeDamId: 'dam-1' });
    const anchorSelect = screen.getByLabelText(/Anchor Dam/) as HTMLSelectElement;
    fireEvent.change(anchorSelect, { target: { value: 'founder-doe-a' } });
    expect(anchorSelect.value).toBe('founder-doe-a');
    fireEvent.click(screen.getByRole('button', { name: 'Use active logger dam' }));
    expect((screen.getByLabelText(/Anchor Dam/) as HTMLSelectElement).value).toBe('dam-1');
  });

  it('selects and clears candidate chips and counts the selection', () => {
    renderMatrix();
    expect(screen.getByRole('button', { name: /Candidate Bucks Selected \(3 \/ 3\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Select two or more candidate bucks above/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Crimson Echo/ }));
    expect(screen.getByRole('button', { name: /Candidate Bucks Selected \(1 \/ 3\)/ })).toBeTruthy();
    expect(tableRows()).toHaveLength(1);
    expect(tableRows()[0].textContent).toContain('12.50%');
  });

  it('selects every same-breed candidate from the anchor’s breed shortcut', () => {
    renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.click(screen.getByRole('button', { name: 'Same Breed (New Zealand)' }));
    expect(screen.getByRole('button', { name: /Candidate Bucks Selected \(3 \/ 3\)/ })).toBeTruthy();
  });

  it('filters candidate chips by search once the pool is larger than six', () => {
    const fx = lineageFixture();
    const extras = Array.from({ length: 4 }, (_, i) =>
      makeAnimal(`extra-${i}`, {
        name: `Extra Buck ${i}`,
        tattoo: `EX-${i}`,
        sex: 'Male',
        breed: 'Californian',
      })
    );
    renderMatrix({ males: [...fx.males, ...extras] });
    const search = screen.getByLabelText('Filter candidate bucks') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText('No candidate bucks matched your filter.')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Clear candidate search'));
    expect(search.value).toBe('');
    expect(screen.getByRole('button', { name: /Extra Buck 1/ })).toBeTruthy();
  });

  it('collapses and reopens the candidate panel', () => {
    renderMatrix();
    const toggle = screen.getByRole('button', { name: /Candidate Bucks Selected/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('Filter candidate bucks')).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('PairingComparisonMatrix — figures and filtering', () => {
  it('renders the projected COI, 3-gen completeness, bottlenecks and recommendation for each row', () => {
    renderMatrix();
    const rows = tableRows();
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('0.00%');
    expect(rows[0].textContent).toContain('Lowest Risk');
    expect(rows[1].textContent).toContain('12.50%');
    expect(rows[1].textContent).toContain('King Crimson');
    expect(rows[1].textContent).toContain('+12.50%');
    expect(rows[1].textContent).toMatch(/3-Gen: \d+\/\d+ \(\d+%\)/);
    expect(rows[2].textContent).toContain('25.00%');
    expect(screen.getByText(/COI range: 0\.00% – 25\.00%/)).toBeTruthy();
    expect(screen.getByText(/compared pairings for/)).toBeTruthy();
  });

  it('sorts the rows by the chosen column', () => {
    renderMatrix();
    const sort = screen.getByLabelText('Sort Candidates') as HTMLSelectElement;
    fireEvent.change(sort, { target: { value: 'coi_desc' } });
    expect(tableRows()[0].textContent).toContain('Ember Twin');
    expect(tableRows()[0].textContent).toContain('25.00%');

    fireEvent.change(sort, { target: { value: 'name_asc' } });
    expect(tableRows()[0].textContent).toContain('Crimson Echo');
  });

  it('applies the max-COI filter and reports the filtered count', () => {
    renderMatrix();
    const maxCoi = screen.getByLabelText('Max COI %') as HTMLSelectElement;
    fireEvent.change(maxCoi, { target: { value: '0' } });
    expect(tableRows()).toHaveLength(1);
    expect(tableRows()[0].textContent).toContain('Shadow Oak');
    expect((document.body.textContent ?? '').replace(/\s+/g, ' ')).toContain(
      'Showing 1 of 3'
    );
  });

  it('hides the rows a high-risk alert flags when the toggle is on', () => {
    renderMatrix();
    expect(tableRows()).toHaveLength(3);
    const toggle = screen.getByLabelText('Hide High-Risk Alerts') as HTMLInputElement;
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
    const remaining = tableRows();
    expect(remaining.length).toBeLessThan(3);
    expect(remaining.some((r) => r.textContent?.includes('Ember Twin'))).toBe(false);
    fireEvent.click(toggle);
    expect(tableRows()).toHaveLength(3);
  });

  it('explains a fully filtered matrix and restores it with one click', () => {
    renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.click(screen.getByRole('button', { name: /Crimson Echo/ }));
    const maxCoi = screen.getByLabelText('Max COI %') as HTMLSelectElement;
    fireEvent.change(maxCoi, { target: { value: '0' } });
    expect(screen.getByText(/All 1 selected candidates were filtered out/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Matrix Filters' }));
    expect(maxCoi.value).toBe('all');
    expect(tableRows()).toHaveLength(1);
  });

  it('expands a row’s shared ancestors and risk breakdown', () => {
    renderMatrix();
    const fullSibRow = tableRows().find((r) => r.textContent?.includes('Ember Twin'));
    if (!fullSibRow) throw new Error('full-sib row missing');
    fireEvent.click(within(fullSibRow).getByRole('button', { name: 'Details' }));
    expect(screen.getByText(/All Shared Bottleneck Ancestors \(2\)/)).toBeTruthy();
    expect(screen.getByText(/Full Risk Breakdown/)).toBeTruthy();
    expect(screen.getAllByText(/King Crimson/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Charlie \/ Megacolon Risk/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Hide details' })[0]);
    expect(screen.queryByText(/All Shared Bottleneck Ancestors/)).toBeNull();
  });

  it('marks the pairing already loaded in the logger and hands a row to it', () => {
    const fx = lineageFixture();
    const onLoadPairingInLogger = vi.fn();
    renderMatrix({
      males: fx.males,
      females: fx.females,
      activeSireId: 'sire-outcross',
      activeDamId: 'dam-1',
      onLoadPairingInLogger,
    });
    expect(screen.getByText('In Logger')).toBeTruthy();
    const rows = tableRows();
    const outcrossRow = rows.find((r) => r.textContent?.includes('Shadow Oak'));
    if (!outcrossRow) throw new Error('outcross row missing');
    fireEvent.click(within(outcrossRow).getByRole('button', { name: /Load in Logger/ }));
    expect(onLoadPairingInLogger).toHaveBeenCalledWith('sire-outcross', 'dam-1');
  });

  it('flags an archived candidate in the picker and the row', () => {
    const fx = lineageFixture();
    const archived = { ...fx.outcrossSire, status: 'Archived' as const };
    const males = [archived, fx.halfSibSire, fx.fullSibSire];
    renderMatrix({ males, herdById: new Map([...fx.herdById, [archived.id, archived]]) });
    expect(screen.getByText('[Arch]')).toBeTruthy();
    const row = tableRows().find((r) => r.textContent?.includes('Shadow Oak'));
    expect(row?.textContent).toContain('Archived');
  });

  it('states the candidate cap and refuses a 25th selection without changing the 24', () => {
    const manyMales = Array.from({ length: 25 }, (_, index) =>
      makeAnimal(`cap-buck-${index}`, {
        name: `Cap Buck ${index + 1}`,
        tattoo: `CB${index + 1}`,
        sex: 'Male',
        breed: 'New Zealand',
      })
    );
    const fx = lineageFixture();
    renderMatrix({
      males: manyMales,
      herdById: new Map([
        ...fx.herdById,
        ...manyMales.map((male) => [male.id, male] as const),
      ]),
    });

    expect(screen.queryByText(/Compare up to 24 candidates/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Select Top 24' }));

    expect(screen.getByRole('button', { name: /\(24 \/ 24\)/ })).toBeTruthy();
    expect(
      screen.getByText(/Compare up to 24 candidates — remove one to add another\./)
    ).toBeTruthy();

    // The picker's remaining chips are visibly refused; a click must not change the count.
    const refused = screen
      .getAllByRole('button')
      .find(
        (button) =>
          /Cap Buck/.test(button.textContent || '') &&
          (button as HTMLButtonElement).disabled
      );
    expect(refused).toBeTruthy();
    fireEvent.click(refused!);
    expect(screen.getByRole('button', { name: /\(24 \/ 24\)/ })).toBeTruthy();
  });
});
