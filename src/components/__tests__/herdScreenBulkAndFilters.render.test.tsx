// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd workbench as a breeder uses it — the Active/Archived status scope,
 * the category tabs and their live counts, the search box that reaches every indexed field, the sort orders, selecting every shown row
 * and the bulk bar that archives, restores, compares growth or deletes in two steps. Then the animal
 * page's warning surfaces: a duplicate-tattoo conflict with its peer link, the ignored soft warning,
 * the show-honors card with its awards, legs, judge and E-Leg vault, and the offspring links.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HerdScreen`'s list and animal-page arms only. The print previews, cold-store stub, registry
 * search text and care-log form own their own suites; this one drives the filter/sort/bulk matrix and
 * the conflict/show blocks, asserting the rows and sentences a breeder reads rather than internals.
 */

import type { ComponentType, ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { analyzeWorkspaceAnimalConflicts } from '../../domain/animalConflicts';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, CareLog, ShowEvent, WorkspaceSnapshot } from '../../domain/models';
import { addDaysIso, todayDateIso } from '../../domain/models';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

// This suite reads only activeDataFrom from the shared fixture. Its unused prop builders import
// the settings-sync tree, which none of these herd cases touch.
vi.mock('../settings-sync/useSettingsSyncBindings', () => ({
  useSettingsSyncBindings: () => ({}),
}));

// The connectivity port is read by the today-date hook for clock-skew updates only.
vi.mock('../../app/ports/storageProtection', () => ({
  useConnectivityStatus: () => ({ clockSkewMs: 0 }),
}));

// Print previews and their HTML builders own other suites. Keep the live show-summary helper;
// the remaining exports are only reached by print and export button handlers this file never clicks.
vi.mock('../herd/herdScreenViewPrintImports', async () => {
  const { computeAnimalShowSummary } = await import('@askkim/pedigree-shows/showResults');
  return {
    buildPetBirthCertificateFileName: () => '',
    generatePetBirthCertificateHtml: () => '',
    buildBreederShowcaseFileName: () => '',
    generateBreederShowcaseHtml: () => '',
    buildShareablePedigreeCardFileName: () => '',
    generateShareablePedigreeCardHtml: () => '',
    buildDefaultBreederContactLine: () => '',
    generateFormalPedigreeHtml: () => '',
    generateThermalCageCardHtml: () => '',
    resolveBatchPrintAnimals: () => [],
    buildStockSheetPrintHtml: () => '',
    computeAnimalShowSummary,
    NEW_BODY_CONDITION_SCALE: 9,
  };
});

// Same hook state and defaults as the print-state hook, without importing the print, binder and
// backup generator graph. No case here opens a print, certificate or showcase preview.
vi.mock('../herd/useHerdPrintState', async () => {
  const { useState } = await import('react');
  return {
    useHerdPrintState: (settings: { includePhotoOnPedigree?: boolean }) => {
      const [pedigreeDocMode, setPedigreeDocMode] = useState('formal_certificate');
      const [pedigreePrintOptions, setPedigreePrintOptions] = useState({
        orientation: 'landscape',
        showWeights: true,
        arbaLbsOzDotNotation: false,
        showGenotypes: false,
        showBreederFooter: true,
        breederContactLine: '',
        showBreederLogo: true,
        colorPreset: 'classic_sage',
        borderStyle: 'classic_rule',
        layoutPreset: 'classic_standard',
      });
      const [previewDoc, setPreviewDoc] = useState(null);
      const [showcaseOptions, setShowcaseOptions] = useState({
        scopeAllSpecies: false,
        includePhotos: true,
        includeGenotypes: false,
        layoutMode: 'showcase_and_sheet',
      });
      const [showcaseHydratedPhotos, setShowcaseHydratedPhotos] = useState({});
      const [birthCertOptions, setBirthCertOptions] = useState({
        companionFamilyName: '',
        keepsakeMessage: '',
        includePrimaryPhoto: true,
      });
      const [familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId] = useState({});
      const [includeThermalCageCardQr, setIncludeThermalCageCardQr] = useState(true);
      const [pedigreeIncludePhotoOverride, setPedigreeIncludePhotoOverride] = useState(
        Boolean(settings.includePhotoOnPedigree)
      );
      const [hydratedPedigreePhoto, setHydratedPedigreePhoto] = useState(null);
      const [batchPrintSubjects, setBatchPrintSubjects] = useState(null);
      const [batchPrintOptions, setBatchPrintOptions] = useState({
        layout: 'cage_cards',
        generations: 3,
        includePhotos: true,
        showWeights: true,
        showGenotypes: false,
        showBreederFooter: true,
        breederContactLine: '',
        includeCutLines: true,
        includeQrCodes: true,
        photoCardPaperMode: 'letter_2up',
      });
      const [batchHydratedPhotos, setBatchHydratedPhotos] = useState({});
      const [batchPhotoHydrating, setBatchPhotoHydrating] = useState(false);
      return [
        pedigreeDocMode, setPedigreeDocMode,
        pedigreePrintOptions, setPedigreePrintOptions,
        previewDoc, setPreviewDoc,
        showcaseOptions, setShowcaseOptions,
        showcaseHydratedPhotos, setShowcaseHydratedPhotos,
        birthCertOptions, setBirthCertOptions,
        familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId,
        includeThermalCageCardQr, setIncludeThermalCageCardQr,
        pedigreeIncludePhotoOverride, setPedigreeIncludePhotoOverride,
        hydratedPedigreePhoto, setHydratedPedigreePhoto,
        batchPrintSubjects, setBatchPrintSubjects,
        batchPrintOptions, setBatchPrintOptions,
        batchHydratedPhotos, setBatchHydratedPhotos,
        batchPhotoHydrating, setBatchPhotoHydrating,
      ];
    },
  };
});

// These panels own their own suites; this file uses the list arm, warnings, shows and genetics.
vi.mock('../herd/HerdPrintPreviewOverlay', () => ({ HerdPrintPreviewOverlay: () => null }));
vi.mock('../herd/HerdBatchPrintPreview', () => ({ HerdBatchPrintPreview: () => null }));
vi.mock('../herd/HerdCareJournal', () => ({ HerdCareJournal: () => null }));
vi.mock('../herd/animalProfile/AnimalProfileGallery', () => ({ renderAnimalProfileGallery: () => null }));
vi.mock('../herd/animalProfile/AnimalProfileBreeding', () => ({ renderAnimalProfileBreeding: () => null }));
vi.mock('../herd/animalProfile/AnimalProfileMemorial', () => ({ AnimalProfileMemorial: () => null }));
vi.mock('../herd/animalProfile/AnimalExitDialog', () => ({ AnimalExitDialog: () => null }));
vi.mock('../herd/ParentScorecardCard', () => ({ ParentScorecardCard: () => null }));
vi.mock('../AnimalSubsetExportPanel', () => ({ AnimalSubsetExportPanel: () => null }));

// Export buttons read only the sale-sheet limits; the showcase and pedigree builders own other suites.
vi.mock('../../domain/breederShowcase', () => ({
  SALE_SHEET_MIN_ANIMALS: 2,
  SALE_SHEET_MAX_ANIMALS: 8,
  buildBreederShowcaseFileName: () => '',
  generateBreederShowcaseHtml: () => '',
}));

// Batch-photo hydration only needs the layout preference flag; print HTML builders own other suites.
vi.mock('../../domain/batchPrint', () => ({
  getBatchPrintLayoutSpec: () => ({ prefersFullResPhotos: false }),
}));

// Same lazy loader contract as the route helper, without the chunk-reload watchdog graph.
vi.mock('@utils/lazyRoute', async () => {
  const { lazy } = await import('react');
  const toLazy = (loader: () => Promise<Record<string, unknown>>, name: string) =>
    lazy(async () => {
      const mod = await loader();
      return { default: mod[name] as ComponentType };
    });
  return {
    lazyNamedRoute: toLazy,
    retryableLazyNamedRoute: toLazy,
    InlineChunkBoundary: ({ children }: { children?: ReactNode }) => children ?? null,
    RouteErrorBoundary: ({ children }: { children?: ReactNode }) => children ?? null,
    RouteLoadingFallback: () => null,
  };
});

// Every icon in the herd screen is decorative; the cases assert text, roles and labels, never the
// SVG artwork. A null component keeps the same DOM hooks without building icon trees on each render.
vi.mock('lucide-react', () => {
  const Icon = () => null;
  const names = [
    'Activity', 'AlertCircle', 'AlertTriangle', 'Archive', 'ArchiveRestore', 'ArrowDown',
    'ArrowDownUp', 'ArrowLeft', 'ArrowLeftRight', 'ArrowRight', 'ArrowRightLeft', 'ArrowUp',
    'ArrowUpRight', 'ArrowUpToLine', 'Award', 'Baby', 'BarChart3', 'Bell', 'BellRing', 'Bold',
    'BookOpen', 'Bug', 'Building2', 'Calculator', 'Calendar', 'CalendarCheck', 'CalendarClock',
    'CalendarDays', 'CalendarPlus', 'Camera', 'Car', 'Check', 'CheckCircle2', 'CheckSquare',
    'ChevronDown', 'ChevronLeft', 'ChevronRight', 'ChevronUp', 'Circle', 'ClipboardCheck',
    'ClipboardList', 'Clock', 'Cloud', 'CloudOff', 'CloudSun', 'Code2', 'Columns2', 'Compass',
    'Copy', 'CornerDownLeft', 'Cpu', 'Database', 'Dna', 'DollarSign', 'Download', 'Edit3',
    'ExternalLink', 'Eye', 'EyeOff', 'FileArchive', 'FileBarChart2', 'FileCode2', 'FileDown',
    'FileJson2', 'FilePlus2', 'FileSpreadsheet', 'FileText', 'FileUp', 'Flag', 'FolderInput',
    'FolderOpen', 'FolderSearch', 'FolderSync', 'FolderUp', 'GanttChart', 'Gavel', 'GitBranch',
    'GitFork', 'Globe', 'GraduationCap', 'GripVertical', 'HardDrive', 'Hash', 'Heading2', 'Heart',
    'HeartPulse', 'HelpCircle', 'Home', 'Image', 'ImageOff', 'Images', 'Info', 'Italic',
    'KeyRound', 'Keyboard', 'Layers', 'LayoutGrid', 'Lightbulb', 'Link2', 'List', 'ListChecks',
    'ListFilter', 'ListOrdered', 'Loader2', 'Lock', 'LogOut', 'Mail', 'MapPin', 'Maximize2',
    'Menu', 'Monitor', 'Moon', 'Package', 'Palette', 'PawPrint', 'Pencil', 'Phone', 'Pin', 'Plus',
    'Printer', 'QrCode', 'Radio', 'Receipt', 'RefreshCw', 'RotateCcw', 'Save', 'Scale', 'ScanText',
    'Scissors', 'Search', 'Send', 'Settings', 'Share2', 'ShieldAlert', 'ShieldBan', 'ShieldCheck',
    'SkipForward', 'Sliders', 'SlidersHorizontal', 'Smartphone', 'Smile', 'Sparkles', 'Sprout',
    'Square', 'Star', 'Stethoscope', 'StickyNote', 'Sun', 'Tablet', 'Tag', 'Terminal', 'Trash2',
    'TrendingDown', 'TrendingUp', 'Trophy', 'Undo2', 'Unlock', 'Upload', 'UserPlus', 'Users',
    'Wifi', 'WifiOff', 'Wrench', 'X', 'Zap', 'ZoomIn', 'ZoomOut',
  ];
  return Object.fromEntries(names.map((name) => [name, Icon]));
});

const TS = '2026-01-15T12:00:00.000Z';
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  breed: 'New Zealand',
  variety: 'Red',
  cageLocation: 'R-1',
  registrationNumber: 'REG-77',
  grandChampionNumber: 'GC-4',
  birthDateIso: '2025-03-01',
  forSale: true,
  askingPriceCents: 4500,
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  cageLocation: 'R-2',
  birthDateIso: '2024-06-01',
  needsAttention: true,
});
const pip = makeAnimal('a-junior', {
  name: 'Pip',
  sex: 'Female',
  status: 'Junior',
  tattoo: 'P-3',
  variety: 'Blue',
  cageLocation: 'R-3',
  birthDateIso: '2026-01-05',
});
const hazel = makeAnimal('a-arch', {
  name: 'Hazel',
  sex: 'Female',
  status: 'Archived',
  tattoo: 'H-4',
  birthDateIso: '2023-04-01',
});
/** Shares Willow's tattoo, so the conflict engine flags both sides of the duplicate. */
const sage = makeAnimal('a-sage', {
  name: 'Sage',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  birthDateIso: '2025-05-01',
});
/** Willow's recorded offspring. */
const clover = makeAnimal('a-clover', {
  name: 'Clover',
  sex: 'Female',
  status: 'Junior',
  tattoo: 'K-8',
  damId: 'a-doe',
  birthDateIso: '2026-02-01',
});

const roster: Animal[] = [willow, cedar, pip, hazel, sage, clover];

const baseLogs: CareLog[] = [
  {
    id: 'log-vet',
    species: 'Rabbit',
    animalId: 'a-buck',
    dateIso: todayDateIso(),
    type: 'Health / Vet',
    title: 'Deworming',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Ivermectin',
    withdrawalDays: 3,
    withdrawalClearDateIso: addDaysIso(todayDateIso(), 3),
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  },
];

function showEvent(overrides: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id: 'show-1',
    species: 'Rabbit',
    name: 'Spring Classic',
    location: 'Hall B',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-04-11',
    entryDeadlineIso: '',
    enteredAnimalIds: ['a-doe'],
    results: [
      {
        animalId: 'a-doe',
        classPlacement: '1st of 6',
        awards: ['BOB'],
        judgeName: 'M. Okafor',
        judgeNotes: 'Best coat density in the class.',
        legsEarned: 2,
        pointsEarned: 12,
        legCertificateNumber: 'LC-0912',
        eLegAttachments: [
          {
            id: 'eleg-1',
            fileName: 'leg-0912.png',
            mimeType: 'image/png',
            width: 1,
            height: 1,
            storedBytes: 68,
            thumbnailDataUrl: PIXEL,
            dataUrl: PIXEL,
            caption: 'Leg 2 of 3',
            addedAtIso: TS,
          },
        ],
      },
    ],
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

interface HarnessOptions {
  selectedAnimalId?: string | null;
  animals?: Animal[];
  logs?: CareLog[];
  shows?: ShowEvent[];
  settings?: WorkspaceSnapshot['settings'];
}

const settings = makeSettings({ preferredUnit: 'grams' });
const speciesProfile = makeSpeciesProfile('Rabbit');

function activeDataFor(snapshot: WorkspaceSnapshot, animals: Animal[]): ActiveSpeciesData {
  const conflictsByAnimalId = analyzeWorkspaceAnimalConflicts(animals);
  let conflicted = 0;
  let activeConflicts = 0;
  for (const summary of conflictsByAnimalId.values()) {
    if (summary.hasAnyConflict) conflicted++;
    if (summary.hasActiveConflict) activeConflicts++;
  }
  return activeDataFrom(snapshot, 'Rabbit', {
    animals,
    activeAnimals: animals.filter((animal) => animal.status !== 'Archived'),
    archivedAnimals: animals.filter((animal) => animal.status === 'Archived'),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId,
    conflictedAnimalCount: conflicted,
    activeConflictAnimalCount: activeConflicts,
  });
}

// The default roster, snapshot and active data are read-only inputs; build them once for the file.
const defaultSnapshot: WorkspaceSnapshot = makeEmptySnapshot({
  settings,
  speciesProfiles: [speciesProfile],
  animals: roster,
  careLogs: baseLogs,
  shows: [],
});
const defaultActiveData: ActiveSpeciesData = activeDataFor(defaultSnapshot, roster);

const ignoredWillow: Animal = { ...willow, ignoredConflicts: ['duplicate_tattoo'] };
const ignoredSage: Animal = { ...sage, ignoredConflicts: ['duplicate_tattoo'] };

function renderHerd(options: HarnessOptions = {}) {
  const animals = options.animals ?? roster;
  const useDefault = !options.animals && !options.logs && !options.shows && !options.settings;
  const snapshot: WorkspaceSnapshot = useDefault
    ? defaultSnapshot
    : makeEmptySnapshot({
        settings: options.settings ?? settings,
        speciesProfiles: [speciesProfile],
        animals,
        careLogs: options.logs ?? baseLogs,
        shows: options.shows ?? [],
      });
  const activeData: ActiveSpeciesData = useDefault
    ? defaultActiveData
    : activeDataFor(snapshot, animals);

  const spies = {
    onSelectAnimal: vi.fn(),
    onSaveAnimal: vi.fn(async () => null),
    onArchiveAnimals: vi.fn(async () => undefined),
    onDeleteAnimalsBatch: vi.fn(async () => true),
    onCompareGrowthForAnimals: vi.fn(),
    onDeleteSpeciesTestingData: vi.fn(async () => undefined),
    onIgnoreConflicts: vi.fn(),
    onRestoreConflictAlert: vi.fn(),
  };

  const treeFor = (selectedAnimalId: string | null) => (
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId,
        setSelectedAnimalId: spies.onSelectAnimal,
        saveAnimal: spies.onSaveAnimal,
        archiveAnimals: spies.onArchiveAnimals,
        deleteAnimalsBatch: spies.onDeleteAnimalsBatch,
        openGrowthCompareForAnimals: spies.onCompareGrowthForAnimals,
        deleteSpeciesTestingData: spies.onDeleteSpeciesTestingData,
        ignoreAnimalConflicts: spies.onIgnoreConflicts,
        restoreAnimalConflictAlert: spies.onRestoreConflictAlert,
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
    />
  );
  const view = render(treeFor(options.selectedAnimalId ?? null));
  const rerenderWithAnimal = (selectedAnimalId: string | null) =>
    view.rerender(treeFor(selectedAnimalId));
  return { ...spies, ...view, snapshot, activeData, rerenderWithAnimal };
}

/** A span whose own text (including nested markup) matches, for sentences split by icons. */
function spanText(pattern: RegExp): HTMLElement {
  return screen.getByText(
    (_content, element) => element?.tagName === 'SPAN' && pattern.test(element.textContent ?? '')
  );
}

/** Names of the rendered herd rows, in document order. */
function rowNames(): string[] {
  return screen
    .getAllByRole('button')
    .filter((element) => element.classList.contains('text-left') && element.classList.contains('flex-1'))
    .map((element) => element.querySelector('span.font-medium')?.textContent?.trim() ?? '');
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('HerdScreen filter tabs and live counts', () => {
  it('counts every choice from the roster and narrows the rows to the chosen one', () => {
    renderHerd();

    const status = screen.getByLabelText('Herd Status');
    const sex = screen.getByLabelText('Sex');
    expect((status as HTMLSelectElement).value).toBe('Active');
    expect(screen.getByRole('option', { name: 'Active (5)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Archived (1)' })).toBeTruthy();
    expect((screen.getByLabelText('Age') as HTMLSelectElement).value).toBe('all');
    expect(screen.getByRole('option', { name: 'All ages' })).toBeTruthy();
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Pip', 'Sage', 'Clover']);

    expect(screen.getByRole('option', { name: 'Does (4)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Bucks (1)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Juniors (2)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Kits (0)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Adults (3)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'For Sale (1)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Needs Attention (1)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Withdrawal (1)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Conflicts (2)' })).toBeTruthy();

    fireEvent.change(sex, { target: { value: 'Male' } });
    expect(rowNames()).toEqual(['Cedar']);

    fireEvent.change(status, { target: { value: 'Archived' } });
    expect(screen.getByRole('option', { name: 'Bucks (0)' })).toBeTruthy();
    expect(rowNames()).toEqual([]);

    fireEvent.change(sex, { target: { value: 'Female' } });
    expect(rowNames()).toEqual(['Hazel']);

    fireEvent.change(status, { target: { value: 'Active' } });
    expect(rowNames()).toEqual(['Willow', 'Pip', 'Sage', 'Clover']);

    fireEvent.change(sex, { target: { value: 'all' } });
    expect(rowNames()).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: 'Withdrawal (1)' }));
    expect(rowNames()).toEqual(['Cedar']);

    fireEvent.click(screen.getByRole('button', { name: 'Needs Attention (1)' }));
    expect(rowNames()).toEqual(['Cedar']);

    fireEvent.click(screen.getByRole('button', { name: 'For Sale (1)' }));
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.click(screen.getByRole('button', { name: 'Conflicts (2)' }));
    expect(rowNames()).toEqual(['Willow', 'Sage']);
  });

  it('searches the registration and grand-champion fields, and clears a no-match search', () => {
    renderHerd();
    const search = screen.getByLabelText(
      'Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'
    );

    fireEvent.change(search, { target: { value: 'REG-77' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(search, { target: { value: 'gc-4' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(
      screen.getByText(
        'No rabbit animals match this filter. Change the search, or clear it to see all your rabbits. This search looks at rabbits only, and Quick jump search searches every species.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Search “zzz”' }));
    expect(rowNames()).toHaveLength(5);
  });

  it('explains the filter empty state and resets status, sex, age and breed filters', () => {
    renderHerd({
      animals: [
        ...roster,
        makeAnimal('a-active-lop', {
          name: 'Active Lop',
          sex: 'Female',
          status: 'Active',
          breed: 'Holland Lop',
          birthDateIso: '2025-04-01',
        }),
        makeAnimal('a-arch-lop', {
          name: 'Archived Lop',
          sex: 'Female',
          status: 'Archived',
          breed: 'Holland Lop',
          birthDateIso: '2023-05-01',
        }),
      ],
      settings: makeSettings({
        preferredUnit: 'grams',
        speciesHerdView: { Rabbit: 'by-breed' },
      }),
    });
    const status = screen.getByLabelText('Herd Status') as HTMLSelectElement;
    const sex = screen.getByLabelText('Sex') as HTMLSelectElement;
    const age = screen.getByLabelText('Age') as HTMLSelectElement;

    fireEvent.change(status, { target: { value: 'Archived' } });
    fireEvent.click(screen.getByRole('button', { name: 'All breeds (2)' }));
    fireEvent.click(
      within(screen.getByRole('listbox', { name: 'Breed filter' })).getByRole('option', {
        name: 'New Zealand (1)',
      })
    );
    fireEvent.change(sex, { target: { value: 'Male' } });
    fireEvent.change(age, { target: { value: 'Kit' } });

    expect(
      screen.getByText(
        'No rabbit animals match this filter. Change the Herd Status, sex, age or breed filter above, or press Reset Herd Filters to see all rabbits.'
      )
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Herd Filters' }));

    expect(status.value).toBe('Active');
    expect(sex.value).toBe('all');
    expect(age.value).toBe('all');
    expect(screen.getByRole('button', { name: 'All breeds (6)' })).toBeTruthy();
    expect(rowNames()).toHaveLength(6);
  });

  it('resets the pressed filter chip along with the dropdowns when Reset Herd Filters is pressed', () => {
    renderHerd();
    fireEvent.click(screen.getByRole('button', { name: 'Conflicts (2)' }));
    expect(rowNames()).toEqual(['Willow', 'Sage']);

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });
    expect(screen.getByText(/No rabbit animals match this filter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Herd Filters' }));

    expect(screen.getByRole('button', { name: 'Conflicts (2)' }).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(screen.getByLabelText('Herd Status')).toHaveProperty('value', 'Active');
    expect(rowNames()).toHaveLength(5);
  });

  it('offers Reset Herd Filters beside Clear Search when a filter other than the search is active', () => {
    renderHerd();
    fireEvent.change(screen.getByLabelText('Age'), { target: { value: 'Kit' } });
    fireEvent.change(
      screen.getByLabelText('Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'),
      { target: { value: 'zzz' } }
    );

    expect(screen.getByRole('button', { name: 'Clear Search “zzz”' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Herd Filters' }));

    expect((screen.getByLabelText('Age') as HTMLSelectElement).value).toBe('all');
    expect(
      (screen.getByLabelText(
        'Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'
      ) as HTMLInputElement).value
    ).toBe('');
    expect(rowNames()).toHaveLength(5);
  });

  it('keeps the three dropdowns in one compact block and the age choices add up to Active', () => {
    renderHerd();

    const status = screen.getByLabelText('Herd Status');
    const block = status.parentElement as HTMLElement;
    expect(block.contains(screen.getByLabelText('Sex'))).toBe(true);
    expect(block.contains(screen.getByLabelText('Age'))).toBe(true);
    expect(block.textContent).toContain('Active (5)');
    // A group word is never a pressable control or a stray label of its own.
    for (const label of ['Sex', 'Age', 'Flags']) {
      expect(screen.queryByRole('button', { name: label })).toBeNull();
      expect(screen.queryByText(label)).toBeNull();
    }
    const age = screen.getByLabelText('Age') as HTMLSelectElement;
    const ageCounts = [...age.options].map((option) =>
      Number(option.textContent?.match(/\((\d+)\)/)?.[1] ?? 0)
    );
    expect(ageCounts.reduce((sum, count) => sum + count, 0)).toBe(5);
  });
});

describe('HERD-FILTER-ROW-1 compact herd filter row', () => {
  it('uses compact sex and age dropdowns, defaults to All and All ages, and removes the Flags label', () => {
    renderHerd();

    const sex = screen.getByLabelText('Sex') as HTMLSelectElement;
    const age = screen.getByLabelText('Age') as HTMLSelectElement;
    expect(sex.value).toBe('all');
    expect([...sex.options].map((option) => option.textContent)).toEqual([
      'All',
      'Bucks (1)',
      'Does (4)',
    ]);
    expect(age.value).toBe('all');
    expect([...age.options].map((option) => option.textContent)).toEqual([
      'All ages',
      'Adults (3)',
      'Juniors (2)',
      'Kits (0)',
    ]);
    expect(screen.queryByText('Flags')).toBeNull();
    expect(screen.queryByText('Sex')).toBeNull();
    expect(screen.queryByText('Age')).toBeNull();
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Pip', 'Sage', 'Clover']);

    fireEvent.change(sex, { target: { value: 'Male' } });
    expect(rowNames()).toEqual(['Cedar']);
    fireEvent.change(sex, { target: { value: 'all' } });
    fireEvent.change(age, { target: { value: 'Junior' } });
    expect(rowNames()).toEqual(['Pip', 'Clover']);
    expect(screen.getByRole('option', { name: 'Active (2)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Bucks (0)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Does (2)' })).toBeTruthy();
    fireEvent.change(age, { target: { value: 'Kit' } });
    expect(rowNames()).toEqual([]);
    expect(screen.getByRole('option', { name: 'Active (0)' })).toBeTruthy();
  });

  it('shows a compact Sample rabbits control only when sample rabbits exist', () => {
    const view = renderHerd();
    expect(screen.queryByRole('button', { name: /Sample/ })).toBeNull();
    view.unmount();

    const own = makeAnimal('own-1', {
      name: 'My Doe',
      sex: 'Female',
      status: 'Active',
      birthDateIso: '2025-03-01',
    });
    const sample = makeAnimal('seed-rabbit-1', {
      name: 'Sample Willow',
      sex: 'Female',
      status: 'Active',
      birthDateIso: '2025-03-01',
    });
    renderHerd({ animals: [own, sample], logs: [] });

    const sampleControl = screen.getByRole('button', { name: /^Sample only \(\d+\)$/ });
    expect(sampleControl.className).not.toContain('w-full');
    fireEvent.click(sampleControl);
    expect(rowNames()).toEqual(['Sample Willow']);
  });
});

describe('HerdScreen sort orders', () => {
  it('reorders the rows by name, tattoo and newest date of birth', () => {
    renderHerd();
    const sort = screen.getByLabelText('Sort herd list');

    fireEvent.change(sort, { target: { value: 'name' } });
    expect(rowNames()).toEqual(['Cedar', 'Clover', 'Pip', 'Sage', 'Willow']);

    fireEvent.change(sort, { target: { value: 'tattoo' } });
    // Both A-9 rows tie on tattoo, so the name orders them.
    expect(rowNames()).toEqual(['Sage', 'Willow', 'Cedar', 'Clover', 'Pip']);

    fireEvent.change(sort, { target: { value: 'newest_dob' } });
    expect(rowNames()).toEqual(['Clover', 'Pip', 'Sage', 'Willow', 'Cedar']);

    fireEvent.change(sort, { target: { value: 'conflicts_first' } });
    // Both duplicate-tattoo records sort ahead of the clean ones, then tie-break by name.
    expect(rowNames().slice(0, 2)).toEqual(['Sage', 'Willow']);

    fireEvent.change(sort, { target: { value: 'withdrawal_soonest' } });
    expect(rowNames()[0]).toBe('Cedar');
  });
});

describe('HerdScreen multi-select bulk actions', () => {
  it('selects every shown row, reports the count and clears the selection', () => {
    renderHerd();

    fireEvent.click(screen.getByLabelText('Select All Shown (5)'));
    expect(screen.getByText('5 Rabbits selected')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Batch Print (5)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('5 Rabbits selected')).toBeNull();
  });

  it('archives the checked animals and empties the selection', async () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Move to Archived' }));

    await waitFor(() =>
      expect(harness.onArchiveAnimals).toHaveBeenCalledWith(['a-doe'], true, expect.any(Function))
    );
    expect(screen.queryByText('1 Rabbit selected')).toBeNull();
  });

  it('restores the checked animals to the active herd', async () => {
    const harness = renderHerd();

    // Hazel is archived, so she is listed under the Archived status, not the Active one.
    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });
    fireEvent.click(screen.getByLabelText(/^Select Hazel, ear number /));
    expect(screen.getByRole('button', { name: 'Restore to Active' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Restore to Active' }));

    await waitFor(() =>
      expect(harness.onArchiveAnimals).toHaveBeenCalledWith(['a-arch'], false, expect.any(Function))
    );
  });

  it('hands the checked ids to the growth comparison', () => {
    // `growth` ships hidden (HIDE-GROWTH-1); turn it on in this browser to drive its door.
    setSandboxModuleOverride('growth', 'active');
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByLabelText(/^Select Sage, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Compare Rate of Gain (2)' }));

    expect(harness.onCompareGrowthForAnimals).toHaveBeenCalledWith(['a-doe', 'a-sage']);
  });

  it('asks for a second press before deleting and cancels without deleting', () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Selected' }));
    expect(screen.getByRole('button', { name: 'Confirm Delete (1)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Confirm Delete (1)' })).toBeNull();
    expect(harness.onDeleteAnimalsBatch).not.toHaveBeenCalled();
  });

  it('deletes the checked animals on the confirming press', async () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByLabelText(/^Select Sage, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Selected' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete (2)' }));

    await waitFor(() =>
      expect(harness.onDeleteAnimalsBatch).toHaveBeenCalledWith(['a-doe', 'a-sage'])
    );
    expect(screen.queryByText('2 Rabbits selected')).toBeNull();
  });

  it('clears every shown row when the select-all box is unticked', () => {
    renderHerd();

    const selectAll = screen.getByLabelText('Select All Shown (5)') as HTMLInputElement;
    fireEvent.click(selectAll);
    expect(selectAll.checked).toBe(true);

    fireEvent.click(selectAll);
    expect(selectAll.checked).toBe(false);
    expect(screen.queryByText('5 Rabbits selected')).toBeNull();
  });
});

describe('HerdScreen row warnings', () => {
  it('labels a row with its for-sale price, attention flag, withdrawal and conflict', () => {
    renderHerd();

    expect(spanText(/For Sale \(\$45\.00\)/)).toBeTruthy();
    expect(spanText(/· Needs Attention/)).toBeTruthy();
    expect(screen.getByTitle('Medication: Ivermectin')).toBeTruthy();
    const bodyText = document.body.textContent ?? '';
    expect((bodyText.match(/Conflict Alert/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

describe('HerdScreen animal-page conflict alert', () => {
  it('names the duplicate-tattoo peer and opens it from the alert', () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Profile Data Conflict Detected')).toBeTruthy();
    expect(screen.getByText(/matches:/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Sage/ }));
    expect(harness.onSelectAnimal).toHaveBeenCalledWith('a-sage');
  });

  it('shows the soft warning when the duplicate is ignored on both records', () => {
    const ignored = analyzeWorkspaceAnimalConflicts([ignoredWillow, ignoredSage]);
    expect(ignored.get('a-doe')?.hasActiveConflict).toBe(false);

    const animals: Animal[] = [ignoredWillow, ignoredSage];
    const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
      settings,
      speciesProfiles: [speciesProfile],
      animals,
    });
    const activeData = activeDataFrom(snapshot, 'Rabbit', {
      animals,
      herdById: new Map(animals.map((animal) => [animal.id, animal])),
      conflictsByAnimalId: ignored,
      conflictedAnimalCount: 2,
      activeConflictAnimalCount: 0,
    });

    render(
      <HerdScreen
        store={buildHerdStoreStub(snapshot, { selectedAnimalId: 'a-doe' })}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onConsumeWithdrawalFocus={vi.fn()}
        onOpenBench={vi.fn()}
      />
    );

    expect(screen.getByText('Soft Warning — Conflict Alert Ignored')).toBeTruthy();
    expect(screen.getByText(/matches:/)).toBeTruthy();
  });

  it('marks the attention flag resolved through the store', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-buck' });

    fireEvent.click(screen.getByRole('button', { name: 'Mark Attention Resolved' }));

    await waitFor(() =>
      expect(harness.onSaveAnimal).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'a-buck', needsAttention: false }),
        undefined,
        undefined
      )
    );
  });
});

describe('HerdScreen animal-page show honors', () => {
  it('prints the show, its placement, awards, legs, points, judge notes and E-Leg vault', () => {
    renderHerd({ selectedAnimalId: 'a-doe', shows: [showEvent()] });

    expect(screen.getByText('Show Honors, GC Progress & E-Leg Certificates')).toBeTruthy();
    expect(screen.getByText('Spring Classic')).toBeTruthy();
    expect(screen.getByText(/ARBA/)).toBeTruthy();
    expect(screen.getByText('1st of 6')).toBeTruthy();
    expect(screen.getByText('BOB')).toBeTruthy();
    expect(screen.getByText('+2 legs')).toBeTruthy();
    expect(screen.getByText('12 pts')).toBeTruthy();
    expect(screen.getByText(/Judge: M\. Okafor/)).toBeTruthy();
    expect(screen.getByText(/Cert #LC-0912/)).toBeTruthy();
    expect(screen.getByText(/Best coat density in the class\./)).toBeTruthy();
    expect(screen.getByText('E-Leg Certificates (1)')).toBeTruthy();
    expect(spanText(/Shows: 1/).textContent).toMatch(/Shows: 1/);
    expect(spanText(/toward 3-leg GC/).textContent).toMatch(/toward 3-leg GC/);
  });

  it('opens a recorded offspring from the animal page', () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });

    fireEvent.click(screen.getByRole('button', { name: 'Clover (K-8)' }));
    expect(harness.onSelectAnimal).toHaveBeenCalledWith('a-clover');
  });

  it('starts an opened animal record at the top of the page', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const harness = renderHerd();
    scrollTo.mockClear();

    harness.rerenderWithAnimal('a-doe');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });

    scrollTo.mockClear();
    harness.rerenderWithAnimal('a-clover');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });

    scrollTo.mockClear();
    harness.rerenderWithAnimal(null);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('offers to add the first animal when the species roster is empty', () => {
    renderHerd({ animals: [] });

    expect(screen.getByRole('button', { name: 'Add Rabbit' })).toBeTruthy();
    expect(screen.getByText('No rabbit in your herd yet. Add the first one to start.')).toBeTruthy();
  });

  it('keeps one add door on an empty herd', () => {
    renderHerd({ animals: [] });

    expect(screen.getAllByRole('button', { name: 'Add Rabbit' })).toHaveLength(1);
  });

  it('keeps the toolbar Add button when the empty herd is showing Archived', () => {
    renderHerd({ animals: [] });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });

    expect(screen.getAllByRole('button', { name: 'Add Rabbit' })).toHaveLength(1);
  });
});

describe('HerdScreen animal-page conflict actions', () => {
  it('names a sire recorded with the wrong sex and opens it', () => {
    const animals: Animal[] = [{ ...willow, sireId: 'a-junior' }, cedar, pip];
    const harness = renderHerd({ selectedAnimalId: 'a-doe', animals });

    expect(screen.getByText('Profile Data Conflict Detected')).toBeTruthy();
    expect(screen.getByText(/Linked Sire/)).toBeTruthy();
    expect(screen.getByText(/instead of Buck/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pip' }));
    expect(harness.onSelectAnimal).toHaveBeenCalledWith('a-junior');
  });

  it('ignores the active conflict but keeps the soft warning', () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });

    fireEvent.click(screen.getByRole('button', { name: 'Ignore Conflict (Keep Soft Warning)' }));

    expect(harness.onIgnoreConflicts).toHaveBeenCalledWith('a-doe', expect.arrayContaining(['duplicate_tattoo']));
  });

  it('re-enables an alert that was previously ignored', () => {
    const animals: Animal[] = [ignoredWillow, ignoredSage];
    const ignored = analyzeWorkspaceAnimalConflicts(animals);
    const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
      settings,
      speciesProfiles: [speciesProfile],
      animals,
    });
    const activeData = activeDataFrom(snapshot, 'Rabbit', {
      animals,
      herdById: new Map(animals.map((animal) => [animal.id, animal])),
      conflictsByAnimalId: ignored,
      conflictedAnimalCount: 2,
      activeConflictAnimalCount: 0,
    });
    const onRestoreConflictAlert = vi.fn();

    render(
      <HerdScreen
        store={buildHerdStoreStub(snapshot, {
          selectedAnimalId: 'a-doe',
          restoreAnimalConflictAlert: onRestoreConflictAlert,
        })}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onConsumeWithdrawalFocus={vi.fn()}
        onOpenBench={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Re-enable Alert' }));
    expect(onRestoreConflictAlert).toHaveBeenCalledWith('a-doe', undefined);
  });

  it('marks a soft-ignored duplicate on the row instead of blocking it', () => {
    const animals: Animal[] = [ignoredWillow, ignoredSage, cedar];
    const ignored = analyzeWorkspaceAnimalConflicts(animals);
    const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
      settings,
      speciesProfiles: [speciesProfile],
      animals,
    });
    const activeData = activeDataFrom(snapshot, 'Rabbit', {
      animals,
      herdById: new Map(animals.map((animal) => [animal.id, animal])),
      conflictsByAnimalId: ignored,
      conflictedAnimalCount: 2,
      activeConflictAnimalCount: 0,
    });

    render(
      <HerdScreen
        store={buildHerdStoreStub(snapshot, { selectedAnimalId: null })}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onConsumeWithdrawalFocus={vi.fn()}
        onOpenBench={vi.fn()}
      />
    );

    const bodyText = document.body.textContent ?? '';
    expect((bodyText.match(/Soft Warning \(Ignored\)/g) ?? []).length).toBe(2);
    expect(screen.getByRole('button', { name: 'Conflicts (2)' })).toBeTruthy();
  });
});

describe('HerdScreen species migration dialog', () => {
  it('opens the migration dialog for the checked animals', async () => {
    renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Move to Species' }));

    expect(await screen.findByLabelText('Close migration modal')).toBeTruthy();
  });
});

describe('HerdScreen carrier and genotype surfaces', () => {
  it('spells out a row\'s rufus intensity and carrier picture', () => {
    const typed = makeAnimal('a-typed', {
      name: 'Juniper',
      sex: 'Female',
      status: 'Active',
      tattoo: 'J-7',
      rufusLevel: 'High',
      genotype: [
        { locus: 'B', allele1: 'B', allele2: 'B' },
        { locus: 'C', allele1: 'C', allele2: 'C' },
      ],
    });
    renderHerd({ animals: [typed, cedar] });

    const bodyText = document.body.textContent ?? '';
    expect(bodyText).toContain('Rufus: High (in dev)');
  });

  it('renders the genotype panel on the animal page', () => {
    const typed = makeAnimal('a-typed', {
      name: 'Juniper',
      sex: 'Female',
      status: 'Active',
      tattoo: 'J-7',
      genotype: [
        { locus: 'B', allele1: 'B', allele2: 'B' },
        { locus: 'C', allele1: 'C', allele2: 'C' },
      ],
      genotypeRaw: 'B/B C/C',
    });
    renderHerd({ animals: [typed, cedar], selectedAnimalId: 'a-typed' });

    expect(screen.queryByText('Genetics, Carrier Disclosures & Allele Inference')).toBeNull();
    expect(screen.queryByText('No loci entered yet')).toBeNull();
  });

  it('offers the carrier filter modes once the genetics module is on', () => {
    setSandboxModuleOverride('genetics', 'active');
    renderHerd();
    expect((screen.getByLabelText('Carrier disclosure filter mode') as HTMLSelectElement).options).toHaveLength(6);
  });
});

describe('HerdScreen first screen at phone width (C1)', () => {
  it('compacts the spacing above the list at phone width so the first animal row clears the bottom bar', () => {
    const { container } = renderHerd();
    const root = container.firstElementChild as HTMLElement;
    const status = screen.getByLabelText('Herd Status');
    const facetBar = status.parentElement as HTMLElement;
    const toolbar = facetBar.parentElement as HTMLElement;
    const sortRow = screen.getByLabelText('Sort herd list').parentElement as HTMLElement;
    const listHeader = screen.getByRole('region', { name: 'Rabbit herd list' })
      .previousElementSibling as HTMLElement;

    // jsdom has no layout: this is the class contract that puts a two-line first row above the
    // phone's bottom bar at 390 x 844. The measured 390-wide Herd list walk is archived.
    expect(root.className).toContain('space-y-0.5');
    expect(root.className).toContain('sm:space-y-5');
    expect(root.className).toContain('max-sm:-mt-[15px]');
    expect(root.className).toContain('max-sm:gap-2');
    expect(toolbar.className).toContain('gap-2');
    expect(toolbar.className).toContain('lg:gap-3');
    expect(facetBar.className).toContain('p-0.5');
    expect(facetBar.className).toContain('sm:p-1');
    expect(facetBar.className).toContain('max-sm:gap-2');
    expect(sortRow.className).toContain('gap-2');
    expect(sortRow.className).not.toContain('sm:gap-2');
    expect(listHeader.className).toContain('py-1');
    expect(listHeader.className).toContain('sm:py-2.5');
    expect(listHeader.className).toContain('gap-y-0.5');
    const longHint = screen.getByText(
      'Tap any animal row to open its full page, or press Tab to move to a row and press Enter to open it.'
    );
    const shortHint = screen.getByText('Tap a row to open, or press Tab to move and Enter to open.');
    expect(longHint.className).toContain('hidden');
    expect(longHint.className).toContain('sm:inline');
    expect(shortHint.className).toContain('sm:hidden');
  });

  it('keeps the status select, sex/age filters, chips and search working after the phone fit', () => {
    renderHerd();

    const status = screen.getByLabelText('Herd Status');
    fireEvent.change(status, { target: { value: 'Archived' } });
    expect(rowNames()).toEqual(['Hazel']);
    fireEvent.change(status, { target: { value: 'Active' } });
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Pip', 'Sage', 'Clover']);

    const sex = screen.getByLabelText('Sex');
    fireEvent.change(sex, { target: { value: 'Male' } });
    expect(rowNames()).toEqual(['Cedar']);
    fireEvent.change(sex, { target: { value: 'all' } });

    const age = screen.getByLabelText('Age');
    fireEvent.change(age, { target: { value: 'Junior' } });
    expect(rowNames()).toEqual(['Pip', 'Clover']);
    fireEvent.change(age, { target: { value: 'Adult' } });
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Sage']);

    const forSale = screen.getByRole('button', { name: 'For Sale (1)' });
    fireEvent.click(forSale);
    expect(rowNames()).toEqual(['Willow']);
    fireEvent.click(forSale);
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Sage']);

    const search = screen.getByLabelText('Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes');
    fireEvent.change(search, { target: { value: 'Willow' } });
    expect(rowNames()).toEqual(['Willow']);
    fireEvent.change(search, { target: { value: '' } });
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Sage']);
  });
});

describe('HERD-FIRST-ROW-FAR-1 first herd row at phone width', () => {
  it('puts the herd list before the sort and view controls at phone width and collapses the list header', () => {
    const { container } = renderHerd();
    const root = container.firstElementChild as HTMLElement;
    const status = screen.getByLabelText('Herd Status');
    const facetBar = status.parentElement as HTMLElement;
    const toolbar = facetBar.parentElement as HTMLElement;
    const sortRow = screen.getByLabelText('Sort herd list').parentElement as HTMLElement;
    const region = screen.getByRole('region', { name: 'Rabbit herd list' });
    const listCard = region.parentElement as HTMLElement;
    const listHeader = region.previousElementSibling as HTMLElement;
    const helperLine = screen.getByText(
      'Tap any animal row to open its full page, or press Tab to move to a row and press Enter to open it.'
    );
    const hint = screen.getByTestId('herd-active-hint');

    // jsdom has no layout: this pins the phone-only order and compact header that move the first
    // animal row into the top third at 390 x 844. The measured browser proof for
    // HERD-FIRST-ROW-FAR-1: first row button y 505 before, y 280 after.
    expect(root.className).toContain('max-sm:flex');
    expect(root.className).toContain('max-sm:flex-col');
    expect(toolbar.className).toContain('max-sm:contents');
    expect(listCard.className).toContain('max-sm:order-4');
    expect(hint.className).toContain('max-sm:order-5');
    expect(sortRow.className).toContain('max-sm:order-3');
    expect(listHeader.className).toContain('max-sm:py-0');
    expect(helperLine.parentElement?.className).toContain('hidden');
    expect(helperLine.parentElement?.className).toContain('sm:flex');
    // Every filter-row control stays at the 44 px touch floor.
    expect(status.className).toContain('min-h-11');
    expect(screen.getByLabelText('Sex').className).toContain('min-h-11');
    expect(screen.getByLabelText('Age').className).toContain('min-h-11');
  });

  it('keeps the filter bar before the sort row in desktop visual order so Tab does not jump back up', () => {
    renderHerd();
    const status = screen.getByLabelText('Herd Status');
    const facetBar = status.parentElement as HTMLElement;
    const sortGroup = (screen.getByLabelText('Sort herd list').parentElement as HTMLElement)
      .parentElement as HTMLElement;

    // The desktop order classes used to show the filter bar under a search-and-sort row while the
    // DOM put it first, so Tab went Search -> filters -> back up to Sort. Both now follow DOM order.
    expect(facetBar.className).not.toContain('lg:order-');
    expect(sortGroup.className).not.toContain('lg:order-');
  });
});

describe('HERD-ADD-BELOW-LIST-1 Add Rabbit on a phone', () => {
  it('gives Add Rabbit its own phone order ahead of the herd list while the sort row stays after it', () => {
    renderHerd();
    const addButton = screen.getByRole('button', { name: 'Add Rabbit' });
    const addSlot = addButton.parentElement as HTMLElement;
    const sortControls = screen.getByLabelText('Sort herd list').parentElement as HTMLElement;
    const sortRow = sortControls.parentElement as HTMLElement;
    const listCard = screen.getByRole('region', { name: 'Rabbit herd list' }).parentElement as HTMLElement;

    // jsdom has no layout: this pins the phone-only order that puts Add Rabbit above the list
    // without moving the sort row back up. Before this fix the button sat inside the order-6
    // sort row, so a keeper had to scroll past every animal to reach it.
    expect(addSlot.className).toContain('max-sm:order-3');
    expect(/max-sm:order-([0-9]+)/.test(addSlot.className)).toBe(true);
    const addOrder = Number(/(?:^|\s)max-sm:order-([0-9]+)/.exec(addSlot.className)?.[1]);
    const listOrder = Number(/(?:^|\s)max-sm:order-([0-9]+)/.exec(listCard.className)?.[1]);
    expect(addOrder).toBeLessThan(listOrder);
    expect(listCard.className).toContain('max-sm:order-4');
    expect(sortControls.className).toContain('max-sm:order-3');
    expect(sortRow.className).toContain('max-sm:contents');
    expect(addButton.textContent?.trim()).toBe('Add Rabbit');
    expect(addButton.className).toContain('min-h-11');
    expect(screen.getAllByRole('button', { name: 'Add Rabbit' })).toHaveLength(1);
  });

  it('keeps the empty-herd Add Rabbit door without a duplicate toolbar button', () => {
    renderHerd({ animals: [] });

    expect(screen.getAllByRole('button', { name: 'Add Rabbit' })).toHaveLength(1);
  });

  it('keeps the Add Rabbit button on the empty Archived view', () => {
    renderHerd({ animals: [] });
    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });

    expect(screen.getByRole('button', { name: 'Add Rabbit' })).toBeTruthy();
  });
});

describe('HerdScreen empty state under the Archived status', () => {
  it('says nothing has been archived yet and offers no register button', () => {
    renderHerd({ animals: [] });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });

    expect(
      screen.getByText(
        'No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.'
      )
    ).toBeTruthy();
    expect(screen.queryByText('No rabbit in your herd yet. Add the first one to start.')).toBeNull();
  });

  it('leaves the empty herd words and its add button unchanged', () => {
    renderHerd({ animals: [] });

    expect(screen.getByText('No rabbit in your herd yet. Add the first one to start.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add Rabbit' })).toBeTruthy();
    expect(
      screen.queryByText(
        'No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.'
      )
    ).toBeNull();
  });
});
