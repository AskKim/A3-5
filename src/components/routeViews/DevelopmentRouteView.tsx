/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The developer console screen, its error boundary and the props it needs,
 * fetched together when that screen is opened instead of at startup.
 *
 * This screen is precached on purpose so it stays reachable offline and after a failed update
 * (owner ruling 2026-12-17); that ruling is why this file carries so much bundle weight, and it
 * must not be split out or trimmed for size.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy half of `src/components/routes/development.tsx`, for the same reason as
 * `SettingsRouteView`: the route registered `buildDevelopmentScreenProps` eagerly for a screen it
 * loads lazily, so the builder sat in the boot chunk. Keeping the import here — loaded by the route's
 * `lazy(...)` — takes it out of first paint.
 *
 * Do not static-import this module from a boot path: that puts the builder back in the boot closure
 * and the measured budget catches it.
 */

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { DevelopmentScreen } from '../DevelopmentScreen';
import { buildDevelopmentScreenProps } from '../developmentScreenStoreProps';
import type { RouteRenderContext } from '../routes/types';

/** Props the route hands over: the shell's own render context, unchanged. */
export interface DevelopmentRouteViewProps {
  readonly context: RouteRenderContext;
}

export function DevelopmentRouteView({ context }: DevelopmentRouteViewProps) {
  return (
    <DevelopmentErrorBoundary
      onExitToSettings={() => context.navigate('settings')}
      onExitToHome={() => context.navigate('home')}
    >
      {/* Admin owns the prompts and backlog screens (IMP-296), so Developer no longer offers
          them: an owned screen has one entry point, which is what makes one switch enough. */}
      <DevelopmentScreen
        {...buildDevelopmentScreenProps({
          store: context.store,
          snapshot: context.snapshot,
          activeSpeciesName: context.activeSpeciesName,
          deviceCapability: context.deviceCapability,
          openSettings: () => context.navigate('settings'),
          openImportExportHub: context.openHubDoor,
        })}
      />
    </DevelopmentErrorBoundary>
  );
}
