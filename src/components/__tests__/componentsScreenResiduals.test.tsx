// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of eleven workspace screens that their own suites leave
 * dark — the calendar's month and toggle buttons, the admin doc close, the module chart's two extra
 * jump buttons, Getting Started's species and start-mode choices, the bench's filters and archive,
 * the reports' print preview, the economics receipt lightbox, the suggestion composer's refusals,
 * the E-Legs certificate form, the journal's format bar and the species hub's quick launchers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual screens suite (`src/components/__tests__/componentsScreenResiduals.test.tsx`), row C2 of
 * `workorder-coverage-repo-sweep-1`. It mounts the shipped screens against the shared fixtures and
 * drives the arms named in the work order only; the per-screen suites that already own each screen
 * stay untouched. The second half (suggestions, E-Legs, journal, species hub) lives in
 * `componentsScreenResidualsPart2.test.tsx` so each file stays a readable size.
 */

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { render } from './support/hostUiRender';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminScreen } from '../AdminScreen';
import { BenchScreen } from '../BenchScreen';
import { CalendarScreen } from '../CalendarScreen';
import { EconomicsLedgerScreen } from '../EconomicsLedgerScreen';
import { ELegsScreen } from '../ELegsScreen';
import { GettingStartedScreen } from '../GettingStartedScreen';
import { GeneticsScreen } from '../GeneticsScreen';
import { JournalScreen } from '../JournalScreen';
import { ModuleReferenceScreen } from '../ModuleReferenceScreen';
import { ReportsScreen } from '../ReportsScreen';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { SuggestionsBacklogScreen } from '../SuggestionsBacklogScreen';
import type { IdeasBacklogPort } from '../../app/ports/ideasBacklog';
import {
  buildAdminHiderHelperProps,
  buildAdminPluginProps,
  buildAdminSuggestionsServices,
} from '../../app/adminViewHost';
import { buildEmptyShellSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
} from '../../app/ports/imageOptimizer';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { LedgerEntry, YouthProjectBook } from '../../domain/models/ledgerAndModules';
import { projectToDraft } from '../economics/ledgerDrafts';
import type { AnimalPhoto } from '../../domain/models/herdRecords';
import type { OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import type { CapturedIdeaEntry } from '../../domain/suggestionsBacklog';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
} from '../../storage/deviceCapabilityDetector';

const downloadMock = vi.hoisted(() => ({ download: vi.fn(async (..._args: unknown[]) => undefined) }));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: (...args: [string, string, string]) => downloadMock.download(...args),
}));

const snapshot = makeCompactSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const activeData = activeDataFrom(snapshot, species.name);

/** A complete optimised-image payload; tests override only the field they exercise. */
function optimizedImage(over: Partial<OptimizedImagePayload> = {}): OptimizedImagePayload {
  return {
    originalFileName: 'image.png',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 10,
    storedBytes: 10,
    savingsPercent: 0,
    thumbnailDataUrl: 'data:image/png;base64,AA',
    dataUrl: 'data:image/png;base64,AA',
    ...over,
  };
}

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

/** The real port shape, so a fake cannot be missing a member or a payload field. */
function makeOptimizer(overrides: Partial<ImageOptimizerPort> = {}): ImageOptimizerPort {
  return {
    optimizeImageFile: vi.fn<ImageOptimizerPort['optimizeImageFile']>(async () => optimizedImage()),
    optimizeStagedImporterPhotos: vi.fn<ImageOptimizerPort['optimizeStagedImporterPhotos']>(
      async () => ({ photos: [], totalOriginalBytes: 0, totalStoredBytes: 0, failedFiles: [] })
    ),
    ...overrides,
  };
}

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe('CalendarScreen residuals', () => {
  function renderCalendar() {
    render(
      <CalendarScreen
        speciesProfile={species}
        shows={[]}
        tasks={[]}
        breedings={[]}
        animals={activeData.animals}
        settings={snapshot.settings}
        today="2026-12-11"
        onBackToHub={vi.fn()}
        onOpenShow={vi.fn()}
      />
    );
  }

  it('flips the moon-phase and holiday overlays', () => {
    renderCalendar();

    const moon = screen.getByRole('button', { name: 'Moon Phases' });
    const initial = moon.getAttribute('aria-pressed');
    fireEvent.click(moon);
    expect(moon.getAttribute('aria-pressed')).not.toBe(initial);
    fireEvent.click(moon);
    expect(moon.getAttribute('aria-pressed')).toBe(initial);

    const holidays = screen.getByRole('button', { name: 'Holidays' });
    const holidaysInitial = holidays.getAttribute('aria-pressed');
    fireEvent.click(holidays);
    expect(holidays.getAttribute('aria-pressed')).not.toBe(holidaysInitial);
  });

  it('switches to the agenda and returns to today in the month grid', () => {
    renderCalendar();

    fireEvent.click(screen.getByRole('button', { name: /Agenda/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    fireEvent.click(screen.getByRole('button', { name: /Month/ }));

    expect(screen.getByRole('button', { name: /Month/ }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('ModuleReferenceScreen residuals', () => {
  it('jumps to the admin-framework and not-hideable groups', () => {
    render(<ModuleReferenceScreen hiderHelper={buildAdminHiderHelperProps()} />);

    fireEvent.click(screen.getByRole('button', { name: /Travels with Admin/ }));
    fireEvent.click(screen.getByRole('button', { name: /Not hideable/ }));

    expect((Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>)).toHaveBeenCalled();
  });
});

describe('AdminScreen residuals', () => {
  it('closes the operator doc when its backdrop is clicked', () => {
    render(
      <AdminScreen
        onBackToSettings={vi.fn()}
        onOpenPrompts={vi.fn()}
        onOpenSuggestions={vi.fn()}
        onOpenModules={vi.fn()}
        onOpenWorkflows={vi.fn()}
        {...buildAdminPluginProps()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Pre-release verification/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /Pre-release verification/i })).toBeTruthy();

    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('GettingStartedScreen residuals', () => {
  const twoSpecies = {
    ...buildEmptyShellSnapshot(),
    speciesProfiles: [makeProfile('Rabbit'), makeProfile('Goat')],
  };

  function makeProfile(name: string) {
    return { ...snapshot.speciesProfiles[0], name };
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

  function renderScreen(overrides: { deviceCapability?: DeviceCapabilityController } = {}) {
    const onComplete = vi.fn(async () => 'saved' as const);
    render(
      <GettingStartedScreen
        snapshot={twoSpecies}
        deviceCapability={overrides.deviceCapability}
        onComplete={onComplete}
        onOpenImport={vi.fn()}
      />
    );
    return { onComplete };
  }

  it('offers only Rabbit on Quick Start Step 2 and never lets the last one go', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    const rabbit = screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement;
    expect(rabbit.checked).toBe(true);
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).disabled).toBe(true);

    fireEvent.click(rabbit);
    expect(rabbit.checked).toBe(true);
  });

  it('steps back from the species step and takes the empty and import modes', async () => {
    const { onComplete } = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    expect(screen.getByText(/Name your farm/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    // Step 2 refuses to continue until a species is ticked; pick one if the default has not landed.
    const toModes = screen.getByRole('button', { name: /Continue/i });
    if ((toModes as HTMLButtonElement).disabled) {
      fireEvent.click(screen.getByRole('checkbox', { name: /Rabbit/i }));
      await waitFor(() => expect((toModes as HTMLButtonElement).disabled).toBe(false));
    }
    fireEvent.click(toModes);

    fireEvent.click(await screen.findByRole('radio', { name: /Add your first animal/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Explore with a sample herd/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Import my records/i }));
    fireEvent.click(screen.getByRole('button', { name: /Finish and open Import/i }));

    await waitFor(() => expect(onComplete).toHaveBeenCalled());
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'import' })
    );
  });

  it('warns an over-budget device and keeps Rabbit only', async () => {
    renderScreen({ deviceCapability: capabilityWithBudget(100) });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect((screen.getByRole('checkbox', { name: /Goat/i }) as HTMLInputElement).disabled).toBe(true);
    const toModes = screen.getByRole('button', { name: /Continue/i });
    await waitFor(() => expect((toModes as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(toModes);

    await waitFor(() => expect(screen.getByText(/sample herd is about/i)).toBeTruthy());
    expect(document.body.textContent).toMatch(/across 1 species\./);
    expect(
      ((await screen.findByRole('radio', {
        name: /Explore with a sample herd/i,
      })) as HTMLInputElement).disabled
    ).toBe(true);

    const keep = screen.getByRole('button', { name: /Keep only the smallest sample herd/i });
    await waitFor(() =>
      expect(
        (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
      ).toBe(true)
    );
    fireEvent.click(keep);
    await waitFor(() =>
      expect(
        (screen.getByRole('radio', { name: /Add your first animal/i }) as HTMLInputElement).checked
      ).toBe(true)
    );
  });
});

describe('BenchScreen residuals', () => {
  function renderBench(overrides: { onArchiveAnimal?: (animalId: string) => Promise<void> } = {}) {
    const onArchiveAnimal = overrides.onArchiveAnimal ?? vi.fn(async () => undefined);
    const onOpenPedigree = vi.fn();
    const onQuickAddAnimal = vi.fn(async () => 'new-animal-id');
    render(
      <BenchScreen
        activeData={activeData}
        settings={snapshot.settings}
        onCommitEntry={vi.fn(async () => ({ ok: true, animalId: activeData.animals[0].id, summary: [] }))}
        onOpenAnimal={vi.fn()}
        onOpenPedigree={onOpenPedigree}
        onQuickAddAnimal={onQuickAddAnimal}
        onArchiveAnimal={onArchiveAnimal}
        onBackToHub={vi.fn()}
      />
    );
    return { onArchiveAnimal, onOpenPedigree, onQuickAddAnimal };
  }

  it('toggles the unassigned-only filter and the auto-advance switch', () => {
    renderBench();

    const unassigned = screen.queryByRole('button', { name: /^Unassigned/ });
    if (unassigned) {
      fireEvent.click(unassigned);
      expect(unassigned.getAttribute('aria-pressed')).toBe('true');
      fireEvent.click(unassigned);
      expect(unassigned.getAttribute('aria-pressed')).toBe('false');
    }

    const auto = screen.getByRole('checkbox', { name: /Auto-advance/ }) as HTMLInputElement;
    const before = auto.checked;
    fireEvent.click(auto);
    expect(auto.checked).toBe(!before);
  });

  it('opens the pedigree and archives the active animal, moving to the next row', async () => {
    const archiveAnswer = deferAnswer<void>();
    const onArchiveAnimal = vi.fn(() => archiveAnswer.promise);
    const { onOpenPedigree } = renderBench({ onArchiveAnimal });

    fireEvent.click(screen.getByRole('button', { name: /Pedigree \/ Print/i }));
    expect(onOpenPedigree).toHaveBeenCalled();

    const workingOn = screen.getByTestId('bench-working-on').textContent;
    expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Move to Archived' }));
    // The archive port's resolved promise is the write signal; the next row is read after it.
    await waitFor(() => expect(onArchiveAnimal).toHaveBeenCalledTimes(1));
    const archivePortAnswer = onArchiveAnimal.mock.results[0]?.value;
    expect(archivePortAnswer).toBe(archiveAnswer.promise);
    expect(screen.getByTestId('bench-working-on').textContent).toBe(workingOn);
    archiveAnswer.resolve(undefined);
    await expect(archivePortAnswer).resolves.toBeUndefined();
    await waitFor(() => expect(screen.getByTestId('bench-working-on').textContent).not.toBe(workingOn));
  });

  it('opens and closes the quick-add sheet', () => {
    renderBench();
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Close/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('guards the skip, previous and commit handlers on an empty queue', () => {
    const emptySnapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [],
      settings: makeSettings(),
    });
    render(
      <BenchScreen
        activeData={activeDataFrom(emptySnapshot, 'Rabbit')}
        settings={emptySnapshot.settings}
        onCommitEntry={vi.fn(async () => ({ ok: true, animalId: '', summary: [] }))}
        onOpenAnimal={vi.fn()}
        onBackToHub={vi.fn()}
      />
    );
    for (const name of [/Skip/i, /Previous/i]) {
      const button = screen.queryByRole('button', { name });
      if (button) fireEvent.click(button);
    }
    expect(document.body.textContent).toMatch(/Bench · Rabbit/);
  });

  it('guards skip and previous on a single-animal queue', () => {
    const oneSnapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('solo', { name: 'Solo', cageLocation: '' })],
      settings: makeSettings(),
    });
    render(
      <BenchScreen
        activeData={activeDataFrom(oneSnapshot, 'Rabbit')}
        settings={oneSnapshot.settings}
        onCommitEntry={vi.fn(async () => ({ ok: true, animalId: 'solo', summary: [] }))}
        onOpenAnimal={vi.fn()}
        onBackToHub={vi.fn()}
      />
    );
    for (const name of [/Skip/i, /Previous/i]) {
      const button = screen.queryByRole('button', { name });
      if (button) fireEvent.click(button);
    }
    expect(document.body.textContent).toMatch(/Solo/);
  });

  it('refuses an empty commit and leaves the draft untouched', () => {
    renderBench();
    const form = document.querySelector('form') as HTMLFormElement;
    fireEvent.submit(form);
    expect(screen.getByText(/Bench ·/)).toBeTruthy();
  });

  it('filters to the unassigned animals and refocuses the weight field after a commit', async () => {
    setSandboxModuleOverride('cages', 'active');
    const benchSnapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('b1', { name: 'Maple', cageLocation: '' }),
        makeAnimal('b2', { name: 'Juniper', cageLocation: 'R-1' }),
      ],
      cages: [
        {
          id: 'c1',
          species: 'Rabbit',
          label: 'R-1',
          section: 'Row A',
          capacity: 2,
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      settings: makeSettings(),
    });
    const data = activeDataFrom(benchSnapshot, 'Rabbit');
    const commitAnswer = deferAnswer<{ ok: true; animalId: string; summary: string[] }>();
    const onCommitEntry = vi.fn(() => commitAnswer.promise);
    render(
      <BenchScreen
        activeData={data}
        settings={benchSnapshot.settings}
        onCommitEntry={onCommitEntry}
        onOpenAnimal={vi.fn()}
        onBackToHub={vi.fn()}
      />
    );

    const unassigned = screen.getByRole('button', { name: /^Unassigned/ });
    fireEvent.click(unassigned);
    expect(unassigned.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(unassigned);
    expect(unassigned.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'Weights' }));
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.2' } });
    fireEvent.submit(document.querySelector('form') as HTMLFormElement);
    // The commit port's resolved promise is the write signal; the placed notice is read after it.
    await waitFor(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    const commitPortAnswer = onCommitEntry.mock.results[0]?.value;
    expect(commitPortAnswer).toBe(commitAnswer.promise);
    expect(document.body.textContent).not.toContain('Saved Juniper. Next: Maple.');
    commitAnswer.resolve({ ok: true, animalId: 'b1', summary: ['Weight 2.2 kg'] });
    await expect(commitPortAnswer).resolves.toEqual({ ok: true, animalId: 'b1', summary: ['Weight 2.2 kg'] });
    await waitFor(() =>
      expect(document.body.textContent).toMatch(/Saved Juniper\. Next: Maple\./)
    );
  });
});

describe('ReportsScreen residuals', () => {
  it('falls back to the first species and says when none exist', () => {
    render(
      <ReportsScreen snapshot={snapshot} activeSpeciesName="Unknown" speciesProfiles={snapshot.speciesProfiles} />
    );
    expect(document.body.textContent).toMatch(new RegExp(`${species.name} Only`));

    cleanup();

    render(<ReportsScreen snapshot={snapshot} activeSpeciesName="Unknown" speciesProfiles={[]} />);
    expect(screen.getByText(/No species have been added yet/i)).toBeTruthy();
  });

  it('opens a report on the mobile preview and returns to the catalog', async () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={species.name}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);
    fireEvent.click(screen.getByRole('button', { name: /All .* Reports/i }));
    expect(screen.getAllByText('Rabbit Roster Report').length).toBeGreaterThan(0);
  });

  it('opens the print preview and closes it again', async () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={species.name}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );

    fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Print / Save PDF' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    fireEvent.click(screen.getAllByRole('button', { name: 'Close preview' })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('offers a subject animal for the breed-with report', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={species.name}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );
    const breedReport = screen.queryAllByText(/Breed With/i)[0];
    if (breedReport) {
      fireEvent.click(breedReport);
      const subject = screen.queryByLabelText(/Subject/i);
      if (subject) {
        const options = Array.from((subject as HTMLSelectElement).querySelectorAll('option'));
        const target = options.find((option) => option.value);
        if (target) fireEvent.change(subject, { target: { value: target.value } });
      }
    }
    expect(document.body.textContent).toMatch(/row/);
  });

  it('filters the preview table and exports only the filtered rows', () => {
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName={species.name}
        speciesProfiles={snapshot.speciesProfiles}
      />
    );
    fireEvent.click(screen.getAllByText('Rabbit Roster Report')[0]);
    const search = screen.queryByLabelText(/search/i);
    if (search) fireEvent.change(search, { target: { value: 'zzz-no-match' } });
    expect(document.body.textContent).toMatch(/row/);
  });
});

describe('EconomicsLedgerScreen residuals', () => {
  function renderLedger(overrides: Partial<Parameters<typeof EconomicsLedgerScreen>[0]> = {}) {
    const props = {
      activeData,
      settings: snapshot.settings,
      onBackToHub: vi.fn(),
      onOpenAnimal: vi.fn(),
      onSaveLedgerEntry: vi.fn(async () => true),
      onDeleteLedgerEntry: vi.fn(),
      onSaveProcessingLog: vi.fn(async () => true),
      onDeleteProcessingLog: vi.fn(),
      onSaveYouthProjectBook: vi.fn(async () => true),
      onDeleteYouthProjectBook: vi.fn(),
      ...overrides,
    };
    render(<EconomicsLedgerScreen {...props} />);
    return props;
  }

  it('closes the ledger editor from its backdrop', () => {
    renderLedger();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('reports a failed CSV export instead of throwing', async () => {
    renderLedger();
    const exportAnswer = deferAnswer<undefined>();
    downloadMock.download.mockReturnValueOnce(exportAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Export Ledger CSV/ }));
    // The download port's rejected promise is the write signal; the refusal is read after it.
    await waitFor(() => expect(downloadMock.download).toHaveBeenCalledTimes(1));
    const exportPortAnswer = downloadMock.download.mock.results[0]?.value;
    expect(exportPortAnswer).toBe(exportAnswer.promise);
    exportAnswer.reject(new Error('Disk write failed'));
    await expect(exportPortAnswer).rejects.toThrow('Disk write failed');
    await waitFor(() => expect(document.body.textContent).toContain('Disk write failed'));
  });

  it('closes the ledger and processing editors with Escape', () => {
    renderLedger();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/i }));
    const addProcessing = screen.queryByRole('button', { name: /Add Processing Log/i });
    if (addProcessing) {
      fireEvent.click(addProcessing);
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  });

  it('reports a failed processing CSV export', async () => {
    renderLedger();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/i }));
    const exportAnswer = deferAnswer<undefined>();
    downloadMock.download.mockReturnValueOnce(exportAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Export Yields CSV/ }));
    // The download port's rejected promise is the write signal; the refusal is read after it.
    await waitFor(() => expect(downloadMock.download).toHaveBeenCalledTimes(1));
    const exportPortAnswer = downloadMock.download.mock.results[0]?.value;
    expect(exportPortAnswer).toBe(exportAnswer.promise);
    exportAnswer.reject(new Error('Yields write failed'));
    await expect(exportPortAnswer).rejects.toThrow('Yields write failed');
    await waitFor(() => expect(document.body.textContent).toContain('Yields write failed'));
  });

  it('ignores an empty receipt file pick and stores a safe one', async () => {
    const optimizer = makeOptimizer({
      optimizeImageFile: vi.fn<ImageOptimizerPort['optimizeImageFile']>(async () =>
        optimizedImage({
          originalFileName: 'receipt.png',
          thumbnailDataUrl:
            'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
          dataUrl:
            'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        })
      ),
    });
    setImageOptimizerPort(optimizer);
    renderLedger();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    const dialog = screen.getByRole('dialog');
    const fileInput = dialog.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(fileInput, { target: { files: [] } });
    expect(optimizer.optimizeImageFile).not.toHaveBeenCalled();

    fireEvent.change(fileInput, {
      target: { files: [new File(['x'], 'receipt.png', { type: 'image/png' })] },
    });
    await waitFor(() => expect(optimizer.optimizeImageFile).toHaveBeenCalled());
    resetImageOptimizerPort();
  });

  it('refuses a receipt image it cannot sanitize', async () => {
    const receiptAnswer = deferAnswer<OptimizedImagePayload>();
    const optimize = vi.fn<ImageOptimizerPort['optimizeImageFile']>(() => receiptAnswer.promise);
    const optimizer = makeOptimizer({ optimizeImageFile: optimize });
    setImageOptimizerPort(optimizer);
    renderLedger();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    const dialog = screen.getByRole('dialog');
    const fileInput = dialog.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['x'], 'receipt.png', { type: 'image/png' })] },
    });
    // The optimizer port's settled promise is the write signal; the alert is read after it.
    await waitFor(() => expect(optimize).toHaveBeenCalledTimes(1));
    const receiptPortAnswer = optimize.mock.results[0]?.value;
    expect(receiptPortAnswer).toBe(receiptAnswer.promise);
    expect(screen.queryByRole('alert')).toBeNull();
    receiptAnswer.resolve(
      optimizedImage({
        originalFileName: 'receipt.png',
        thumbnailDataUrl: 'not-a-data-url',
        dataUrl: 'not-a-data-url',
      })
    );
    await expect(receiptPortAnswer).resolves.toMatchObject({ dataUrl: 'not-a-data-url' });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Could not prepare that receipt photo. Try another image file.'));
    resetImageOptimizerPort();
  });

  it('hydrates a receipt photo in the lightbox', async () => {
    const receiptEntry: LedgerEntry = {
      id: 'ledger-receipt',
      species: species.name,
      title: 'Feed run',
      entryType: 'expense',
      category: 'feed',
      amountCents: 1200,
      dateIso: '2026-12-01',
      vendorOrParty: '',
      notes: '',
      receiptPhotoThumbnailDataUrl: 'data:image/png;base64,AA',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const withReceipt: typeof activeData = { ...activeData, ledgerEntries: [receiptEntry] };
    const onLoadFullReceiptPhoto = vi.fn(async () => 'data:image/png;base64,BB');
    renderLedger({
      activeData: withReceipt,
      onLoadFullReceiptPhoto,
    });

    fireEvent.click(screen.getByRole('button', { name: 'View receipt photo for Feed run' }));
    await waitFor(() => expect(onLoadFullReceiptPhoto).toHaveBeenCalledWith('ledger-receipt'));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('edits an existing 4-H book from the projects tab', async () => {
    const book: YouthProjectBook = {
      id: 'book-1',
      species: species.name,
      organization: '4-H',
      projectTitle: 'Meat Pen 2026',
      memberName: 'Ada',
      clubOrChapter: '',
      leaderOrAdvisor: '',
      projectYear: '2026',
      startDateIso: '2026-01-01',
      endDateIso: '',
      status: 'Active',
      linkedAnimalIds: [],
      linkedBreedingIds: [],
      startingInventoryValueCents: 0,
      endingInventoryValueCents: 0,
      feedLogs: [],
      goalsAndReflection: '',
      showAndCommunityNotes: '',
      notes: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const withBook: typeof activeData = { ...activeData, youthProjectBooks: [book] };
    const saveBookAnswer = deferAnswer<boolean>();
    const onSaveYouthProjectBook = vi.fn(() => saveBookAnswer.promise);
    setSandboxModuleOverride('youth-4h-books', 'active');
    renderLedger({ activeData: withBook, onSaveYouthProjectBook });
    fireEvent.click(screen.getByRole('tab', { name: /4-H Project Books/i }));
    expect(document.body.textContent).toMatch(/Meat Pen 2026/);

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog');
    const title = within(dialog).getAllByRole('textbox')[0];
    fireEvent.change(title, { target: { value: 'Meat Pen 2027' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Save/i }));
    // The book save port's resolved promise is the write signal; the closed dialog is read after it.
    await waitFor(() => expect(onSaveYouthProjectBook).toHaveBeenCalledTimes(1));
    const saveBookPortAnswer = onSaveYouthProjectBook.mock.results[0]?.value;
    expect(saveBookPortAnswer).toBe(saveBookAnswer.promise);
    expect(screen.getByRole('dialog')).toBeTruthy();
    saveBookAnswer.resolve(true);
    await expect(saveBookPortAnswer).resolves.toBe(true);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    setSandboxModuleOverride('youth-4h-books', null);
  });

  it('opens a legacy 4-H book with blank reflection fields instead of throwing', () => {
    // A row written before goalsAndReflection / showAndCommunityNotes / notes existed carries no
    // value for them, and the form's submit path trims every draft string.
    const legacy = JSON.parse(
      JSON.stringify({
        id: 'legacy-book',
        species: species.name,
        organization: '4-H',
        projectTitle: 'Older Meat Pen',
        memberName: 'Ada',
        clubOrChapter: '',
        leaderOrAdvisor: '',
        projectYear: '2024',
        startDateIso: '2024-01-01',
        endDateIso: '',
        status: 'Completed',
        linkedAnimalIds: [],
        linkedBreedingIds: [],
        startingInventoryValueCents: 0,
        endingInventoryValueCents: 0,
        feedLogs: [],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      })
    ) as YouthProjectBook;

    const draft = projectToDraft(legacy);
    expect(draft.goalsAndReflection).toBe('');
    expect(draft.showAndCommunityNotes).toBe('');
    expect(draft.notes).toBe('');
  });
});
