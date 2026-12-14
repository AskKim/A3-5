/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets a screen ask what this device can handle, without reaching into the phone-specific code itself.
 * PART 2 — FOR AI / DEVELOPERS:
 * Device capability detection capability port.
 *
 * The browser implementation stays in `src/storage/deviceCapabilityDetector`; the app layer owns that edge, so UI
 * components depend on this contract instead of importing a storage singleton directly. A host
 * shell or a test can substitute its own implementation at the composition layer without touching
 * the components.
 */
export * from '../../storage/deviceCapabilityDetector';

import { describeDatabaseLane, getDatabaseLane } from '../../storage/databaseStore';

/**
 * The one line a device card shows for the database lane the app is on, in plain words.
 *
 * The card may not import the storage layer itself (`verify:layers`), so it asks this port, which is
 * the same door it already uses for the rest of the device facts.
 */
export function describeDatabaseLaneForDevice(): string {
  return describeDatabaseLane(getDatabaseLane());
}
