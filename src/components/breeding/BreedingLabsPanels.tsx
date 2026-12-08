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
import { BreedingCalendarPanel } from '../BreedingCalendarPanel';
import { CoatExplorerSandbox } from '../CoatExplorerSandbox';
import { GrowthAndSurvivalLab } from '../GrowthAndSurvivalLab';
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
  | 'onConsumePreselectedGrowthAnimalIds'
  | 'onSaveTargetWeightCurve'
  | 'onUpdateSettings'
  | 'openOutcomeModal'
  | 'preselectedGrowthAnimalIds'
  | 'selectedDam'
  | 'selectedSire'
  | 'settings'
  | 'shows'
  | 'speciesProfile'
  | 'tasks'
>;

export function BreedingLabsPanels(props: BreedingLabsPanelsProps) {
  const { activeData, animals, breedings, effectiveWeightUnit, females, handleLoadPairingFromMatrix, herdById, males, onConsumePreselectedGrowthAnimalIds, onSaveTargetWeightCurve, onUpdateSettings, openOutcomeModal, preselectedGrowthAnimalIds, selectedDam, selectedSire, settings, shows, speciesProfile, tasks } = props;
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

    {/* Comparative Rate of Gain, Target Curve & Litter Survival Lab */}
    <GrowthAndSurvivalLab
      activeData={activeData}
      settings={settings}
      preselectedAnimalIds={preselectedGrowthAnimalIds}
      onConsumePreselectedAnimalIds={onConsumePreselectedGrowthAnimalIds}
      onSaveTargetWeightCurve={onSaveTargetWeightCurve}
      onOpenBreedingOutcome={openOutcomeModal}
    />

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

    {/* Monthly Breeding Calendar with Moon Phases, Holidays & Opt-In Weather */}
    <BreedingCalendarPanel
      speciesProfile={speciesProfile}
      breedings={breedings}
      tasks={tasks}
      shows={shows}
      animals={animals}
      settings={settings}
      onUpdateSettings={onUpdateSettings}
    />

    </>
  );
}
