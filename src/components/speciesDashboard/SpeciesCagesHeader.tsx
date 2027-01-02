/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Cages & Pens" card's header row — the drag handle, the title and its
 * over-capacity / maintenance / low-feed flags, the Board/List switch, Expand, QR cards and Add
 * Location.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper delegating to `@askkim/cages/SpeciesCagesHeader`
 * with the app's `HubCardHeader` and `MONO_META_CLASS` injected.
 */

import { SpeciesCagesHeader as PluginSpeciesCagesHeader } from '@askkim/cages/SpeciesCagesHeader';
import { HubCardHeader } from '../HubCardHeader';
import { MONO_META_CLASS } from './dashboardClasses';
import type { SpeciesCagesHeaderProps } from './SpeciesCagesHeaderPluginProps';

export type { SpeciesCagesHeaderProps } from './SpeciesCagesHeaderPluginProps';

export function SpeciesCagesHeader({ reorderControls, ...rest }: SpeciesCagesHeaderProps) {
  return (
    <PluginSpeciesCagesHeader
      {...rest}
      reorderControls={null}
      metaClassName={MONO_META_CLASS}
      renderHeader={({ actions, children }: any) => (
        <HubCardHeader actionsGap={1.5} reorderControls={reorderControls} actions={actions}>
          {children}
        </HubCardHeader>
      )}
    />
  );
}
