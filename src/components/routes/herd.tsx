/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Herd Registry route: animal list and animal pages.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy herd screen, wrapped in `buildHerdScreenProps`. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { buildHerdScreenProps } from '../herdScreenStoreProps';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const HerdScreen = lazyNamedRoute<
  ComponentProps<typeof import('../HerdScreen')['HerdScreen']>
>(() => import('../HerdScreen'), 'HerdScreen', 'Herd Registry');

export const herdRoute = {
  id: 'herd',
  label: 'Herd Registry',
  render: ({
    store,
    snapshot,
    activeSpeciesData,
    deviceCapability,
    openHealthReference,
    openHubDoor,
    navigate,
    requestedHerdWithdrawalNonce,
    onConsumeWithdrawalFocus,
  }: RouteRenderContext) => (
    <HerdScreen
      {...buildHerdScreenProps({
        store,
        snapshot,
        activeSpeciesData,
        openPedigree: (id) => {
          store.setPedigreeAnimalId(id);
          navigate('pedigree');
        },
        openBreeding: (id) => {
          store.setPreselectedGrowthAnimalIds([id]);
          navigate('breeding');
        },
        requestedWithdrawalFocusNonce: requestedHerdWithdrawalNonce,
        consumeWithdrawalFocus: onConsumeWithdrawalFocus,
        openBench: () => navigate('bench'),
        openELegs: () => navigate('e-legs'),
        isConstrainedDevice: deviceCapability.assessment.shouldApplyLowMemoryHandling,
        openHealthReference,
        openImportExportHub: openHubDoor,
      })}
    />
  ),
} as const satisfies RouteView;
