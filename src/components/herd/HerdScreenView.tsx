/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's view render: composes the filter bar, list, profile panel and overlays.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calls `renderHerdScreenView` with the `useHerdScreenView` state.
 */
import { useHerdScreenView } from './herdScreenView/useHerdScreenView';
import { HerdPendingDraftBanner } from './herdScreenView/HerdPendingDraftBanner';
import { ResumePositionRibbon } from './herdScreenView/ResumePositionRibbon';
import { HerdProfilePanel } from './herdScreenView/HerdProfilePanel';
import { HerdFilterBar } from './herdScreenView/HerdFilterBar';
import { HerdToolbarActions } from './herdScreenView/HerdToolbarActions';
import { HerdListHeader } from './herdScreenView/HerdListHeader';
import { HerdBulkActionBarSection } from './herdScreenView/HerdBulkActionBarSection';
import { HerdListCardSection } from './herdScreenView/HerdListCardSection';
import { HerdOverlaysSection } from './herdScreenView/HerdOverlaysSection';

export function renderHerdScreenView(...args: Parameters<typeof useHerdScreenView>) {
  const v = useHerdScreenView(...args);
  return (
    <div className="space-y-0.5 sm:space-y-5 max-sm:-mt-[15px] max-sm:flex max-sm:flex-col max-sm:gap-2 max-sm:space-y-0">
      <ResumePositionRibbon v={v} />
      <HerdPendingDraftBanner v={v} />
      {v.activeAnimal ? (
        <HerdProfilePanel v={v} />
      ) : (
        <>
          <div className="max-sm:contents flex flex-col lg:flex-row lg:flex-wrap lg:items-center justify-between gap-2 lg:gap-3">
            <HerdFilterBar v={v} />
            <HerdToolbarActions v={v} />
          </div>
          <HerdListHeader v={v} />
          <HerdBulkActionBarSection v={v} />
          <HerdListCardSection v={v} />
        </>
      )}
      <HerdOverlaysSection v={v} />
    </div>
  );
}
