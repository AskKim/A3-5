/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The two sync modules ship `hidden`, and the shared Sync / Multi-Device panel leaves the release
 * with them. Suites that still drive that panel through the hub force both ids back on here, so the
 * panel's own behaviour stays covered in `npm run dev` and in this suite even though the release
 * build leaves it out. A test that asserts the hidden direction removes the id from the set instead.
 */

type IsModuleEnabled = typeof import('@engine/primitives/appConfig').isModuleEnabled;

/** Module ids the hub suites keep on; both sync modules by default. */
export const FORCED_ENABLED = new Set<string>(['p2p-sync', 'cloud-sync']);

/** Wraps the engine predicate so a forced id reads as enabled, whatever its shipped status is. */
export function withForcedEnabledModules(actual: IsModuleEnabled): IsModuleEnabled {
  return (config, id) => FORCED_ENABLED.has(id) || actual(config, id);
}
