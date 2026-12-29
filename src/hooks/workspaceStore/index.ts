/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one door into the workspace store folder: the same public names the store file exported.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Barrel for `src/hooks/workspaceStore/`. It re-exports exactly the names the old
 * `src/hooks/useWorkspaceStore.ts` exported, so callers never change.
 */
export { useWorkspaceStore } from '../useWorkspaceStore';
export type { WorkspaceStore } from '../useWorkspaceStore';
export type { WorkspaceRoute } from './workspaceRoutes';
export type { BreedingTaskCheckoffAction } from './useBreeding';
export type { SpeciesProfileAdapter } from './useSpeciesProfileActions';
export type { ActiveSpeciesData } from './workspaceStoreTypes';
