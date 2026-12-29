/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Dedicated page for the Growth & Survival Lab, keeping the Breeding screen compact on small screens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route-level screen wrapper around `GrowthAndSurvivalLab` (`src/components/GrowthAndSurvivalScreen.tsx`).
 * Supplies the page-level `<h1>` and a `Back to Breeding` navigation button so `GrowthAndSurvivalLab`
 * can live on its own route (`growth`) instead of inline on `BreedingScreen`.
 */

import { ArrowLeft } from 'lucide-react';
import type { TargetWeightPoint, WorkspaceSettings } from '../domain/models';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { GrowthAndSurvivalLab } from './GrowthAndSurvivalLab';

interface GrowthAndSurvivalScreenProps {
  activeData: ActiveSpeciesData;
  settings?: WorkspaceSettings;
  preselectedAnimalIds?: string[] | null;
  onConsumePreselectedAnimalIds?: () => void;
  onSaveTargetWeightCurve?: (
    speciesId: string,
    curve: TargetWeightPoint[]
  ) => Promise<boolean> | boolean;
  onBackToBreeding: () => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

export function GrowthAndSurvivalScreen({
  activeData,
  settings,
  preselectedAnimalIds,
  onConsumePreselectedAnimalIds,
  onSaveTargetWeightCurve,
  onBackToBreeding,
  onGoToHerd,
  onOpenHerd,
}: GrowthAndSurvivalScreenProps) {
  const openHerd = onGoToHerd ?? onOpenHerd;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToBreeding}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Breeding</span>
          </button>
          <div className="min-w-0">
            <h1
              id="page-title"
              className="text-xl sm:text-2xl font-display font-bold text-[var(--workspace-ink)] truncate"
            >
              Growth &amp; Survival Lab
            </h1>
            <p className="text-xs text-[var(--workspace-muted)]">
              {activeData.speciesProfile.name} · Rate of gain, target curves &amp; litter survival
            </p>
          </div>
        </div>
      </div>

      <GrowthAndSurvivalLab
        activeData={activeData}
        settings={settings}
        preselectedAnimalIds={preselectedAnimalIds}
        onConsumePreselectedAnimalIds={onConsumePreselectedAnimalIds}
        onSaveTargetWeightCurve={onSaveTargetWeightCurve}
        onGoToHerd={openHerd}
      />
    </div>
  );
}
