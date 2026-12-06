/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Badge inspector. One switch, kept off for everyone else, prints the module id in the corner of a screen or panel so an unfinished screen can be spotted and hidden before a release.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module Badge Inspector (`@components/ModuleBadgeInspector`).
 *
 * The badge is an inspection aid, not a control: it renders the exact `AppModuleId` in a small
 * corner pill and never changes what a screen does. It is off by default and remembered in
 * `localStorage` under one versioned key, so it survives a reload on the owner's device without
 * ever reaching a record, a backup or another user.
 *
 * - `ModuleBadge` is the one renderer. `placement: 'screen'` pins the pill to the viewport corner
 *   (it cannot disturb a screen's layout), `placement: 'panel'` pins it to the top-right of a
 *   `relative` panel container, and `placement: 'inline'` flows it into a header row so a panel
 *   whose corner already holds a control stays readable.
 * - The id is read from the registry's leaf list (`@app/moduleHiderIds`), so a shell route that is
 *   not a module (`home`, `settings`, `development`) renders no badge at all instead of inventing
 *   an id.
 * - The preference lives in a module-level store with `useSyncExternalStore`, because the shell
 *   that mounts the screens (`src/App.tsx`) is boot-entry locked: a provider there is not an
 *   option, and a plain React context would need one.
 *
 * Badges attach only at screen, tab and hideable-panel boundaries. An individual animal-profile
 * field never carries one — the list can be scanned from the corners instead of read field by
 * field.
 */

import { useCallback, useSyncExternalStore } from 'react';
import type { AppModuleId } from '../app/moduleHiderIds';
import { CONTENT_MODULE_IDS, FRAMEWORK_MODULE_IDS } from '../app/moduleHiderIds';

/** One versioned key: a stale value is ignored on read rather than migrated. */
export const MODULE_BADGE_STORAGE_KEY = 'pedigree.moduleBadges.v1';

/**
 * Every id a badge may print. Read from the dependency-free leaf so this file can stay in the boot
 * graph without pulling `@engine/*` in with it.
 */
const APP_MODULE_ID_SET: ReadonlySet<string> = new Set<string>([
  ...FRAMEWORK_MODULE_IDS,
  ...CONTENT_MODULE_IDS,
]);

/** Whether a route id is a registered module id, and therefore badgeable. */
export function isAppModuleId(id: string): id is AppModuleId {
  return APP_MODULE_ID_SET.has(id);
}

type BadgeListener = () => void;

const listeners = new Set<BadgeListener>();

let cachedEnabled: boolean | null = null;

/**
 * Reads the stored switch. A blocked or corrupt storage answers `false`: the inspector is a
 * convenience, and its failure must never be the thing that breaks a screen.
 */
export function readModuleBadgeEnabled(): boolean {
  if (cachedEnabled !== null) return cachedEnabled;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    cachedEnabled = window.localStorage.getItem(MODULE_BADGE_STORAGE_KEY) === '1';
    return cachedEnabled;
  } catch {
    // Absence is the answer: blocked or corrupt storage reads as "inspector off".
    return false;
  }
}

function notify(): void {
  for (const listener of listeners) listener();
}

/** Writes the switch and tells every mounted badge about it. */
export function setModuleBadgeEnabled(enabled: boolean): void {
  cachedEnabled = enabled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MODULE_BADGE_STORAGE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // Remembering the switch across reloads is the whole loss; the run still toggles in place.
  }
  notify();
}

/** Subscribes to the switch; returns the unsubscribe the store contract expects. */
export function subscribeModuleBadgeEnabled(listener: BadgeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current value, for `useSyncExternalStore` and for a one-off read. */
export function getModuleBadgeEnabled(): boolean {
  return readModuleBadgeEnabled();
}

/** Test-only: forget the cached value so the next read comes from storage again. */
export function resetModuleBadgeCache(): void {
  cachedEnabled = null;
}

/**
 * The badge switch and its setter, shared by the Admin toggle and every badge on screen.
 *
 * @returns `[enabled, setEnabled]`
 */
export function useModuleBadgeEnabled(): readonly [boolean, (next: boolean) => void] {
  const enabled = useSyncExternalStore(
    subscribeModuleBadgeEnabled,
    getModuleBadgeEnabled,
    () => false
  );
  const setEnabled = useCallback((next: boolean) => setModuleBadgeEnabled(next), []);
  return [enabled, setEnabled] as const;
}

interface ModuleBadgeProps {
  /** The exact `AppModuleId` the container belongs to. */
  readonly moduleId: string;
  /**
   * Where the pill sits. `screen` is fixed to the viewport corner so it can never move a screen's
   * layout; `panel` sits in the top-right of a container that is already `relative`; `inline`
   * leaves the pill in the flow, for a header whose own top-right corner already holds a button.
   */
  readonly placement?: 'screen' | 'panel' | 'inline';
}

/**
 * The pill. Renders nothing while the inspector is off, and nothing for a shell route that is not a
 * registered module — a badge that invented an id would teach the owner the wrong word to hide.
 */
export function ModuleBadge({ moduleId, placement = 'panel' }: ModuleBadgeProps) {
  const [enabled] = useModuleBadgeEnabled();
  if (!enabled || !isAppModuleId(moduleId)) return null;

  const position =
    placement === 'screen'
      ? 'fixed left-2 bottom-24 z-40 sm:bottom-2'
      : placement === 'inline'
        ? ''
        : 'absolute right-1 top-1 z-10';

  return (
    <span
      data-module-badge={moduleId}
      aria-hidden="true"
      className={`pointer-events-none ${position} inline-flex items-center rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-[var(--workspace-ink)] shadow-sm`}
    >
      {moduleId}
    </span>
  );
}
