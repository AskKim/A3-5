/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the withdrawal hold strip takes from the species dashboard.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `withdrawal-poster` plugin package.
 * Only types cross the boundary, so no host module is loaded at runtime.
 */

import type { Animal, CareLog, SpeciesProfile } from '../domain/models';

export interface WithdrawalPosterState {
  readonly activeData: {
    readonly speciesProfile: SpeciesProfile;
    readonly activeAnimals: Animal[];
    readonly careLogs: CareLog[];
  };
  readonly settings: { readonly workspaceName: string };
  readonly today: string;
}

export interface WithdrawalPosterPluginProps {
  state: WithdrawalPosterState;
}
