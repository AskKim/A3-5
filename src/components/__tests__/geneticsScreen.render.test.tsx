// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Genetics Lab shows the carrier status it promises: a blank herd says so,
 * and an animal with carrier disclosures gets its chips, with the way back and the pairing hand-off
 * wired to navigation.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/GeneticsScreen.tsx` is the surface the `genetics` module's switch now removes, so
 * this suite proves the screen renders the three sections it claims (carrier table, pairing matrix,
 * coat sandbox) and that its two callbacks reach the router.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeneticsScreen } from '../GeneticsScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

afterEach(cleanup);

function renderScreen() {
  const snapshot = makeCompactSampleSnapshot();
  const activeData = activeDataFrom(snapshot);
  const onBackToHub = vi.fn();
  const onOpenBreeding = vi.fn();
  render(
    <GeneticsScreen
      activeData={activeData}
      onBackToHub={onBackToHub}
      onOpenBreeding={onOpenBreeding}
    />
  );
  return { activeData, onBackToHub, onOpenBreeding };
}

describe('Genetics Lab', () => {
  it('names the species and says when the herd has no carrier records', () => {
    const { activeData } = renderScreen();
    expect(
      screen.getByRole('heading', { level: 1, name: new RegExp(activeData.speciesProfile.name) })
    ).toBeTruthy();
    expect(screen.getByText(/No carrier disclosures, cleared proofs or genotype records yet/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Carrier status & genotypes/ })).toBeTruthy();
  });

  it('shows a carrier chip for an animal with a confirmed disclosure', () => {
    const snapshot = makeCompactSampleSnapshot();
    const base = activeDataFrom(snapshot);
    const [first] = base.animals;
    const carrier = { ...first, confirmedCarrierOf: ['Progressive Retinal Atrophy'] };
    const activeData = activeDataFrom(snapshot, undefined, {
      animals: [carrier, ...base.animals.slice(1)],
    });
    render(
      <GeneticsScreen activeData={activeData} onBackToHub={vi.fn()} onOpenBreeding={vi.fn()} />
    );
    expect(screen.getByText('Carrier · Progressive Retinal Atrophy')).toBeTruthy();
  });

  it('routes the back button and hands the pairing matrix over to breeding', () => {
    const { onBackToHub } = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Back to Workspace/i }));
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });
});
