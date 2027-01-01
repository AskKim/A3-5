// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The three-step Getting Started screen: identity, species, and the start-mode choice.
 */

import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlatformBridge, type IPlatformBridge } from '@engine/bridge/index';
import { PlatformBridgeProvider } from '../../app/PlatformBridgeContext';
import { buildEmptyShellSnapshot } from '../../domain/models';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
} from '../../storage/deviceCapabilityDetector';
import {
  GettingStartedScreen,
  type GettingStartedChoice,
} from '../GettingStartedScreen';
import type { GettingStartedSaveOutcome } from '../../domain/onboarding';

type CompleteFn = (
  choice: GettingStartedChoice
) => GettingStartedSaveOutcome | Promise<GettingStartedSaveOutcome>;

const STEP_ONE_EXPLANATION =
  'Name your farm so it appears on the All Species Home screen and printed pedigrees, and you can change it any time in Settings.';

function renderScreen(
  overrides: {
    onComplete?: CompleteFn & ReturnType<typeof vi.fn>;
    onOpenImport?: () => void;
    errorMessage?: string | null;
    deviceCapability?: DeviceCapabilityController;
    bridge?: IPlatformBridge;
  } = {}
) {
  const onComplete: CompleteFn & ReturnType<typeof vi.fn> =
    overrides.onComplete ?? vi.fn(async () => 'saved' as const);
  const onOpenImport = overrides.onOpenImport ?? vi.fn();
  const screenView = (
    <GettingStartedScreen
      snapshot={buildEmptyShellSnapshot()}
      errorMessage={overrides.errorMessage}
      deviceCapability={overrides.deviceCapability}
      onComplete={onComplete}
      onOpenImport={onOpenImport}
    />
  );
  render(
    overrides.bridge ? (
      <PlatformBridgeProvider bridge={overrides.bridge}>{screenView}</PlatformBridgeProvider>
    ) : (
      screenView
    )
  );
  return { onComplete, onOpenImport };
}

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
  localStorage.removeItem('pedigree.formDraft.getting-started');
  // jsdom has no layout and no scrollIntoView; the step-change effect calls it, so every test
  // gets a no-op. The scroll test below replaces it with its own spy.
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

describe('GettingStartedScreen', () => {
  // DEFECT "DUPLICATE LABEL": step 1 said its own name twice — the step read "Workspace name" and
  // the field label repeated it under the "Name your workspace" heading.
  it('names the workspace field once, without repeating the step label', () => {
    renderScreen();
    expect(screen.getByText(/1\. Species$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByText(/2\. Start$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByLabelText(/^Name$/i)).toBeTruthy();
    expect(screen.queryByText('Workspace Name')).toBeNull();
    expect(screen.queryByText(/3\. Workspace name/)).toBeNull();
    expect(screen.getByText(/3\. Farm$/)).toBeTruthy();
  });

  it('starts with an empty workspace-name field, not a pre-filled sample name', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    const input = screen.getByLabelText(/^Name$/i) as HTMLInputElement;
    expect(input.value).toBe('');
    expect(screen.queryByDisplayValue('Copper Creek')).toBeNull();
  });

  it('shows no clear notice box on the first screen', () => {
    renderScreen();
    expect(document.querySelector('[data-first-run-clear-notice]')).toBeNull();
    expect(screen.queryByText(/your records on this device are gone/i)).toBeNull();
  });

  // SETUP-HEADING-STACK-1: step 1 stacked two display headings ("Welcome to The Free Pedigree
  // Project" and "Name your farm") before the first field. Step 1 now keeps one heading and puts
  // one plain sentence under it that says what the step asks for and why.
  it('shows one heading on the first screen and one plain explanation sentence on the farm step', () => {
    renderScreen();
    const headings = screen.getAllByRole('heading');
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent?.trim()).toBe('Welcome to The Free Pedigree Project');
    expect(screen.queryByRole('heading', { name: 'Name your farm' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    const explanation = screen.getByText(STEP_ONE_EXPLANATION);
    expect(explanation.tagName).toBe('P');
    expect(STEP_ONE_EXPLANATION.match(/[.!?]/g)).toHaveLength(1);
  });

  // FIRST-RUN-FOCUS-RING: focusing the step 1 heading on first paint matches :focus-visible and
  // draws the global sage outline box around the title at 390 and 1280. Step 1 is already at the
  // top, so the wizard focuses and scrolls only when it moves to step 2 or 3.
  it('does not focus the step 1 heading on first paint, but focuses it when the wizard moves on', () => {
    renderScreen();
    const heading = document.getElementById('page-title');
    expect(heading?.tagName).toBe('H1');
    expect(document.activeElement).not.toBe(heading);

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));

    expect(document.activeElement?.textContent).toContain('Choose how to start');
  });

  it('puts the Been here before? helper in the same row as the steps, right aligned, above the wizard card', () => {
    renderScreen();
    const trigger = screen.getByRole('button', { name: 'Been here before?' });
    const steps = screen.getByRole('list', { name: 'Steps' });
    const card = screen.getByRole('checkbox', { name: /Rabbit/i }).closest('div[class*="rounded-2xl"]');

    expect(trigger.parentElement).toBe(steps.parentElement);
    expect(trigger.className).toContain('ml-auto');
    expect(trigger.getAttribute('aria-controls')).toBe('welcome-back-panel');
    expect(trigger.hasAttribute('data-welcome-back-trigger')).toBe(true);
    expect(trigger.className).toContain('min-h-[44px]');
    expect(trigger.className).toContain('underline');
    expect(steps.textContent).toMatch(/1\. Species/);
    expect(steps.textContent).toMatch(/2\. Start/);
    expect(steps.textContent).toMatch(/3\. Farm/);
    expect(trigger.closest('header')?.textContent).toMatch(/The Free Pedigree Project/);
    expect(card?.textContent).toContain('Rabbit');
    expect(
      trigger.compareDocumentPosition(card as Node) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('opens the welcome-back step and returns to first run with nothing changed', async () => {
    const { onComplete } = renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Been here before?' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: "I'm new — set me up" }));

    expect(await screen.findByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('keeps every saved answer after Back from the welcome-back step and forward again', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.change(screen.getByLabelText(/^Name$/i), {
      target: { value: 'Copper Creek' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Been here before?' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(
      (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect((screen.getByLabelText(/^Name$/i) as HTMLInputElement).value).toBe('Copper Creek');
  });

  it('moves one setup step on browser Back and keeps the typed name', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() => expect(window.history.state?.pedigreeSetupStep).toBe(3));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    await waitFor(() => expect(window.history.state?.pedigreeSetupStep).toBe(1));
    fireEvent.change(screen.getByLabelText(/^Name$/i), {
      target: { value: 'Copper Creek' },
    });

    await act(async () => {
      window.history.back();
      await new Promise((resolve) => setTimeout(resolve, 25));
    });

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect((screen.getByLabelText(/^Name$/i) as HTMLInputElement).value).toBe('Copper Creek');
  });

  it('moves one setup step on Android Back and keeps the typed name', async () => {
    const base = createPlatformBridge();
    const bridge = new Proxy(base, {
      get(target, prop) {
        if (prop === 'getCapabilities') {
          return () => ({ ...target.getCapabilities(), hasNativeBridge: true });
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    renderScreen({ bridge });
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Name$/i), {
      target: { value: 'Copper Creek' },
    });

    await act(async () => {
      expect(await bridge.dispatchBackPress()).toBe(true);
    });
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    await act(async () => {
      expect(await bridge.dispatchBackPress()).toBe(true);
    });
    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect((screen.getByLabelText(/^Name$/i) as HTMLInputElement).value).toBe('Copper Creek');
  });

  it('reaches the backup-file loader from the file answer', async () => {
    const onOpenImport = vi.fn();
    const { onComplete } = renderScreen({ onOpenImport });

    fireEvent.click(screen.getByRole('button', { name: 'Been here before?' }));
    fireEvent.click(await screen.findByRole('button', { name: 'I have a backup file' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish and open Import' }));

    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'My Workspace',
        speciesNames: ['Rabbit'],
        mode: 'import',
      })
    );
    expect(onOpenImport).toHaveBeenCalledTimes(1);
  });

  // DEFECT "STEP OPENS AT THE BOTTOM": on a phone, pressing Continue at the bottom of the
  // species step left the page at its maximum scroll, so the next step's own header sat above
  // the viewport. The wizard must bring the next step in from its top, not from wherever the
  // previous step's button happened to be.
  it('brings the next step into view from its top when Continue moves the wizard on', () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));

    const section = document.querySelector('section[aria-labelledby="page-title"]');
    expect(section).toBeTruthy();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(section);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  });

  it('walks species → start → farm name and finishes with the starter herd', async () => {
    const { onComplete } = renderScreen();

    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(
      true
    );
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByText(/^2\. Start$/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByText(/^3\. Farm$/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Name$/i), {
      target: { value: 'Copper Creek' },
    });

    await waitFor(() =>
      expect((screen.getByRole('button', { name: /Finish setup/i }) as HTMLButtonElement).disabled).toBe(
        false
      )
    );
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));

    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'Copper Creek',
        speciesNames: ['Rabbit'],
        mode: 'sample',
      })
    );
  });

  it('never lets the last selected species be removed', () => {
    renderScreen();
    const rabbit = screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement;
    fireEvent.click(rabbit);
    expect(rabbit.checked).toBe(true);
  });

  // Kim's ruling, recorded in `docs/decisions/decisions.json`: encourage the starter
  // herd. This test is named after the rule, not the widget, and it fails if the default choice or the
  // recommended card moves off the sample again.
  it('encourages the starter herd: it opens selected and is the card marked Recommended', async () => {
    const { onComplete } = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));

    expect(
      (screen.getByRole('radio', { name: /Explore with a sample herd/i }) as HTMLInputElement).checked
    ).toBe(true);
    expect(
      (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
    ).toBe(false);

    const cards = Array.from(document.querySelectorAll('fieldset label')).map((node) =>
      (node.textContent ?? '').replace(/\s+/g, ' ').trim()
    );
    expect(cards[0]).toContain('Explore with a sample herd');
    expect(cards[0]).toContain('Recommended');
    expect(cards[1]).toContain('Add your first animal');
    expect(cards[1]).not.toContain('Recommended');

    // A keeper who changes nothing saves the starter herd, never an empty workspace.
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() =>
      expect((screen.getByRole('button', { name: /Finish setup/i }) as HTMLButtonElement).disabled).toBe(
        false
      )
    );
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ mode: 'sample' })));
  });

  it('counts every selected species on the start step before records are saved', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));

    // The count is built one species per turn of the event loop, so it is not ready on first paint.
    await waitFor(() =>
      expect(screen.queryByText(/Calculating sample herd size/i)).toBeNull()
    );
    const description = screen.getByText(/sample animals · .* sample records across 2 species/i);
    const animals = Number(description.textContent?.match(/([\d,]+) sample animals/)?.[1].replace(/,/g, ''));
    const records = Number(description.textContent?.match(/([\d,]+) sample records/)?.[1].replace(/,/g, ''));
    expect(animals).toBeGreaterThan(500);
    expect(records).toBeGreaterThan(animals);
    expect((screen.getByRole('radio', { name: /Explore with a sample herd/i }) as HTMLInputElement).disabled).toBe(
      false
    );
  });

  it('says what is being saved while the finish write is in flight', async () => {
    let release: () => void = () => undefined;
    const onComplete = vi.fn(
      () =>
        new Promise<GettingStartedSaveOutcome>((resolve) => {
          release = () => resolve('saved');
        })
    );
    renderScreen({ onComplete });
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() =>
      expect(screen.queryByText(/Calculating sample herd size/i)).toBeNull()
    );
    // The starter herd opens selected; the press keeps it and shows the save line for it.
    fireEvent.click(screen.getByRole('radio', { name: /Explore with a sample herd/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));

    expect(screen.getByRole('button', { name: /Saving/i })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(
      /Saving 293 animals and 325 records\. This can take a few seconds on a phone/
    );
    release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('keeps a failed finish visible at the button after the saving line goes', () => {
    renderScreen({ errorMessage: 'Could not finish workspace setup: The save did not hold.' });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toMatch(/Not saved\.\s*Open the warning/);
  });

  it('shows the storage-full alert and Rescue Toolbox link on the final step when Finish setup is refused', async () => {
    const onComplete = vi.fn(async () => 'storage-full' as const);
    const { onOpenImport } = renderScreen({ onComplete });

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      'Could not save your workspace to browser storage — storage is full. Free some space, or export a backup, then try again.'
    );
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    const rescue = screen.getByRole('button', { name: 'Rescue Toolbox' });
    expect(rescue.className).toContain('min-h-[44px]');
    fireEvent.click(rescue);
    expect(onOpenImport).toHaveBeenCalledTimes(1);
  });

  it('describes the import option in plain words without a HerdBoss name', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    const card = screen.getByRole('radio', { name: /Import my records/i }).closest('label');
    expect(card?.textContent).toContain(
      'Finish setup and open Import / Export to bring in a backup, a spreadsheet or another file.'
    );
    expect(card?.textContent).not.toMatch(/HerdBoss/i);
  });

  it('hands off to Import / Export when the keeper chooses to import', async () => {
    const onOpenImport = vi.fn();
    const { onComplete } = renderScreen({ onOpenImport });

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Import my records/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish and open Import/i }));

    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'My Workspace',
        speciesNames: ['Rabbit'],
        mode: 'import',
      })
    );
    expect(onOpenImport).toHaveBeenCalledTimes(1);
  });

  // The measured browser proof for these controls being above the fold at 390 × 844 is archived.
  // jsdom has no layout, so here the
  // control must sit in the card's heading row and before every optional input.
  it('puts an accept-default control at the top of each card at 390 × 844 before the optional choices', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    renderScreen();

    const introOne = screen.getByText(/Choose your species first, then how to start/);
    const acceptOne = screen.getByRole('button', { name: 'Keep default' });
    const firstSpecies = screen.getByRole('checkbox', { name: /Rabbit/i });
    expect(acceptOne.parentElement).toBe(introOne.parentElement);
    expect(acceptOne.compareDocumentPosition(firstSpecies) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(acceptOne);
    const headingTwo = await screen.findByRole('heading', { name: 'Choose how to start' });
    const acceptTwo = screen.getByRole('button', { name: 'Keep default' });
    await waitFor(() => expect((acceptTwo as HTMLButtonElement).disabled).toBe(false));
    const firstMode = screen.getByRole('radio', { name: /Explore with a sample herd/i });
    expect(acceptTwo.parentElement).toBe(headingTwo.parentElement);
    expect(acceptTwo.compareDocumentPosition(firstMode) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(acceptTwo);
    const headingThree = await screen.findByRole('heading', { name: 'Name your farm' });
    await waitFor(() =>
      expect((screen.getByRole('button', { name: /Finish setup/i }) as HTMLButtonElement).disabled).toBe(false)
    );
    const acceptThree = screen.getByRole('button', { name: 'Finish with sample herd' });
    const nameInput = screen.getByLabelText(/^Name$/i);
    expect(acceptThree.parentElement).toBe(headingThree.parentElement);
    expect(acceptThree.compareDocumentPosition(nameInput) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('accepting the Farm default uses My Workspace and leaves the other cards as they were', async () => {
    const { onComplete } = renderScreen();
    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    const keepDefault = screen.getByRole('button', { name: 'Keep default' });
    await waitFor(() => expect((keepDefault as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(keepDefault);
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Name$/i), { target: { value: 'Copper Creek' } });
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Finish with sample herd' }) as HTMLButtonElement).disabled).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: 'Finish with sample herd' }));
    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'My Workspace',
        speciesNames: ['Rabbit', 'Goat'],
        mode: 'sample',
      })
    );
  });

  it('accepting the Species default uses only Rabbit and leaves the other cards as they were', async () => {
    const { onComplete } = renderScreen();
    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.change(screen.getByLabelText(/^Name$/i), { target: { value: 'Copper Creek' } });
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Keep default' }));
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    expect((screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).checked).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect((screen.getByLabelText(/^Name$/i) as HTMLInputElement).value).toBe('Copper Creek');
    await waitFor(() =>
      expect((screen.getByRole('button', { name: /Finish setup/i }) as HTMLButtonElement).disabled).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));
    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'Copper Creek',
        speciesNames: ['Rabbit'],
        mode: 'empty',
      })
    );
  });

  // SHAPE7-ACCEPT-DEFAULT-1: the header shortcut to the sample herd must not stay once the
  // keeper picks the add-your-own door, so a press or a key cannot load sample data by mistake.
  it('hides the sample-herd shortcut once Add your first animal is chosen and leaves the other cards as they were', async () => {
    const { onComplete } = renderScreen();
    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('button', { name: 'Keep default' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));

    expect(screen.queryByRole('button', { name: 'Keep default' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Finish with sample herd' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.queryByRole('button', { name: 'Finish with sample herd' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));
    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'My Workspace',
        speciesNames: ['Rabbit', 'Goat'],
        mode: 'empty',
      })
    );
  });

  // SHAPE7-ACCEPT-DEFAULT-1: step 3's Finish with sample herd header shortcut was still shown
  // after Add your first animal was chosen and loaded the sample herd instead of an empty workspace.
  it('SHAPE7-ACCEPT-DEFAULT-1: hides the sample shortcut once Add your first animal is chosen', async () => {
    const { onComplete } = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    const heading = await screen.findByRole('heading', { name: 'Choose how to start' });
    const keepDefault = screen.getByRole('button', { name: 'Keep default' });
    await waitFor(() => expect((keepDefault as HTMLButtonElement).disabled).toBe(false));
    expect(heading.parentElement?.querySelector('[data-accept-default]')?.textContent).toBe(
      'Keep default'
    );

    fireEvent.click(screen.getByRole('radio', { name: /Add your first animal/i }));

    expect(screen.queryByRole('button', { name: 'Keep default' })).toBeNull();
    expect(heading.parentElement?.querySelector('[data-accept-default]')).toBeNull();
    expect(
      (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.queryByRole('button', { name: 'Finish with sample herd' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Finish setup$/ }));
    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'My Workspace',
        speciesNames: ['Rabbit'],
        mode: 'empty',
      })
    );
    expect(onComplete).not.toHaveBeenCalledWith(expect.objectContaining({ mode: 'sample' }));
  });

  it('keeps every optional choice on each card after its default is accepted', async () => {
    renderScreen();
    const profiles = buildEmptyShellSnapshot().speciesProfiles;
    expect(profiles.length).toBeGreaterThan(1);

    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep default' }));
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    const checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes).toHaveLength(profiles.length);
    expect(checkboxes.every((box) => !box.disabled)).toBe(true);
    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).checked).toBe(false);

    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    const keepDefault = screen.getByRole('button', { name: 'Keep default' });
    await waitFor(() => expect((keepDefault as HTMLButtonElement).disabled).toBe(false));
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(3);
    expect(radios.every((radio) => !radio.disabled)).toBe(true);
    fireEvent.click(keepDefault);
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    const nameInput = screen.getByLabelText(/^Name$/i) as HTMLInputElement;
    expect(nameInput.disabled).toBe(false);
    fireEvent.change(nameInput, { target: { value: 'Maple Hill' } });
    expect(nameInput.value).toBe('Maple Hill');
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    const radiosAgain = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radiosAgain).toHaveLength(3);
    const importRadio = screen.getByRole('radio', { name: /Import my records/i }) as HTMLInputElement;
    fireEvent.click(importRadio);
    expect(importRadio.checked).toBe(true);
  });

  it('names the empty workspace default when the device cannot hold the sample herd', async () => {
    renderScreen({ deviceCapability: capabilityWithBudget(100) });
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() => expect(screen.getByText(/sample herd is about/i)).toBeTruthy());
    await waitFor(() =>
      expect((screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked).toBe(true)
    );
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Finish with empty workspace' })).toBeTruthy()
    );
    expect(screen.queryByRole('button', { name: 'Finish with sample herd' })).toBeNull();
  });
  // NEW-USER-ONBOARDING-TIDY-1: the welcome block and the returning-user helper belong to the
  // first step only; steps 2 and 3 keep the compact step header so the next step's content is above
  // the fold on a phone.
  it('keeps the welcome block and Been here before? on step 1 only', () => {
    renderScreen();
    expect(screen.getByText(/Everything stays on this device/)).toBeTruthy();
    expect(document.querySelector('[data-first-run-clear-notice]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Been here before?' })).toBeTruthy();

    expect(screen.getByRole('list', { name: 'Steps' }).textContent).toMatch(/1\. Species/);
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    expect(screen.queryByText(/Everything stays on this device/)).toBeNull();
    expect(screen.queryByText(/your records on this device are gone/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Been here before?' })).toBeNull();
    expect(screen.getByRole('list', { name: 'Steps' }).textContent).toMatch(/2\. Start/);
    expect(document.querySelector('h1[data-getting-started-heading]#page-title')).toBeTruthy();
  });

  it('shows the dismissible install notice on the Start step and not before', async () => {
    const ua = vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36'
    );
    localStorage.removeItem('pedigree.installOffer.dismissed.v1');
    try {
      renderScreen({ bridge: createPlatformBridge() });
      expect(screen.queryByText(/Install the app for your records/i)).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
      expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
      expect(await screen.findByText(/Install the app for your records/i)).toBeTruthy();
      fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss install offer' })[0]);
      expect(screen.queryByText(/Install the app for your records/i)).toBeNull();
    } finally {
      ua.mockRestore();
      localStorage.removeItem('pedigree.installOffer.dismissed.v1');
    }
  });

  it('hides Been here before? beside the open welcome-back panel and shows no clear notice', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Been here before?' }));
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Been here before?' })).toBeNull();
    expect(screen.queryByText(/your records on this device are gone/i)).toBeNull();
  });

  // NEW-USER-ONBOARDING-TIDY-1: the shell nav links and Settings are dead doors while first run
  // holds every route, so the stylesheet hides them while the wizard heading is on the page.
  it('hides the shell nav doors while the wizard heading is on the page', () => {
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toContain('body:has([data-g]) nav');
    expect(css).toContain("body:has([data-g]) [aria-label='Settings']");
  });

  // NEW-USER-ONBOARDING-TIDY-1: each top-right accept-default button says what happens next.
  it('labels the accept-default buttons with what pressing them does', async () => {
    const { onComplete } = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Keep default' }));
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();
    const keepDefault = screen.getByRole('button', { name: 'Keep default' });
    await waitFor(() => expect((keepDefault as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(keepDefault);
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Finish with sample herd' })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Finish with sample herd' }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ mode: 'sample' })));
  });

  it('says the sample herd loads on the next step, not by asking', () => {
    renderScreen();
    expect(
      screen.getByText(/each row shows the sample herd you can load next/i)
    ).toBeTruthy();
  });

  it('runs the calm quick start as Species, Start, Farm with the Willow Creek Rabbitry placeholder', () => {
    renderScreen();
    expect(screen.getByText('Getting Started · Step 1 of 3')).toBeTruthy();
    expect(screen.queryByText(/Rabbitry/i)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Welcome to The Free Pedigree Project' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Choose your species' })).toBeNull();
    expect(screen.getByRole('checkbox', { name: /Rabbit/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByText('Getting Started · Step 2 of 3')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Choose how to start' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    expect(screen.getByText('Getting Started · Step 3 of 3')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Name your farm' })).toBeTruthy();
    expect(screen.getByPlaceholderText('e.g. Willow Creek Rabbitry')).toBeTruthy();
    expect(screen.queryByText(/Rabbitry Farm/i)).toBeNull();
  });
});

describe('GettingStartedScreen zoom reflow at 390 px', () => {
  it('ZOOM-NEW-1: keeps the farm name hint readable at 390 px and 200%', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/ }));
    const input = screen.getByPlaceholderText(/Willow Creek Rabbitry/);
    expect(input.className).toContain('gs-name-input');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 15rem\)\s*\{[\s\S]*?\.gs-name-input::placeholder\s*\{[^}]*font-size:\s*4\.5px/);
  });
});
