// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Getting Started paths: history restore and popstate, browser Back, toggling species, keeping
 * the smallest sample herd, unmeasurable sample estimates, failed finish, save-failure focus and
 * the cancelled setup write.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyShellSnapshot } from '../../domain/models';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
} from '../../storage/deviceCapabilityDetector';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { GettingStartedSaveOutcome } from '../../domain/onboarding';

const estimateState = vi.hoisted(() => ({ shouldThrow: false }));

vi.mock('../../domain/sampleData', () => ({
  buildSampleDataForSpecies: (name: string) => {
    if (estimateState.shouldThrow) throw new Error('sample builder unavailable');
    const size = name.toLowerCase() === 'goat' ? 100 : 2;
    const list = (count: number) => Array.from({ length: count }, (_, index) => index);
    return {
      animals: list(size),
      animalPhotos: list(1),
      cages: list(1),
      breedings: list(1),
      tasks: list(1),
      careLogs: list(1),
      shows: list(3),
      woolHarvests: list(4),
      feedBatches: list(1),
      feedAllocations: list(1),
    };
  },
}));

import { clearSandboxModuleOverrides, resetSandboxModuleOverridesCache, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import { GettingStartedScreen } from '../GettingStartedScreen';

function capabilityWithBudget(maxRecommendedRecords: number): DeviceCapabilityController {
  const assessment = detectCurrentDeviceCapability();
  return {
    assessment: {
      ...assessment,
      tier: 1,
      definition: { ...assessment.definition, maxRecommendedRecords, tier: 1 },
    },
    browserCompatibility: detectCurrentBrowserCompatibility(assessment),
    homeDismissed: false,
    settingsDismissed: false,
    homeVisible: true,
    settingsVisible: true,
    canCloseOnHome: true,
    canCloseInSettings: true,
    dismissOnHome: vi.fn(),
    reopenOnHome: vi.fn(),
    dismissInSettings: vi.fn(),
    reopenInSettings: vi.fn(),
    refreshDetection: vi.fn(),
  };
}

function storeDraft(data: Record<string, unknown>) {
  localStorage.setItem(
    'pedigree.formDraft.getting-started',
    JSON.stringify({ v: 1, at: Date.now(), data })
  );
}

function renderScreen(
  overrides: {
    onComplete?: (choice: {
      workspaceName: string;
      speciesNames: string[];
      mode: 'sample' | 'empty' | 'import';
    }) => GettingStartedSaveOutcome | Promise<GettingStartedSaveOutcome>;
    errorMessage?: string | null;
    deviceCapability?: DeviceCapabilityController;
  } = {}
) {
  const onComplete = vi.fn(overrides.onComplete ?? (async () => 'saved' as const));
  const onOpenImport = vi.fn();
  render(
    <GettingStartedScreen
      snapshot={buildEmptyShellSnapshot()}
      errorMessage={overrides.errorMessage}
      deviceCapability={overrides.deviceCapability}
      onComplete={onComplete}
      onOpenImport={onOpenImport}
    />
  );
  return { onComplete, onOpenImport };
}

beforeEach(() => {
  estimateState.shouldThrow = false;
  localStorage.removeItem('pedigree.formDraft.getting-started');
  window.history.replaceState(null, '', '/');
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  localStorage.removeItem('pedigree.formDraft.getting-started');
  window.history.replaceState(null, '', '/');
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  vi.restoreAllMocks();
});

describe('GettingStartedScreen paths', () => {
  it('falls back to the empty workspace when sample estimates cannot be built', async () => {
    estimateState.shouldThrow = true;
    renderScreen();

    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getAllByText('Sample herd size not calculated yet').length).toBeGreaterThan(0)
    );
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(await screen.findByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Finish with empty workspace' })).toBeTruthy()
    );
  });

  it('offers only Rabbit on Quick Start Step 2, keeps it selected, and switches the radio to sample', async () => {
    renderScreen();
    const rabbit = screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement;
    expect(rabbit.checked).toBe(true);
    expect(rabbit.disabled).toBe(false);
    const goat = screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement;
    expect(goat.disabled).toBe(true);
    expect(goat.checked).toBe(false);

    fireEvent.click(goat);
    expect(goat.checked).toBe(false);
    fireEvent.click(rabbit);
    expect(rabbit.checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await screen.findByRole('heading', { name: 'Choose how to start' });
    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));
    expect(
      (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
    ).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: /Explore with a sample herd/i }));
    expect(
      (screen.getByRole('radio', { name: /Explore with a sample herd/i }) as HTMLInputElement).checked
    ).toBe(true);
  });

  it('warns when the Rabbit sample is over budget and keeps Rabbit only', async () => {
    renderScreen({ deviceCapability: capabilityWithBudget(1) });
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));

    await waitFor(
      () => expect(screen.getByRole('button', { name: 'Keep only the smallest sample herd' })).toBeTruthy(),
      { timeout: 10000 }
    );
    await waitFor(() =>
      expect(
        (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
      ).toBe(true)
    );
    const trimButton = screen.getByRole('button', { name: 'Keep only the smallest sample herd' });
    expect(trimButton.className).toContain('min-h-[44px]');
    fireEvent.click(trimButton);
    await waitFor(() =>
      expect(
        (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
      ).toBe(true)
    );
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    await waitFor(
      () => expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(true),
      { timeout: 10000 }
    );
    expect(screen.getByText(/1 of 1 selected\. At least one species is required/)).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).disabled).toBe(true);
  });

  it('returns early from history setup when the restored step already matches history', () => {
    storeDraft({ step: 3, workspaceName: 'Draft Farm', selected: ['Rabbit'], mode: 'empty' });
    window.history.replaceState({ pedigreeSetupStep: 3 }, '', '/');
    renderScreen();

    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    expect(window.history.state).toEqual({ pedigreeSetupStep: 3 });
  });

  it('rebuilds missing history entries for a restored draft and keeps other state fields', async () => {
    storeDraft({ step: 3, workspaceName: 'Draft Farm', selected: ['Rabbit'], mode: 'empty' });
    window.history.replaceState({ pedigreeSetupStep: 1, keepMe: 'yes' }, '', '/');
    renderScreen();

    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    await waitFor(() => expect(window.history.state.pedigreeSetupStep).toBe(3));
    expect(window.history.state.keepMe).toBe('yes');
  });

  it('handles Back on the Start step, popstate to Farm, popstate forward and popstate home', async () => {
    renderScreen();
    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();

    vi.spyOn(window.history, 'back').mockImplementation(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeSetupStep: 2 } }));
    });
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeSetupStep: 1 } }));
    });
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeSetupStep: 3 } }));
    });
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();
  });

  it('keeps the step change when history.back throws', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    vi.spyOn(window.history, 'back').mockImplementation(() => {
      throw new Error('history blocked');
    });

    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();
  });

  it('leaves the screen on a failed finish without clearing or opening imports', async () => {
    const { onComplete, onOpenImport } = renderScreen({
      onComplete: async (): Promise<GettingStartedSaveOutcome> => 'failed',
    });
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: 'Finish with sample herd' }) as HTMLButtonElement).disabled
      ).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: 'Finish with sample herd' }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    expect(onOpenImport).not.toHaveBeenCalled();
  });

  it('focuses an existing save-failure banner and ignores a missing one', () => {
    renderScreen({ errorMessage: 'Could not finish workspace setup.' });
    fireEvent.click(screen.getByRole('button', { name: 'Open the warning' }));

    const banner = document.createElement('div');
    banner.setAttribute('data-save-failure-banner', '');
    banner.tabIndex = -1;
    document.body.appendChild(banner);
    const scrollIntoView = vi.fn();
    banner.scrollIntoView = scrollIntoView;
    fireEvent.click(screen.getByRole('button', { name: 'Open the warning' }));

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
    expect(document.activeElement).toBe(banner);
    banner.remove();
  });

  it('counts shows and wool harvests only when those features are on', async () => {
    const readRecords = async () => {
      localStorage.removeItem('pedigree.formDraft.getting-started');
      renderScreen();
      fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
      await waitFor(() => expect(screen.queryByText(/Calculating sample herd size/i)).toBeNull());
      const description = screen.getByText(/sample animals · .* sample records across 1 species/i);
      const records = Number(
        description.textContent?.match(/([\d,]+) sample records/)?.[1].replace(/,/g, '')
      );
      cleanup();
      localStorage.removeItem('pedigree.formDraft.getting-started');
      return records;
    };

    const hiddenCount = await readRecords();
    setSandboxModuleOverride('shows', 'active');
    setSandboxModuleOverride('wool', 'active');
    const shownCount = await readRecords();
    expect(shownCount - hiddenCount).toBe(7);
  });
});
