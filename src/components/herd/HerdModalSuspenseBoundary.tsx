/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Wraps a lazily loaded herd modal so a slow network shows a labeled loader
 * instead of an empty screen, and a crash in the modal does not take the page down.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Route boundary + `Suspense` pair used by the modals `HerdScreen` opens. Moved verbatim on
 * 2026-12-02; the fallback markup and the `routeKey`/`routeLabel` wiring are unchanged.
 */
import React, { Suspense } from 'react';
import { RouteErrorBoundary, RouteLoadingFallback } from '@utils/lazyRoute';

export function HerdModalSuspenseBoundary({
  routeKey,
  label,
  onClose,
  children,
}: {
  routeKey: string;
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <RouteErrorBoundary routeKey={routeKey} routeLabel={label} onNavigateHome={onClose}>
      <Suspense
        fallback={
          <div className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center">
            <div className="w-full max-w-md">
              <RouteLoadingFallback label={label} />
            </div>
          </div>
        }
      >
        {children}
      </Suspense>
    </RouteErrorBoundary>
  );
}
