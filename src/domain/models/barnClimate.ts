/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shapes for optional barn temperature logs and user-set alert thresholds.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * UI-free record types only. No species thresholds or medical limits are defined here.
 */

/** Temperature unit chosen by the user for a barn log or threshold. */
export type BarnTemperatureUnit = '°F' | '°C';

/** One optional barn temperature and condition log entry. */
export interface BarnTemperatureLog {
  /** Calendar date in `YYYY-MM-DD` form. */
  date: string;
  minTemp?: number;
  maxTemp?: number;
  unit: BarnTemperatureUnit;
  note: string;
}

/** User-editable alert levels. Absent levels never alert; there are no built-in numbers. */
export interface BarnTemperatureAlertThresholds {
  unit: BarnTemperatureUnit;
  highTemp?: number;
  lowTemp?: number;
}
