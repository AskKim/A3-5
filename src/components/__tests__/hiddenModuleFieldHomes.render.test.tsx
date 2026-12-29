// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A field or a button belongs to the module that displays it. This test holds the
 * first case of that rule on the money field: the acquisition cost belongs to Economics, Economics is
 * hidden today, so the field must not sit in the animal editor collecting a number nobody can see.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rule and audit: `docs/agent/rules/MODULE_FIELD_HOMES.md`. Kim's ruling of 2026-12-13.
 *
 * - The first test failed before the fix: `AnimalEditorOwnershipFields` rendered the Acquisition Cost
 *   input with `economics` hidden. It passes now that the input sits inside
 *   `ModuleOwned moduleId="economics"`.
 * - The second test proves the field comes back on its own when the module is turned on for this
 *   browser, so the home is a gate and not a deletion.
 * - The third test locks case 1: Tasks stays a real, visible module with its own page.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MODULE_STATUS,
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import {
  resetPreviewHiddenPanelsCache,
  setPreviewHiddenPanelsEnabled,
} from '../ModuleBadgeInspectorHost';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { AnimalEditorOwnershipFields } from '../herd/AnimalEditorSections';
import { LegEntryButton } from '../herd/LegEntryButton';
import { ModuleOwned } from '../ModuleOwned';
import { ROUTE_VIEWS } from '../routes';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

function renderOwnershipFields() {
  return render(
    <AnimalEditorOwnershipFields
      baseId="animal-editor"
      ownershipType="Owned"
      setOwnershipType={() => {}}
      purchaseCostInput=""
      setPurchaseCostInput={() => {}}
      resolvedCurrency="USD"
    />
  );
}

describe('a field belongs to the module that displays it', () => {
  afterEach(() => {
    setPreviewHiddenPanelsEnabled(false);
    resetPreviewHiddenPanelsCache();
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
  });

  it('does not collect an acquisition cost while its module is hidden', () => {
    renderOwnershipFields();

    expect(MODULE_STATUS.economics).toBe('hidden');
    // The rest of the section still renders, so the field is gone alone and not the whole block.
    expect(screen.getByText('Ownership Classification')).toBeTruthy();
    expect(screen.queryByLabelText(/Acquisition Cost/)).toBeNull();
    expect(screen.queryByText(/Acquisition Cost/)).toBeNull();
  });

  it('shows the acquisition cost again when economics is turned on for this browser', () => {
    renderOwnershipFields();
    expect(screen.queryByText(/Acquisition Cost/)).toBeNull();

    act(() => {
      setSandboxModuleOverride('economics', 'active');
    });

    expect(screen.getByText(/Acquisition Cost/)).toBeTruthy();
    expect(screen.getByLabelText(/Acquisition Cost/)).toBeTruthy();
  });

  it('takes Shows and its hub card out of the app together', () => {
    // Kim, 2026-12-13: shows goes out of sight now. The hub card carries show counts, so it is show
    // content and leaves with the module instead of leaving a count on an active screen.
    expect(MODULE_STATUS.shows).toBe('hidden');
    expect(isAppRouteEnabled('shows')).toBe(false);
  });

  it('gives the herd screen leg button the e-legs module as its home', () => {
    const { container } = render(
      <ModuleOwned moduleId="e-legs" label="E-Legs">
        <LegEntryButton onOpen={() => {}} />
      </ModuleOwned>
    );

    expect(MODULE_STATUS['e-legs']).toBe('hidden');
    expect(container.firstChild).toBeNull();
    expect(screen.queryByText('E-Legs')).toBeNull();
  });

  it('brings the leg button back only when the e-legs module returns', () => {
    render(
      <ModuleOwned moduleId="e-legs" label="E-Legs">
        <LegEntryButton onOpen={() => {}} />
      </ModuleOwned>
    );
    expect(screen.queryByText('E-Legs')).toBeNull();

    act(() => {
      setSandboxModuleOverride('e-legs', 'active');
    });

    expect(screen.getByText('E-Legs')).toBeTruthy();
  });

  it('opens E-Legs from the Herd when only the e-legs switch is on', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a-elegs-door', { name: 'Willow', species: 'Rabbit', tattoo: 'W-1' })],
    });
    const activeData = activeDataFrom(snapshot, 'Rabbit');
    const onOpenELegs = vi.fn();
    render(
      <HerdScreen
        store={buildHerdStoreStub(snapshot, { selectedAnimalId: null })}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onOpenBench={vi.fn()}
        onOpenELegs={onOpenELegs}
      />
    );

    expect(screen.queryByRole('button', { name: 'E-Legs' })).toBeNull();
    act(() => {
      setSandboxModuleOverride('e-legs', 'active');
    });
    fireEvent.click(screen.getByRole('button', { name: 'E-Legs' }));
    expect(onOpenELegs).toHaveBeenCalledTimes(1);
  });

  it('keeps Tasks a real visible module with its own page', () => {
    expect(MODULE_STATUS.tasks).toBe('active');
    expect(ROUTE_VIEWS.tasks.id).toBe('tasks');
    expect(typeof ROUTE_VIEWS.tasks.render).toBe('function');
  });
});
