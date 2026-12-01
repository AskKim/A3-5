/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Herd Registry route (`herd`): the species-isolated animal list and animal pages.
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
        requestedWithdrawalFocusNonce: requestedHerdWithdrawalNonce,
        consumeWithdrawalFocus: onConsumeWithdrawalFocus,
        openBench: () => navigate('bench'),
        isConstrainedDevice: deviceCapability.assessment.shouldApplyLowMemoryHandling,
        openHealthReference,
      })}
    />
  ),
} as const satisfies RouteView;
