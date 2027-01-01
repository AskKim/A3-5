/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Pedigree Explorer route: the 3-8 generation ancestry tree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy pedigree screen and the props the shell hands it. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const PedigreeScreen = lazyNamedRoute<
  ComponentProps<typeof import('../PedigreeScreen')['PedigreeScreen']>
>(() => import('../PedigreeScreen'), 'PedigreeScreen', 'Pedigree Explorer');

export const pedigreeRoute = {
  id: 'pedigree',
  label: 'Pedigree Explorer',
  render: ({ store, snapshot, activeSpeciesData, navigate }: RouteRenderContext) => (
    <PedigreeScreen
      activeData={activeSpeciesData}
      allAnimals={snapshot.animals}
      speciesProfiles={snapshot.speciesProfiles}
      settings={snapshot.settings}
      selectedSubjectId={store.pedigreeAnimalId}
      generations={store.pedigreeGenerations}
      onSelectSubject={store.setPedigreeAnimalId}
      onChangeGenerations={store.setPedigreeGenerations}
      onOpenAnimalInHerd={(id) => {
        store.setSelectedAnimalId(id);
        navigate('herd');
      }}
      onGoToHerd={isAppRouteEnabled('herd') ? () => navigate('herd') : undefined}
      onToggleIncludePhotoOnPedigree={(include) => {
        void store.updateSettings({ includePhotoOnPedigree: include }, { silent: true });
      }}
      onSaveAnimal={(draft, linkTarget, pendingPhotos) =>
        store.saveAnimal(draft, linkTarget, pendingPhotos)
      }
      onIgnoreConflicts={(animalId, kinds) => {
        void store.ignoreAnimalConflicts(animalId, kinds);
      }}
      onRestoreConflictAlert={(animalId, kinds) => {
        void store.restoreAnimalConflictAlert(animalId, kinds);
      }}
      onLoadFullPhoto={store.loadAnimalPhotoDataUrl}
      onLoadFullPhotosBatch={store.loadAnimalPhotoDataUrlsBatch}
      onLoadPedigreeNeighborhood={store.loadPedigreeNeighborhood}
      onCheckPedigreeBranchesHaveAncestors={store.checkPedigreeBranchesHaveAncestors}
      onUpdateBreederLogo={(dataUrl) => {
        void store.updateSettings({ breederLogoDataUrl: dataUrl }, { silent: true });
      }}
    />
  ),
} as const satisfies RouteView;
