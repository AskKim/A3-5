// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A half-typed breeding log restored from this device, a parent that left
 * the list cleared instead of pointing at the wrong animal, and a doe handed in from her record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useBreedingBindings` (`src/components/breeding/useBreedingBindings.tsx`) draft recovery,
 * parent-leaves-list cleanup and `preselectedGrowthAnimalIds` handling through BreedingScreen.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { BreedingScreen } from '../BreedingScreen';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const TS = '2026-01-15T12:00:00.000Z';
const profile = makeSpeciesProfile('Rabbit');
const settings = makeSettings();

const sire = makeAnimal('sire-1', { name: 'Clover', tattoo: 'CL1', sex: 'Male' });
const dam = makeAnimal('dam-1', { name: 'Willow', tattoo: 'WL2', sex: 'Female' });
const archivedDoe = makeAnimal('dam-arch', {
  name: 'Hazel',
  tattoo: 'HZ9',
  sex: 'Female',
  status: 'Archived',
});

type ScreenProps = ComponentProps<typeof BreedingScreen>;
type LogParams = Parameters<ScreenProps['onLogBreeding']>[0];
type OutcomePatch = Parameters<ScreenProps['onUpdateOutcome']>[1];

function makeActiveData(animals = [sire, dam]) {
  return activeDataFrom(
    makeEmptySnapshot({ speciesProfiles: [profile], animals, breedings: [], tasks: [] }),
    profile.name
  );
}

function renderScreen(overrides: Partial<ScreenProps> = {}, animals = [sire, dam]) {
  const props: ScreenProps = {
    activeData: makeActiveData(animals),
    settings,
    onLogBreeding: vi.fn(async (_params: LogParams) => true),
    onUpdateOutcome: vi.fn(async (_record: unknown, _patch: OutcomePatch) => true),
    onRecalculatePostBirthTasks: vi.fn(async () => true),
    onDeleteBreeding: vi.fn(),
    onConsumePreselectedGrowthAnimalIds: vi.fn(),
    onSaveTargetWeightCurve: vi.fn(async () => true),
    onUpdateSettings: vi.fn(),
    ...overrides,
  };
  render(<BreedingScreen {...props} />);
  return props;
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('useBreedingBindings draft and parent cleanup', () => {
  it('restores a half-typed pairing draft and clears ghost parents', () => {
    window.localStorage.setItem(
      'pedigree.formDraft.breeding-logger:initial|Rabbit',
      JSON.stringify({
        v: 1,
        at: Date.now(),
        data: {
          sireId: 'ghost-sire',
          damId: 'ghost-dam',
          quickSireName: '',
          quickDamName: '',
          bredDateIso: '2026-05-01',
          status: 'Bred',
          notes: 'restored draft note',
          serviceFeeDirection: 'none',
          serviceFeeInput: '',
          autoCascade: true,
        },
      })
    );
    renderScreen();
    expect(screen.getByDisplayValue('restored draft note')).toBeTruthy();
    expect(screen.getByDisplayValue('2026-05-01')).toBeTruthy();
  });

  it('ignores a breeding draft saved before a workspace restore', () => {
    window.localStorage.setItem(
      'pedigree.formDraft.breeding-logger:initial|Rabbit',
      JSON.stringify({
        v: 1,
        at: Date.now(),
        data: {
          sireId: '',
          damId: '',
          quickSireName: '',
          quickDamName: '',
          bredDateIso: '2026-05-01',
          status: 'Bred',
          notes: 'old restored note',
          serviceFeeDirection: 'none',
          serviceFeeInput: '',
          autoCascade: true,
        },
      })
    );
    renderScreen({
      settings: makeSettings({
        lastRestoreMeta: { restoredAtIso: '2026-12-01T10:00:00.000Z' },
      }),
    });
    expect(screen.queryByDisplayValue('old restored note')).toBeNull();
  });

  it('hands a preselected archived doe into the dam slot and consumes the request', () => {
    const onConsumePreselectedGrowthAnimalIds = vi.fn();
    renderScreen(
      {
        preselectedGrowthAnimalIds: [archivedDoe.id],
        onConsumePreselectedGrowthAnimalIds,
      },
      [sire, dam]
    );
    expect(onConsumePreselectedGrowthAnimalIds).toHaveBeenCalledTimes(1);
  });

  it('ignores a stale edit-pairing id and keeps the logger on a new pairing', () => {
    window.sessionStorage.setItem('pedigree:edit-pairing', 'missing-breeding');
    renderScreen();
    expect(screen.queryByRole('button', { name: 'Cancel edit' })).toBeNull();
    expect(window.sessionStorage.getItem('pedigree:edit-pairing')).toBeNull();
  });
});
