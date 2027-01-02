/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks barn temperature logs, backup restore, user-set thresholds and seasonal edits.
 * PART 2 — FOR AI / DEVELOPERS: Pure domain coverage for T5-05a/T5-05b.
 */
import { describe, expect, it } from 'vitest';
import {
  convertBarnTemperature,
  evaluateBarnTemperatureAlerts,
  normalizeBarnTemperatureAlertThresholds,
  normalizeBarnTemperatureLogs,
} from '../barnClimate';
import {
  SEASONAL_TASK_PACKS,
  editSeasonalPackItem,
  planSeasonalPackTasks,
} from '../seasonalTaskPacks';
import { buildEmptyShellSnapshot } from '../models';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJson } from '../syncAndExports';

describe('barn temperature logs and alerts', () => {
  it('normalizes valid log records and drops bad dates or units', () => {
    const logs = normalizeBarnTemperatureLogs([
      { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: '  North wall hot  ' },
      { date: '2026-02-30', minTemp: 10, maxTemp: 20, unit: '°F', note: 'bad date' },
      { date: '2026-07-05', unit: 'K', note: 'bad unit' },
      { date: '2026-07-06', minTemp: 12, unit: '°C', note: 'Cool morning' },
      null,
    ]);
    expect(logs).toEqual([
      { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: 'North wall hot' },
      { date: '2026-07-06', minTemp: 12, unit: '°C', note: 'Cool morning' },
    ]);
  });

  it('does not invent thresholds and evaluates only user-set high/low levels', () => {
    expect(normalizeBarnTemperatureAlertThresholds({})).toBeUndefined();
    expect(evaluateBarnTemperatureAlerts({ maxTemp: 110, unit: '°F' }, undefined)).toEqual({
      high: false,
      low: false,
    });

    const thresholds = normalizeBarnTemperatureAlertThresholds({
      unit: '°F',
      highTemp: 85,
      lowTemp: 32,
    });
    expect(thresholds).toEqual({ unit: '°F', highTemp: 85, lowTemp: 32 });
    expect(
      evaluateBarnTemperatureAlerts({ minTemp: 30, maxTemp: 86, unit: '°F' }, thresholds)
    ).toEqual({ high: true, low: true });
    expect(
      evaluateBarnTemperatureAlerts({ minTemp: 33, maxTemp: 84, unit: '°F' }, thresholds)
    ).toEqual({ high: false, low: false });

    // A °C reading compares correctly against a °F threshold set by the user.
    expect(convertBarnTemperature(30, '°C', '°F')).toBe(86);
    expect(
      evaluateBarnTemperatureAlerts({ maxTemp: 30, unit: '°C' }, { unit: '°F', highTemp: 85 })
    ).toEqual({ high: true, low: false });
  });

  it('keeps barn temperature logs and thresholds through a JSON backup and restore', () => {
    const snapshot = buildEmptyShellSnapshot();
    snapshot.settings.barnTemperatureLogs = [
      { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: 'North wall hot' },
      { date: '2026-12-20', minTemp: -4, maxTemp: 8, unit: '°C', note: 'Waterers iced over' },
    ];
    snapshot.settings.barnTemperatureAlertThresholds = { unit: '°F', highTemp: 85, lowTemp: 32 };

    const restored = parseWorkspaceBackupJson(
      exportWorkspaceBackupJson(snapshot),
      snapshot.settings
    );

    expect(restored.settings.barnTemperatureLogs).toEqual(snapshot.settings.barnTemperatureLogs);
    expect(restored.settings.barnTemperatureAlertThresholds).toEqual({
      unit: '°F',
      highTemp: 85,
      lowTemp: 32,
    });
  });
});

describe('editable seasonal checklist templates', () => {
  it('edits one item without mutating the shared template and plans the edited pack', () => {
    const original = SEASONAL_TASK_PACKS[0];
    const edited = editSeasonalPackItem(original, 0, 'Check all water lines and bowls');
    expect(original.items[0].title).toBe('Check waterers and heated bowls');
    expect(edited.items[0].title).toBe('Check all water lines and bowls');

    const skipped = editSeasonalPackItem(edited, 1, '   ');
    expect(skipped.items[1].title).toBe('   ');
    const plan = planSeasonalPackTasks(
      skipped.id,
      [],
      'Goat',
      '2026-12-30',
      skipped
    );
    expect(plan.toCreate.map((item) => item.title)).toContain('Check all water lines and bowls');
    expect(plan.toCreate).toHaveLength(5);
  });
});
