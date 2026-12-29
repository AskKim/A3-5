/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A month calendar of breeding dates with moon phases, holidays and seasonal markers - all offline - plus an optional short weather strip when you allow it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive Monthly Breeding Calendar with Offline Moon Phases,
 * Holidays, Seasonal Markers & Opt-In 7-Day Online Weather Strip (`src/components/BreedingCalendarPanel.tsx`).
 */

import { useBreedingCalendarPanel } from './breedingCalendar/useBreedingCalendarPanel';
import { BreedingCalendarPanelPart1 } from './breedingCalendar/BreedingCalendarPanelPart1';
import { BreedingCalendarPanelPart2 } from './breedingCalendar/BreedingCalendarPanelPart2';
import { BreedingCalendarPanelPart3 } from './breedingCalendar/BreedingCalendarPanelPart3';
import { BreedingCalendarPanelPart4 } from './breedingCalendar/BreedingCalendarPanelPart4';
import type { BreedingCalendarPanelProps } from './breedingCalendar/shared';

export type { BreedingCalendarPanelProps };

export function BreedingCalendarPanel(props: BreedingCalendarPanelProps) {
  const state = useBreedingCalendarPanel(props);
  return (
    <section
      aria-label={`${state.speciesProfile.name} Breeding Calendar`}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl max-sm:px-0.5 max-sm:py-1 sm:p-6 space-y-5"
    >
      <BreedingCalendarPanelPart1 state={state} />
      <BreedingCalendarPanelPart2 state={state} />
      <BreedingCalendarPanelPart3 state={state} />
      <BreedingCalendarPanelPart4 state={state} />
    </section>
  );
}
