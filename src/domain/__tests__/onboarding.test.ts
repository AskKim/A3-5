/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Getting Started question may only be asked once, and only of a
 * workspace that holds nothing. These tests pin the four states that matter: brand new (no records
 * at all), an existing sample workspace (grandfathered, no prompt, samples still labelled), a mixed
 * workspace (sample rows plus one real animal — never pristine), and one that already finished
 * setup or arrived as an import.
 * PART 2 — FOR AI / DEVELOPERS: `evaluateSetupState()` is a pure read over `WorkspaceSnapshot`, so
 * the cases are built from the real snapshot builders rather than hand-written fixtures wherever
 * that is possible; only the mixed cases add a record, because `seed-` ids are the only thing that
 * separates sample data from the user's own. */

import { describe, expect, it } from 'vitest';
import { buildEmptyShellSnapshot, type WorkspaceSnapshot } from '../models';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import {
  buildSetupCompletionPatch,
  collectSampleSpeciesNames,
  countSampleRecords,
  evaluateSampleSizeBudget,
  evaluateSetupState,
  selectPresetSpeciesProfiles,
} from '../onboarding';
import { makeAnimal } from './testFixtures';

function withSettings(
  snapshot: WorkspaceSnapshot,
  overrides: Partial<WorkspaceSnapshot['settings']>
): WorkspaceSnapshot {
  return { ...snapshot, settings: { ...snapshot.settings, ...overrides } };
}

describe('evaluateSetupState', () => {
  it('asks a brand-new empty workspace to get started', () => {
    const state = evaluateSetupState(buildEmptyShellSnapshot());

    expect(state.isPristineWorkspace).toBe(true);
    expect(state.sampleRecordCount).toBe(0);
    expect(state.sampleAnimalCount).toBe(0);
    expect(state.sampleSpeciesNames).toEqual([]);
    expect(state.realRecordCount).toBe(0);
    expect(state.needsGettingStarted).toBe(true);
  });

  it('grandfathers an existing sample-only workspace instead of re-prompting it', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const state = evaluateSetupState(snapshot);

    expect(state.isPristineWorkspace).toBe(true);
    expect(state.sampleAnimalCount).toBe(snapshot.animals.length);
    expect(state.sampleRecordCount).toBeGreaterThanOrEqual(snapshot.animals.length);
    expect(state.sampleSpeciesNames.length).toBeGreaterThan(0);
    expect(state.sampleSpeciesNames.every((name) => name.trim().length > 0)).toBe(true);
    // Sample records exist, so this is somebody's existing install: Home shows the sample strip,
    // not the setup screen.
    expect(state.needsGettingStarted).toBe(false);
  });

  it('treats a real animal beside the sample herd as the end of onboarding', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const mixed: WorkspaceSnapshot = {
      ...snapshot,
      animals: [...snapshot.animals, makeAnimal('user-animal-1', { name: 'My First Doe' })],
    };
    const state = evaluateSetupState(mixed);

    expect(state.isPristineWorkspace).toBe(false);
    expect(state.realRecordCount).toBeGreaterThanOrEqual(1);
    expect(state.sampleRecordCount).toBeGreaterThan(0);
    expect(state.needsGettingStarted).toBe(false);
  });

  it('never re-prompts an imported backup, which arrives with onboarded settings', () => {
    const imported = withSettings(buildEmptyShellSnapshot(), { workspaceNameOnboarded: true });
    const state = evaluateSetupState(imported);

    expect(state.isPristineWorkspace).toBe(true);
    expect(state.needsGettingStarted).toBe(false);
  });

  it('never re-prompts a workspace that finished setup, even when it starts empty', () => {
    const completed = withSettings(buildEmptyShellSnapshot(), {
      setupCompletedAt: '2026-12-02T05:00:00.000Z',
      initialWorkspaceMode: 'empty',
      workspaceNameOnboarded: true,
    });
    const state = evaluateSetupState(completed);

    expect(state.needsGettingStarted).toBe(false);
  });

  it('keeps an existing workspace out of setup after its first records are deleted', () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const cleaned: WorkspaceSnapshot = {
      ...snapshot,
      animals: snapshot.animals.filter((animal) => !animal.id.startsWith('seed-')),
      breedings: snapshot.breedings.filter((breeding) => !breeding.id.startsWith('seed-')),
      cages: snapshot.cages.filter((cage) => !cage.id.startsWith('seed-')),
      tasks: snapshot.tasks.filter((task) => !task.id.startsWith('seed-')),
      careLogs: snapshot.careLogs.filter((log) => !log.id.startsWith('seed-')),
    };
    const state = evaluateSetupState(cleaned);

    // Records are gone, but this is not a brand-new workspace, so setup must not ask again.
    expect(state.needsGettingStarted).toBe(false);
  });

  it('counts a custom species and a species memo as real data, not sample data', () => {
    const snapshot = buildEmptyShellSnapshot();
    const custom: WorkspaceSnapshot = {
      ...snapshot,
      speciesProfiles: [
        ...snapshot.speciesProfiles,
        { ...snapshot.speciesProfiles[0], name: 'Emu', memoText: 'Registered herd' },
      ],
    };
    const state = evaluateSetupState(custom);

    expect(state.isPristineWorkspace).toBe(false);
    expect(state.realRecordCount).toBeGreaterThanOrEqual(2);
    expect(state.needsGettingStarted).toBe(false);  });
});

describe('sample-data helpers used by the Getting Started flow', () => {
  it('counts every sample row in one pass, independent of species', () => {
    const sample = buildFullPredefinedSampleSnapshot();
    expect(countSampleRecords(sample)).toBeGreaterThan(0);
    expect(countSampleRecords(buildEmptyShellSnapshot())).toBe(0);
  });

  it('lists the species that still hold sample rows, without duplicates', () => {
    const names = collectSampleSpeciesNames(buildFullPredefinedSampleSnapshot());
    expect(names.length).toBeGreaterThan(0);
    expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(names.length);
  });

  it('reports a Tier 1 sample herd as over budget and names both numbers', () => {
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

  it('trims the workspace name and stamps the setup choice', () => {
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
    expect(
      buildSetupCompletionPatch({
        workspaceName: '   ',
        mode: 'empty',
        completedAtIso: '2026-12-02T00:00:00.000Z',
      }).workspaceName
    ).toBe('My Workspace');
  });

  it('keeps only the chosen presets and every custom species', () => {
    const snapshot = buildEmptyShellSnapshot();
    snapshot.speciesProfiles = [
      ...snapshot.speciesProfiles,
      { ...snapshot.speciesProfiles[0], id: 'species-custom', name: 'Test Custom Species' },
    ];
    const kept = selectPresetSpeciesProfiles(snapshot, ['Rabbit']);
    expect(kept.map((sp) => sp.name)).toEqual(['Rabbit', 'Test Custom Species']);
    expect(selectPresetSpeciesProfiles(snapshot, [])).toHaveLength(snapshot.speciesProfiles.length);
  });
});
