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
 * separates sample data from the user's own.
 */

import { describe, expect, it } from 'vitest';
import { buildEmptyShellSnapshot, type WorkspaceSnapshot } from '../models';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import { evaluateSetupState } from '../onboarding';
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
    expect(state.needsGettingStarted).toBe(false);
  });
});
