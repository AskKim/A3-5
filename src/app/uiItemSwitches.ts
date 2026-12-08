/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A central list for small, one-off UI items that do not belong to any module
 * (such as incidental tools on Settings or Development). Giving each one an id, a location and a
 * one-line description keeps them visible on the Hide Module Helper page so nothing gets buried
 * inside a component and forgotten.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * UI Item Switches (`@app/uiItemSwitches.ts`).
 *
 * Intentionally separate from `MODULE_STATUS` (`@app/moduleHiderIds.ts`): entries here are small
 * inline UI controls inside staying screens (not standalone modules, routes or build payloads), so
 * they never trigger `verify:module-hidability`, `verify:changelog-modules` or
 * `verify:hidden-omission`.
 *
 * Callers gate a registered one-off control with `isUiItemEnabled('<id>')`. Unregistered ids
 * default to `true` so a typo or removed entry never silently hides an unrelated control.
 */

/** Switch state for a tracked one-off UI item. */
export type UiItemSwitchStatus = 'active' | 'hidden';

/** Metadata and switch state for one tracked UI item. */
export interface UiItemSwitchSpec {
  /** Screen or component where this item lives, e.g. `Development` or `Settings`. */
  readonly where: string;
  /** Plain-language summary of what the item does so it stays recognizable years later. */
  readonly description: string;
  /** `active` shows the item; `hidden` suppresses it at runtime. */
  readonly status: UiItemSwitchStatus;
}

/** One registered UI item row with its id. */
export interface UiItemSwitchRow extends UiItemSwitchSpec {
  readonly id: string;
}

/**
 * Central registry of module-less one-off UI item switches.
 *
 * Flipping `status` to `'hidden'` hides the control wherever `isUiItemEnabled('<id>')` is checked,
 * while keeping it listed on the Hide Module Helper page so it cannot be forgotten.
 */
export const UI_ITEM_SWITCHES: Readonly<Record<string, UiItemSwitchSpec>> = Object.freeze({});

/**
 * Whether a tracked one-off UI item should be rendered.
 *
 * Defaults to `true` when `id` is not registered, and reads `UI_ITEM_SWITCHES` by default so
 * unit tests can pass a custom map without mutating the frozen registry.
 */
export function isUiItemEnabled(
  id: string,
  switches: Readonly<Record<string, UiItemSwitchSpec>> = UI_ITEM_SWITCHES
): boolean {
  const entry = switches[id];
  return entry ? entry.status !== 'hidden' : true;
}

/** Every registered UI item switch, sorted alphabetically by id. */
export function listUiItemSwitches(
  switches: Readonly<Record<string, UiItemSwitchSpec>> = UI_ITEM_SWITCHES
): readonly UiItemSwitchRow[] {
  return Object.keys(switches)
    .sort((a, b) => a.localeCompare(b))
    .map((id) => ({ id, ...switches[id] }));
}

/** Summary counts for the Hide Module Helper header. */
export function summarizeUiItemSwitches(
  rows: readonly UiItemSwitchRow[] = listUiItemSwitches()
): { readonly total: number; readonly active: number; readonly hidden: number } {
  const hidden = rows.filter((row) => row.status === 'hidden').length;
  return {
    total: rows.length,
    active: rows.length - hidden,
    hidden,
  };
}

/** Formats a key as a valid JS object property name. */
function uiItemKey(id: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(id) ? id : `'${id}'`;
}

/**
 * Copyable `UI_ITEM_SWITCHES` block matching `src/app/uiItemSwitches.ts`.
 */
export function buildUiItemSwitchesSnippet(
  rows: readonly UiItemSwitchRow[] = listUiItemSwitches()
): string {
  if (rows.length === 0) {
    return [
      '// src/app/uiItemSwitches.ts — add an entry or flip status to hide a one-off UI item.',
      'export const UI_ITEM_SWITCHES: Readonly<Record<string, UiItemSwitchSpec>> = Object.freeze({',
      "  // 'example-tool': { where: 'Development', description: 'What it does', status: 'active' },",
      '});',
    ].join('\n');
  }
  return [
    '// src/app/uiItemSwitches.ts — paste over UI_ITEM_SWITCHES, then flip status to hide an item.',
    'export const UI_ITEM_SWITCHES: Readonly<Record<string, UiItemSwitchSpec>> = Object.freeze({',
    ...rows.map(
      (row) =>
        `  ${uiItemKey(row.id)}: { where: ${JSON.stringify(row.where)}, description: ${JSON.stringify(row.description)}, status: '${row.status}' },`
    ),
    '});',
  ].join('\n');
}
