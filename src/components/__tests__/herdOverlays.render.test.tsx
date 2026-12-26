// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The herd page's overlays: the sample-data question, the four lazy dialogs it opens, the print
 * preview's document choice (formal pedigree, shareable card, birth certificate, cage card, breeder
 * showcase or a plain HTML doc), the batch print preview and the E-Leg lightbox.
 *
 * `HerdOverlays` only decides which overlay the flags open and which document the preview builds, so
 * every lazy modal is stubbed: a stub renders the props the overlay handed it, and its buttons call
 * the callbacks the overlay wired. The assertion is therefore about the overlay's own decision and
 * about the arguments it forwards, not about a dialog that has its own suite.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { HerdOverlays, type HerdOverlaysProps } from '../herd/HerdOverlays';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { Animal, AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';

const modalProbe = vi.hoisted(() => ({
  throwAnimal: false,
  throwSpecies: false,
  throwCold: false,
  throwMigration: false,
  throwPrint: false,
  deleteSnapshot: null as unknown,
}));

vi.mock('../AnimalEditorModal', () => ({
  AnimalEditorModal: (props: {
    onClose: () => void;
    onDelete: (animal: Animal) => void;
    onSave: (draft: never) => Promise<string | null>;
    onOffloadRetiredAnimal?: (animalId: string) => Promise<void>;
    onSetAutoOffloadRetired?: (enabled: boolean) => void;
    onOpenSpeciesSettings?: () => void;
    opfsSupported?: boolean;
    deleteSnapshot?: () => unknown;
    onQuickAddRefresh?: () => void;
    onArchive?: (animal: Animal) => Promise<void> | void;
    onRememberWeightUnit?: (unit: string) => Promise<void> | void;
    onOpenRecoveryBackups?: () => void;
  }) => {
    if (modalProbe.throwAnimal) throw new Error('animal editor crashed');
    return (
    <div role="dialog" aria-label="Animal Editor Stub" data-opfs={String(props.opfsSupported)}>
      <button type="button" onClick={() => void props.onSave({} as never)}>
        save-animal
      </button>
      <button
        type="button"
        onClick={() => {
          modalProbe.deleteSnapshot = props.deleteSnapshot?.();
        }}
      >
        delete-snapshot
      </button>
      <button type="button" onClick={() => props.onQuickAddRefresh?.()}>
        quick-add-refresh
      </button>
      <button
        type="button"
        onClick={() => void props.onArchive?.({ id: 'archived-1' } as Animal)}
      >
        archive-animal
      </button>
      <button type="button" onClick={() => void props.onRememberWeightUnit?.('lb')}>
        remember-weight-unit
      </button>
      <button type="button" onClick={() => void props.onOffloadRetiredAnimal?.('retired-1')}>
        offload-retired
      </button>
      <button type="button" onClick={() => props.onSetAutoOffloadRetired?.(true)}>
        set-auto-offload
      </button>
      <button type="button" onClick={() => props.onOpenSpeciesSettings?.()}>
        open-species-settings
      </button>
      <button type="button" onClick={() => props.onDelete({ id: 'deleted-1' } as Animal)}>
        delete-animal
      </button>
      <button type="button" onClick={() => props.onOpenRecoveryBackups?.()}>
        open-recovery-backups
      </button>
      <button type="button" onClick={props.onClose}>
        close-animal-editor
      </button>
    </div>
    );
  },
}));

vi.mock('../SpeciesEditorModal', () => ({
  SpeciesEditorModal: (props: {
    initialProfile: { name: string } | null;
    speciesAnimals?: { id: string }[];
    onSave: (profile: never) => void;
    onClose: () => void;
  }) => {
    if (modalProbe.throwSpecies) throw new Error('species settings crashed');
    return (
    <div role="dialog" aria-label="Species Editor Stub">
      <span data-testid="species-settings-name">{props.initialProfile?.name}</span>
      <span data-testid="species-settings-animals">{props.speciesAnimals?.length ?? 0}</span>
      <button type="button" onClick={() => void props.onSave({} as never)}>
        save-species
      </button>
      <button type="button" onClick={props.onClose}>
        close-species-settings
      </button>
    </div>
    );
  },
}));

vi.mock('../ColdStoreModal', () => ({
  ColdStoreModal: (props: {
    onClose: () => void;
    onToggleAutoOffload: (enabled: boolean) => void;
    onRestoreArchive: (coldKey: string) => Promise<void>;
    onDownloadArchive: (coldKey: string) => Promise<void>;
    onDeleteArchive: (coldKey: string) => Promise<void>;
        opfsSupported: boolean;
    coldBundles: { coldKey: string }[];
  }) => {
    if (modalProbe.throwCold) throw new Error('cold store crashed');
    return (
    <div
      role="dialog" aria-label="Cold store Stub"
      data-opfs={String(props.opfsSupported)}
      data-coldBundles={String(props.coldBundles.length)}
    >
      <button type="button" onClick={() => void props.onRestoreArchive('bundle-1')}>
        restore-archive
      </button>
      <button type="button" onClick={() => void props.onDownloadArchive('bundle-1')}>
        download-archive
      </button>
      <button type="button" onClick={() => void props.onDeleteArchive('bundle-1')}>
        delete-archive
      </button>
      <button type="button" onClick={() => props.onToggleAutoOffload(true)}>
        toggle-auto-offload
      </button>
      <button type="button" onClick={props.onClose}>
        close-archived-herds
      </button>
    </div>
    );
  },
}));

vi.mock('../SpeciesMigrationModal', () => ({
  SpeciesMigrationModal: (props: {
    mode: string;
    directAnimalIds: string[];
    onClose: () => void;
    onConfirmMigrate: (animalIds: string[], targetSpecies: string) => Promise<void>;
  }) => {
    if (modalProbe.throwMigration) throw new Error('migration crashed');
    return (
    <div role="dialog" aria-label="Species Migration Stub" data-mode={props.mode}>
      <span data-testid="migration-ids">{props.directAnimalIds.join(',')}</span>
      <button type="button" onClick={() => void props.onConfirmMigrate(['migrated-1'], 'Rabbit')}>
        confirm-migrate
      </button>
      <button type="button" onClick={props.onClose}>
        close-migration
      </button>
    </div>
    );
  },
}));

vi.mock('../PrintPreviewModal', () => ({
  PrintPreviewModal: (props: {
    title?: string;
    filename?: string;
    htmlContent?: string;
    includePrimaryPhoto?: boolean;
    includeCageCardQr?: boolean;
    onToggleIncludePrimaryPhoto?: (include: boolean) => void;
    onToggleIncludeCageCardQr?: (include: boolean) => void;
    onDownloadPdf?: () => Promise<void>;
    onClose?: () => void;
    onUpdateBreederLogo?: (dataUrl: string) => void;
    extraToolbarContent?: ReactNode;
    headerNotice?: ReactNode;
  }) => {
    if (modalProbe.throwPrint) throw new Error('print preview crashed');
    return (
    <div role="dialog" aria-label="Print Preview Stub">
      <span data-testid="preview-title">{props.title}</span>
      <span data-testid="preview-filename">{props.filename}</span>
      <span data-testid="preview-html">{props.htmlContent}</span>
      <span data-testid="preview-photo">{String(props.includePrimaryPhoto)}</span>
      <span data-testid="preview-qr">{String(props.includeCageCardQr)}</span>
      {props.onToggleIncludePrimaryPhoto ? (
        <button type="button" onClick={() => props.onToggleIncludePrimaryPhoto?.(true)}>
          toggle-photo
        </button>
      ) : null}
      {props.onToggleIncludeCageCardQr ? (
        <button type="button" onClick={() => props.onToggleIncludeCageCardQr?.(false)}>
          toggle-qr
        </button>
      ) : null}
      {props.onDownloadPdf ? (
        <button type="button" onClick={() => void props.onDownloadPdf?.()}>
          download-pdf
        </button>
      ) : null}
      {props.onUpdateBreederLogo ? (
        <button
          type="button"
          onClick={() => props.onUpdateBreederLogo?.('data:image/png;base64,LOGO')}
        >
          update-breeder-logo
        </button>
      ) : null}
      <button type="button" onClick={() => props.onClose?.()}>
        close-preview
      </button>
      {props.extraToolbarContent}
      {props.headerNotice}
    </div>
    );
  },
}));

vi.mock('../herd/HerdBatchPrintPreview', () => ({
  HerdBatchPrintPreview: (props: { onClose: () => void }) => (
    <div role="dialog" aria-label="Batch Print Stub">
      <button type="button" onClick={props.onClose}>
        close-batch-print
      </button>
    </div>
  ),
}));

vi.mock('../herd/HerdLegLightbox', () => ({
  HerdLegLightbox: (props: { lightbox: { title: string }; onClose: () => void }) => (
    <div role="dialog" aria-label="E-Leg Lightbox Stub">
      <span data-testid="eleg-title">{props.lightbox.title}</span>
      <button type="button" onClick={props.onClose}>
        close-eleg
      </button>
    </div>
  ),
}));

const pdfAction = vi.hoisted(() => ({
  buildAndDownloadPedigreePdf: vi.fn(async (_args: unknown) => undefined),
  buildAndDownloadPetBirthCertificatePdf: vi.fn(async (_args: unknown) => undefined),
}));
vi.mock('../../app/pedigreePdfActions', () => pdfAction);

vi.mock('../../app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ModuleHider')>();
  return { ...actual, isAppRouteEnabled: () => true };
});

vi.mock('../ColorGeneticsNotice', () => ({
  ColorGeneticsNotice: () => <div data-testid="genetics-notice" />,
}));

const snapshot: WorkspaceSnapshot = buildFullPredefinedSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const activeData = activeDataFrom(snapshot, speciesProfile.name);
const subject: Animal = activeData.animals[0];

function photo(overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: 'photo-1',
    species: subject.species,
    animalId: subject.id,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'photo.jpg',
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 500,
    thumbnailDataUrl: 'data:image/png;base64,THUMB',
    dataUrl: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function herdOverlayProps(overrides: Partial<HerdOverlaysProps> = {}): HerdOverlaysProps {
  return {
    allAnimals: snapshot.animals,
    animals: activeData.animals,
    cages: activeData.cages,
    shows: activeData.shows,
    careLogs: activeData.careLogs,
    woolHarvests: activeData.woolHarvests,
    speciesProfile,
    primaryPhotoByAnimalId: new Map(),
    isConstrainedDevice: false,
    appBaseUrl: '',
    batchHydratedPhotos: {},
    batchPhotoHydrating: false,
    batchPrintOptions: {} as HerdOverlaysProps['batchPrintOptions'],
    batchPrintSubjects: null,
    birthCertOptions: {
      companionFamilyName: '',
      keepsakeMessage: '',
      includePrimaryPhoto: false,
    },
    buildBreederShowcaseFileName: vi.fn(() => 'showcase.html'),
    buildShareablePedigreeCardFileName: vi.fn(() => 'card.html'),
    closeELegLightbox: vi.fn(),
    eLegLightbox: null,
    eLegLightboxRef: { current: null },
    editingAnimal: null,
    editingAnimalCareLogs: [],
    effectiveWeightUnit: 'kg',
    familyPortraitPhotosByAnimalId: {},
    finishSampleAsk: vi.fn(async () => undefined),
    generateBreederShowcaseHtml: vi.fn(() => '<html>showcase</html>'),
    generateFormalPedigreeHtml: vi.fn(() => '<html>pedigree</html>'),
    generatePetBirthCertificateHtml: vi.fn(() => '<html>certificate</html>'),
    generateShareablePedigreeCardHtml: vi.fn(() => '<html>card</html>'),
    generateThermalCageCardHtml: vi.fn(() => '<html>cage card</html>'),
    hydratedPedigreePhoto: null,
    includeThermalCageCardQr: false,
    migrationModalState: null,
    onDeleteAnimal: vi.fn(),
    onDismissSampleBeforeAdd: vi.fn(),
    onMigrateAnimalsSpecies: vi.fn(async () => undefined),
    onSaveAnimal: vi.fn(async () => null),
    onUpdateSettings: vi.fn(),
    pedigreeDocMode: 'formal_certificate',
    pedigreeIncludePhotoOverride: false,
    pedigreePrintOptions: {
      layoutPreset: 'classic_standard',
    } as HerdOverlaysProps['pedigreePrintOptions'],
    previewDoc: null,
    setBatchHydratedPhotos: vi.fn(),
    setBatchPhotoHydrating: vi.fn(),
    setBatchPrintOptions: vi.fn(),
    setBatchPrintSubjects: vi.fn(),
    setBirthCertOptions: vi.fn(),
    setCheckedIds: vi.fn(),
    setFamilyPortraitPhotosByAnimalId: vi.fn(),
    setHydratedPedigreePhoto: vi.fn(),
    setIncludeThermalCageCardQr: vi.fn(),
    setMigrationModalState: vi.fn(),
    setPedigreeDocMode: vi.fn(),
    setPedigreeIncludePhotoOverride: vi.fn(),
    setPedigreePrintOptions: vi.fn(),
    setPreviewDoc: vi.fn(),
    setShowAnimalModal: vi.fn(),
    setShowColdStoreModal: vi.fn(),
    setShowcaseOptions: vi.fn(),
    settings: snapshot.settings,
    showAnimalModal: false,
    showColdStoreModal: false,
    showSampleBeforeAdd: false,
    showSpeciesSettings: false,
    setShowSpeciesSettings: vi.fn(),
    showcaseHydratedPhotos: {},
    showcaseOptions: {
      scopeAllSpecies: false,
      includePhotos: true,
      includeGenotypes: false,
      layoutMode: 'showcase_and_sheet',
    },
    snapshot,
    speciesProfiles: snapshot.speciesProfiles,
    speciesSampleRecordCount: 3,
    store: buildHerdStoreStub(snapshot),
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.history.replaceState(null, '', window.location.pathname);
  modalProbe.throwAnimal = false;
  modalProbe.throwSpecies = false;
  modalProbe.throwCold = false;
  modalProbe.throwMigration = false;
  modalProbe.throwPrint = false;
  modalProbe.deleteSnapshot = null;
  setSandboxModuleOverride('wool', null);
});

describe('HerdOverlays — species settings route', () => {
  it('renders the species editor for the active species and saves through the store', async () => {
    const store = buildHerdStoreStub(snapshot);
    const props = herdOverlayProps({ showSpeciesSettings: true, store });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Species Editor Stub' })).toBeTruthy();
    expect(screen.getByTestId('species-settings-name').textContent).toBe(speciesProfile.name);
    expect(screen.getByTestId('species-settings-animals').textContent).toBe(
      String(activeData.animals.length)
    );
    fireEvent.click(screen.getByRole('button', { name: 'save-species' }));
    expect(store.saveSpeciesProfile).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'close-species-settings' }));
    expect(props.setShowSpeciesSettings).toHaveBeenCalledWith(false);
  });

  it('closes the animal editor and opens the species settings from the collision dialog', async () => {
    const props = herdOverlayProps({ showAnimalModal: true });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Animal Editor Stub' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'open-species-settings' }));
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(false);
    expect(props.setShowSpeciesSettings).toHaveBeenCalledWith(true);
  });
});

describe('HerdOverlays — sample-data question', () => {
  it('renders no overlay when every flag is off', () => {
    render(<HerdOverlays deps={herdOverlayProps()} />);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByTestId('genetics-notice')).toBeNull();
  });

  it('asks about plural sample records and sends both answers', () => {
    const props = herdOverlayProps({ showSampleBeforeAdd: true, speciesSampleRecordCount: 3 });
    render(<HerdOverlays deps={props} />);

    expect(screen.getByText(/Sample .* data is still here/)).toBeTruthy();
    expect(screen.getByText(/holds 3 sample records/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Remove 3 sample records, then add/ }));
    expect(props.finishSampleAsk).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Keep both' }));
    expect(props.finishSampleAsk).toHaveBeenCalledWith(false);
  });

  it('says "record" for a single sample record', () => {
    render(<HerdOverlays deps={herdOverlayProps({ showSampleBeforeAdd: true, speciesSampleRecordCount: 1 })} />);

    expect(screen.getByText(/holds 1 sample record\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Remove 1 sample record, then add/ })).toBeTruthy();
  });
});

describe('HerdOverlays — the lazy dialogs it opens', () => {
  it('opens the animal editor and forwards its offload, auto-offload and delete callbacks', async () => {
    const props = herdOverlayProps({ showAnimalModal: true, editingAnimal: subject });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Animal Editor Stub' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'offload-retired' }));
    await waitFor(() =>
      expect(props.store.offloadAnimalsToColdStore).toHaveBeenCalledWith(['retired-1'])
    );

    fireEvent.click(screen.getByRole('button', { name: 'set-auto-offload' }));
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { autoOffloadRetiredToOpfs: true },
      { silent: true }
    );

    fireEvent.click(screen.getByRole('button', { name: 'delete-animal' }));
    expect(props.onDeleteAnimal).toHaveBeenCalledWith({ id: 'deleted-1' });

    fireEvent.click(screen.getByRole('button', { name: 'delete-snapshot' }));
    expect(modalProbe.deleteSnapshot).toBe(snapshot);

    fireEvent.click(screen.getByRole('button', { name: 'quick-add-refresh' }));
    expect(props.store.resetDatabaseConnection).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'archive-animal' }));
    await waitFor(() =>
      expect(props.store.archiveAnimals).toHaveBeenCalledWith(['archived-1'], true)
    );
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(false);

    fireEvent.click(screen.getByRole('button', { name: 'remember-weight-unit' }));
    await waitFor(() =>
      expect(props.store.saveSpeciesProfile).toHaveBeenCalledWith({
        ...speciesProfile,
        preferredUnit: 'lb',
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'close-animal-editor' }));
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(false);
  });

  it('closes the animal editor and opens Recovery & Backups from the editor alert', async () => {
    const onOpenImportExportHub = vi.fn();
    const props = herdOverlayProps({ showAnimalModal: true, onOpenImportExportHub });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Animal Editor Stub' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'open-recovery-backups' }));
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(false);
    expect(onOpenImportExportHub).toHaveBeenCalledWith('backup');
  });

  it('waits for the editor modal entry to pop before opening Recovery & Backups', async () => {
    const onOpenImportExportHub = vi.fn();
    const props = herdOverlayProps({ showAnimalModal: true, onOpenImportExportHub });
    window.history.replaceState(
      { pedigreeModal: true, modalDepth: 1 },
      '',
      window.location.href
    );
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Animal Editor Stub' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'open-recovery-backups' }));
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(false);
    expect(onOpenImportExportHub).not.toHaveBeenCalled();

    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(onOpenImportExportHub).toHaveBeenCalledTimes(1);
    expect(onOpenImportExportHub).toHaveBeenCalledWith('backup');
  });

  it('hands the herd dialogs the real OPFS support and the loaded cold-store bundles', async () => {
    // The editor prompt and the archived-herds list are dead when the overlay hardcodes
    // `opfsSupported={false}`, so the offload and restore paths could never paint anything.
    const store = buildHerdStoreStub(snapshot, {
      opfsSupported: true,
      coldStoreBundles: [{ coldKey: 'bundle-1' } as never],
    });
    const props = herdOverlayProps({ showAnimalModal: true, store });
    render(<HerdOverlays deps={props} />);

    expect(
      (await screen.findByRole('dialog', { name: 'Animal Editor Stub' })).getAttribute('data-opfs')
    ).toBe('true');
    cleanup();

    render(<HerdOverlays deps={herdOverlayProps({ showColdStoreModal: true, store })} />);
    const archived = await screen.findByRole('dialog', { name: 'Cold store Stub' });
    expect(archived.getAttribute('data-opfs')).toBe('true');
    expect(archived.getAttribute('data-coldBundles')).toBe('1');
  });

  it('opens cold store and forwards restore, download, delete and the auto-offload switch', async () => {
    const props = herdOverlayProps({ showColdStoreModal: true });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Cold store Stub' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'restore-archive' }));
    await waitFor(() =>
      expect(props.store.restoreColdStoreBundle).toHaveBeenCalledWith('bundle-1', undefined)
    );

    fireEvent.click(screen.getByRole('button', { name: 'download-archive' }));
    await waitFor(() =>
      expect(props.store.downloadColdStoreBundle).toHaveBeenCalledWith('bundle-1')
    );

    fireEvent.click(screen.getByRole('button', { name: 'delete-archive' }));
    await waitFor(() => expect(props.store.deleteColdStoreBundle).toHaveBeenCalledWith('bundle-1'));

    fireEvent.click(screen.getByRole('button', { name: 'toggle-auto-offload' }));
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { autoOffloadRetiredToOpfs: true },
      { silent: true }
    );

    fireEvent.click(screen.getByRole('button', { name: 'close-archived-herds' }));
    expect(props.setShowColdStoreModal).toHaveBeenCalledWith(false);
  });

  it('migrates from the species modal and clears the selection', async () => {
    const props = herdOverlayProps({
      migrationModalState: { mode: 'single', animalIds: ['migrated-1'] },
    });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Species Migration Stub' })).toBeTruthy();
    expect(screen.getByTestId('migration-ids').textContent).toBe('migrated-1');

    fireEvent.click(screen.getByRole('button', { name: 'confirm-migrate' }));
    await waitFor(() =>
      expect(props.onMigrateAnimalsSpecies).toHaveBeenCalledWith(
        ['migrated-1'],
        'Rabbit',
        undefined
      )
    );
    expect(props.setCheckedIds).toHaveBeenCalledWith([]);

    fireEvent.click(screen.getByRole('button', { name: 'close-migration' }));
    expect(props.setMigrationModalState).toHaveBeenCalledWith(null);
  });
});

describe('HerdOverlays — print preview document choice', () => {
  it('builds the formal pedigree and forwards its photo and print options', async () => {
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree — subject',
        filename: 'pedigree.html',
        html: '<html>raw</html>',
        isPedigree: true,
        pedigreeSubject: subject,
      },
      appBaseUrl: 'https://example.test/app',
      pedigreeIncludePhotoOverride: true,
      primaryPhotoByAnimalId: new Map([[subject.id, photo({ dataUrl: 'data:image/png;base64,FULL' })]]),
    });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'Print Preview Stub' })).toBeTruthy();
    expect(screen.getByTestId('preview-title').textContent).toBe('Pedigree — subject');
    expect(screen.getByTestId('preview-filename').textContent).toBe('pedigree.html');
    expect(screen.getByTestId('preview-html').textContent).toBe('<html>pedigree</html>');

    const call = vi.mocked(props.generateFormalPedigreeHtml).mock.calls[0];
    expect(call[0]).toBe(subject);
    expect(call[5]).toBe('data:image/png;base64,FULL');
    expect(call[6]).toMatchObject({
      shows: activeData.shows,
      careLogs: activeData.careLogs,
      woolHarvests: [],
      woolModuleVisible: false,
      ancestorPhotosByAnimalId: undefined,
    });

    fireEvent.click(screen.getByRole('button', { name: 'toggle-photo' }));
    expect(props.setPedigreeIncludePhotoOverride).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'update-breeder-logo' }));
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { breederLogoDataUrl: 'data:image/png;base64,LOGO' },
      { silent: true }
    );
  });

  it('passes the wool harvests and module flag when the wool module is active', async () => {
    setSandboxModuleOverride('wool', 'active');
    const woolHarvests = [{ id: 'harvest-1' } as never];
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree',
        filename: 'p.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
      woolHarvests,
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(vi.mocked(props.generateFormalPedigreeHtml).mock.calls[0][6]).toMatchObject({
      woolHarvests,
      woolModuleVisible: true,
    });
  });

  it('falls back to the hydrated photo, then the thumbnail, then no photo at all', async () => {
    const withoutData = photo({ dataUrl: '' });
    const first = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree',
        filename: 'p.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
      pedigreeIncludePhotoOverride: true,
      primaryPhotoByAnimalId: new Map([[subject.id, withoutData]]),
      hydratedPedigreePhoto: { photoId: withoutData.id, dataUrl: 'data:image/png;base64,HYDRATED' },
    });
    render(<HerdOverlays deps={first} />);
    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(vi.mocked(first.generateFormalPedigreeHtml).mock.calls[0][5]).toBe(
      'data:image/png;base64,HYDRATED'
    );
    cleanup();

    const second = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree',
        filename: 'p.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
      pedigreeIncludePhotoOverride: true,
      primaryPhotoByAnimalId: new Map([[subject.id, withoutData]]),
    });
    render(<HerdOverlays deps={second} />);
    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(vi.mocked(second.generateFormalPedigreeHtml).mock.calls[0][5]).toBe(
      'data:image/png;base64,THUMB'
    );
    cleanup();

    const third = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree',
        filename: 'p.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
      pedigreeIncludePhotoOverride: true,
    });
    render(<HerdOverlays deps={third} />);
    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(vi.mocked(third.generateFormalPedigreeHtml).mock.calls[0][5]).toBeUndefined();
  });

  it('downloads the formal pedigree as a PDF with the same subject and print options', async () => {
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree',
        filename: 'pedigree.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    fireEvent.click(screen.getByRole('button', { name: 'download-pdf' }));

    await waitFor(() => expect(pdfAction.buildAndDownloadPedigreePdf).toHaveBeenCalledTimes(1));
    expect(pdfAction.buildAndDownloadPedigreePdf.mock.calls[0][0]).toMatchObject({
      subject,
      pdfFilename: 'pedigree.pdf',
    });
  });

  it('downloads the birth certificate PDF with the buyer name or the companion fallback', async () => {
    const withBuyer = { ...subject, buyerName: 'Jamie Buyer' };
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Birth certificate',
        filename: 'cert.html',
        html: '',
        birthCertSubject: withBuyer,
      },
      birthCertOptions: {
        companionFamilyName: 'Fallback Family',
        keepsakeMessage: 'Welcome home',
        includePrimaryPhoto: false,
      },
    });
    render(<HerdOverlays deps={props} />);
    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    fireEvent.click(screen.getByRole('button', { name: 'download-pdf' }));

    await waitFor(() =>
      expect(pdfAction.buildAndDownloadPetBirthCertificatePdf).toHaveBeenCalledTimes(1)
    );
    expect(pdfAction.buildAndDownloadPetBirthCertificatePdf.mock.calls[0][0]).toMatchObject({
      animal: withBuyer,
      allAnimals: snapshot.animals,
      speciesProfiles: snapshot.speciesProfiles,
      settings: snapshot.settings,
      options: { companionFamilyName: 'Jamie Buyer', keepsakeMessage: 'Welcome home' },
      pdfFilename: 'cert.pdf',
    });
    cleanup();

    pdfAction.buildAndDownloadPetBirthCertificatePdf.mockClear();
    const withoutBuyer = { ...subject, buyerName: '' };
    const fallbackProps = herdOverlayProps({
      previewDoc: {
        title: 'Birth certificate',
        filename: 'cert.html',
        html: '',
        birthCertSubject: withoutBuyer,
      },
      birthCertOptions: {
        companionFamilyName: 'Fallback Family',
        keepsakeMessage: 'Stay well',
        includePrimaryPhoto: false,
      },
    });
    render(<HerdOverlays deps={fallbackProps} />);
    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    fireEvent.click(screen.getByRole('button', { name: 'download-pdf' }));

    await waitFor(() =>
      expect(pdfAction.buildAndDownloadPetBirthCertificatePdf).toHaveBeenCalledTimes(1)
    );
    expect(pdfAction.buildAndDownloadPetBirthCertificatePdf.mock.calls[0][0]).toMatchObject({
      options: { companionFamilyName: 'Fallback Family', keepsakeMessage: 'Stay well' },
      pdfFilename: 'cert.pdf',
    });
  });

  it('passes the family-portrait photo index only for that layout preset', async () => {
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree',
        filename: 'p.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
      pedigreePrintOptions: {
        layoutPreset: 'family_portrait',
      } as HerdOverlaysProps['pedigreePrintOptions'],
      familyPortraitPhotosByAnimalId: { [subject.id]: 'data:image/png;base64,PORTRAIT' },
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(vi.mocked(props.generateFormalPedigreeHtml).mock.calls[0][6]).toMatchObject({
      ancestorPhotosByAnimalId: { [subject.id]: 'data:image/png;base64,PORTRAIT' },
    });
  });

  it('builds the shareable card with its own title, filename and QR flag', async () => {
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Shareable',
        filename: 'share.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
      pedigreeDocMode: 'shareable_card',
      appBaseUrl: 'https://example.test/app',
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(screen.getByTestId('preview-title').textContent).toBe(
      `Shareable Pedigree Card — ${subject.name}`
    );
    expect(screen.getByTestId('preview-filename').textContent).toBe('card.html');
    expect(props.buildShareablePedigreeCardFileName).toHaveBeenCalledWith(subject);
    expect(vi.mocked(props.generateShareablePedigreeCardHtml).mock.calls[0][6]).toMatchObject({
      appBaseUrl: 'https://example.test/app',
      includeQrCode: true,
    });
    expect(screen.queryByRole('button', { name: 'download-pdf' })).toBeNull();
  });

  it('builds the birth certificate and edits its keepsake options from the toolbar', async () => {
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Birth certificate',
        filename: 'cert.html',
        html: '',
        birthCertSubject: subject,
      },
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(screen.getByTestId('preview-html').textContent).toBe('<html>certificate</html>');
    expect(screen.getByTestId('preview-photo').textContent).toBe('false');
    // The keepsake now saves a real .PDF: the stub renders that button only when the prop is passed.
    expect(screen.getByRole('button', { name: 'download-pdf' })).toBeTruthy();

    // The two text fields pass an updater that reads the event later, so this asserts the wiring;
    // the photo toggle's updater closes over its argument and is checked by value below.
    fireEvent.change(screen.getByLabelText('Companion or adopter family name'), {
      target: { value: 'The Smiths' },
    });
    fireEvent.change(screen.getByLabelText('Optional keepsake welcome note'), {
      target: { value: 'Welcome home' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'toggle-photo' }));

    const calls = vi.mocked(props.setBirthCertOptions).mock.calls;
    expect(calls).toHaveLength(3);
    for (const [updater] of calls) expect(typeof updater).toBe('function');

    const state = { companionFamilyName: '', keepsakeMessage: '', includePrimaryPhoto: false };
    const companionUpdater = calls[0][0];
    if (typeof companionUpdater === 'function') {
      const updated = companionUpdater(state);
      expect(typeof updated.companionFamilyName).toBe('string');
      expect(updated).toEqual({ ...state, companionFamilyName: updated.companionFamilyName });
    }
    const keepsakeUpdater = calls[1][0];
    if (typeof keepsakeUpdater === 'function') {
      const updated = keepsakeUpdater(state);
      expect(typeof updated.keepsakeMessage).toBe('string');
      expect(updated).toEqual({ ...state, keepsakeMessage: updated.keepsakeMessage });
    }
    const photoUpdater = calls[2][0];
    if (typeof photoUpdater === 'function') {
      expect(photoUpdater(state)).toEqual({ ...state, includePrimaryPhoto: true });
    }
  });

  it('builds the cage card with its QR flags and toggles them', async () => {
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Cage card',
        filename: 'cage.html',
        html: '',
        cageCardSubject: subject,
      },
      includeThermalCageCardQr: true,
      appBaseUrl: 'https://example.test/app',
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(vi.mocked(props.generateThermalCageCardHtml).mock.calls[0][4]).toMatchObject({
      includeQrCode: true,
      appBaseUrl: 'https://example.test/app',
    });
    expect(screen.getByTestId('preview-qr').textContent).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'toggle-qr' }));
    expect(props.setIncludeThermalCageCardQr).toHaveBeenCalledWith(false);
  });

  it('builds the breeder showcase from the hydrated snapshot and edits its options', async () => {
    const rawPhoto = photo({ id: 'photo-raw', dataUrl: '' });
    const showcaseSnapshot: WorkspaceSnapshot = {
      ...snapshot,
      animalPhotos: [rawPhoto],
    };
    const props = herdOverlayProps({
      snapshot: showcaseSnapshot,
      previewDoc: {
        title: 'Showcase',
        filename: 'showcase.html',
        html: '',
        isShowcase: true,
      },
      showcaseHydratedPhotos: { [rawPhoto.id]: 'data:image/png;base64,REHYDRATED' },
      showcaseOptions: {
        scopeAllSpecies: true,
        includePhotos: true,
        includeGenotypes: true,
        layoutMode: 'stock_sheet_only',
      },
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(screen.getByTestId('preview-title').textContent).toBe(
      'Breeder Showcase — All Species For Sale'
    );
    expect(screen.getByTestId('preview-filename').textContent).toBe('showcase.html');
    expect(screen.getByTestId('genetics-notice')).toBeTruthy();

    const call = vi.mocked(props.generateBreederShowcaseHtml).mock.calls[0];
    expect(call[0].animalPhotos[0].dataUrl).toBe('data:image/png;base64,REHYDRATED');
    expect(call[1]).toMatchObject({
      speciesName: undefined,
      layoutMode: 'stock_sheet_only',
      includeGenotypes: true,
    });

    fireEvent.click(screen.getByRole('checkbox', { name: /Include all species/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Show genotypes/ }));
    fireEvent.change(screen.getByLabelText('Showcase layout mode'), {
      target: { value: 'showcase_and_sheet' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'toggle-photo' }));
    expect(props.setShowcaseOptions).toHaveBeenCalledTimes(4);

    const updates = vi.mocked(props.setShowcaseOptions).mock.calls.map(([updater]) =>
      typeof updater === 'function' ? updater : null
    );
    for (const update of updates) expect(typeof update).toBe('function');
    const state = {
      scopeAllSpecies: true,
      includePhotos: true,
      includeGenotypes: true,
      layoutMode: 'stock_sheet_only' as const,
    };
    const scopeUpdate = updates[0]?.(state) as typeof state;
    expect(typeof scopeUpdate.scopeAllSpecies).toBe('boolean');
    expect(scopeUpdate).toEqual({ ...state, scopeAllSpecies: scopeUpdate.scopeAllSpecies });
    const genotypeUpdate = updates[1]?.(state) as typeof state;
    expect(typeof genotypeUpdate.includeGenotypes).toBe('boolean');
    expect(genotypeUpdate).toEqual({
      ...state,
      includeGenotypes: genotypeUpdate.includeGenotypes,
    });
    const layoutUpdate = updates[2]?.(state) as typeof state;
    expect(['showcase_and_sheet', 'stock_sheet_only']).toContain(layoutUpdate.layoutMode);
    expect(layoutUpdate).toEqual({ ...state, layoutMode: layoutUpdate.layoutMode });
    const photoUpdate = updates[3]?.(state) as typeof state;
    expect(typeof photoUpdate.includePhotos).toBe('boolean');
    expect(photoUpdate).toEqual({ ...state, includePhotos: photoUpdate.includePhotos });
  });

  it('uses the species name as the showcase scope when the all-species box is off', async () => {
    const props = herdOverlayProps({
      previewDoc: { title: 'Showcase', filename: 's.html', html: '', isShowcase: true },
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(screen.getByTestId('preview-title').textContent).toBe(
      `Breeder Showcase — ${speciesProfile.name} For Sale`
    );
    expect(vi.mocked(props.generateBreederShowcaseHtml).mock.calls[0][1]).toMatchObject({
      speciesName: speciesProfile.name,
    });
    expect(props.buildBreederShowcaseFileName).toHaveBeenCalledWith(
      snapshot.settings.workspaceName,
      speciesProfile.name
    );
  });

  it('passes a plain HTML document straight through and clears it on close', async () => {
    const props = herdOverlayProps({
      previewDoc: { title: 'Notes', filename: 'notes.html', html: '<html>notes</html>' },
    });
    render(<HerdOverlays deps={props} />);

    await screen.findByRole('dialog', { name: 'Print Preview Stub' });
    expect(screen.getByTestId('preview-html').textContent).toBe('<html>notes</html>');
    expect(screen.getByTestId('preview-photo').textContent).toBe('undefined');

    fireEvent.click(screen.getByRole('button', { name: 'close-preview' }));
    expect(props.setPreviewDoc).toHaveBeenCalledWith(null);
    expect(props.setHydratedPedigreePhoto).toHaveBeenCalledWith(null);
    expect(props.setFamilyPortraitPhotosByAnimalId).toHaveBeenCalledWith({});
  });
});

describe('HerdOverlays — batch print and the E-Leg lightbox', () => {
  it('shows the batch preview only for a non-empty subject list, and clears it on close', async () => {
    const empty = herdOverlayProps({ batchPrintSubjects: [] });
    render(<HerdOverlays deps={empty} />);
    expect(screen.queryByRole('dialog', { name: 'Batch Print Stub' })).toBeNull();
    cleanup();

    const props = herdOverlayProps({ batchPrintSubjects: [subject] });
    render(<HerdOverlays deps={props} />);
    expect(await screen.findByRole('dialog', { name: 'Batch Print Stub' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'close-batch-print' }));
    expect(props.setBatchPrintSubjects).toHaveBeenCalledWith(null);
    expect(props.setBatchHydratedPhotos).toHaveBeenCalledWith({});
    expect(props.setBatchPhotoHydrating).toHaveBeenCalledWith(false);
  });

  it('shows the E-Leg lightbox and closes it', async () => {
    const props = herdOverlayProps({
      eLegLightbox: { imageUrl: 'data:image/png;base64,LEG', title: 'E-Leg certificate' },
    });
    render(<HerdOverlays deps={props} />);

    expect(await screen.findByRole('dialog', { name: 'E-Leg Lightbox Stub' })).toBeTruthy();
    expect(screen.getByTestId('eleg-title').textContent).toBe('E-Leg certificate');
    fireEvent.click(screen.getByRole('button', { name: 'close-eleg' }));
    expect(props.closeELegLightbox).toHaveBeenCalled();
  });
});

describe('HerdOverlays — error boundaries close their overlays', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('closes the animal editor from its error boundary', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    modalProbe.throwAnimal = true;
    const props = herdOverlayProps({ showAnimalModal: true });
    render(<HerdOverlays deps={props} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Back to Home' }));
    expect(props.setShowAnimalModal).toHaveBeenCalledWith(false);
  });

  it('closes the species settings from its error boundary', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    modalProbe.throwSpecies = true;
    const props = herdOverlayProps({ showSpeciesSettings: true });
    render(<HerdOverlays deps={props} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Back to Home' }));
    expect(props.setShowSpeciesSettings).toHaveBeenCalledWith(false);
  });

  it('closes the cold store from its error boundary', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    modalProbe.throwCold = true;
    const props = herdOverlayProps({ showColdStoreModal: true });
    render(<HerdOverlays deps={props} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Back to Home' }));
    expect(props.setShowColdStoreModal).toHaveBeenCalledWith(false);
  });

  it('closes the species migration from its error boundary', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    modalProbe.throwMigration = true;
    const props = herdOverlayProps({
      migrationModalState: { mode: 'single', animalIds: ['migrated-1'] },
    });
    render(<HerdOverlays deps={props} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Back to Home' }));
    expect(props.setMigrationModalState).toHaveBeenCalledWith(null);
  });

  it('clears the print preview from its error boundary', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    modalProbe.throwPrint = true;
    const props = herdOverlayProps({
      previewDoc: {
        title: 'Pedigree',
        filename: 'p.html',
        html: '',
        isPedigree: true,
        pedigreeSubject: subject,
      },
    });
    render(<HerdOverlays deps={props} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Back to Home' }));
    expect(props.setPreviewDoc).toHaveBeenCalledWith(null);
    expect(props.setHydratedPedigreePhoto).toHaveBeenCalledWith(null);
    expect(props.setFamilyPortraitPhotosByAnimalId).toHaveBeenCalledWith({});
  });
});
