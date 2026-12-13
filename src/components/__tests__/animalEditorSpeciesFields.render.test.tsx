// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The ARBA suggestions in the animal editor: rabbit breeds and mutt types in the breed list, the
 * chosen breed's varieties plus `Broken <base>` in the variety list, and the Broken-parent warning
 * that never blocks a save.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorSpeciesFields } from '../animalEditor/AnimalEditorSpeciesFields';
import { evaluateSpeciesCagesOccupancy } from '../../domain/alerts';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const speciesProfile = makeSpeciesProfile('Rabbit');
const cageSummary = evaluateSpeciesCagesOccupancy([], [], speciesProfile.name);

function renderFields(overrides: Partial<Parameters<typeof AnimalEditorSpeciesFields>[0]> = {}) {
  return render(
    <AnimalEditorSpeciesFields
      speciesProfile={speciesProfile}
      speciesCages={[]}
      cagesOccupancySummary={cageSummary}
      matchedCageEval={null}
      liveCageCapacityWarning={null}
      baseId="editor"
      breed="Holland Lop"
      setBreed={vi.fn()}
      variety="Broken Black"
      setVariety={vi.fn()}
      cageLocation=""
      setCageLocation={vi.fn()}
      setPendingCapacityWarning={vi.fn()}
      {...overrides}
    />
  );
}

afterEach(cleanup);

describe('AnimalEditorSpeciesFields ARBA suggestions', () => {
  it('lists ARBA breeds and every mutt type in the breed datalist', () => {
    const { container } = renderFields();
    const breedList = container.querySelector('datalist#editor-breed-suggestions');
    const values = Array.from(breedList?.querySelectorAll('option') ?? []).map((o) => o.value);

    expect(values).toContain('Holland Lop');
    expect(values).toContain('Mutt - Meat Type');
    expect(values).toContain('Mutt - Wool Type');
  });

  it('offers the chosen breed varieties and Broken bases in the variety datalist', () => {
    const { container } = renderFields();
    const varietyList = container.querySelector('datalist#editor-variety-suggestions');
    const values = Array.from(varietyList?.querySelectorAll('option') ?? []).map((o) => o.value);

    expect(values).toContain('Chestnut Agouti');
    expect(values).toContain('Broken Black');
    expect(values.some((value) => /tri-color/i.test(value) && value.startsWith('Broken '))).toBe(false);
  });

  it('warns when a Broken animal has two solid parents, and stays silent otherwise', () => {
    renderFields({ sireVariety: 'Black', damVariety: 'Blue' });
    expect(screen.getByText(/Both parents are recorded as non-Broken/)).toBeTruthy();

    cleanup();
    renderFields({ sireVariety: 'Broken Black', damVariety: 'Blue' });
    expect(screen.queryByText(/Both parents are recorded as non-Broken/)).toBeNull();
  });

  it('still renders when the species has no ARBA list', () => {
    renderFields({ speciesProfile: makeSpeciesProfile('Alpaca'), breed: 'Suri', variety: 'White' });
    expect(screen.getByLabelText('Breed')).toBeTruthy();
    expect(screen.queryByText(/Both parents are recorded as non-Broken/)).toBeNull();
  });
});
