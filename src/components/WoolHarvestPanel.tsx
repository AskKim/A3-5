/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Thin host wrapper for the wool and fiber harvest panel on the animal record.
 * PART 2 — FOR AI / DEVELOPERS: Delegates UI and harvest/leaderboard math to
 * `@askkim/wool/WoolHarvestPanel` while supplying the host's `<WeightField />` component. Kept as
 * a local stub target for `MODULE_MOUNTED_PANELS.wool`.
 */

import { WoolHarvestPanel as PluginWoolHarvestPanel } from '@askkim/wool/WoolHarvestPanel';
import { WeightField } from './WeightUnitSelect';
import type { WoolHarvestPanelProps } from './WoolHarvestPanelPluginProps';

export type { WoolHarvestPanelProps } from './WoolHarvestPanelPluginProps';

export function WoolHarvestPanel(props: WoolHarvestPanelProps) {
  return (
    <PluginWoolHarvestPanel
      {...props}
      renderWeightField={(fieldProps) => (
        <WeightField
          id={fieldProps.id}
          value={fieldProps.value}
          unit={fieldProps.unit}
          placeholder={fieldProps.placeholder}
          ariaLabel={fieldProps.ariaLabel}
          onValueChange={fieldProps.onValueChange}
          onUnitChange={fieldProps.onUnitChange}
        />
      )}
    />
  );
}
