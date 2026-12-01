/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Settings route (`settings`): workspace preferences, storage defense, sync and diagnostics.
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
