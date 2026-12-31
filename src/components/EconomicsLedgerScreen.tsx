/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Records what a project costs and earns, including meat and pelt yields and 4-H and FFA project books.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-economics/EconomicsLedgerScreen` and injecting the host image optimizer port.
 */

import type { ComponentProps } from 'react';
import { EconomicsLedgerScreen as PluginEconomicsLedgerScreen } from '@askkim/pedigree-economics/EconomicsLedgerScreen';
import { getImageOptimizerPort } from '../app/ports/imageOptimizer';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

export type EconomicsLedgerScreenProps = ComponentProps<typeof PluginEconomicsLedgerScreen>;

export function EconomicsLedgerScreen(props: EconomicsLedgerScreenProps) {
  return (
    <PedigreeHostUiBridge>
      <PluginEconomicsLedgerScreen
        {...props}
        optimizeImageFile={
          props.optimizeImageFile ??
          ((file, profile) => getImageOptimizerPort().optimizeImageFile(file, profile as never))
        }
      />
    </PedigreeHostUiBridge>
  );
}
