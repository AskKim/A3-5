/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Three-step Getting Started screen: name the workspace, pick species, then choose an
 * empty workspace, sample herd or import. Pure presentation; `completeGettingStarted`
 * owns the write and optional sample seed. Sample counts load lazily and the tier budget
 * comes from the device-capability controller.
 *
 * PART 1 — FOR HUMANS: Three-step Getting Started screen: name the workspace, pick species, then choose an empty workspace, sample herd or import; pure presentation.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { type ComponentProps } from 'react';
import { type WorkspaceSettings, type WorkspaceSnapshot } from '../domain/models';
import { type GettingStartedSaveOutcome } from '../domain/onboarding';
import type { DeviceCapabilityController } from '../app/ports/deviceCapabilityDetector';
import { retryableLazyNamedRoute } from '@utils/lazyRoute';
import { GettingStartedSteps } from './gettingStarted/GettingStartedSteps';
import { useGettingStartedScreen } from './gettingStarted/useGettingStartedScreen';
export type { GettingStartedChoice } from './gettingStarted/gettingStartedShared';
import type { GettingStartedChoice } from './gettingStarted/gettingStartedShared';


















/** Install offer, loaded only on its step. */
const PwaInstallBanner = retryableLazyNamedRoute<
  ComponentProps<typeof import('./PwaInstallBanner')['PwaInstallBanner']>
>(() => import('./PwaInstallBanner'), 'PwaInstallBanner', 'Install Offer');
export interface GettingStartedScreenProps {
  snapshot: WorkspaceSnapshot;
  /** Shell save-failure message shown at the button and banner. */
  errorMessage?: string | null;
  deviceCapability?: DeviceCapabilityController;
  onComplete: (
    choice: GettingStartedChoice
  ) => GettingStartedSaveOutcome | Promise<GettingStartedSaveOutcome>;
  onOpenImport: () => void;
  onApplyLowMemorySettings?: (patch: Partial<WorkspaceSettings>) => void;
  onOpenSettings?: () => void;
}
export function GettingStartedScreen(props: GettingStartedScreenProps) {
  return GettingStartedSteps(useGettingStartedScreen(props), PwaInstallBanner);
}
