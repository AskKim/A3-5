/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two recovery links shown on a rescue or error screen: open the Developer
 * page for the help tools, or reopen the app in Read-Only Safe Mode where saves are off.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared `DeveloperRescueLink` component, re-exported from `WipedStorageRecoveryModal.tsx` and
 * lazy-loaded by the crash and development error boundaries. Both links stay on the device.
 */
import { routeHrefFor } from '@domain/routePaths';

/** Link from any rescue/recovery screen to the Developer page, where the help tools live. */
export function DeveloperRescueLink() {
  const base = import.meta.env.BASE_URL || '/';
  return (
    <p className="text-xs space-y-1">
      <span>
        <a
          href={routeHrefFor('development', base)}
          className="underline font-semibold inline-flex min-h-11 items-center"
        >
          Open the Rescue Toolbox
        </a>{' '}
        — it stays on your device, and help tools live there.
      </span>
      <br />
      <span>
        <a
          href={`${routeHrefFor('home', base)}?safe=1`}
          className="underline font-semibold inline-flex min-h-11 items-center"
        >
          Open in Read-Only Safe Mode
        </a>{' '}
        — saves are off while you browse and export.
      </span>
    </p>
  );
}
