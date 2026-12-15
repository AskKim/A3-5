// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Kim's HIDE-GROWTH-1 ruling (2026-12-15) ships the Growth & Survival Lab
 * hidden, like economics, reports, crm and feed. A hidden module owns its doors: no Growth link in
 * the top bar, no Growth Chart button on the animal page, and no Compare Rate of Gain button on the
 * herd bulk bar while it is off. The stored weights and growth records stay readable and are not
 * deleted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Failing-first render suite for HIDE-GROWTH-1. On the tree before the switch flip, the status word
 * is `active` and all three doors render, so this suite fails; it passes while `growth` is `hidden`
 * in the keeper build. The active direction is pinned in the suites that already drive each door
 * through a sandbox override.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MODULE_STATUS,
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
} from '../../app/moduleHiderIds';
import { PrimaryNav } from '../PrimaryNav';
import { HerdBulkActionBar } from '../herd/HerdBulkActionBar';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { HerdScreenStore } from '../herdScreenStoreProps';

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('growth ships hidden (HIDE-GROWTH-1)', () => {
  it('marks growth hidden in the keeper module switch', () => {
    expect(MODULE_STATUS.growth).toBe('hidden');
  });

  it('leaves no Growth door in the top bar, the herd bulk bar or the animal page', () => {
    render(<PrimaryNav route="home" onNavigate={vi.fn()} />);
    expect(screen.queryByRole('link', { name: 'Growth' })).toBeNull();
    cleanup();

    const store = {
      archiveAnimals: vi.fn(),
      openGrowthCompareForAnimals: vi.fn(),
      openBatchPrintPreview: vi.fn(),
      openStockSheetPreview: vi.fn(),
      onDeleteAnimalsBatch: vi.fn(),
      setMigrationModalState: vi.fn(),
    };
    render(
      <HerdBulkActionBar
        checkedIds={['a-1']}
        setCheckedIds={vi.fn()}
        confirmBatchDelete={false}
        setConfirmBatchDelete={vi.fn()}
        speciesProfile={makeSpeciesProfile('Rabbit')}
        store={store as unknown as HerdScreenStore}
        openBatchPrintPreview={store.openBatchPrintPreview}
        openStockSheetPreview={store.openStockSheetPreview}
        onDeleteAnimalsBatch={store.onDeleteAnimalsBatch}
        setMigrationModalState={store.setMigrationModalState}
      />
    );
    expect(screen.queryByRole('button', { name: /Compare Rate of Gain/ })).toBeNull();
    cleanup();

    const animal = makeAnimal('a-growth-door', {
      name: 'Willow',
      species: 'Rabbit',
      tattoo: 'W-1',
    });
    const snapshot = makeEmptySnapshot({ animals: [animal] });
    const activeData = activeDataFrom(snapshot, 'Rabbit');
    render(
      <HerdScreen
        store={buildHerdStoreStub(snapshot, { selectedAnimalId: animal.id })}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onOpenBench={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: 'Growth Chart' })).toBeNull();
  });
});
