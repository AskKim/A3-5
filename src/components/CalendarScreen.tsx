/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Calendar & Schedule Agenda screen.
 * PART 2 — FOR AI / DEVELOPERS: Thin host wrapper mounting `<PedigreeHostUiBridge>` around
 * `@askkim/pedigree-calendar/CalendarScreen`.
 */

import type { ComponentProps } from 'react';
import { CalendarScreen as PluginCalendarScreen } from '@askkim/pedigree-calendar/CalendarScreen';
import { PedigreeHostUiBridge } from './PedigreeHostUiBridge';

export type CalendarScreenProps = ComponentProps<typeof PluginCalendarScreen>;

export function CalendarScreen(props: CalendarScreenProps) {
  return (
    <PedigreeHostUiBridge>
      <PluginCalendarScreen {...props} />
    </PedigreeHostUiBridge>
  );
}
