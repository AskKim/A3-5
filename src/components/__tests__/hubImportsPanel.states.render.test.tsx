// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HubImportsPanel: the panel with no importable file, the hidden file doors, the large-restore
 * warning for both a SQLite and an archive file, the SQLite-unavailable reason, the encrypted
 * archive prompt and its Cancel, the encrypted dry-run inspector with feed counts, and a completed
 * external import whose hub line names the counts it brought.
 *
 * The module under test is real. Stand-ins sit at its edges: its child panels (the OCR scanner and
 * the external importer) and the host callbacks it receives as props.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React, { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { ENCRYPTED_ENVELOPE_FORMAT, type EncryptedPayloadEnvelope } from '../../domain/encryptedExport';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { getGenericTierStoragePolicy, type DeviceCapabilityTierNumber } from '@engine/primitives/deviceCapabilityTiers';
import { describeImportApplied, HubImportsPanel, type HubImportsPanelProps } from '../hub/HubImportsPanel';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const ocrPreview = vi.hoisted(() => ({ value: null as PlatformImportPreview | null }));

vi.mock('../PedigreeOcrScannerPanel', () => ({
  PedigreeOcrScannerPanel: ({
    onStagePreviewToImportQueue,
  }: {
    onStagePreviewToImportQueue: (staged: { key: string; preview: PlatformImportPreview }) => void;
  }) => (
    <button
      type="button"
      onClick={() => onStagePreviewToImportQueue({ key: 'ocr-stage-1', preview: ocrPreview.value! })}
    >
      Stage OCR preview
    </button>
  ),
}));

vi.mock('../ExternalImporterPanel', () => ({
  ExternalImporterPanel: ({
    onImportCommitted,
  }: {
    onImportCommitted: (summary: {
      platformName: string;
      animalCount: number;
      weightCount: number;
      recordCount: number;
    } | null) => void;
  }) => (
    <div id="external-platform-importer">
      <button
        type="button"
        onClick={() =>
          onImportCommitted({
            platformName: 'Spreadsheet or backup file',
            animalCount: 5,
            weightCount: 2,
            recordCount: 1,
          })
        }
      >
        Finish external import
      </button>
    </div>
  ),
}));

const snapshot = makeCompactSampleSnapshot();

const inspection: PreRestoreArchiveInspection = {
  fileName: 'pedigree-full-backup-2026-11-28.json',
  sourceFormat: 'json',
  isPhotosOnly: false,
  encrypted: false,
  schemaVersion: 3,
  workspaceName: 'Willow Creek Rabbitry',
  updatedAtIso: '2026-11-28T10:00:00.000Z',
  animalCount: 12,
  activeAnimalCount: 10,
  archivedAnimalCount: 2,
  breedingCount: 3,
  taskCount: 4,
  cageCount: 2,
  careLogCount: 30,
  showCount: 1,
  feedBatchCount: 0,
  feedAllocationCount: 0,
  ledgerEntryCount: 0,
  processingLogCount: 0,
  youthProjectBookCount: 0,
  photoCount: 5,
  photoBytes: 250000,
  speciesBreakdown: [{ species: 'Rabbit', animalCount: 12, photoCount: 5, photoBytes: 250000 }],
  duplicateTattooCount: 0,
  parentSexMismatchCount: 0,
  healthIssueCount: 1,
  preBirthDateWarnings: [],
  replaceImpact: {
    currentAnimalCount: 12,
    currentActiveAnimalCount: 10,
    currentArchivedAnimalCount: 2,
    currentPhotoCount: 5,
    netAnimalDelta: 0,
    currentAnimalsNotInIncoming: 0,
    droppedAnimals: [],
  },
  mergeImpact: { newAnimalsToAdd: 2, existingAnimalsMatched: 10, newPhotosToAdd: 1, existingPhotosMatched: 4 },
};

const envelope: EncryptedPayloadEnvelope = {
  format: ENCRYPTED_ENVELOPE_FORMAT,
  cipher: 'AES-256-GCM',
  kdf: 'PBKDF2-SHA256',
  iterations: 210000,
  saltBase64: 'c2FsdA==',
  ivBase64: 'aXY=',
  payloadKind: 'json_backup',
  createdAtIso: '2026-11-28T10:00:00.000Z',
  ciphertextBase64: 'Y2lwaGVy',
};

function emptyPreview(): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Spreadsheet or backup file',
    archiveNames: ['scanned.pdf'],
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings: [],
    speciesDetected: ['Rabbit'],
    newSpeciesProfiles: [],
    animals: [],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: 'scanned.pdf · 1 animal',
  };
}

function makeProps(overrides: Partial<HubImportsPanelProps> = {}): HubImportsPanelProps {
  const tier: DeviceCapabilityTierNumber = 3;
  return {
    activeDeviceTier: tier,
    activeTierPolicy: getGenericTierStoragePolicy(tier),
    baseId: 'hub-test',
    csvImportEnabled: true,
    nativeCsvSeed: null,
    onNativeCsvFilePicked: vi.fn(),
    handleBackupArchiveUpload: vi.fn(async () => undefined),
    handleConfirmPendingRestore: vi.fn(async () => undefined),
    handleDecryptAndInspectBackup: vi.fn(async () => undefined),
    handleSqliteUpload: vi.fn(async () => undefined),
    importError: null,
    importFeedback: null,
    importerPanelEnabled: false,
    isSqliteUnavailable: false,
    mergeFileRef: createRef<HTMLInputElement>(),
    ocrScannerEnabled: false,
    pendingLargeRestore: null,
    pendingRestoreInspection: null,
    pendingRestorePassphrasePrompt: null,
    platformImporterIds: [],
    replaceFileRef: createRef<HTMLInputElement>(),
    restoreCommitLock: {
      isSubmitting: false,
      isLockedNow: () => false,
      runLocked: async (fn) => ({ skipped: false, value: await fn() }),
    },
    restoreInspectBusy: false,
    setPendingLargeRestore: vi.fn(),
    setPendingRestoreInspection: vi.fn(),
    setPendingRestorePassphrasePrompt: vi.fn(),
    setStagedOcrPreview: vi.fn(),
    showImportsSection: true,
    sqliteFileRef: createRef<HTMLInputElement>(),
    stagedOcrPreview: null,
    activeSpeciesName: 'Rabbit',
    onApplyPlatformImport: vi.fn(async () => undefined),
    onExternalImportAttempted: vi.fn(),
    onExternalImportCommitted: vi.fn(),
    snapshot,
    onOpenCalendarImport: vi.fn(),
    ...overrides,
  };
}

afterEach(() => {
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('HubImportsPanel states', () => {
  it('renders the native doors alone when no external importer or scanner is available', () => {
    render(<HubImportsPanel {...makeProps({ importerPanelEnabled: false, ocrScannerEnabled: false })} />);
    expect(screen.getByText(/2A · Native Restore/)).toBeTruthy();
    expect(screen.queryByText(/2B ·/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Stage OCR preview/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Review a Calendar/ })).toBeTruthy();
  });

  it('does not call the restore handlers when a file door is opened with no file chosen', () => {
    const props = makeProps({ isSqliteUnavailable: false });
    render(<HubImportsPanel {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /Merge \(\.JSON \/ \.ZIP\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Restore \/ Replace/ }));
    fireEvent.click(screen.getByRole('button', { name: /Replace Workspace \(\.SQLITE\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Import Herd/ }));

    const inputs = Array.from(document.querySelectorAll('input[type="file"]')) as HTMLInputElement[];
    expect(inputs).toHaveLength(5);
    // A change event with an empty file list passes no file to any handler.
    for (const input of inputs) {
      fireEvent.change(input, { target: { files: [] } });
    }

    expect(props.handleBackupArchiveUpload).toHaveBeenCalledWith(undefined, 'merge');
    expect(props.handleBackupArchiveUpload).toHaveBeenCalledWith(undefined, 'replace');
    expect(props.handleSqliteUpload).toHaveBeenCalledWith(undefined);
    expect(props.onNativeCsvFilePicked).toHaveBeenCalledWith(undefined);
  });

  it('proceeds with a SQLite large restore and clears the warning', () => {
    const props = makeProps({
      pendingLargeRestore: { file: new File(['sqlite'], 'herd.sqlite'), kind: 'sqlite' },
    });
    render(<HubImportsPanel {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Proceed with Restore' }));
    expect(props.setPendingLargeRestore).toHaveBeenCalledWith(null);
    expect(props.handleSqliteUpload).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'herd.sqlite' }),
      true
    );
    expect(props.handleBackupArchiveUpload).not.toHaveBeenCalled();
  });

  it('proceeds with an archive large restore in merge mode', () => {
    const props = makeProps({
      pendingLargeRestore: { file: new File(['zip'], 'herd.zip'), kind: 'archive', mode: 'merge' },
    });
    render(<HubImportsPanel {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Proceed with Restore' }));
    expect(props.setPendingLargeRestore).toHaveBeenCalledWith(null);
    expect(props.handleBackupArchiveUpload).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'herd.zip' }),
      'merge',
      true
    );
    expect(props.handleSqliteUpload).not.toHaveBeenCalled();
  });

  it('names why raw SQLite loading is unavailable and describes the field', () => {
    const props = makeProps({ isSqliteUnavailable: true });
    render(<HubImportsPanel {...props} />);
    const reason = document.getElementById('hub-test-import-sqlite-reason');
    expect(reason?.textContent).toMatch(/SQLITE.*disabled in/i);
    const sqliteButton = screen.getByRole('button', { name: /Replace Workspace \(\.SQLITE\)/ });
    expect(sqliteButton.getAttribute('aria-describedby')).toBe('hub-test-import-sqlite-reason');
    expect((sqliteButton as HTMLButtonElement).disabled).toBe(true);
    expect(props.handleSqliteUpload).not.toHaveBeenCalled();
  });

  it('shows the encrypted archive error, updates what is typed, and cancels the prompt', () => {
    const props = makeProps({
      pendingRestorePassphrasePrompt: {
        fileName: 'herd.json',
        sourceFormat: 'json',
        mode: 'merge',
        envelope,
        passphrase: '',
        error: 'That passphrase did not unlock this archive.',
      },
    });
    render(<HubImportsPanel {...props} />);
    expect(screen.getByRole('alert').textContent).toMatch(/did not unlock/);
    const field = screen.getByLabelText('Encrypted Backup Passphrase') as HTMLInputElement;
    const update = props.setPendingRestorePassphrasePrompt as ReturnType<typeof vi.fn>;
    let next: unknown = null;
    update.mockImplementationOnce((updater: (prev: unknown) => unknown) => {
      next = updater(props.pendingRestorePassphrasePrompt);
    });
    fireEvent.change(field, { target: { value: 'open-sesame' } });
    expect(next).toMatchObject({ passphrase: 'open-sesame', error: null });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(update).toHaveBeenLastCalledWith(null);
  });

  it('marks an encrypted dry-run inspector and names the feed rows it holds', () => {
    render(
      <HubImportsPanel
        {...makeProps({
          pendingRestoreInspection: {
            inspection: {
              ...inspection,
              encrypted: true,
              feedBatchCount: 4,
              feedAllocationCount: 7,
              ledgerEntryCount: 2,
              processingLogCount: 1,
              youthProjectBookCount: 3,
            },
            mode: 'replace',
          },
        })}
      />
    );
    const region = screen.getByRole('region', { name: /Backup check/i });
    expect(region.textContent).toMatch(/Encrypted/);
    expect(region.textContent).toMatch(/Feed Lots: 4/);
    expect(region.textContent).toMatch(/Feed Logs: 7/);
    expect(region.textContent).toMatch(/Ledger: 2/);
    expect(region.textContent).toMatch(/Processing: 1/);
    expect(region.textContent).not.toMatch(/4-H|FFA/);
    cleanup();

    setSandboxModuleOverride('youth-4h-books', 'active');
    render(
      <HubImportsPanel
        {...makeProps({
          pendingRestoreInspection: {
            inspection: {
              ...inspection,
              encrypted: true,
              feedBatchCount: 4,
              feedAllocationCount: 7,
              ledgerEntryCount: 2,
              processingLogCount: 1,
              youthProjectBookCount: 3,
            },
            mode: 'replace',
          },
        })}
      />
    );
    const enabledRegion = screen.getByRole('region', { name: /Backup check/i });
    expect(enabledRegion.textContent).toMatch(/4-H: 3/);
    expect(enabledRegion.textContent).not.toMatch(/FFA/);
  });

  it('stages an OCR scan preview and scrolls to the external importer', async () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      value: scrollIntoView,
      configurable: true,
      writable: true,
    });
    ocrPreview.value = emptyPreview();
    const props = makeProps({ ocrScannerEnabled: true, importerPanelEnabled: true });
    render(<HubImportsPanel {...props} />);

    expect(screen.getByText('2B · Other Platform Spreadsheets, JSON & Paper / PDF Scanner')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Stage OCR preview' }));
    expect(props.setStagedOcrPreview).toHaveBeenCalledWith({
      key: 'ocr-stage-1',
      preview: expect.objectContaining({ archiveNames: ['scanned.pdf'] }),
    });
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' }));
  });

  it('shows a completed external import line that names the counts it added', () => {
    function Harness() {
      const [feedback, setFeedback] = React.useState<string | null>(null);
      return (
        <HubImportsPanel
          {...makeProps({
            importerPanelEnabled: true,
            ocrScannerEnabled: false,
            importFeedback: feedback,
            onExternalImportCommitted: (summary) => setFeedback(describeImportApplied(summary)),
          })}
        />
      );
    }
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Finish external import' }));
    const status = screen.getByRole('status');
    expect(status.textContent).toBe(
      'Import worked: 5 animals, 2 weights and 1 record added from Spreadsheet or backup file.'
    );
  });
});
