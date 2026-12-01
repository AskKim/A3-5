/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings route: preferences, storage defense, sync and diagnostics.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy settings screen, wrapped in `buildSettingsScreenProps`. Part of `src/components/routes/`, where one module per route keeps screen work out of the boot-locked `src/App.tsx`.
 */

import type { ComponentProps } from 'react';
import { buildSettingsScreenProps } from '../settingsScreenStoreProps';
import { lazyNamedRoute } from '../../utils/lazyRoute';
import type { RouteRenderContext, RouteView } from './types';

const SettingsAndSyncScreen = lazyNamedRoute<
  ComponentProps<typeof import('../SettingsAndSyncScreen')['SettingsAndSyncScreen']>
>(() => import('../SettingsAndSyncScreen'), 'SettingsAndSyncScreen', 'Settings');

export const settingsRoute = {
  id: 'settings',
  label: 'Settings',
  render: ({
    store,
    snapshot,
    activeSpeciesName,
    deviceCapability,
    calendarModuleEnabled,
    openHubDoor,
    openHealthReference,
    navigate,
    openHelpDocs,
  }: RouteRenderContext) => (
    <SettingsAndSyncScreen
      {...buildSettingsScreenProps({
        store,
        snapshot,
        activeSpeciesName,
        deviceCapability,
        calendarModuleEnabled,
        openImportExportHub: openHubDoor,
        openDevelopment: () => navigate('development'),
        openAdmin: () => navigate('admin'),
        openHealthReference,
        openHelpDocs,
      })}
    />
  ),
} as const satisfies RouteView;
