/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The repeat rules for chores travel in settings; these tests hold the cleaning and merging rules.
 */
import { describe, expect, it } from 'vitest';
import {
  hydrateRecurringChoreDaysFromSettings,
  mergeRecurringChoreDaysMaps,
  sanitizeRecurringChoreDays,
} from '../recurringChoreBackup';

describe('sanitizeRecurringChoreDays', () => {
  it('keeps positive whole-day rules and drops everything else', () => {
    expect(
      sanitizeRecurringChoreDays({
        'task-a': 7,
        'task-b': 0,
        'task-c': -2,
        'task-d': 1.5,
        'task-e': '3',
        '': 5,
      })
    ).toEqual({ 'task-a': 7 });
  });

  it('returns an empty map for a missing or non-object value', () => {
    expect(sanitizeRecurringChoreDays(undefined)).toEqual({});
    expect(sanitizeRecurringChoreDays(null)).toEqual({});
    expect(sanitizeRecurringChoreDays([1, 2])).toEqual({});
    expect(sanitizeRecurringChoreDays('nope')).toEqual({});
  });
});

describe('mergeRecurringChoreDaysMaps', () => {
  it('keeps a saved rule the device has lost and the device rule for the same task', () => {
    expect(mergeRecurringChoreDaysMaps({ 'task-a': 7, 'task-b': 14 }, { 'task-b': 21 })).toEqual({
      'task-a': 7,
      'task-b': 21,
    });
  });
});

describe('hydrateRecurringChoreDaysFromSettings', () => {
  it('returns the saved rules when no storage is readable', () => {
    expect(hydrateRecurringChoreDaysFromSettings({ 'task-a': 7 })).toEqual({ 'task-a': 7 });
    expect(hydrateRecurringChoreDaysFromSettings(undefined)).toEqual({});
  });
});
