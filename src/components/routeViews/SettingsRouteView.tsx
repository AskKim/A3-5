/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Settings screen and the props it needs, fetched together when Settings is
 * opened instead of at startup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy half of `src/components/routes/settings.tsx`. `settingsRoute` used to import
 * `buildSettingsScreenProps` at module scope, which put the whole props builder in the boot chunk
 * even though nothing needs it until the screen opens: the route registered it eagerly, the screen
 * it feeds is `lazy(...)`. Importing both here and loading this module from the route keeps the
 * builder with the screen it belongs to, out of first paint.
 *
 * Do not static-import this module from a boot path (`src/App.tsx`, a route module at module scope,
 * `src/components/routes/index.tsx`): that puts the builder back into the boot closure and the
 * measured budget catches it.
 */

import { buildSettingsScreenProps } from '../settingsScreenStoreProps';
import { SettingsAndSyncScreen } from '../SettingsAndSyncScreen';
import type { RouteRenderContext } from '../routes/types';

/** Props the route hands over: the shell's own render context, unchanged. */
export interface SettingsRouteViewProps {
  readonly context: RouteRenderContext;
}

export function SettingsRouteView({ context }: SettingsRouteViewProps) {
  return (
    <SettingsAndSyncScreen
      {...buildSettingsScreenProps({
        store: context.store,
        snapshot: context.snapshot,
        activeSpeciesName: context.activeSpeciesName,
        deviceCapability: context.deviceCapability,
        calendarModuleEnabled: context.calendarModuleEnabled,
        openImportExportHub: context.openHubDoor,
        openBackToWorkspace: () => context.navigate('home'),
        openDevelopment: () => context.navigate('development'),
        openAdmin: () => context.navigate('admin'),
        openHealthReference: context.openHealthReference,
        openHelpDocs: context.openHelpDocs,
      })}
    />
  );
}
