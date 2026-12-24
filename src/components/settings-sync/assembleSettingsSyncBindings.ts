/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Joins the props and every sub-hook part into the one settings bindings object.
 * PART 2 — FOR AI / DEVELOPERS: Return-object assembly for `useSettingsSyncBindings`.
 */

export function assembleSettingsSyncBindings<
  TProps extends object,
  TCore extends object,
  TCalendar extends object,
  TGoogle extends object,
  TPrefs extends object,
  TNav extends object,
  TView extends object,
>(
  props: TProps,
  core: TCore,
  calendar: TCalendar,
  google: TGoogle,
  preferences: TPrefs,
  navigation: TNav,
  view: TView
) {
  return { ...props, ...core, ...calendar, ...google, ...preferences, ...navigation, ...view };
}
