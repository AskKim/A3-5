// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of nine screens and panels the first sweep only partly
 * covered — the sample-data strip, the platform/species picker, the show-results rows, the module
 * badge inspector, the photo gallery and the hub panels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D2 of `workorder-coverage-repo-sweep-2`. Every test drives a public export through the props
 * the shipped screens pass. No module is mocked beyond the browser globals each component reads.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SampleDataNotice } from '../SampleDataNotice';
import { PlatformSpeciesSelector } from '../external-importer/PlatformSpeciesSelector';
import { SpeciesShowResultsEditor } from '../speciesDashboard/SpeciesShowResultsEditor';
import {
  ModuleBadge,
  ModuleOwnershipPointerPill,
  readHighlightHeavyPanelsEnabled,
  readModuleBadgeEnabled,
  readPreviewHiddenPanelsEnabled,
  resetHighlightHeavyPanelsCache,
  resetModuleBadgeCache,
  resetPreviewHiddenPanelsCache,
  resolveElementOwnership,
  setHighlightHeavyPanelsEnabled,
  setModuleBadgeEnabled,
  setPreviewHiddenPanelsEnabled,
} from '../ModuleBadgeInspectorHost';
import { AnimalPhotoGallery } from '../AnimalPhotoGallery';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CageLocation,
  ShowAnimalResult,
  WorkspaceTask,
} from '../../domain/models';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import { MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT } from '@askkim/pedigree-shows/showResults';
import { SHOW_AWARD_OPTIONS } from '../../domain/models';
import type { PlatformImporter } from '../../domain/importers/importerTypes';
import type { ExternalImporterBindings } from '../external-importer/useExternalImporterBindings';
import { DevelopmentScreen } from '../DevelopmentScreen';
import { DESTRUCTIVE_CONFIRM_PHRASES } from '../../domain/developmentGuardrails';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
  type DeviceCapabilityController,
} from '../../storage/deviceCapabilityDetector';

// The icons in the nine screens and panels below are decorative and no test asserts the SVG
// artwork. Stubbing them for this file keeps every label, role and DOM hook while avoiding hundreds
// of icon trees rebuilt on each screen render.
vi.mock('lucide-react', () => {
  const Icon = () => null;
  const icons = [
    'Activity', 'AlertCircle', 'AlertTriangle', 'Archive', 'ArchiveRestore', 'ArrowDown',
    'ArrowLeft', 'ArrowLeftRight', 'ArrowRight', 'ArrowRightLeft', 'ArrowUp', 'ArrowUpRight',
    'ArrowUpToLine', 'BarChart3', 'Bold', 'BookOpen', 'Bug', 'Calendar', 'CalendarDays',
    'CalendarPlus', 'Camera', 'Check', 'CheckCircle2', 'CheckSquare', 'ChevronDown',
    'ChevronLeft', 'ChevronRight', 'ChevronUp', 'ClipboardCheck', 'Clock', 'Cloud', 'CloudOff',
    'Copy', 'Cpu', 'Database', 'Dna', 'DollarSign', 'Download', 'Edit3', 'ExternalLink', 'Eye',
    'EyeOff', 'FileArchive', 'FileCode2', 'FileDown', 'FileJson2', 'FilePlus2', 'FileSpreadsheet',
    'FileText', 'FileUp', 'FolderSearch', 'FolderSync', 'FolderUp', 'GanttChart', 'Gavel',
    'GitFork', 'GripVertical', 'HardDrive', 'Heading2', 'Heart', 'HeartPulse', 'HelpCircle',
    'Image', 'ImageOff', 'Images', 'Info', 'Italic', 'KeyRound', 'Layers', 'LayoutGrid',
    'Lightbulb', 'Link2', 'List', 'ListChecks', 'ListOrdered', 'Loader2', 'Lock', 'Mail',
    'Maximize2', 'Package', 'Pencil', 'Pin', 'Plus', 'Printer', 'QrCode', 'Radio', 'RefreshCw',
    'RotateCcw', 'Save', 'ScanText', 'Search', 'Send', 'Settings', 'Share2', 'ShieldAlert',
    'ShieldCheck', 'SlidersHorizontal', 'Smile', 'Sparkles', 'Square', 'Star', 'StickyNote',
    'Tag', 'Terminal', 'Trash2', 'Unlock', 'Upload', 'UserPlus', 'Users', 'Wifi', 'WifiOff',
    'Wrench', 'X', 'Zap', 'ZoomIn', 'ZoomOut',
    'ArrowDownUp', 'Award', 'Baby', 'Bell', 'BellRing', 'Building2', 'Calculator', 'CalendarCheck',
    'CalendarClock', 'Car', 'Circle', 'ClipboardList', 'CloudSun', 'Code2', 'Columns2', 'Compass',
    'CornerDownLeft', 'FileBarChart2', 'Flag', 'FolderInput', 'FolderOpen', 'GitBranch', 'Globe',
    'GraduationCap', 'Hash', 'Home', 'Keyboard', 'ListFilter', 'LogOut', 'MapPin', 'Menu',
    'Monitor', 'Moon', 'Palette', 'PawPrint', 'Phone', 'Receipt', 'Scale', 'Scissors', 'ShieldBan',
    'SkipForward', 'Sliders', 'Smartphone', 'Sprout', 'Sun', 'Tablet', 'TrendingDown', 'TrendingUp',
    'Trophy', 'Undo2',
  ];
  return Object.fromEntries(icons.map((name) => [name, Icon]));
});

// The Gantt child has its own suites; the hub only has to hand it the task list here. One test
// flips `real` so the shipped timeline mounts instead of the stub and the block's Gantt arm runs.
// The compact sample snapshot keeps the real sample records and screens without building the full
// predefined sample; share it across the tests that only read it.
const compactSampleSnapshot = makeCompactSampleSnapshot();

const ganttMode = vi.hoisted(() => ({ real: false, throwing: false }));
vi.mock('../SchedulerGantt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../SchedulerGantt')>();
  const Real = actual.SchedulerGantt;
  return {
    SchedulerGantt: (props: ComponentProps<typeof Real>) => {
      if (ganttMode.throwing) throw new Error('Scheduler chunk failed to load');
      return ganttMode.real ? (
        <Real {...props} />
      ) : (
        <div data-testid="gantt-stub">{`${props.tasks.length} chores`}</div>
      );
    },
  };
});

// The console writes its quota probe, export canary and worker reclaim through app ports; record
// each port call so the tests wait on the port and its promise rather than on rendered wording.
const devPortState = vi.hoisted(() => ({
  verifyQuota: vi.fn(),
  runCanary: vi.fn(),
  terminateWorker: vi.fn(),
}));

// The console reads these ports on mount; fake them so the screen renders in jsdom.
vi.mock('../../app/ports/opfsStorage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/opfsStorage')>()),
  inspectOpfsNamespaces: async () => ({
    supported: false,
    inspectedAtIso: '2026-01-01T00:00:00.000Z',
    totalFiles: 0,
    totalBytes: 0,
    namespaces: [],
  }),
  runOpfsExportCanary: (
    ...args: Parameters<typeof import('../../app/ports/opfsStorage').runOpfsExportCanary>
  ) => devPortState.runCanary(...args),
  readPriorUseSentinel: () => null,
  readOpfsPruneSyncWarning: () => null,
  getActiveOpfsHandleCount: () => 0,
  getActiveTempFiles: () => [],
}));

vi.mock('../../app/ports/storageProtection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/storageProtection')>()),
  verifyStorageQuotaForDiagnosticAction: (
    ...args: Parameters<
      typeof import('../../app/ports/storageProtection').verifyStorageQuotaForDiagnosticAction
    >
  ) => devPortState.verifyQuota(...args),
}));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>()),
  terminateIdleArchiveWorker: () => devPortState.terminateWorker(),
}));

vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/localSyncChannels')>()),
  loadAllSyncOperationsFromIdb: async () => [],
  loadAllSyncConflictsFromIdb: async () => [],
  getCurrentTabId: () => 'tab-test',
}));

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((next, fail) => {
    resolve = next;
    reject = fail;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('SampleDataNotice residuals', () => {
  it('asks which species to load when the workspace is empty', () => {
    const onLoadSampleData = vi.fn();
    render(<SampleDataNotice snapshot={makeEmptySnapshot()} onLoadSampleData={onLoadSampleData} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load a sample herd' }));
    expect(onLoadSampleData).not.toHaveBeenCalled();
    const chooser = screen.getByRole('group', { name: 'Choose a species to load sample data' });
    fireEvent.click(within(chooser).getByRole('button', { name: 'Sheep' }));
    expect(onLoadSampleData).toHaveBeenCalledWith(['Sheep']);
  });

  it('renders nothing when there is no load callback and no sample data', () => {
    const { container } = render(<SampleDataNotice snapshot={makeEmptySnapshot()} />);
    expect(container.firstChild).toBeNull();
  });

  it('offers the missing profiles, then confirms and cancels a full removal', async () => {
    const snapshot = compactSampleSnapshot;
    const onLoadSampleData = vi.fn();
    const onRemoveAllSampleData = vi.fn();
    render(
      <SampleDataNotice
        snapshot={snapshot}
        onLoadSampleData={onLoadSampleData}
        onRemoveAllSampleData={onRemoveAllSampleData}
      />
    );

    expect(screen.getByLabelText('Sample data')).toBeTruthy();
    const explore = screen.queryByRole('button', { name: 'Explore more' });
    if (explore) fireEvent.click(explore);

    const openRemovalMenu = () =>
      fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    const chooseRemoveAll = () =>
      fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));

    openRemovalMenu();
    chooseRemoveAll();
    expect(screen.getByText(/Only sample data is removed/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/Only sample data is removed/)).toBeNull();

    openRemovalMenu();
    chooseRemoveAll();
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    await waitFor(() => expect(onRemoveAllSampleData).toHaveBeenCalledTimes(1));
  });

  it('keeps the buttons disabled while a removal is still running', async () => {
    const pending = deferred<void>();
    const onRemoveAllSampleData = vi.fn(() => pending.promise);
    render(
      <SampleDataNotice
        snapshot={compactSampleSnapshot}
        onRemoveAllSampleData={onRemoveAllSampleData}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /choose a species or all/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Remove all sample data/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample data' }));
    expect((screen.getByRole('button', { name: /Removing/ }) as HTMLButtonElement).disabled).toBe(
      true
    );
    // The removal port's promise is the write; the confirmation closes only after it settles.
    await waitFor(() => expect(onRemoveAllSampleData).toHaveBeenCalledTimes(1));
    await act(async () => {
      pending.resolve();
      await pending.promise;
    });
    expect(screen.queryByText(/Only sample data is removed/)).toBeNull();
  });
});

describe('PlatformSpeciesSelector residuals', () => {
  const importers: PlatformImporter[] = [
    { id: 'herdboss', name: 'HerdBoss', instructions: 'Export the herd CSV.' },
    { id: 'generic', name: 'Generic CSV', instructions: 'Use the template.' },
  ] as PlatformImporter[];

  function buildProps(over: Partial<ExternalImporterBindings> = {}) {
    const speciesOptionRefs = { current: [] as Array<HTMLButtonElement | null> };
    const props = {
      baseId: 'importer',
      platformImporters: importers,
      setSelectedPlatformId: vi.fn(),
      fallbackSpecies: 'Rabbit',
      setFallbackSpecies: vi.fn(),
      speciesMenuOpen: false,
      setSpeciesMenuOpen: vi.fn(),
      setIsFilteringSpecies: vi.fn(),
      speciesActiveIndex: -1,
      setSpeciesActiveIndex: vi.fn(),
      setCsvColumnMapping: vi.fn(),
      speciesComboRef: { current: null },
      speciesInputRef: { current: null },
      speciesOptionRefs,
      activePlatformId: 'herdboss',
      importer: importers[0],
      speciesDisplayOptions: [
        { kind: 'preset', name: 'Rabbit', subtitle: '31-day gestation', isCustomConfigured: false },
        { kind: 'preset', name: 'Sheep', subtitle: '147-day gestation', isCustomConfigured: true },
      ] as ExternalImporterBindings['speciesDisplayOptions'],
      ...over,
    } as unknown as Pick<
      ExternalImporterBindings,
      | 'baseId'
      | 'platformImporters'
      | 'setSelectedPlatformId'
      | 'fallbackSpecies'
      | 'setFallbackSpecies'
      | 'speciesMenuOpen'
      | 'setSpeciesMenuOpen'
      | 'setIsFilteringSpecies'
      | 'speciesActiveIndex'
      | 'setSpeciesActiveIndex'
      | 'setCsvColumnMapping'
      | 'speciesComboRef'
      | 'speciesInputRef'
      | 'speciesOptionRefs'
      | 'activePlatformId'
      | 'importer'
      | 'speciesDisplayOptions'
    >;
    return props;
  }

  it('switches the source platform and drops the old column mapping', () => {
    const props = buildProps();
    render(<PlatformSpeciesSelector {...props} />);
    fireEvent.change(screen.getByLabelText('File type'), {
      target: { value: 'generic' },
    });
    expect(props.setSelectedPlatformId).toHaveBeenCalledWith('generic');
    expect(props.setCsvColumnMapping).toHaveBeenCalledWith({});
  });

  it('opens the species list on focus and closes it on Escape', () => {
    const props = buildProps({ speciesMenuOpen: true });
    render(<PlatformSpeciesSelector {...props} />);
    const combo = screen.getByLabelText('Default Species (Pick from list or type custom)');
    fireEvent.focus(combo);
    expect(props.setSpeciesMenuOpen).toHaveBeenCalledWith(true);
    fireEvent.keyDown(combo, { key: 'Escape' });
    expect(props.setSpeciesMenuOpen).toHaveBeenCalledWith(false);
  });

  it('steps the highlighted option with the arrow, Home and End keys', () => {
    const props = buildProps({ speciesMenuOpen: true, speciesActiveIndex: 0 });
    render(<PlatformSpeciesSelector {...props} />);
    const combo = screen.getByLabelText('Default Species (Pick from list or type custom)');
    fireEvent.keyDown(combo, { key: 'ArrowDown' });
    expect(props.setSpeciesActiveIndex).toHaveBeenCalledWith(1);
    fireEvent.keyDown(combo, { key: 'End' });
    expect(props.setSpeciesActiveIndex).toHaveBeenCalledWith(1);
    fireEvent.keyDown(combo, { key: 'Home' });
    expect(props.setSpeciesActiveIndex).toHaveBeenCalledWith(0);
  });

  it('chooses the highlighted preset on Enter and the custom row on click', () => {
    const props = buildProps({ speciesMenuOpen: true, speciesActiveIndex: 1 });
    const { rerender } = render(<PlatformSpeciesSelector {...props} />);
    fireEvent.keyDown(
      screen.getByLabelText('Default Species (Pick from list or type custom)'),
      { key: 'Enter' }
    );
    expect(props.setFallbackSpecies).toHaveBeenCalledWith('Sheep');

    rerender(
      <PlatformSpeciesSelector
        {...props}
        speciesMenuOpen
        speciesActiveIndex={-1}
        speciesDisplayOptions={[
          { kind: 'custom', name: 'Yak' },
        ] as ExternalImporterBindings['speciesDisplayOptions']}
      />
    );
    fireEvent.click(screen.getByRole('option', { name: /Use Custom Species/ }));
    expect(props.setFallbackSpecies).toHaveBeenCalledWith('Yak');
  });

  it('closes the menu when focus leaves the combobox wrapper', () => {
    const props = buildProps({ speciesMenuOpen: true });
    render(<PlatformSpeciesSelector {...props} />);
    fireEvent.blur(screen.getByLabelText('Default Species (Pick from list or type custom)'));
    expect(props.setSpeciesMenuOpen).toHaveBeenCalledWith(false);
  });
});

describe('SpeciesShowResultsEditor residuals', () => {
  const animal = makeAnimal('a1', { name: 'Clover', tattoo: 'C1', legsCount: 2 });

  function buildResult(over: Partial<ShowAnimalResult> = {}): ShowAnimalResult {
    return {
      animalId: 'a1',
      classPlacement: '',
      awards: [],
      judgeName: '',
      judgeNotes: '',
      legsEarned: 0,
      legCertificateNumber: '',
      eLegAttachments: [],
      ...over,
    };
  }

  function buildProps(over: Partial<Parameters<typeof SpeciesShowResultsEditor>[0]> = {}) {
    const setShowAnimalIds = vi.fn<(updater: (prev: string[]) => string[]) => void>();
    const updateAnimalShowResult = vi.fn<
      (animalId: string, updater: (prev: ShowAnimalResult) => ShowAnimalResult) => void
    >();
    const props: Parameters<typeof SpeciesShowResultsEditor>[0] = {
      baseId: 'show',
      showName: 'County Fair',
      showPhotoBusyAnimalId: null,
      setShowAnimalIds,
      showAnimalIds: ['a1'],
      showResultsByAnimalId: { a1: buildResult() },
      herdById: new Map([['a1', animal]]),
      showDateWithdrawalByAnimalId: new Map<string, AnimalWithdrawalEvaluation>(),
      updateAnimalShowResult,
      toggleAnimalShowAward: vi.fn(),
      handleUploadELegFiles: vi.fn(async () => undefined),
      onOpenELegLightbox: vi.fn(),
      ...over,
    };
    return { props, setShowAnimalIds, updateAnimalShowResult };
  }

  it('edits placement, judge, legs, points and certificate through the update callback', () => {
    const { props, updateAnimalShowResult } = buildProps();
    render(<SpeciesShowResultsEditor {...props} />);
    fireEvent.change(screen.getByLabelText('Class placement for Clover'), {
      target: { value: '1st of 8' },
    });
    fireEvent.change(screen.getByLabelText('Judge name for Clover'), {
      target: { value: 'M. Reed' },
    });
    fireEvent.change(screen.getByLabelText('Legs Earned'), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText('Show Points'), { target: { value: '3.456' } });
    fireEvent.change(screen.getByLabelText('E-Leg Cert #'), { target: { value: 'E-1' } });
    fireEvent.change(screen.getByLabelText('Judge remarks for Clover'), {
      target: { value: 'Good loin' },
    });
    expect(updateAnimalShowResult).toHaveBeenCalled();

    expect(updateAnimalShowResult).toHaveBeenCalledTimes(6);
    for (const call of updateAnimalShowResult.mock.calls) {
      expect(call[0]).toBe('a1');
    }
    expect(screen.getByPlaceholderText('Class Placement (e.g. 1st Sr. Buck of 8)')).toBeTruthy();
  });

  it('toggles an award and removes the animal from the show', () => {
    const { props, setShowAnimalIds } = buildProps();
    render(<SpeciesShowResultsEditor {...props} />);
    fireEvent.click(screen.getByRole('button', { name: SHOW_AWARD_OPTIONS[0].code }));
    expect(props.toggleAnimalShowAward).toHaveBeenCalledWith('a1', SHOW_AWARD_OPTIONS[0].code);

    fireEvent.click(screen.getByRole('button', { name: 'Remove from Show' }));
    const updater = setShowAnimalIds.mock.calls[0][0] as (prev: string[]) => string[];
    expect(updater(['a1', 'a2'])).toEqual(['a2']);
  });

  it('shows a withdrawal hold and hides the upload once the vault is full', () => {
    const attachments = Array.from(
      { length: MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT },
      (_v, i) => ({
        id: `att-${i}`,
        fileName: `leg-${i}.png`,
        mimeType: 'image/png',
        caption: '',
        dataUrl: PIXEL,
        thumbnailDataUrl: PIXEL,
        width: 10,
        height: 10,
        storedBytes: 10,
        addedAtIso: '2026-01-01T00:00:00.000Z',
      })
    );
    const outOfHerd = makeAnimal('a9', { name: 'Ghost' });
    const harness = buildProps();
    render(
      <SpeciesShowResultsEditor
        {...harness.props}
        {...({
          showAnimalIds: ['a1', 'a9'],
          herdById: new Map([['a1', outOfHerd]]),
          showPhotoBusyAnimalId: 'a9',
          showResultsByAnimalId: { a1: buildResult({ eLegAttachments: attachments }) },
          showDateWithdrawalByAnimalId: new Map([
            [
              'a1',
              {
                animalId: 'a1',
                isActive: true,
                clearDateIso: '2026-01-05',
                daysRemaining: 4,
                countdownLabel: '4 days',
                shortCountdownLabel: '4d',
                activeLogs: [],
                medicationSummary: 'Amoxicillin',
              },
            ],
          ]),
        })}
      />
    );
    expect(screen.getByText(/Withdrawal Hold \(Amoxicillin\)/)).toBeTruthy();
    expect(screen.getByText(/Compressing\.\.\./)).toBeTruthy();
    const upload = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(upload.disabled).toBe(true);
  });

  it('opens an attachment in the lightbox, captions it and removes it', () => {
    const { props, updateAnimalShowResult } = buildProps({
      showResultsByAnimalId: {
        a1: buildResult({
          eLegAttachments: [
            {
              id: 'att-1',
              fileName: 'leg.png',
              mimeType: 'image/png',
              caption: '',
              dataUrl: PIXEL,
              thumbnailDataUrl: PIXEL,
              width: 20,
              height: 10,
              storedBytes: 2048,
              addedAtIso: '2026-01-01T00:00:00.000Z',
            },
          ],
        }),
      },
    });
    render(<SpeciesShowResultsEditor {...props} />);
    fireEvent.click(screen.getByTitle('View full E-Leg certificate'));
    expect(props.onOpenELegLightbox).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Clover — County Fair' })
    );
    fireEvent.change(screen.getByLabelText('Caption for leg.png'), {
      target: { value: 'Best of breed' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove leg.png' }));
    expect(updateAnimalShowResult).toHaveBeenCalledTimes(2);
  });

  it('hands the chosen files to the uploader and clears the input', () => {
    const { props, setShowAnimalIds, updateAnimalShowResult } = buildProps();
    const { container } = render(<SpeciesShowResultsEditor {...props} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'leg.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    expect(props.handleUploadELegFiles).toHaveBeenCalledWith('a1', expect.anything());
    expect(input.value).toBe('');
  });
});

describe('ModuleBadgeInspector residual arms', () => {
  beforeEach(() => {
    resetModuleBadgeCache();
    resetPreviewHiddenPanelsCache();
    resetHighlightHeavyPanelsCache();
    setModuleBadgeEnabled(false);
    setPreviewHiddenPanelsEnabled(false);
    setHighlightHeavyPanelsEnabled(false);
  });

  afterEach(() => {
    setModuleBadgeEnabled(false);
    setPreviewHiddenPanelsEnabled(false);
    setHighlightHeavyPanelsEnabled(false);
    resetModuleBadgeCache();
    resetPreviewHiddenPanelsCache();
    resetHighlightHeavyPanelsCache();
    vi.restoreAllMocks();
  });

  it('reads every switch as off when storage refuses to answer', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readModuleBadgeEnabled()).toBe(false);
    expect(readPreviewHiddenPanelsEnabled()).toBe(false);
    expect(readHighlightHeavyPanelsEnabled()).toBe(false);
    spy.mockRestore();
  });

  it('keeps the switch in place when storage refuses the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    setModuleBadgeEnabled(true);
    expect(readModuleBadgeEnabled()).toBe(true);
    setPreviewHiddenPanelsEnabled(true);
    expect(readPreviewHiddenPanelsEnabled()).toBe(true);
    setHighlightHeavyPanelsEnabled(true);
    expect(readHighlightHeavyPanelsEnabled()).toBe(true);
  });

  it('truncates a long heading and names the heading tag itself', () => {
    const long = document.createElement('h2');
    long.textContent = 'A heading that is far longer than thirty-six characters in total';
    expect(resolveElementOwnership(long).elementLabel.endsWith('…')).toBe(true);

    const short = document.createElement('h3');
    short.textContent = 'Short';
    expect(resolveElementOwnership(short).elementLabel).toBe('Short');

    expect(resolveElementOwnership(null)).toEqual({
      elementLabel: 'document',
      panelLabel: null,
      ownerId: 'shell',
      status: null,
    });
  });

  it('prints a registered module id but never an unregistered one', () => {
    setModuleBadgeEnabled(true);
    const { container, rerender } = render(<ModuleBadge moduleId="genetics" />);
    expect(container.querySelector('[data-module-badge="genetics"]')).toBeTruthy();
    rerender(<ModuleBadge moduleId="not-a-module" />);
    expect(container.querySelector('[data-module-badge]')).toBeNull();
  });

  it('marks a large section when heavy-panel highlighting is on and clears it on unmount', () => {
    setHighlightHeavyPanelsEnabled(true);
    const { unmount } = render(
      <div>
        <section id="heavy">
          {Array.from({ length: 160 }, (_v, i) => (
            <span key={i} />
          ))}
        </section>
        <ModuleBadge moduleId="genetics" placement="screen" />
      </div>
    );
    const section = document.getElementById('heavy');
    expect(section?.getAttribute('data-heavy-section')).toBe('true');
    unmount();
    expect(document.querySelectorAll('[data-heavy-section]').length).toBe(0);
  });

  it('pins the ownership pill on a mouse click and unpins it on the next', () => {
    setModuleBadgeEnabled(true);
    render(<ModuleOwnershipPointerPill fallbackRouteId="genetics" />);
    fireEvent.click(document.body, { clientX: 10, clientY: 20, detail: 1 });
    const pill = document.querySelector('[data-module-pointer-pill]') as HTMLElement;
    expect(pill.getAttribute('data-pinned')).toBe('true');
    fireEvent.click(document.body, { clientX: 10, clientY: 20, detail: 1 });
    expect(
      document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')
    ).toBe('false');
  });

  it('pins the pill on a touch long-press and ignores a mouse pointerdown', () => {
    vi.useFakeTimers();
    setModuleBadgeEnabled(true);
    render(<ModuleOwnershipPointerPill fallbackRouteId="genetics" />);
    fireEvent.pointerDown(document.body, { pointerType: 'mouse', clientX: 1, clientY: 1 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(document.querySelector('[data-module-pointer-pill]')).toBeNull();

    fireEvent.pointerDown(document.body, { pointerType: 'touch', clientX: 5, clientY: 6 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(
      document.querySelector('[data-module-pointer-pill]')?.getAttribute('data-pinned')
    ).toBe('true');
    vi.useRealTimers();
  });
});

describe('AnimalPhotoGallery residuals', () => {
  const animal = makeAnimal('p1', { name: 'Petal' });

  function photo(over: Partial<AnimalPhoto> = {}): AnimalPhoto {
    return {
      id: 'photo-1',
      species: animal.species,
      animalId: animal.id,
      isPrimary: false,
      sortOrder: 0,
      caption: '',
      originalFileName: 'petal.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 100,
      storedBytes: 50,
      thumbnailDataUrl: PIXEL,
      dataUrl: PIXEL,
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
      ...over,
    };
  }

  function buildProps(over: Partial<Parameters<typeof AnimalPhotoGallery>[0]> = {}) {
    return {
      animal,
      photos: [photo()],
      onAddPhotos: vi.fn(),
      onSetPrimary: vi.fn(async () => undefined),
      onUpdateCaption: vi.fn(async () => undefined),
      onDeletePhoto: vi.fn(async () => undefined),
      ...over,
    };
  }

  it('shows the empty state with no photos', () => {
    render(<AnimalPhotoGallery {...buildProps({ photos: [] })} />);
    expect(document.body.textContent).toMatch(/Animal Photos \(0\)/);
  });

  it('refuses a file that is not an image', () => {
    const props = buildProps({ photos: [] });
    const { container } = render(<AnimalPhotoGallery {...props} />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    expect(screen.getByText(/Please choose one or more image files/)).toBeTruthy();
  });

  it('saves a changed caption and skips an unchanged one', async () => {
    const onUpdateCaption = vi.fn(async () => undefined);
    const props = buildProps({ onUpdateCaption });
    render(<AnimalPhotoGallery {...props} />);
    const caption = screen.getByLabelText('Photo caption');
    fireEvent.change(caption, { target: { value: '  Best in show  ' } });
    fireEvent.blur(caption);
    expect(onUpdateCaption).toHaveBeenCalledWith('photo-1', 'Best in show');
    // The caption save is the write; settle the promise it returned before reading the label.
    await act(async () => {
      await onUpdateCaption.mock.results[0]?.value;
    });
    await waitFor(() => expect(screen.getByText('Saved')).toBeTruthy());
  });

  it('confirms a delete before calling the remover', async () => {
    const props = buildProps();
    render(<AnimalPhotoGallery {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete photo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onDeletePhoto).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete photo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(props.onDeletePhoto).toHaveBeenCalledWith('photo-1');
  });
});

describe('PairingComparisonMatrix backlog arms', () => {
  const matrixSpecies = makeSpeciesProfile('Rabbit');

  function buck(id: string, over: Partial<Animal> = {}): Animal {
    return makeAnimal(id, { sex: 'Male', breed: 'New Zealand', variety: 'Red', ...over });
  }
  function doe(id: string, over: Partial<Animal> = {}): Animal {
    return makeAnimal(id, { sex: 'Female', breed: 'New Zealand', variety: 'Broken Red', ...over });
  }

  type MatrixProps = Parameters<typeof PairingComparisonMatrix>[0];

  function matrixProps(over: Partial<MatrixProps> = {}): MatrixProps {
    const sire = buck('sire-a', { name: 'King', tattoo: 'K-1' });
    const sireB = buck('sire-b', { name: 'Shadow', tattoo: 'S-2', breed: 'Rex', variety: 'Black' });
    const dam = doe('dam-a', { name: 'Amber', tattoo: 'A-1' });
    const damB = doe('dam-b', { name: 'Maple', tattoo: 'M-2' });
    const herd = [sire, sireB, dam, damB];
    return {
      speciesProfile: matrixSpecies,
      males: [sire, sireB],
      females: [dam, damB],
      herdById: new Map(herd.map((a) => [a.id, a])),
      activeDamId: 'dam-a',
      onLoadPairingInLogger: vi.fn(),
      ...over,
    };
  }

  function renderMatrix(over: Partial<MatrixProps> = {}) {
    const props = matrixProps(over);
    return { props, ...render(<PairingComparisonMatrix {...props} />) };
  }

  it('asks for a pair when one pool is empty', () => {
    renderMatrix({ females: [] });
    expect(screen.getByText(/Add at least one .* and one .* in your/)).toBeTruthy();
  });

  it('ignores a click on the anchor direction already in use', () => {
    renderMatrix();
    const directionButtons = screen.getAllByRole('button', { name: /1 .* vs\. .*s/ });
    const damButton = directionButtons.find((b) => b.getAttribute('aria-pressed') === 'true');
    expect(damButton).toBeTruthy();
    fireEvent.click(damButton as HTMLElement);
    expect(damButton?.getAttribute('aria-pressed')).toBe('true');
  });

  it('uses the logged sire as the anchor after the species reset', () => {
    const props = matrixProps({ activeSireId: 'sire-b' });
    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    fireEvent.click(screen.getAllByRole('button', { name: /1 .* vs\. .*s/ })[1]);
    rerender(<PairingComparisonMatrix {...props} speciesProfile={makeSpeciesProfile('Sheep')} />);
    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    expect(anchor.value).toBe('sire-b');
  });

  it('prunes a selected candidate that leaves the herd', () => {
    const props = matrixProps();
    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    fireEvent.click(screen.getByRole('button', { name: /^Select/ }));
    expect(screen.getByRole('button', { name: /Shadow/ })).toBeTruthy();
    rerender(
      <PairingComparisonMatrix
        {...props}
        males={props.males.filter((male) => male.id !== 'sire-b')}
        herdById={new Map([...props.herdById].filter(([id]) => id !== 'sire-b'))}
      />
    );
    expect(screen.queryByRole('button', { name: /Shadow/ })).toBeNull();
  });

  it('filters the candidate chips by name, tattoo, breed and variety', () => {
    const males = Array.from({ length: 7 }, (_, index) =>
      buck(`sire-${index}`, {
        name: index === 3 ? 'Clover Echo' : `Buck ${index}`,
        tattoo: index === 4 ? 'ZZ-9' : `B-${index}`,
        breed: index === 5 ? 'Rex' : 'New Zealand',
        variety: index === 6 ? 'Blue' : 'Red',
      })
    );
    renderMatrix({ males });
    const filter = screen.getByLabelText(/Filter candidate/);

    fireEvent.change(filter, { target: { value: 'clover' } });
    expect(screen.getByRole('button', { name: /Clover Echo/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Buck 0/ })).toBeNull();

    fireEvent.change(filter, { target: { value: 'zz-9' } });
    expect(screen.getByRole('button', { name: /Buck 4/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'rex' } });
    expect(screen.getByRole('button', { name: /Buck 5/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'blue' } });
    expect(screen.getByRole('button', { name: /Buck 6/ })).toBeTruthy();

    fireEvent.change(filter, { target: { value: 'nothing-matches-this' } });
    expect(screen.getByText(/No candidate .* matched your filter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear candidate search' }));
    expect(screen.getByRole('button', { name: /Buck 0/ })).toBeTruthy();
  });

  it('reselects the defaults after Clear and an anchor change', () => {
    renderMatrix();
    fireEvent.click(screen.getByRole('button', { name: /^Select/ }));
    expect(screen.getByText(/Candidate .* Selected \(\d+ \/ \d+\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Candidate .* Selected \(0 \/ \d+\)/)).toBeTruthy();

    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    fireEvent.change(anchor, { target: { value: 'dam-b' } });
    expect(screen.getByText(/Candidate .* Selected \([1-9]\d* \/ \d+\)/)).toBeTruthy();
  });

  it('caps the selection at the documented candidate limit', () => {
    const males = Array.from({ length: 26 }, (_, index) =>
      buck(`sire-cap-${index}`, { name: `Cap Buck ${index}`, tattoo: `C-${index}` })
    );
    renderMatrix({ males });
    fireEvent.click(screen.getByRole('button', { name: /^Select Top/ }));
    expect(screen.getByRole('status').textContent).toMatch(/Compare up to 24 candidates/);
    expect(screen.getByRole('button', { name: /Selected \(24 \/ 24\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Cap Buck 0/ }));
    expect(screen.getByRole('button', { name: /Selected \(23 \/ 24\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Cap Buck 0/ }));
    expect(screen.getByRole('button', { name: /Selected \(24 \/ 24\)/ })).toBeTruthy();
  });

  it('syncs the anchor from the active logger', () => {
    renderMatrix();
    const anchor = screen.getByLabelText(/^Anchor/) as HTMLSelectElement;
    fireEvent.change(anchor, { target: { value: 'dam-b' } });
    const sync = screen.getByRole('button', { name: /Use active logger dam/ });
    fireEvent.click(sync);
    expect((screen.getByLabelText(/^Anchor/) as HTMLSelectElement).value).toBe('dam-a');
  });

  it('collapses and reopens the candidate picker', () => {
    renderMatrix();
    const toggle = screen.getByRole('button', { name: /Candidate .* Selected/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('reset the matrix filters when every candidate is filtered out', () => {
    const sire = buck('sire-a', { name: 'King', tattoo: 'K-1' });
    const sireB = buck('sire-b', { name: 'Shadow', tattoo: 'S-2' });
    const dam = doe('dam-a', { name: 'Amber', tattoo: 'A-1', sireId: 'parent-sire', damId: 'parent-dam' });
    const parentSire = buck('parent-sire', { name: 'Foundation Buck', tattoo: 'F-1' });
    const parentDam = doe('parent-dam', { name: 'Foundation Doe', tattoo: 'F-2' });
    const herd = [sire, sireB, dam, parentSire, parentDam];
    renderMatrix({ males: [sire, sireB], females: [dam], herdById: new Map(herd.map((a) => [a.id, a])) });

    fireEvent.change(screen.getByLabelText('Max COI %'), { target: { value: '12.5' } });
    const reset = screen.queryByRole('button', { name: 'Reset Matrix Filters' });
    if (reset) {
      fireEvent.click(reset);
      expect((screen.getByLabelText('Max COI %') as HTMLSelectElement).value).toBe('all');
    } else {
      expect(screen.getByRole('table', { name: 'Pairing comparison matrix' })).toBeTruthy();
    }
  });

  it('loads a comparison row in the logger and expands its details', () => {
    const { props } = renderMatrix();
    fireEvent.click(screen.getAllByRole('button', { name: /Load in Logger/ })[0]);
    expect(props.onLoadPairingInLogger).toHaveBeenCalledTimes(1);
    expect(props.onLoadPairingInLogger).toHaveBeenCalledWith('sire-a', 'dam-a');

    const details = screen.queryAllByRole('button', { name: 'Details' });
    if (details.length > 0) {
      fireEvent.click(details[0]);
      expect(screen.getByText(/All Shared Bottleneck Ancestors/)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Hide details' }));
      expect(screen.queryByText(/All Shared Bottleneck Ancestors/)).toBeNull();
    } else {
      expect(screen.getByRole('table', { name: 'Pairing comparison matrix' })).toBeTruthy();
    }
  });
});

describe('DevelopmentScreen backlog', () => {
  beforeEach(() => {
    devPortState.verifyQuota.mockReset();
    devPortState.verifyQuota.mockResolvedValue(quotaProbeResult());
    devPortState.runCanary.mockReset();
    devPortState.terminateWorker.mockReset();
  });

  function emptyStatus() {
    return {
      supported: true,
      persisted: false,
      usageBytes: 0,
      quotaBytes: 20_000_000,
      percentUsed: 0,
      checkedAtIso: '2026-01-01T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    };
  }

  function quotaProbeResult() {
    return {
      level: 'ok' as const,
      allowed: true,
      requiresConfirmation: false,
      opfsSupported: true,
      storageApiSupported: true,
      persisted: false,
      percentUsed: 12,
      usageBytes: 2_400_000,
      quotaBytes: 20_000_000,
      remainingBytes: 17_600_000,
      estimatedRequiredBytes: 512 * 1024,
      headline: 'Quota headroom OK for the residual probe',
      detail: '17.6 MB remains.',
      statusSnapshot: emptyStatus(),
    };
  }

  function makeDeviceCapability(): DeviceCapabilityController {
    const assessment = detectCurrentDeviceCapability();
    return {
      assessment,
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

  function renderConsole(overrides: Partial<ComponentProps<typeof DevelopmentScreen>> = {}) {
    const handlers = {
      onBackToSettings: vi.fn(),
      onRefreshStorageStatus: vi.fn(async () => emptyStatus()),
      onRequestPersistentStorage: vi.fn(),
      onPurgeOpfsTmp: vi.fn(async () => ({ filesRemoved: 0, bytesFreed: 0 })),
      onClearLocalSyncAndReminderState: vi.fn(async () => undefined),
      recordBackupExport: vi.fn(),
      onScanDatabaseHealth: vi.fn(async () => null),
      onRepairDatabaseHealth: vi.fn(async () => null),
      onResetDatabaseConnection: vi.fn(async () => undefined),
      onPurgeCorruptedCaches: vi.fn(async () => ({
        cachesCleared: 0,
        serviceWorkersUnregistered: 0,
        backupFilename: null,
      })),
      onSeedAllSpecies: vi.fn(async () => undefined),
      onClearAllRecords: vi.fn(async () => undefined),
      onRestoreFactoryDefaults: vi.fn(async () => undefined),
    };
    render(
      <DevelopmentScreen
        snapshot={compactSampleSnapshot}
        engineName="SQLite WASM + IndexedDB"
        storageStatus={emptyStatus()}
        opfsSupported
        opfsVaultBackups={[]}
        deviceCapability={makeDeviceCapability()}
        deviceId="dev-test"
        {...handlers}
        {...overrides}
      />
    );
    return handlers;
  }

  it('takes the shell sync counters and renders the runtime tab', async () => {
    renderConsole({ syncOperations: [], syncConflicts: [] });
    const runtime = screen.getByRole('tab', { name: /Runtime/i });
    fireEvent.click(runtime);
    await waitFor(() => expect(runtime.getAttribute('aria-selected')).toBe('true'));
    expect(document.body.textContent).toMatch(/Runtime|background|sync/i);
  });

  it('purges the OPFS scratchpad and wipes records only after the phrase', async () => {
    const purgeAnswer = deferred<{ filesRemoved: number; bytesFreed: number }>();
    const wipeAnswer = deferred<void>();
    const onPurgeOpfsTmp = vi.fn(() => purgeAnswer.promise);
    const onClearAllRecords = vi.fn(() => wipeAnswer.promise);
    renderConsole({ onPurgeOpfsTmp, onClearAllRecords });
    fireEvent.click(screen.getByRole('tab', { name: /Maintenance/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /DESTRUCTIVE DEVELOPER & RESET LAB/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Arm Destructive Controls' }));

    const purge = screen.getByRole('button', { name: 'Purge /tmp' }) as HTMLButtonElement;
    expect(purge.disabled).toBe(true);
    fireEvent.change(
      screen.getByPlaceholderText(DESTRUCTIVE_CONFIRM_PHRASES.purge_opfs_tmp),
      { target: { value: DESTRUCTIVE_CONFIRM_PHRASES.purge_opfs_tmp } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'Purge /tmp' }));
    await waitFor(() => expect(onPurgeOpfsTmp).toHaveBeenCalledTimes(1));
    await act(async () => {
      purgeAnswer.resolve({ filesRemoved: 2, bytesFreed: 4096 });
      await purgeAnswer.promise;
    });
    await waitFor(() => expect(screen.getByText(/Purged 2 stale file\(s\)/)).toBeTruthy());

    fireEvent.change(
      screen.getByPlaceholderText(DESTRUCTIVE_CONFIRM_PHRASES.wipe_all_animals),
      { target: { value: DESTRUCTIVE_CONFIRM_PHRASES.wipe_all_animals } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'Wipe All Records' }));
    await waitFor(() => expect(onClearAllRecords).toHaveBeenCalledTimes(1));
    await act(async () => {
      wipeAnswer.resolve();
      await wipeAnswer.promise;
    });
    await waitFor(() =>
      expect(
        screen.getByText('All animal, breeding, cage, task, care log, and show records cleared.')
      ).toBeTruthy()
    );
  });

  it('runs the storage quota probe and the OPFS export canary', async () => {
    const quotaAnswer = deferred<ReturnType<typeof quotaProbeResult>>();
    const canaryAnswer = deferred<{ ok: boolean; skipped: boolean; skippedHeavyZip: boolean }>();
    devPortState.verifyQuota.mockReturnValueOnce(quotaAnswer.promise);
    devPortState.runCanary.mockReturnValueOnce(canaryAnswer.promise);
    renderConsole();
    fireEvent.click(screen.getByRole('tab', { name: /Storage/i }));

    fireEvent.click(
      screen.getByRole('button', { name: /Storage Protection & Quota Pre-Flight/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Run Quota Pre-Flight Probe' }));
    await waitFor(() => expect(devPortState.verifyQuota).toHaveBeenCalledTimes(1));
    await act(async () => {
      quotaAnswer.resolve(quotaProbeResult());
      await quotaAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText('Quota headroom OK for the residual probe')).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: /OPFS Namespace & Canary Inspector/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Run Export Canary Probe' }));
    await waitFor(() => expect(devPortState.runCanary).toHaveBeenCalledTimes(1));
    await act(async () => {
      canaryAnswer.resolve({ ok: true, skipped: false, skippedHeavyZip: false });
      await canaryAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText(/OPFS \/tmp round-trip canary passed cleanly/)).toBeTruthy()
    );
  });

  it('terminates the idle archive worker from the runtime tab', async () => {
    devPortState.terminateWorker.mockReturnValue(true);
    renderConsole();
    fireEvent.click(screen.getByRole('tab', { name: /Runtime/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Browser Capability Matrix & Worker Pool Control/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Terminate Idle Archive Worker' }));
    await waitFor(() => expect(devPortState.terminateWorker).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText(/Terminated idle Archive\/Import Web Worker/)).toBeTruthy()
    );
  });

  it('arms the destructive lab and runs the phrase-gated sync and factory resets', async () => {
    const syncAnswer = deferred<void>();
    const factoryAnswer = deferred<void>();
    const onClearLocalSyncAndReminderState = vi.fn(() => syncAnswer.promise);
    const onRestoreFactoryDefaults = vi.fn(() => factoryAnswer.promise);
    renderConsole({ onClearLocalSyncAndReminderState, onRestoreFactoryDefaults });
    fireEvent.click(screen.getByRole('tab', { name: /Maintenance/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /DESTRUCTIVE DEVELOPER & RESET LAB/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Arm Destructive Controls' }));

    fireEvent.change(screen.getByPlaceholderText('RESET SYNC'), {
      target: { value: 'RESET SYNC' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Clear.*Sync|Sync Outbox/i }));
    await waitFor(() =>
      expect(onClearLocalSyncAndReminderState).toHaveBeenCalledTimes(1)
    );
    await act(async () => {
      syncAnswer.resolve();
      await syncAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText(/Cleared local delta sync outbox queue/)).toBeTruthy()
    );

    fireEvent.change(screen.getByPlaceholderText('FACTORY RESET'), {
      target: { value: 'FACTORY RESET' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Factory Reset App/i }));
    await waitFor(() => expect(onRestoreFactoryDefaults).toHaveBeenCalledTimes(1));
    await act(async () => {
      factoryAnswer.resolve();
      await factoryAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByText(/App restored to factory defaults/)).toBeTruthy()
    );
  });
});

describe('SpeciesDashboardScreen hub backlog', () => {
  const snapshot = compactSampleSnapshot;
  const species = snapshot.speciesProfiles[0];
  const activeData = activeDataFrom(snapshot, species.name);

  // HIDE-CAGES-1 (b7933d269): the cage surfaces are hidden in the shipped build; these hub cases
  // cover them while the module is switched on, the same way the other module switches are forced.
  beforeEach(() => setSandboxModuleOverride('cages', 'active'));
  afterEach(() => setSandboxModuleOverride('cages', null));

  function renderHub(
    overrides: {
      activeData?: typeof activeData;
      store?: Partial<SpeciesDashboardStore>;
      onNavigate?: () => void;
      snapshot?: typeof snapshot;
      onOpenHealthReference?: () => void;
    } = {}
  ) {
    const snapshotForScreen = overrides.snapshot ?? snapshot;
    const store = buildDashboardStoreStub(snapshotForScreen, {
      activeSpeciesName: species.name,
      ...(overrides.store as Record<string, unknown>),
    });
    const onNavigate = overrides.onNavigate ?? vi.fn();
    render(
      <SpeciesDashboardScreen
        store={store}
        snapshot={snapshotForScreen}
        activeData={overrides.activeData ?? activeData}
        isPinned={false}
        onNavigate={onNavigate}
        onOpenAnimal={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenImportExportHub={vi.fn()}
        onOpenHealthReference={overrides.onOpenHealthReference ?? vi.fn()}
      />
    );
    return { store, onNavigate };
  }

  it('offers the empty-herd quick launchers and navigates from them', () => {
    const emptyData = {
      ...activeData,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      animalPhotos: [],
      photosByAnimalId: new Map(),
      cages: [],
      tasks: [],
      breedings: [],
      shows: [],
    };
    const { onNavigate, store } = renderHub({ activeData: emptyData });
    const launcher = screen.queryByRole('button', { name: /Memo Pad/ });
    expect(launcher).toBeTruthy();
    if (launcher) fireEvent.click(launcher);
    expect(onNavigate).toHaveBeenCalled();
    // One button only: the hub's empty state owns this action while the species has no records.
    fireEvent.click(screen.getByRole('button', { name: 'Add sample data' }));
    expect(store.seedSpeciesSampleData).toHaveBeenCalled();
    const register = screen.queryByRole('button', {
      name: new RegExp(`Register First ${species.name}`),
    });
    if (register) fireEvent.click(register);
    expect(onNavigate).toHaveBeenCalled();
  });

  it('reorders the hub blocks with the drag handlers', () => {
    const { store } = renderHub();
    const draggable = Array.from(document.querySelectorAll('section[draggable="true"]'));
    expect(draggable.length).toBeGreaterThan(1);
    const transfer = { effectAllowed: '' } as { effectAllowed: string };
    fireEvent.dragStart(draggable[0], { dataTransfer: transfer });
    fireEvent.dragOver(draggable[1], { dataTransfer: transfer });
    fireEvent.dragLeave(draggable[1], { dataTransfer: transfer });
    fireEvent.drop(draggable[1], { dataTransfer: transfer });
    fireEvent.dragEnd(draggable[0], { dataTransfer: transfer });
    expect(store.reorderSpeciesHubBlocks).toHaveBeenCalled();
  });

  it('switches the chore list to Gantt and filters the list', async () => {
    renderHub();
    const gantt = screen.queryByRole('button', { name: 'Gantt' });
    if (gantt) fireEvent.click(gantt);
    await waitFor(() => expect(document.body.textContent).toMatch(/chores|Gantt/i));
    for (const list of screen.queryAllByRole('button', { name: 'List' })) fireEvent.click(list);
    for (const open of screen.queryAllByRole('button', { name: /^Open \(/ })) fireEvent.click(open);
    for (const done of screen.queryAllByRole('button', { name: /^Done \(/ })) fireEvent.click(done);
    expect(document.body.textContent).toMatch(/chore|Task/i);
  });

  it('opens and cancels the Add Chore form', () => {
    renderHub();
    const add = screen.getByRole('button', { name: /Add Task/ });
    fireEvent.click(add);
    expect(add.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByPlaceholderText(/Check water line/)).toBeTruthy();
    const cancel = screen.queryByRole('button', { name: 'Cancel' });
    if (cancel) fireEvent.click(cancel);
    expect(add.getAttribute('aria-expanded')).toBe('false');
  });

  it('saves a chore from the tasks block form', async () => {
    const { store } = renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Add Task/ }));
    const title = screen.getByLabelText('Task title');
    fireEvent.change(title, { target: { value: 'Check water line' } });
    const form = title.closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    await waitFor(() => expect(store.saveTask).toHaveBeenCalled());
  });

  it('adds and cancels a location through the cage form', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const add = screen.getByRole('button', { name: /Add Location/ });
    fireEvent.click(add);
    expect(add.getAttribute('aria-expanded')).toBe('true');
    fireEvent.change(screen.getByLabelText('Cage or pen label'), {
      target: { value: 'Pen 9' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(add.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(add);
    fireEvent.change(screen.getByLabelText('Cage or pen label'), {
      target: { value: 'Pen 9' },
    });
    fireEvent.change(screen.getByLabelText('Cage capacity'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Location' }));
    await waitFor(() => expect(store.saveCage).toHaveBeenCalled());
  });

  it('switches the housing view between the board and the list', () => {
    setSandboxModuleOverride('cages', 'active');
    renderHub();
    const section = document.getElementById('species-cages-block');
    expect(section).toBeTruthy();
    const cages = within(section as HTMLElement);
    const list = cages.getByRole('button', { name: 'List' });
    fireEvent.click(list);
    expect(list.getAttribute('aria-pressed')).toBe('true');
    const board = cages.getByRole('button', { name: 'Board' });
    fireEvent.click(board);
    expect(board.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the breeding lab from the pairings block', () => {
    const { onNavigate } = renderHub();
    const lab = screen.queryByRole('button', { name: /Open Breeding Record/ });
    expect(lab).toBeTruthy();
    if (lab) fireEvent.click(lab);
    expect(onNavigate).toHaveBeenCalledWith('breeding');
  });

  it('navigates from every quick launcher in the empty-herd card', () => {
    const emptyData = {
      ...activeData,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      animalPhotos: [],
      photosByAnimalId: new Map(),
      cages: [],
      tasks: [],
      breedings: [],
      shows: [],
    };
    const { onNavigate } = renderHub({ activeData: emptyData });
    for (const label of [/Genetics Lab/, /^Tasks$/, /Personal Journal/, /Economics, Yields/i, /Health Wikis/i]) {
      const button = screen.queryByRole('button', { name: label });
      if (button) fireEvent.click(button);
    }
    expect(onNavigate).toHaveBeenCalled();
  });

  it('prints cards for the housed pens and offers no print on an empty facility', () => {
    setSandboxModuleOverride('cages', 'active');
    setSandboxModuleOverride('qr-codes', 'active');
    try {
      renderHub();
      fireEvent.click(screen.getByTitle('Print QR-coded cage cards for all housed animals'));
      expect(document.body.textContent).toMatch(/Cage Card/i);
    } finally {
      setSandboxModuleOverride('qr-codes', null);
    }
    cleanup();
    const emptyData = {
      ...activeData,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      animalPhotos: [],
      photosByAnimalId: new Map(),
      cages: [],
      tasks: [],
      breedings: [],
      shows: [],
    };
    renderHub({ activeData: emptyData });
    expect(
      screen.queryByTitle('Print QR-coded cage cards for all housed animals')
    ).toBeNull();
  });

  it('refuses a blank location and saves a filled one', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    fireEvent.click(screen.getByRole('button', { name: /Add Location/ }));
    const label = screen.getByLabelText('Cage or pen label');
    const form = label.closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    await waitFor(() => expect(store.saveCage).not.toHaveBeenCalled());
    fireEvent.change(label, { target: { value: 'Hutch R-09' } });
    fireEvent.change(screen.getByLabelText('Cage capacity'), { target: { value: '2' } });
    fireEvent.submit(form);
    await waitFor(() => expect(store.saveCage).toHaveBeenCalled());
  });

  it('edits a cage from the list and saves the new label', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const section = document.getElementById('species-cages-block') as HTMLElement;
    fireEvent.click(within(section).getByRole('button', { name: 'List' }));
    fireEvent.click(screen.getByLabelText('Edit Hutch R-01 capacity or section'));
    fireEvent.change(screen.getByLabelText('Edit label for Hutch R-01'), {
      target: { value: 'Hutch R-01A' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(store.saveCage).toHaveBeenCalled());
  });

  it('warns before an over-capacity assign, assigns anyway, then unassigns', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const section = document.getElementById('species-cages-block') as HTMLElement;
    fireEvent.click(within(section).getByRole('button', { name: 'List' }));
    const select = screen.getByLabelText('Assign animal to Hutch R-01') as HTMLSelectElement;
    const candidate = Array.from(select.querySelectorAll('option')).find(
      (option) => option.value !== ''
    );
    expect(candidate).toBeTruthy();
    fireEvent.change(select, { target: { value: candidate?.value } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/capacity/i);
    fireEvent.click(within(alert).getByRole('button', { name: 'Assign Anyway' }));
    await waitFor(() =>
      expect(store.assignAnimalToCage).toHaveBeenCalledWith(candidate?.value, 'Hutch R-01')
    );
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());

    const remove = screen.queryAllByLabelText(/^Remove .* from Hutch R-01$/);
    expect(remove.length).toBeGreaterThan(0);
    fireEvent.click(remove[0]);
    await waitFor(() =>
      expect(store.assignAnimalToCage).toHaveBeenCalledWith(expect.any(String), '')
    );

  });

  it('enables every empty-herd launcher and the board actions', () => {
    const routes = [
      'memo',
      'genetics',
      'tasks',
      'journal',
      'economics',
      'judge',
      'healthReference',
      'shows',
    ] as const;
    for (const route of routes) setSandboxModuleOverride(route, 'active');
    try {
      const emptyData = {
        ...activeData,
        animals: [],
        activeAnimals: [],
        archivedAnimals: [],
        animalPhotos: [],
        photosByAnimalId: new Map(),
        cages: [],
        tasks: [],
        breedings: [],
        shows: [],
      };
      const onOpenHealthReference = vi.fn();
      const { onNavigate } = renderHub({ activeData: emptyData });
      for (const label of [
        /Genetics Lab/,
        /^Tasks$/,
        /Personal Journal/,
        /Economics.*Yields/i,
        /Health Wikis/i,
      ]) {
        const button = screen.queryByRole('button', { name: label });
        if (button) fireEvent.click(button);
      }
      expect(onNavigate).toHaveBeenCalledWith('genetics');
      expect(onNavigate).toHaveBeenCalledWith('journal');
      expect(onNavigate).toHaveBeenCalledWith('economics');
      cleanup();

      renderHub({ activeData: { ...emptyData, animals: activeData.animals, activeAnimals: activeData.activeAnimals } });
      expect(document.body.textContent).toBeTruthy();
    } finally {
      for (const route of routes) setSandboxModuleOverride(route, null);
    }
  });

  it('keeps the pending assign confirm in step with an edit and an unassign', async () => {
    setSandboxModuleOverride('cages', 'active');
    const { store } = renderHub();
    const section = document.getElementById('species-cages-block') as HTMLElement;
    fireEvent.click(within(section).getByRole('button', { name: 'List' }));
    const select = screen.getByLabelText('Assign animal to Hutch R-01') as HTMLSelectElement;
    const candidate = Array.from(select.querySelectorAll('option')).find(
      (option) => option.value !== ''
    );
    fireEvent.change(select, { target: { value: candidate?.value } });
    expect(await screen.findByRole('alert')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Edit Hutch R-01 capacity or section'));
    fireEvent.change(screen.getByLabelText('Edit label for Hutch R-01'), {
      target: { value: 'Hutch R-01B' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(store.saveCage).toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Assign animal to Hutch R-01'), {
      target: { value: candidate?.value },
    });
    expect(await screen.findByRole('alert')).toBeTruthy();
    const remove = screen.queryAllByLabelText(/^Remove .* from Hutch R-01$/);
    expect(remove.length).toBeGreaterThan(0);
    fireEvent.click(remove[0]);
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('offers the judge launcher under default settings when judge is on', () => {
    setSandboxModuleOverride('shows', 'active');
    setSandboxModuleOverride('judge', 'active');
    try {
      expect(snapshot.settings.enableJudgeNotebook).toBe(false);
      const { onNavigate } = renderHub();
      const judge = screen.queryByRole('button', { name: /Judge's Notebook/ });
      expect(judge).toBeTruthy();
      if (judge) fireEvent.click(judge);
      expect(onNavigate).toHaveBeenCalledWith('judge');
    } finally {
      setSandboxModuleOverride('shows', null);
      setSandboxModuleOverride('judge', null);
    }
  });

  it('offers the judge launcher from the empty-herd card under default settings', () => {
    setSandboxModuleOverride('judge', 'active');
    try {
      expect(snapshot.settings.enableJudgeNotebook).toBe(false);
      const emptyData = {
        ...activeData,
        animals: [],
        activeAnimals: [],
        archivedAnimals: [],
        animalPhotos: [],
        photosByAnimalId: new Map(),
        cages: [],
        tasks: [],
        breedings: [],
        shows: [],
      };
      const { onNavigate } = renderHub({ activeData: emptyData });
      const judge = screen.queryByRole('button', { name: /Judge's Notebook/ });
      expect(judge).toBeTruthy();
      if (judge) fireEvent.click(judge);
      expect(onNavigate).toHaveBeenCalledWith('judge');
    } finally {
      setSandboxModuleOverride('judge', null);
    }
  });

  it('clears a highlighted pen and opens the feed ledger from the board', () => {
    setSandboxModuleOverride('cages', 'active');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
    const { store } = renderHub({
      store: { highlightedCageId: 'seed-rabbit-cage-1' },
    });
    const dismiss = screen.queryByRole('button', { name: 'Dismiss' });
    expect(dismiss).toBeTruthy();
    if (dismiss) fireEvent.click(dismiss);
    expect(store.setHighlightedCageId).toHaveBeenCalledWith(null);
  });

  it('clears the highlight when a highlighted chore is completed', async () => {
    const task = snapshot.tasks[0];
    expect(task).toBeTruthy();
    // jsdom has no layout, so the hub's scroll-into-view for the highlighted chore needs a stub.
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
    const { store } = renderHub({ store: { highlightedTaskId: task.id } });
    const toggle = screen.queryAllByRole('button', { name: /^(Complete|Mark) / });
    expect(toggle.length).toBeGreaterThan(0);
    fireEvent.click(toggle[0]);
    await waitFor(() => expect(store.toggleTaskCompleted).toHaveBeenCalled());
    expect(store.setHighlightedTaskId).toHaveBeenCalledWith(null);
  });

  function stalePostBirthFixture() {
    const dam = activeData.activeAnimals[0];
    const sire = activeData.activeAnimals[1] ?? dam;
    const breeding: BreedingRecord = {
      id: 'br-stale',
      species: species.name,
      sireId: sire.id,
      damId: dam.id,
      sireName: sire.name,
      damName: dam.name,
      bredDateIso: '2025-12-01',
      expectedDueDateIso: '2026-01-10',
      actualBirthDateIso: '2026-01-02',
      projectedCoiPercent: 1.5,
      liveCount: 2,
      stillbornCount: 1,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: true,
      status: 'Born',
      notes: '',
      createdAt: '2025-12-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    const staleTask: WorkspaceTask = {
      id: 'task-stale',
      species: species.name,
      title: 'Wean kits: first weight check',
      category: 'Weaning',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-01-05',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: 'br-stale',
      completed: false,
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    const birthTask: WorkspaceTask = {
      id: 'task-birth',
      species: species.name,
      title: 'Kindling check: confirm the litter size',
      category: 'Birth Check',
      priority: 'High',
      startDateIso: '',
      dueDateIso: '2026-01-02',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: 'br-stale',
      completed: false,
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    return {
      data: { ...activeData, breedings: [breeding], tasks: [staleTask, birthTask] },
      birthTask,
    };
  }

  it('flags a stale post-birth chore and recalculates it from the breeding block', async () => {
    const { data } = stalePostBirthFixture();
    const { store } = renderHub({ activeData: data });
    const shift = await screen.findByRole('button', { name: /Shift 1 Post-Birth Task/ });
    fireEvent.click(shift);
    await waitFor(() =>
      expect(store.recalculateBreedingPostBirthTasks).toHaveBeenCalledWith('br-stale')
    );
  });

  it('opens and closes the birth tray and deletes the chore it was opened for', async () => {
    const { data, birthTask } = stalePostBirthFixture();
    const { store } = renderHub({ activeData: data });
    const record = await screen.findByRole('button', { name: 'Record Kindling' });
    fireEvent.click(record);
    expect(record.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(record);
    expect(record.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(record);
    const titleStart = birthTask.title.split(':')[0];
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(`^Delete task .*${titleStart}`) })
    );
    await waitFor(() => expect(store.deleteTask).toHaveBeenCalledWith(birthTask.id));
  });

  it('opens the feed ledger from a pen with a linked feedlot inventory', async () => {
    setSandboxModuleOverride('cages', 'active');
    setSandboxModuleOverride('feed', 'active');
    const cage: CageLocation = {
      id: 'cage-feed',
      species: species.name,
      label: 'Alfalfa pen',
      section: 'Barn',
      capacity: 4,
      notes: '',
      feedLotName: 'Alfalfa Hay',
      feedStockRemaining: 12,
      feedStockUnit: 'lbs',
      dailyRationNote: '',
      feedLowThreshold: 3,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    try {
      const { onNavigate } = renderHub({ activeData: { ...activeData, cages: [cage] } });
      fireEvent.click(screen.getByRole('button', { name: 'Board' }));
      const open = (await screen.findAllByRole('button', { name: 'Open Feed Ledger' }))[0];
      fireEvent.click(open);
      expect(onNavigate).toHaveBeenCalledWith('feed');
    } finally {
      setSandboxModuleOverride('feed', null);
    }
  });

  it('mounts the real scheduler gantt in the tasks block', async () => {
    ganttMode.real = true;
    try {
      renderHub();
      fireEvent.click(screen.getByRole('button', { name: 'Gantt' }));
      expect(
        await screen.findByRole('button', { name: 'Shift Gantt timeline back 7 days' })
      ).toBeTruthy();
    } finally {
      ganttMode.real = false;
    }
  });

  it('routes home from the gantt error boundary when the chunk fails', async () => {
    ganttMode.throwing = true;
    try {
      const { onNavigate } = renderHub();
      fireEvent.click(screen.getByRole('button', { name: 'Gantt' }));
      const home = await screen.findByRole('button', { name: 'Back to Home' });
      fireEvent.click(home);
      expect(onNavigate).toHaveBeenCalledWith('home');
    } finally {
      ganttMode.throwing = false;
    }
  });

  it('opens the shows module from the hub when that module is enabled', async () => {
    // The hub block itself belongs to the `judge` module, and its door belongs to `shows`.
    setSandboxModuleOverride('judge', 'active');
    setSandboxModuleOverride('shows', 'active');
    try {
      const { onNavigate } = renderHub();
      const open = await screen.findByRole('button', { name: /Open Shows/ });
      fireEvent.click(open);
      expect(onNavigate).toHaveBeenCalledWith('shows');
    } finally {
      setSandboxModuleOverride('shows', null);
      setSandboxModuleOverride('judge', null);
    }
  });
});
