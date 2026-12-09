/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sandbox and analytics panels beneath the pairing logger: coat explorer, side-by-side comparison matrix, growth and survival lab, heritability trends and the breeding calendar.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen`; these panel wrappers own no state. The screen passes the
 * bindings they read as a `Pick<BreedingBindings, …>` slice.
 */

import React, { ComponentProps, Suspense } from 'react';
import { CoatExplorerSandbox } from '../CoatExplorerSandbox';
import { ModuleOwned } from '../ModuleOwned';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';
import { lazyNamedRoute, RouteErrorBoundary, RouteLoadingFallback } from '../../utils/lazyRoute';
import type { BreedingBindings } from './useBreedingBindings';

const FounderAndHeritabilityPanel = lazyNamedRoute<
  ComponentProps<typeof import('../FounderAndHeritabilityPanel')['FounderAndHeritabilityPanel']>
>(
  () => import('../FounderAndHeritabilityPanel'),
  'FounderAndHeritabilityPanel',
  'Heritability & Founder Analytics'
);

export type BreedingLabsPanelsProps = Pick<
  BreedingBindings,
  | 'activeData'
  | 'animals'
  | 'breedings'
  | 'effectiveWeightUnit'
  | 'females'
  | 'handleLoadPairingFromMatrix'
  | 'herdById'
  | 'males'
  | 'selectedDam'
  | 'selectedSire'
  | 'speciesProfile'
>;

export function BreedingLabsPanels(props: BreedingLabsPanelsProps) {
  const {
    activeData,
    animals,
    breedings,
    effectiveWeightUnit,
    females,
    handleLoadPairingFromMatrix,
    herdById,
    males,
    selectedDam,
    selectedSire,
    speciesProfile,
  } = props;
  return (
    <>
    {/* Genetic Variety / Coat Explorer Sandbox */}
    <ModuleOwned moduleId="genetics" label="Coat Explorer Sandbox">
      <CoatExplorerSandbox
        speciesProfile={speciesProfile}
        males={males}
        females={females}
        activeSire={selectedSire}
        activeDam={selectedDam}
      />
    </ModuleOwned>

    {/* Side-by-Side Multi-Candidate Pairing Comparison Matrix */}
    <ModuleOwned moduleId="genetics" label="Pairing Comparison Matrix">
      <PairingComparisonMatrix
        speciesProfile={speciesProfile}
        males={males}
        females={females}
        herdById={herdById}
        activeSireId={selectedSire?.id}
        activeDamId={selectedDam?.id}
        onLoadPairingInLogger={handleLoadPairingFromMatrix}
      />
    </ModuleOwned>

    {/* Heritability (h²) Trends & Founder-Loss Analytics */}
    <ModuleOwned moduleId="genetics" label="Heritability & Founder Analytics">
      <RouteErrorBoundary
        routeKey={`breeding-founder:${speciesProfile.name}`}
        routeLabel="Heritability & Founder Analytics"
      >
        <Suspense fallback={<RouteLoadingFallback label="Heritability & Founder Analytics" />}>
          <FounderAndHeritabilityPanel
            mode="breeding"
            speciesProfile={speciesProfile}
            animals={animals}
            herdById={herdById}
            breedings={breedings}
            careLogs={activeData.careLogs}
            selectedSire={selectedSire ?? null}
            selectedDam={selectedDam ?? null}
            preferredUnit={effectiveWeightUnit}
          />
        </Suspense>
      </RouteErrorBoundary>
    </ModuleOwned>
    </>
  );
}
