/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small contract every route module in this folder implements.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One route, one module. `src/components/routes/<routeId>.tsx` owns that route's lazy screen,
 * its label and the props it renders with, so adding or changing a screen no longer edits the
 * boot-locked `src/App.tsx` (and no longer needs a `BOOT_ENTRY_LOCK_CHECKSUMS` re-pin). The shell
 * builds one `RouteRenderContext` and mounts whichever view `ROUTE_VIEWS[route]` names.
 *
 * Every value here is read-only: a route renders what the shell handed it, and navigation goes
 * through `navigate`, never through the store directly.
 */

import type { ReactNode } from 'react';
import type { useWorkspaceStore, WorkspaceRoute } from '../../hooks/useWorkspaceStore';
import type { useDeviceCapability } from '../../storage/deviceCapabilityDetector';
import type { ImportExportHubSection } from '../ImportExportHubScreen';

export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>;
export type WorkspaceSnapshot = NonNullable<WorkspaceStore['snapshot']>;
export type WorkspaceSpeciesData = NonNullable<WorkspaceStore['activeSpeciesData']>;
export type DeviceCapabilityState = ReturnType<typeof useDeviceCapability>;
export type PromptsReturnRoute = 'settings' | 'development' | 'admin';

/**
 * Everything a route module may render with, assembled once per shell render.
 *
 * The store and the active species snapshot are the two large members; the rest are the shell's
 * own modal/hub state, passed as callbacks so a route never owns shell state it cannot unmount.
 */
export interface RouteRenderContext {
  readonly store: WorkspaceStore;
  readonly snapshot: WorkspaceSnapshot;
  readonly activeSpeciesData: WorkspaceSpeciesData;
  readonly activeSpeciesName: string;
  readonly deviceCapability: DeviceCapabilityState;
  readonly isPinned: boolean;
  readonly calendarModuleEnabled: boolean;
  readonly openHubDoor: ((section?: ImportExportHubSection) => void) | undefined;
  readonly openHealthReference: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
  readonly navigate: (route: WorkspaceRoute) => void;
  readonly dismissedWithdrawalSpecies: readonly string[];
  readonly onDismissWithdrawalSpecies: (speciesName: string) => void;
  readonly requestedHerdWithdrawalNonce: number;
  readonly onConsumeWithdrawalFocus: () => void;
  readonly onRequestWithdrawalFocus: () => void;
  readonly importExportInitialSection: ImportExportHubSection;
  readonly onConsumeImportExportSection: () => void;
  readonly returnRouteFromPrompts: PromptsReturnRoute;
  readonly setReturnRouteFromPrompts: (route: PromptsReturnRoute) => void;
  readonly openHelpDocs: () => void;
}

/** One entry in `ROUTE_VIEWS`: the route id, its label and its renderer. */
export interface RouteView {
  readonly id: WorkspaceRoute;
  readonly label: string;
  readonly render: (context: RouteRenderContext) => ReactNode;
}
