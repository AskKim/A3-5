// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Extra Getting Started flows: a saved draft is restored at its step, an
 * over-budget device can keep only the smallest sample herd, a failed save keeps the screen as it
 * was, and the save-failure line opens the warning.
 * PART 2 — FOR AI / DEVELOPERS: Exercises `GettingStartedScreen` draft, budget fallback, failure
 * and banner-focus branches with real snapshots and the real sample builder.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyShellSnapshot } from '../../domain/models';
import { writeFormDraft } from '../../domain/models/helpers';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
} from '../../storage/deviceCapabilityDetector';
import { GettingStartedScreen } from '../GettingStartedScreen';

const DRAFT_KEY = 'pedigree.formDraft.getting-started';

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

beforeEach(() => {
  localStorage.removeItem(DRAFT_KEY);
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(DRAFT_KEY);
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  document.querySelectorAll('[data-save-failure-banner]').forEach((node) => node.remove());
});

describe('GettingStartedScreen restored drafts and budgets', () => {
  it('restores a saved draft at its step with the saved answers and walks back', async () => {
    writeFormDraft('getting-started', {
      step: 3,
      workspaceName: 'Copper Creek',
      selected: ['Goat'],
      mode: 'empty',
    });
    render(
      <GettingStartedScreen
        snapshot={buildEmptyShellSnapshot()}
        onComplete={vi.fn(async () => 'saved' as const)}
        onOpenImport={vi.fn()}
      />
    );

    expect(screen.getByText(/^2\. Start$/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    expect(
      (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
    ).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByRole('heading', { name: 'Choose your species' })).toBeNull();
    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByRole('button', { name: /^Back$/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('ignores a stale draft and opens on the first step', () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        v: 1,
        at: 1,
        data: { step: 3, workspaceName: 'Old Farm', selected: ['Goat'], mode: 'empty' },
      })
    );
    render(
      <GettingStartedScreen
        snapshot={buildEmptyShellSnapshot()}
        onComplete={vi.fn(async () => 'saved' as const)}
        onOpenImport={vi.fn()}
      />
    );

    expect(screen.getByText(/^1\. Species$/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Welcome to The Free Pedigree Project' })).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByLabelText(/^Name$/i)).toBeNull();
  });

  it('keeps only the smallest sample herd when the device cannot hold the chosen species', async () => {
    const onComplete = vi.fn(async () => 'saved' as const);
    render(
      <GettingStartedScreen
        snapshot={buildEmptyShellSnapshot()}
        deviceCapability={capabilityWithBudget(400)}
        onComplete={onComplete}
        onOpenImport={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));

    const trim = await screen.findByRole('button', { name: 'Keep only the smallest sample herd' });
    expect(trim.className).toContain('min-h-[44px]');
    expect(screen.getByText(/sample herd is about/i)).toBeTruthy();
    expect(
      (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
    ).toBe(true);

    fireEvent.click(trim);

    await waitFor(() =>
      expect(
        (screen.getByRole('radio', { name: /Explore with a sample herd/i }) as HTMLInputElement)
          .checked
      ).toBe(true)
    );
    expect(screen.getByRole('button', { name: 'Keep default' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Finish with empty workspace' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: /Finish setup/i }) as HTMLButtonElement).disabled
      ).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));
    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'My Workspace',
        speciesNames: ['Goat'],
        mode: 'sample',
      })
    );
  });

  it('keeps the screen open after a failed save and clears the draft after a save', async () => {
    const onComplete = vi
      .fn<() => Promise<'saved' | 'failed'>>()
      .mockResolvedValueOnce('failed')
      .mockResolvedValueOnce('saved');
    render(
      <GettingStartedScreen
        snapshot={buildEmptyShellSnapshot()}
        onComplete={onComplete}
        onOpenImport={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(screen.getByText(/^3\. Farm$/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Saving/i })).toBeNull()
    );
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(localStorage.getItem(DRAFT_KEY)).toBeNull());
  });

  it('focuses the shell save-failure banner from the Open the warning button', () => {
    const banner = document.createElement('div');
    banner.setAttribute('data-save-failure-banner', '');
    banner.tabIndex = -1;
    banner.scrollIntoView = vi.fn();
    document.body.appendChild(banner);

    render(
      <GettingStartedScreen
        snapshot={buildEmptyShellSnapshot()}
        errorMessage="Could not finish workspace setup."
        onComplete={vi.fn(async () => 'saved' as const)}
        onOpenImport={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open the warning' }));
    expect(banner.scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
    expect(document.activeElement).toBe(banner);
  });
});
