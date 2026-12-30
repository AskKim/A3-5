/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calm "Today's Wrap-Up" button on the species dashboard. It opens the
 * summary sheet only when the keeper presses it; nothing opens by itself.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-84 launcher. The sheet lives in `DailyBarnWrapUpSheet.tsx`, loaded on demand through dynamic
 * `import()` and excluded from the service-worker precache, so the dashboard button adds no
 * summary code to the install bundle. Opening the sheet only reads the data already on the dashboard.
 */
import { lazy, Suspense, useState } from 'react';
import type { SpeciesDashboardState } from './useSpeciesDashboardState';
import { QUIET_BUTTON_CLASS } from './dashboardClasses';

const WrapUpSheet = lazy(() => import('../DailyBarnWrapUpSheet'));

export function TodaysWrapUpLauncher({ state }: { state: SpeciesDashboardState }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`min-h-11 min-w-11 ${QUIET_BUTTON_CLASS}`}
      >
        Today's Wrap-Up
      </button>
      {open && (
        <Suspense fallback={null}>
          <WrapUpSheet state={state} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
