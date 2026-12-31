// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The editor-and-modal residual suite for the repo-wide sweep (row C1): the economics editors with
 * every link field and cancel arm, the photo gallery's caption, viewer and drop edges, and the
 * founder panel's scope, filter and tab switches. Every assertion is a sentence or a callback a
 * breeder would see; the modules are real, only the ports and handlers are spies.
 */

import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { render } from './support/hostUiRender';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import {
  ModuleOwnershipPointerPill,
  readHighlightHeavyPanelsEnabled,
  readModuleBadgeEnabled,
  readPreviewHiddenPanelsEnabled,
  resetHighlightHeavyPanelsCache,
  resetModuleBadgeCache,
  resetPreviewHiddenPanelsCache,
  resolveElementOwnership,
  setModuleBadgeEnabled,
  useModuleBadgeEnabled,
} from '../ModuleBadgeInspectorHost';
import { EconomicsLedgerScreen } from '../EconomicsLedgerScreen';
import { AnimalPhotoGallery } from '../AnimalPhotoGallery';
import { FounderAndHeritabilityPanel } from '../FounderAndHeritabilityPanel';
import { HealthReferencePanel } from '../HealthReferencePanel';
import * as vetDocsPort from '../../app/ports/vetDocsFolder';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { workspace } from './support/economicsFixture';
import type { AnimalPhoto, BreedingRecord, FeedBatch } from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

vi.mock('../../app/moduleHiderIds', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/moduleHiderIds')>();
  return { ...actual, isModulePanelOn: () => true };
});

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['youth-4h-books', 'youth-ffa-books']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const TS = '2026-01-15T12:00:00.000Z';

function breeding(): BreedingRecord {
  return {
    id: 'br-1',
    species: 'Rabbit',
    sireId: 'a-buck',
    damId: 'a-doe',
    sireName: 'Clover',
    damName: 'Willow',
    bredDateIso: '2026-10-01',
    expectedDueDateIso: '2026-11-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function feedBatch(): FeedBatch {
  return {
    id: 'fb-1',
    species: 'Rabbit',
    brand: 'Manna Pro',
    productName: 'Gro Formula',
    lotNumber: 'L-9',
    millCode: 'M-1',
    manufactureDateIso: '2026-09-01',
    purchaseDateIso: '2026-10-02',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 80,
    lowStockThreshold: 10,
    supplierName: 'Tractor Supply',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function renderEconomics() {
  const { activeData, settings, snapshot } = workspace();
  const data = activeDataFrom(
    { ...snapshot, breedings: [breeding()], feedBatches: [feedBatch()] },
    undefined,
    {}
  );
  const spies = {
    onSaveLedgerEntry: vi.fn(async () => true),
    onSaveProcessingLog: vi.fn(async () => true),
    onSaveYouthProjectBook: vi.fn(async () => true),
  };
  render(
    <EconomicsLedgerScreen
      activeData={data}
      settings={settings}
      onBackToHub={vi.fn()}
      onOpenAnimal={vi.fn()}
      onSaveLedgerEntry={spies.onSaveLedgerEntry}
      onDeleteLedgerEntry={vi.fn()}
      onSaveProcessingLog={spies.onSaveProcessingLog}
      onDeleteProcessingLog={vi.fn()}
      onSaveYouthProjectBook={spies.onSaveYouthProjectBook}
      onDeleteYouthProjectBook={vi.fn()}
      onSaveMileageLog={vi.fn(async () => true)}
      onDeleteMileageLog={vi.fn()}
    />
  );
  return spies;
}

describe('EconomicsModals residual fields', () => {
  it('links a ledger entry to a litter, a feed lot and a project, then cancels', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));

    fireEvent.change(screen.getByLabelText(/Link to Litter \/ Breeding/), {
      target: { value: 'br-1' },
    });
    fireEvent.change(screen.getByLabelText(/Link Feed Lot/), { target: { value: 'fb-1' } });
    fireEvent.change(screen.getByLabelText(/Link 4-H \/ FFA Project Book/), {
      target: { value: 'proj-1' },
    });
    expect(
      (screen.getByLabelText(/Link to Litter \/ Breeding/) as HTMLSelectElement).value
    ).toBe('br-1');
    expect((screen.getByLabelText(/Link Feed Lot/) as HTMLSelectElement).value).toBe('fb-1');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Close ledger modal')).toBeNull();
  });

  it('links a harvest to a litter, writes notes and cancels', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));

    fireEvent.change(screen.getByLabelText(/Link Litter \/ Breeding/), {
      target: { value: 'br-1' },
    });
    fireEvent.change(screen.getByLabelText(/^Notes$/), {
      target: { value: 'Cut and wrapped at the locker' },
    });
    expect((screen.getByLabelText(/^Notes$/) as HTMLTextAreaElement).value).toContain('locker');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Close processing modal')).toBeNull();
  });

  it('edits every youth project field and unchecks an enrolled animal, then closes twice', () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));

    fireEvent.change(screen.getByLabelText('Youth Organization'), { target: { value: 'FFA' } });
    fireEvent.change(screen.getByLabelText('Project Year & Status', { selector: 'input' }), {
      target: { value: '2027' },
    });
    fireEvent.change(screen.getByLabelText('Project Year & Status', { selector: 'select' }), {
      target: { value: 'Completed' },
    });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText(/Ending Inventory Value/), {
      target: { value: '125.50' },
    });
    const enrolled = screen.getByRole('checkbox', { name: /Willow/ }) as HTMLInputElement;
    const before = enrolled.checked;
    fireEvent.click(enrolled);
    expect(enrolled.checked).toBe(!before);
    fireEvent.change(screen.getByLabelText(/Fair, Showmanship/), {
      target: { value: 'Blue in showmanship' },
    });

    fireEvent.click(screen.getByLabelText('Close youth project modal'));
    expect(screen.queryByLabelText('Close youth project modal')).toBeNull();
  });
});

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const galleryAnimal = makeAnimal('a-doe', { name: 'Willow', sex: 'Female', tattoo: 'WILLOW' });

function photo(id: string, caption: string): AnimalPhoto {
  return {
    id,
    species: galleryAnimal.species,
    animalId: galleryAnimal.id,
    isPrimary: id === 'p1',
    sortOrder: 0,
    caption,
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 800,
    height: 600,
    originalBytes: 120_000,
    storedBytes: 60_000,
    thumbnailDataUrl: PIXEL,
    dataUrl: PIXEL,
    createdAt: TS,
    updatedAt: TS,
  };
}

function renderGallery(photos: AnimalPhoto[]) {
  const handlers = {
    onAddPhotos: vi.fn(async () => undefined),
    onSetPrimary: vi.fn(async () => undefined),
    onUpdateCaption: vi.fn(async () => undefined),
    onDeletePhoto: vi.fn(async () => undefined),
    onLoadFullPhoto: vi.fn(async () => null as string | null),
  };
  const view = render(
    <AnimalPhotoGallery
      animal={galleryAnimal}
      photos={photos}
      onAddPhotos={handlers.onAddPhotos}
      onSetPrimary={handlers.onSetPrimary}
      onUpdateCaption={handlers.onUpdateCaption}
      onDeletePhoto={handlers.onDeletePhoto}
      onLoadFullPhoto={handlers.onLoadFullPhoto}
    />
  );
  return { ...handlers, view };
}

describe('AnimalPhotoGallery residual edges', () => {
  it('does not save a caption that did not change', () => {
    const { onUpdateCaption } = renderGallery([photo('p1', 'Side profile')]);
    const input = screen.getByLabelText('Photo caption');
    fireEvent.blur(input);
    expect(onUpdateCaption).not.toHaveBeenCalled();
  });

  it('steps forward and back through the full-size viewer with wrap-around', () => {
    renderGallery([photo('p1', 'Nose'), photo('p2', 'Ear')]);
    fireEvent.click(screen.getByLabelText(/Inspect Nose full size/));

    const viewer = within(screen.getByRole('dialog', { name: /photo viewer/ }));
    expect(viewer.getByText(/— Nose/)).toBeTruthy();
    fireEvent.click(viewer.getByLabelText('Next photo'));
    expect(viewer.getByText(/— Ear/)).toBeTruthy();
    fireEvent.click(viewer.getByLabelText('Next photo'));
    expect(viewer.getByText(/— Nose/)).toBeTruthy();
    fireEvent.click(viewer.getByLabelText('Previous photo'));
    expect(viewer.getByText(/— Ear/)).toBeTruthy();
  });

  it('highlights the drop zone while a file drags over it and clears it on leave', () => {
    const { view } = renderGallery([photo('p1', 'Side profile')]);
    const zone = view.container.firstElementChild as HTMLElement;
    fireEvent.dragOver(zone);
    expect(zone.className).toContain('bg-[var(--workspace-sage-tint)]/30');
    fireEvent.dragLeave(zone);
    expect(zone.className).not.toContain('bg-[var(--workspace-sage-tint)]/30');
  });

  it('opens the file picker from the toolbar and from the empty state', () => {
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    const first = renderGallery([photo('p1', 'Side profile')]);
    fireEvent.click(screen.getByRole('button', { name: /Add Photos/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    cleanup();

    const empty = renderGallery([]);
    fireEvent.click(screen.getByRole('button', { name: /Add 1 or multiple photos/ }));
    expect(clickSpy).toHaveBeenCalledTimes(2);
    expect(
      (empty.view.container.querySelector('input[type="file"]') as HTMLInputElement).accept
    ).toContain('image/');
    expect(first.view.container.querySelector('input[type="file"]')).toBeNull();
  });
});

const speciesProfile = makeSpeciesProfile('Rabbit');

const healthMocks = vi.hoisted(() => {
  const TS = '2026-11-29T10:00:00.000Z';
  const state = {
    restricted: [] as { id: string; name: string; domains: string[]; reason: string; builtIn: boolean }[],
    preferred: [] as unknown[],
    languages: ['en-US', 'en'],
    openExternal: 'ok' as 'ok' | 'missing',
    connectError: null as Error | null,
  };
  const meta = () => ({
    folderName: null,
    folderLocationNote: '',
    configuredAtIso: null,
    pdfCount: null,
    lastScannedAtIso: null,
    lastBackedUpAtIso: '2026-11-20T10:00:00.000Z',
    reminderIntervalDays: 30,
    snoozedUntilMs: 0,
  });
  const status = () => ({
    supported: true,
    hasDirectoryHandle: false,
    permissionState: 'prompt' as const,
    meta: meta(),
    reminder: {
      level: 'up_to_date' as const,
      isConfigured: true,
      needsReminder: false,
      showBanner: false,
      ageDays: 9,
      nextDueAtIso: '2026-12-20T10:00:00.000Z',
      headline: 'External vet PDFs are backed up',
      detail: 'Last copied to your external folder 9 days ago.',
    },
  });
  const capabilities = () => ({
    shell: 'web-browser' as const,
    hasNativeBridge: false,
    hasPersistentStorage: true,
    requiresIosStorageBridge: false,
    supportsOpfs: true,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: false,
    canShareBinary: false,
    canAccessFileSystem: false,
    hasHardwareBackNavigation: false,
    hasNfc: false,
  });
  const openExternalUrl = vi.fn(async (_url: string, _purpose?: string) => true);
  const downloadBlobDirect = vi.fn(async (_name: string, _blob: Blob) => undefined);
  const readPdf = vi.fn(async (_handle: unknown, name: string) => ({
    blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    fileName: name,
    sizeBytes: 8,
  }));
  const bridge = {
    get shellType() {
      return 'web-browser' as const;
    },
    detectCapabilities: async () => capabilities(),
    getCapabilities: () => capabilities(),
    exportBinary: async () => ({ ok: true, handledBy: 'web-download' }),
    printDocument: async () => true,
    registerBackHandler: () => () => true,
    logDiagnostic: () => undefined,
    get openExternalUrl() {
      return state.openExternal === 'missing' ? undefined : openExternalUrl;
    },
  };
  return { TS, state, status, bridge, openExternalUrl, downloadBlobDirect, readPdf };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => healthMocks.bridge,
}));

vi.mock('../../app/ports/vetDocsFolder', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/vetDocsFolder')>();
  return {
    ...actual,
    getVetDocsFolderStatus: async () => healthMocks.status(),
    connectVetDocsFolder: async () => {
      if (healthMocks.state.connectError) throw healthMocks.state.connectError;
      return { status: healthMocks.status(), scan: { entries: [], fileHandles: new Map(), truncated: false, scannedAtIso: healthMocks.TS } };
    },
    reauthorizeVetDocsFolder: async () => ({ status: healthMocks.status(), scan: { entries: [], fileHandles: new Map(), truncated: false, scannedAtIso: healthMocks.TS } }),
    refreshVetDocsFolderScan: async () => ({ status: healthMocks.status(), scan: { entries: [], fileHandles: new Map(), truncated: false, scannedAtIso: healthMocks.TS } }),
    disconnectVetDocsFolder: async () => healthMocks.status(),
    saveVetDocsLocationNote: () => healthMocks.status().meta,
    markVetDocsBackedUpNow: () => healthMocks.status().meta,
    snoozeVetDocsBackupReminder: () => healthMocks.status().meta,
    setVetDocsReminderIntervalDays: () => healthMocks.status().meta,
    readVetPdfFromHandle: healthMocks.readPdf,
    subscribeVetDocsMetaChange: (listener: (meta: unknown) => void) => {
      listener(healthMocks.status().meta);
      return () => undefined;
    },
    subscribeRestrictedWikiSourcesChange: (listener: (next: unknown[]) => void) => {
      listener([]);
      return () => undefined;
    },
    subscribePreferredWikiSourcesChange: (listener: (next: unknown[]) => void) => {
      listener([]);
      return () => undefined;
    },
    subscribeAllowedWikiLanguagesChange: (listener: (next: string[]) => void) => {
      listener(['en-US']);
      return () => undefined;
    },
    readAllowedWikiLanguages: () => healthMocks.state.languages,
    readPreferredWikiSources: () => healthMocks.state.preferred,
    readRestrictedWikiSources: () => healthMocks.state.restricted,
    addCustomRestrictedWikiSource: () => healthMocks.state.restricted,
    removeCustomRestrictedWikiSource: () => healthMocks.state.restricted,
    addCustomPreferredWikiSource: () => healthMocks.state.preferred,
    removeCustomPreferredWikiSource: () => healthMocks.state.preferred,
  };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadBlobDirect: (name: string, blob: Blob) => healthMocks.downloadBlobDirect(name, blob),
  };
});

function renderHealthPanel() {
  return render(
    <HealthReferencePanel
      speciesName={speciesProfile.name}
      onStatusNotice={vi.fn()}
      isOnline
      offlineLinkMessage="Turn off Manual Offline Mode to open links."
      vetDocs={vetDocsPort}
      openExternalUrl={(url, purpose) => Boolean(healthMocks.openExternalUrl(url, purpose))}
      downloadPdf={(name, blob) => healthMocks.downloadBlobDirect(name, blob)}
    />
  );
}

describe('HealthReferencePanel residual arms', () => {
  afterEach(() => {
    healthMocks.state.restricted = [];
    healthMocks.state.openExternal = 'ok';
    healthMocks.downloadBlobDirect.mockReset();
    healthMocks.readPdf.mockClear();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:vet-preview'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });

  it('ignores a cancelled folder picker', async () => {
    const abort = new Error('The user aborted a request.');
    abort.name = 'AbortError';
    healthMocks.state.connectError = abort;
    renderHealthPanel();
    fireEvent.click(screen.getByRole('button', { name: /Connect Vet PDF Folder/ }));
    await act(async () => {});
    expect(screen.queryByRole('alert')).toBeNull();
    healthMocks.state.connectError = null;
  });

  it('ignores an empty PDF picker answer', () => {
    renderHealthPanel();
    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    fireEvent.change(input, { target: { files: [] } });
    expect(screen.queryByText(/Showing 1 PDF/)).toBeNull();
  });

  it('previews a picked PDF, revokes its URL on unmount and reports a failed save', async () => {
    healthMocks.downloadBlobDirect.mockRejectedValueOnce(new Error('disk full'));
    const view = renderHealthPanel();
    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    const file = new File(['%PDF-1.4 sample'], 'anatomy.pdf', {
      type: 'application/pdf',
      lastModified: 1_700_000_000_000,
    });
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText(/Showing 1 PDF/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    await screen.findAllByText('anatomy.pdf');

    fireEvent.click(screen.getByRole('button', { name: /Save \/ Share Copy/ }));
    await screen.findByRole('alert');
    expect(screen.getByRole('alert').textContent).toContain(
      'Could not save a copy of this PDF. Try again, or use your browser save option.'
    );

    view.unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:vet-preview');
  });
});

const editorDoe = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  tattoo: 'WILLOW',
  breed: 'New Zealand',
  variety: 'Red',
  status: 'Active',
});

function renderEditor(animal: typeof editorDoe | null) {
  const onSave = vi.fn(async () => animal?.id ?? 'a-new');
  const onClose = vi.fn();
  const view = render(
    <AnimalEditorModal
      initialAnimal={animal}
      speciesProfile={speciesProfile}
      speciesAnimals={[editorDoe]}
      speciesCages={[]}
      animalCareLogs={[]}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={onSave}
      onDelete={vi.fn(async () => undefined)}
      onClose={onClose}
    />
  );
  return { onSave, onClose, view };
}

describe('AnimalEditorModal residual arms', () => {
  it('refuses a blank name before saving', () => {
    const { onSave } = renderEditor(null);
    const form = document.querySelector('form') as HTMLFormElement;
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain('Enter a name for this animal');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('applies a variety preset and ignores the blank choice', () => {
    renderEditor(editorDoe);
    const select = screen.getByLabelText(
      'Apply Rabbit variety genotype preset'
    ) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: '' } });
    expect(select.value).toBe('');

    const option = Array.from(select.options).find((entry) => entry.value !== '');
    if (!option) throw new Error('the Rabbit species needs at least one variety preset');
    fireEvent.change(select, { target: { value: option.value } });
    expect(screen.getByLabelText(/Genotype/)).toBeTruthy();
  });

  it('edits the birth date and the weight', () => {
    renderEditor(editorDoe);
    const month = screen.getByLabelText('Birth month') as HTMLInputElement;
    const day = screen.getByLabelText('Birth day') as HTMLInputElement;
    const year = screen.getByLabelText('Birth year') as HTMLInputElement;
    fireEvent.change(month, { target: { value: '01' } });
    fireEvent.change(day, { target: { value: '02' } });
    fireEvent.change(year, { target: { value: '2025' } });
    expect([month.value, day.value, year.value]).toEqual(['01', '02', '2025']);

    const weight = screen.getByLabelText('Weight') as HTMLInputElement;
    fireEvent.change(weight, { target: { value: '4.5' } });
    expect(weight.value).toBe('4.5');
  });

  it('asks before deleting and keeps the animal on Keep it', () => {
    renderEditor(editorDoe);
    fireEvent.click(screen.getByRole('button', { name: 'Delete Animal' }));
    expect(screen.getByText('Active pedigrees: 0')).toBeTruthy();
    const confirmRow = screen.getByText('Active pedigrees: 0').closest('div') as HTMLElement;
    fireEvent.click(within(confirmRow).getByRole('button', { name: 'Keep it' }));
    expect(screen.queryByText('Active pedigrees: 0')).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete Animal' })).toBeTruthy();
  });

  it('ignores a photo change with no files', () => {
    const { view } = renderEditor(editorDoe);
    const input = view.container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [] } });
    expect(screen.queryByText(/Staged/)).toBeNull();
  });

  it('keeps the typed form when the modal is handed a different animal', () => {
    const other = makeAnimal('a-buck', { name: 'Clover', sex: 'Male', tattoo: 'CLOVER' });
    const { view } = renderEditor(editorDoe);
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Willow');
    view.rerender(
      <AnimalEditorModal
        initialAnimal={other}
        speciesProfile={speciesProfile}
        speciesAnimals={[editorDoe, other]}
        speciesCages={[]}
        animalCareLogs={[]}
        preferredUnit="lbs_oz"
        currencyCode="USD"
        defaultBreederName="Breeder"
        defaultOwnerName="Owner"
        onSave={vi.fn(async () => other.id)}
        onDelete={vi.fn(async () => undefined)}
        onClose={vi.fn()}
      />
    );
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Willow');
  });
});

function BadgeHookProbe() {
  const [enabled] = useModuleBadgeEnabled();
  return <span data-testid="badge-hook">{enabled ? 'on' : 'off'}</span>;
}

describe('ModuleBadgeInspector residual storage arms', () => {
  afterEach(() => {
    resetModuleBadgeCache();
    resetPreviewHiddenPanelsCache();
    resetHighlightHeavyPanelsCache();
    vi.restoreAllMocks();
  });

  it('reads every switch as off when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    resetModuleBadgeCache();
    resetPreviewHiddenPanelsCache();
    resetHighlightHeavyPanelsCache();
    expect(readModuleBadgeEnabled()).toBe(false);
    expect(readPreviewHiddenPanelsEnabled()).toBe(false);
    expect(readHighlightHeavyPanelsEnabled()).toBe(false);
  });

  it('defaults the badge hook to off', () => {
    render(<BadgeHookProbe />);
    expect(screen.getByTestId('badge-hook').textContent).toBe('off');
  });

  it('ignores a mouse press, a drag past the threshold and a keyboard click', () => {
    setModuleBadgeEnabled(true);
    const { container } = render(
      <div>
        <div data-module-owner="genetics" data-module-label="Pairing Matrix">
          <span>Matrix cell</span>
        </div>
        <ModuleOwnershipPointerPill fallbackRouteId="breeding" />
      </div>
    );
    const cell = screen.getByText('Matrix cell');

    fireEvent.pointerDown(cell, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    fireEvent.pointerUp(cell);
    expect(container.querySelector('[data-module-pointer-pill="true"]')).toBeNull();

    fireEvent.pointerDown(cell, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerMove(cell, { clientX: 40, clientY: 40 });
    fireEvent.pointerUp(cell);
    expect(
      container.querySelector('[data-module-pointer-pill="true"]')?.getAttribute('data-pinned')
    ).not.toBe('true');

    fireEvent.click(cell, { clientX: 10, clientY: 10, detail: 0 });
    expect(
      container.querySelector('[data-module-pointer-pill="true"]')?.getAttribute('data-pinned')
    ).not.toBe('true');
  });

  it('unpins a pinned pill on the next click', () => {
    setModuleBadgeEnabled(true);
    const { container } = render(
      <div>
        <div data-module-owner="genetics" data-module-label="Pairing Matrix">
          <span>Matrix cell</span>
        </div>
        <ModuleOwnershipPointerPill fallbackRouteId="breeding" />
      </div>
    );
    const cell = screen.getByText('Matrix cell');
    fireEvent.click(cell, { clientX: 20, clientY: 20, detail: 1 });
    const pinned = container.querySelector('[data-module-pointer-pill="true"]');
    expect(pinned?.getAttribute('data-pinned')).toBe('true');

    fireEvent.click(cell, { clientX: 20, clientY: 20, detail: 1 });
    expect(
      container.querySelector('[data-module-pointer-pill="true"]')?.getAttribute('data-pinned')
    ).not.toBe('true');
  });

  it('labels a long heading with an ellipsis and a short one in full', () => {
    const long = document.createElement('h2');
    long.textContent = 'A very long panel heading that runs past the limit';
    expect(resolveElementOwnership(long, 'herd').elementLabel).toBe(
      'A very long panel heading that runs…'
    );
    const short = document.createElement('h3');
    short.textContent = 'Short';
    expect(resolveElementOwnership(short, 'herd').elementLabel).toBe('Short');
  });
});

const sire = makeAnimal('a-sire', { name: 'Clover', sex: 'Male', birthDateIso: '2023-03-01' });
const dam = makeAnimal('a-dam', { name: 'Willow', sex: 'Female', birthDateIso: '2023-04-01' });
const kit = makeAnimal('a-kit', {
  name: 'Juniper',
  sex: 'Female',
  birthDateIso: '2025-02-01',
  sireId: 'a-sire',
  damId: 'a-dam',
});
const herd = [sire, dam, kit];
const herdById = new Map(herd.map((animal) => [animal.id, animal]));

describe('FounderAndHeritabilityPanel residual switches', () => {
  it('switches scope between founders and all ancestors and opens a founder', () => {
    const onSelectAnimal = vi.fn();
    render(
      <FounderAndHeritabilityPanel
        mode="pedigree"
        speciesProfile={speciesProfile}
        animals={herd}
        herdById={herdById}
        breedings={[]}
        careLogs={[]}
        subject={kit}
        onSelectAnimal={onSelectAnimal}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Top Ancestors/ }));
    expect(screen.getByRole('button', { name: /Top Ancestors/ }).getAttribute('aria-pressed')).toBe(
      'true'
    );
    fireEvent.click(screen.getByRole('button', { name: /^Founders/ }));
    expect(screen.getByRole('button', { name: /^Founders/ }).getAttribute('aria-pressed')).toBe(
      'true'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clover' }));
    fireEvent.click(screen.getByRole('button', { name: 'Willow' }));
    expect(onSelectAnimal).toHaveBeenCalledTimes(2);
  });

  it('switches between the heritability and founder-loss tabs', () => {
    render(
      <FounderAndHeritabilityPanel
        mode="breeding"
        speciesProfile={speciesProfile}
        animals={herd}
        herdById={herdById}
        breedings={[]}
        careLogs={[]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Founder-Loss Ledger/ }));
    expect(
      screen.getByRole('button', { name: /Founder-Loss Ledger/ }).getAttribute('aria-pressed')
    ).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Heritability \(h²\) Trends/ }));
    expect(
      screen.getByRole('button', { name: /Heritability \(h²\) Trends/ }).getAttribute('aria-pressed')
    ).toBe('true');
  });
});
