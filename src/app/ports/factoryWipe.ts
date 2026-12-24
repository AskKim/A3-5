/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one door a screen uses to throw the app's browser data away and open the
 * first-run screen. Both the Settings page and the Storage Stress page call this same door.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App port for the factory wipe (`@app/ports/factoryWipe`).
 *
 * `verify:layers` refuses a component that imports the storage layer, so the two buttons reach the
 * wipe through here. There is one implementation (`src/storage/factoryWipe.ts`), one report and one
 * reload rule: a later placement adds a button, not a second wipe.
 *
 * The reload goes to the build's base path with no query and no hash. The app's routes live in the
 * query string and in prerendered paths, so reloading the current URL could land on a deep link that
 * the keeper was on when the workspace was wiped. The base path is the landing page, which is where
 * the first-run wizard lives (`FIRST_RUN_WIZARD_ROUTE`).
 */

import { wipeAppOriginStorage, type FactoryWipeReport } from '../../storage/factoryWipe';

export type { FactoryWipeReport };

/**
 * Throws away every store this app keeps in this browser origin.
 *
 * The caller must read the report: a non-empty `failures` list means the app was not fully reset and
 * must not be described as reset.
 */
export function wipeEverythingInThisBrowser(): Promise<FactoryWipeReport> {
  return wipeAppOriginStorage();
}

/** Opens the app's landing path, where a cleared install shows its first-run wizard. */
export function reloadToFirstRun(): void {
  const env = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env;
  const base = env?.BASE_URL && env.BASE_URL.trim() !== '' ? env.BASE_URL : '/';
  try {
    window.location.replace(base);
  } catch {
    // A context that refuses navigation (a test harness, a native shell) gets the plain reload.
    window.location.reload();
  }
}
