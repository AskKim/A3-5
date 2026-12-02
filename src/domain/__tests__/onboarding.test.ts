/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Setup-state classifier: pristine, sample-only, mixed and completed workspaces.
 */

import { describe, expect, it } from 'vitest';
import { buildEmptyShellSnapshot, type WorkspaceSnapshot } from '../models';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import {
  buildSetupCompletionPatch,
  collectSampleSpeciesNames,
  countSampleRecords,
  countWorkspaceRecords,
  evaluateSampleSizeBudget,
  evaluateSetupState,
  hasCompletedSetup,
  selectPresetSpeciesProfiles,
} from '../onboarding';

function emptyWorkspace(): WorkspaceSnapshot {
  return buildEmptyShellSnapshot();
}

describe('evaluateSetupState', () => {
  it('treats the empty shell as a pristine first run', () => {
    const state = evaluateSetupState(emptyWorkspace());
    expect(state.isPristineWorkspace).toBe(true);
    expect(state.needsGettingStarted).toBe(true);
    expect(state.hasCompletedSetup).toBe(false);
    expect(state.sampleRecordCount).toBe(0);
    expect(state.sampleAnimalCount).toBe(0);
    expect(state.realRecordCount).toBe(0);
    expect(state.sampleSpeciesNames).toEqual([]);
  });

  it('does not re-prompt for a sample-only workspace, and reports its counts', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const state = evaluateSetupState(snapshot);
    expect(state.needsGettingStarted).toBe(false);
    expect(state.isPristineWorkspace).toBe(false);
    expect(state.sampleAnimalCount).toBe(snapshot.animals.length);
    expect(state.sampleRecordCount).toBeGreaterThan(snapshot.animals.length);
    expect(state.realRecordCount).toBe(0);
    expect(state.sampleSpeciesNames.length).toBeGreaterThan(1);
    expect(state.sampleSpeciesNames).toContain('Rabbit');
  });

  it('counts a real animal as real data and keeps the sample counts separate', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    snapshot.animals = [
      ...snapshot.animals,
      {
        ...snapshot.animals[0],
        id: 'animal-real-1',
        name: 'Real One',
        isSampleTesting: false,
      },
    ];
    const state = evaluateSetupState(snapshot);
    expect(state.realRecordCount).toBeGreaterThan(0);
    expect(state.sampleAnimalCount).toBe(snapshot.animals.length - 1);
    expect(state.needsGettingStarted).toBe(false);
  });

  it('stays quiet once setup was completed, even on an empty workspace', () => {
    const snapshot = emptyWorkspace();
    snapshot.settings.setupCompletedAt = '2026-12-02T00:00:00.000Z';
    snapshot.settings.initialWorkspaceMode = 'empty';
    const state = evaluateSetupState(snapshot);
    expect(state.hasCompletedSetup).toBe(true);
    expect(state.needsGettingStarted).toBe(false);
    expect(state.initialWorkspaceMode).toBe('empty');
  });

  it('treats the legacy workspace-name prompt as completed for returning users', () => {
    const snapshot = emptyWorkspace();
    snapshot.settings.workspaceNameOnboarded = true;
    expect(hasCompletedSetup(snapshot.settings)).toBe(true);
    expect(evaluateSetupState(snapshot).needsGettingStarted).toBe(false);
  });

  it('does not keep prompting after an imported backup marks the workspace onboarded', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    snapshot.settings.workspaceNameOnboarded = true;
    expect(evaluateSetupState(snapshot).needsGettingStarted).toBe(false);
  });
});

describe('countSampleRecords / countWorkspaceRecords', () => {
  it('counts every sample row once and the whole workspace consistently', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const sample = countSampleRecords(snapshot);
    expect(sample).toBeGreaterThan(0);
    expect(countWorkspaceRecords(snapshot)).toBeGreaterThanOrEqual(sample);
    expect(countSampleRecords(emptyWorkspace())).toBe(0);
  });

  it('lists the species that still hold sample rows', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const names = collectSampleSpeciesNames(snapshot);
    expect(names.length).toBeGreaterThan(0);
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length);
  });
});

describe('buildSetupCompletionPatch', () => {
  it('trims the name and stamps the choice', () => {
    expect(
      buildSetupCompletionPatch({
        workspaceName: '  Copper Creek  ',
        mode: 'sample',
        completedAtIso: '2026-12-02T01:02:03.000Z',
      })
    ).toEqual({
      workspaceName: 'Copper Creek',
      workspaceNameOnboarded: true,
      setupCompletedAt: '2026-12-02T01:02:03.000Z',
      initialWorkspaceMode: 'sample',
    });
  });

  it('falls back to the default name when the field is blank', () => {
    expect(
      buildSetupCompletionPatch({
        workspaceName: '   ',
        mode: 'empty',
        completedAtIso: '2026-12-02T00:00:00.000Z',
      }).workspaceName
    ).toBe('My Workspace');
  });
});

describe('evaluateSampleSizeBudget', () => {
  it('reports the sample herd over a Tier 1 budget and names both numbers', () => {
    const budget = evaluateSampleSizeBudget(2192, 1000);
    expect(budget.overBudget).toBe(true);
    expect(budget.excessRecords).toBe(1192);
    expect(budget.message).toContain('2,192');
    expect(budget.message).toContain('1,000');
  });

  it('is quiet when the sample fits or the tier sets no limit', () => {
    expect(evaluateSampleSizeBudget(2192, 25000).overBudget).toBe(false);
    expect(evaluateSampleSizeBudget(2192, null).overBudget).toBe(false);
  });
});

describe('selectPresetSpeciesProfiles', () => {
  it('keeps only the chosen presets and every custom species', () => {
    const snapshot = emptyWorkspace();
    snapshot.speciesProfiles = [
      ...snapshot.speciesProfiles,
      {
        ...snapshot.speciesProfiles[0],
        id: 'species-custom',
        name: 'Test Custom Species',
      },
    ];
    const kept = selectPresetSpeciesProfiles(snapshot, ['Rabbit']);
    expect(kept.map((sp) => sp.name)).toEqual(['Rabbit', 'Test Custom Species']);
  });

  it('keeps every species when the selection is empty', () => {
    const snapshot = emptyWorkspace();
    expect(selectPresetSpeciesProfiles(snapshot, [])).toHaveLength(snapshot.speciesProfiles.length);
  });
});
