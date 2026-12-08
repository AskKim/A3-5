/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub's own settings panel, and the overlays it opens — the facility board, print preview, species editor and migration dialogs, the show editor and the E-Leg certificate — split out so the screen reads as one page.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The overlay and settings blocks of `src/components/SpeciesDashboardScreen.tsx`, moved unchanged.
 * Every value the JSX reads arrives in one `deps` object typed from the screen (the same treatment the
 * hub block map gets), so the screen keeps all state, handlers and guard conditions, and no JSX line
 * differs from the block it replaced.
 */

import { CertificateLightbox } from './CertificateLightbox';
import { DialogShell } from '../DialogShell';
import { FacilityPenBoard } from '../FacilityPenBoard';
import { PrintPreviewModal } from '../PrintPreviewModal';
import { SpeciesEditorModal } from '../SpeciesEditorModal';
import { SpeciesMigrationModal } from '../SpeciesMigrationModal';
import { SpeciesShowEditorHeader } from './SpeciesShowEditorHeader';
import { SpeciesShowFieldsGrid } from './SpeciesShowFieldsGrid';
import { SpeciesShowFooter } from './SpeciesShowFooter';
import { SpeciesShowResultsEditor } from './SpeciesShowResultsEditor';
import { SpeciesShowWithdrawalWarning } from './SpeciesShowWithdrawalWarning';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { Animal, ShowAnimalResult, ShowAwardCode, ShowEvent } from '../../domain/models';
import type {
  AnimalWithdrawalEvaluation,
  ShowWithdrawalConflictEvaluation,
} from '../../domain/alerts';
import type { BatchPrintOptions } from '../../domain/batchPrint';
import type { BinderOptions } from '../../domain/syncAndExports';
import type { RemarkCardLayoutMode, ShowEntryDivision } from '../../domain/showDocuments';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SpeciesMigrationOptions } from '../../domain/speciesMigration';
import type { ImportExportHubSection } from '../ImportExportHubScreen';
import type { CalendarImportSettings } from '../../domain/calendarImportSettings';
import type { SpeciesDashboardScreenProps } from '../SpeciesDashboardScreen';
import type { buildFacilityBoardModel } from '../../domain/facilityBoard';
import type { todayDateIso } from '../../domain/models';

/** What the show-entry/remark-cards preview dialog holds while it is open. */
export type ShowDocumentPreviewState = {
  show: ShowEvent;
  kind: 'entry_form' | 'remark_cards';
  division: ShowEntryDivision;
  exhibitorName: string;
  exhibitorAddress: string;
  exhibitorPhone: string;
  exhibitorEmail: string;
  exhibitorArbaNumber: string;
  secretaryEmail: string;
  entryFeePerAnimal: string;
  remarkLayout: RemarkCardLayoutMode;
  includeFurWool: boolean;
};

/** The cage-card preview held while its print dialog is open. */
export type CageCardPrintState = {
  animals: Animal[];
  titleContext: string;
  withQr: boolean;
};

/** The generated cage card document (single card or batch). */
export type CageCardPreviewDocument = {
  mode: 'single' | 'batch';
  withQr: boolean;
  title: string;
  filename: string;
  html: string;
};

/** The generated show document (entry form or remark cards). */
export type RenderedShowDocument = {
  title: string;
  filename: string;
  html: string;
  mailtoUrl?: string;
  plainTextSummary: string;
};

type DialogRef = RefObject<HTMLDivElement | null>;
type SubmitLock = ReturnType<
  typeof import('../../utils/useAsyncSubmitLock').useAsyncSubmitLock
>;

/** Every value the extracted settings section and overlays read from the screen. */
type ELegLightboxState = { imageUrl: string; title: string; subtitle?: string } | null;

export interface SpeciesDashboardOverlayDeps {
  activeData: SpeciesDashboardScreenProps['activeData'];
  animals: SpeciesDashboardScreenProps['activeData']['animals'];
  assignableAnimals: Animal[];
  baseId: string;
  cages: SpeciesDashboardScreenProps['activeData']['cages'];
  facilityBoardModel: ReturnType<typeof buildFacilityBoardModel>;
  feedBatches: SpeciesDashboardScreenProps['activeData']['feedBatches'];
  handlePrintCageCardsForAnimals: (
    targetAnimals: Animal[],
    titleContext: string,
    options?: { qr?: boolean },
  ) => void;
  herdById: SpeciesDashboardScreenProps['activeData']['herdById'];
  highlightedCageId: SpeciesDashboardScreenProps['store']['highlightedCageId'];
  onNavigate: SpeciesDashboardScreenProps['onNavigate'];
  onOpenAnimal: SpeciesDashboardScreenProps['onOpenAnimal'];
  openShowDocumentPreview: (show: ShowEvent, kind: 'entry_form' | 'remark_cards') => void;
  setELegLightbox: Dispatch<SetStateAction<ELegLightboxState>>;
  setShowFullFacilityBoard: Dispatch<SetStateAction<boolean>>;
  settings: SpeciesDashboardScreenProps['snapshot']['settings'];
  showEditorOpen: boolean;
  speciesProfile: SpeciesDashboardScreenProps['activeData']['speciesProfile'];
  store: SpeciesDashboardScreenProps['store'];
  today: ReturnType<typeof todayDateIso>;
  binderFileName: string;
  binderOptions: BinderOptions;
  binderPreviewHtml: string;
  cageBatchPrintOptions: BatchPrintOptions;
  cageCardPreviewDoc: CageCardPreviewDocument | null;
  cageCardPrintState: CageCardPrintState | null;
  calendarImportSettings: CalendarImportSettings;
  canRemoveEmptySpecies: boolean;
  closeELegLightbox: () => void;
  closeShowEditor: () => void;
  eLegLightbox: ELegLightboxState;
  eLegLightboxRef: DialogRef;
  editingShowId: string | null;
  executeSaveShow: () => Promise<void>;
  existingSpeciesNames: string[];
  handleUploadELegFiles: (animalId: string, files: FileList | null) => Promise<void>;
  hubDeleteConfirm: 'testing' | 'non-testing' | 'all' | 'remove-species' | null;
  includeSingleCardQr: boolean;
  isPinned: boolean;
  nonTestingCount: number;
  onMigrateAnimalsSpecies: (
    animalIds: string[],
    targetSpecies: string,
    options?: SpeciesMigrationOptions,
  ) => Promise<void>;
  onOpenImportExportHub: ((section?: ImportExportHubSection) => void) | undefined;
  onOpenSettings: () => void;
  openBinder: (() => void) | undefined;
  pendingShowWithdrawalWarning: ShowWithdrawalConflictEvaluation | null;
  renderedShowDocument: RenderedShowDocument | null;
  setBinderOptions: Dispatch<SetStateAction<BinderOptions>>;
  setCageBatchPrintOptions: Dispatch<SetStateAction<BatchPrintOptions>>;
  setCageCardPrintState: Dispatch<SetStateAction<CageCardPrintState | null>>;
  setHubDeleteConfirm: Dispatch<
    SetStateAction<'testing' | 'non-testing' | 'all' | 'remove-species' | null>
  >;
  setIncludeSingleCardQr: Dispatch<SetStateAction<boolean>>;
  setPendingShowWithdrawalWarning: Dispatch<
    SetStateAction<ShowWithdrawalConflictEvaluation | null>
  >;
  setShowAnimalIds: Dispatch<SetStateAction<string[]>>;
  setShowBinderPreview: Dispatch<SetStateAction<boolean>>;
  setShowBulkMigrateModal: Dispatch<SetStateAction<boolean>>;
  setShowDateIso: Dispatch<SetStateAction<string>>;
  setShowDeadlineIso: Dispatch<SetStateAction<string>>;
  setShowDocPreview: Dispatch<SetStateAction<ShowDocumentPreviewState | null>>;
  setShowIncludeArchivedEntries: Dispatch<SetStateAction<boolean>>;
  setShowLocation: Dispatch<SetStateAction<string>>;
  setShowName: Dispatch<SetStateAction<string>>;
  setShowNotes: Dispatch<SetStateAction<string>>;
  setShowSanction: Dispatch<SetStateAction<string>>;
  setShowSpeciesConfigModal: Dispatch<SetStateAction<boolean>>;
  showAnimalIds: string[];
  showBinderPreview: boolean;
  showBulkMigrateModal: boolean;
  showDateIso: string;
  showDateWithdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
  showDeadlineIso: string;
  showDocPreview: ShowDocumentPreviewState | null;
  showEditorDialogRef: DialogRef;
  showFullFacilityBoard: boolean;
  showIncludeArchivedEntries: boolean;
  showLocation: string;
  showName: string;
  showNotes: string;
  showPhotoBusyAnimalId: string | null;
  showPhotoError: string | null;
  showResultsByAnimalId: Record<string, ShowAnimalResult>;
  showSanction: string;
  showSpeciesConfigModal: boolean;
  showSubmitLock: SubmitLock;
  snapshot: WorkspaceSnapshot;
  submitShow: (e: React.FormEvent) => Promise<void>;
  testingRecordCount: number;
  toggleAnimalShowAward: (animalId: string, award: ShowAwardCode) => void;
  totalRecordCount: number;
  updateAnimalShowResult: (
    animalId: string,
    updater: (prev: ShowAnimalResult) => ShowAnimalResult,
  ) => void;
}
import { ArrowLeftRight, ArrowRightLeft, BookOpen, Download, Pin, Plus, Settings, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  speciesClaimingCode,
  speciesCodeFor,
  withSpeciesCalendarCode,
} from '../../domain/calendarImportSettings';
import { isAppRouteEnabled } from '@app/ModuleHider';


export function SpeciesDashboardSettingsSection({
  deps,
}: {
  deps: SpeciesDashboardOverlayDeps;
}) {
  const {
    activeData,
    animals,
    assignableAnimals,
    baseId,
    binderFileName,
    binderOptions,
    binderPreviewHtml,
    cageBatchPrintOptions,
    cageCardPreviewDoc,
    cageCardPrintState,
    calendarImportSettings,
    cages,
    canRemoveEmptySpecies,
    closeELegLightbox,
    closeShowEditor,
    eLegLightbox,
    eLegLightboxRef,
    editingShowId,
    executeSaveShow,
    existingSpeciesNames,
    facilityBoardModel,
    feedBatches,
    handlePrintCageCardsForAnimals,
    handleUploadELegFiles,
    herdById,
    highlightedCageId,
    hubDeleteConfirm,
    includeSingleCardQr,
    isPinned,
    nonTestingCount,
    onMigrateAnimalsSpecies,
    onNavigate,
    onOpenAnimal,
    onOpenImportExportHub,
    onOpenSettings,
    openBinder,
    openShowDocumentPreview,
    pendingShowWithdrawalWarning,
    renderedShowDocument,
    setBinderOptions,
    setCageBatchPrintOptions,
    setCageCardPrintState,
    setELegLightbox,
    setHubDeleteConfirm,
    setIncludeSingleCardQr,
    setPendingShowWithdrawalWarning,
    setShowAnimalIds,
    setShowBinderPreview,
    setShowBulkMigrateModal,
    setShowDateIso,
    setShowDeadlineIso,
    setShowDocPreview,
    setShowFullFacilityBoard,
    setShowIncludeArchivedEntries,
    setShowLocation,
    setShowName,
    setShowNotes,
    setShowSanction,
    setShowSpeciesConfigModal,
    settings,
    showAnimalIds,
    showBinderPreview,
    showBulkMigrateModal,
    showDateIso,
    showDateWithdrawalByAnimalId,
    showDeadlineIso,
    showDocPreview,
    showEditorDialogRef,
    showEditorOpen,
    showFullFacilityBoard,
    showIncludeArchivedEntries,
    showLocation,
    showName,
    showNotes,
    showPhotoBusyAnimalId,
    showPhotoError,
    showResultsByAnimalId,
    showSanction,
    showSpeciesConfigModal,
    showSubmitLock,
    snapshot,
    speciesProfile,
    store,
    submitShow,
    testingRecordCount,
    today,
    toggleAnimalShowAward,
    totalRecordCount,
    updateAnimalShowResult,
  } = deps;
  return (
    <section
      aria-label={`${speciesProfile.name} Settings`}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold">
              {speciesProfile.name} Hub Settings
            </h2>
            {testingRecordCount > 0 && (
              <span
                title="This species still holds sample records"
                className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40"
              >
                Sample · {testingRecordCount.toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
            Startup pin, testing dataset toggles, schedule configuration, and safe per-species
            backups
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenImportExportHub && (
            <button
              type="button"
              onClick={() => onOpenImportExportHub('all')}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Import / Export Hub
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            Workspace Settings
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          aria-pressed={isPinned}
          onClick={() => void store.togglePinSpeciesLanding(speciesProfile.name)}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            isPinned
              ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] border-transparent'
              : 'border-[var(--workspace-border)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
          }`}
        >
          <Pin className="w-3.5 h-3.5" aria-hidden="true" />
          {isPinned
            ? `Pinned as Startup Page`
            : `Pin ${speciesProfile.name} as Startup Page`}
        </button>

        <button
          type="button"
          onClick={() => setShowSpeciesConfigModal(true)}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          Edit {speciesProfile.name} Schedule, Weight Unit &amp; Milestones
        </button>

        {testingRecordCount > 0 ? (
          <button
            type="button"
            onClick={() => setHubDeleteConfirm('testing')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Delete Testing Data ({testingRecordCount})
          </button>
        ) : (
          <button
            type="button"
            onClick={() => store.seedSpeciesSampleData(speciesProfile.name)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Testing Data
          </button>
        )}

        {openBinder && (
          <button
            type="button"
            onClick={openBinder}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Printable {speciesProfile.name} Binder
          </button>
        )}

        {totalRecordCount > 0 && (
          <button
            type="button"
            onClick={() => store.exportTimestampedSpeciesBackup(speciesProfile.name, 'manual')}
            title={
              isAppRouteEnabled('binder-export')
                ? 'Downloads timestamped .ZIP with species JSON, records CSV, organized photos, and a Printable Binder (.HTM)'
                : 'Downloads timestamped .ZIP with species JSON, records CSV, and organized photos (Printable Binders are switched off)'
            }
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            Backup {speciesProfile.name} (
            {isAppRouteEnabled('binder-export') ? '.ZIP + Binder' : '.ZIP'})
          </button>
        )}

        {animals.length > 0 && (
          <button
            type="button"
            onClick={() => setShowBulkMigrateModal(true)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            Migrate All {speciesProfile.name} Stock
          </button>
        )}

        {nonTestingCount > 0 && (
          <button
            type="button"
            onClick={() => setHubDeleteConfirm('non-testing')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear Non-Testing Data ({nonTestingCount})
          </button>
        )}

        {totalRecordCount > 0 ? (
          <button
            type="button"
            onClick={() => setHubDeleteConfirm('all')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Delete All {speciesProfile.name} Records ({totalRecordCount})
          </button>
        ) : (
          <button
            type="button"
            disabled={!canRemoveEmptySpecies}
            onClick={() => setHubDeleteConfirm('remove-species')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Remove Empty {speciesProfile.name} Species
          </button>
        )}
      </div>

      <p className="text-xs text-[var(--workspace-muted)]">
        {totalRecordCount > 0
          ? `Note: Only empty species can be fully removed. Delete or migrate all ${totalRecordCount} ${speciesProfile.name} record${totalRecordCount === 1 ? '' : 's'} first if you want to remove this species.`
          : existingSpeciesNames.length <= 1
          ? `Note: Only empty species can be fully removed, and at least one species must remain in your workspace.`
          : `Note: Only empty species can be fully removed. ${speciesProfile.name} currently has 0 records, so you can remove it now (and add it back anytime).`}
      </p>

      {hubDeleteConfirm && (
        <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-danger)]/60 space-y-3 text-xs">
          <div className="font-semibold text-[var(--workspace-ink)]">
            {hubDeleteConfirm === 'testing'
              ? `Delete ${testingRecordCount} sample/testing records in ${speciesProfile.name}?`
              : hubDeleteConfirm === 'non-testing'
              ? `Recommend Backing Up Before Clearing ${nonTestingCount} Non-Testing ${speciesProfile.name} Records`
              : hubDeleteConfirm === 'remove-species'
              ? `Remove empty ${speciesProfile.name} species from your workspace?`
              : `Recommend Backing Up Before Deleting All ${totalRecordCount} ${speciesProfile.name} Records`}
          </div>
          <p className="text-[var(--workspace-muted)]">
            {hubDeleteConfirm === 'testing'
              ? `Real and imported ${speciesProfile.name} animals, breedings, and photos stay intact.`
              : hubDeleteConfirm === 'non-testing'
              ? `Removes your real/imported ${speciesProfile.name} animals, breedings, chores, and photos while keeping starter sample data intact. Download a timestamped safety backup first so prior daily backups are never overwritten.`
              : hubDeleteConfirm === 'remove-species'
              ? `${speciesProfile.name} has 0 records left. Removing it deletes this empty species hub and its schedule settings from your workspace list.`
              : `Download a timestamped safety backup first so prior backups are not overwritten if something needs recovery later. Other species stay untouched.`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(hubDeleteConfirm === 'all' || hubDeleteConfirm === 'non-testing') && (
              <button
                type="button"
                onClick={() =>
                  store.exportTimestampedSpeciesBackup(
                    speciesProfile.name,
                    hubDeleteConfirm === 'non-testing'
                      ? 'pre-remove-non-testing'
                      : 'pre-remove-species'
                  )
                }
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download Timestamped {speciesProfile.name} Safety Backup
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (hubDeleteConfirm === 'testing') {
                  void store.deleteSpeciesTestingData(speciesProfile.name);
                } else if (hubDeleteConfirm === 'non-testing') {
                  void store.deleteSpeciesNonTestingData(speciesProfile.name);
                } else if (hubDeleteConfirm === 'remove-species') {
                  void store.deleteSpeciesProfile(speciesProfile);
                } else {
                  void store.deleteAllSpeciesRecords(speciesProfile.name);
                }
                setHubDeleteConfirm(null);
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold whitespace-nowrap"
            >
              {hubDeleteConfirm === 'testing'
                ? `Confirm Delete ${speciesProfile.name} Testing Data`
                : hubDeleteConfirm === 'non-testing'
                ? `Confirm Clear ${speciesProfile.name} Non-Testing Data`
                : hubDeleteConfirm === 'remove-species'
                ? `Confirm Remove ${speciesProfile.name}`
                : `Confirm Delete All ${speciesProfile.name} Records`}
            </button>
            <button
              type="button"
              onClick={() => setHubDeleteConfirm(null)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showSpeciesConfigModal && (
        <SpeciesEditorModal
          initialProfile={speciesProfile}
          existingNames={existingSpeciesNames}
          recordCount={totalRecordCount}
          onSave={store.saveSpeciesProfile}
          onDelete={store.deleteSpeciesProfile}
          onDownloadTimestampedBackup={(name) =>
            store.exportTimestampedSpeciesBackup(name, 'pre-remove-species')
          }
          initialCalendarCode={
            speciesProfile ? speciesCodeFor(calendarImportSettings, speciesProfile.name) : ''
          }
          calendarCodeOwner={(code, speciesName) =>
            speciesClaimingCode(calendarImportSettings, code, speciesName)
          }
          onSaveCalendarCode={(speciesName, code) => {
            void store.updateSettings(
              {
                calendarImport: withSpeciesCalendarCode(
                  settings.calendarImport,
                  speciesName,
                  code
                ),
              },
              { silent: true }
            );
          }}
          onClose={() => setShowSpeciesConfigModal(false)}
        />
      )}

      {showBulkMigrateModal && (
        <SpeciesMigrationModal
          snapshot={snapshot}
          sourceSpecies={speciesProfile.name}
          directAnimalIds={animals.map((a) => a.id)}
          mode="bulk-all"
          onConfirmMigrate={onMigrateAnimalsSpecies}
          onClose={() => setShowBulkMigrateModal(false)}
        />
      )}

      {showBinderPreview && openBinder && (
        <PrintPreviewModal
          title={`${speciesProfile.name} Binder`}
          filename={binderFileName}
          htmlContent={binderPreviewHtml}
          binderPrintOptions={binderOptions}
          onChangeBinderPrintOptions={setBinderOptions}
          binderArchivedCount={activeData.archivedAnimals.length}
          moduleBadgeId="binder"
          headerNotice={
            <p className="text-[11px] text-[var(--workspace-muted)]">
              White-paper ink-safe layout &middot; Unset species preferences automatically inherit global Workspace Settings ({settings.workspaceName || 'Pedigree'}).
            </p>
          }
          onClose={() => setShowBinderPreview(false)}
        />
      )}
    </section>
  );
}

export function SpeciesDashboardOverlays({ deps }: { deps: SpeciesDashboardOverlayDeps }) {
  const {
    activeData,
    animals,
    assignableAnimals,
    baseId,
    binderFileName,
    binderOptions,
    binderPreviewHtml,
    cageBatchPrintOptions,
    cageCardPreviewDoc,
    cageCardPrintState,
    calendarImportSettings,
    cages,
    canRemoveEmptySpecies,
    closeELegLightbox,
    closeShowEditor,
    eLegLightbox,
    eLegLightboxRef,
    editingShowId,
    executeSaveShow,
    existingSpeciesNames,
    facilityBoardModel,
    feedBatches,
    handlePrintCageCardsForAnimals,
    handleUploadELegFiles,
    herdById,
    highlightedCageId,
    hubDeleteConfirm,
    includeSingleCardQr,
    isPinned,
    nonTestingCount,
    onMigrateAnimalsSpecies,
    onNavigate,
    onOpenAnimal,
    onOpenImportExportHub,
    onOpenSettings,
    openBinder,
    openShowDocumentPreview,
    pendingShowWithdrawalWarning,
    renderedShowDocument,
    setBinderOptions,
    setCageBatchPrintOptions,
    setCageCardPrintState,
    setELegLightbox,
    setHubDeleteConfirm,
    setIncludeSingleCardQr,
    setPendingShowWithdrawalWarning,
    setShowAnimalIds,
    setShowBinderPreview,
    setShowBulkMigrateModal,
    setShowDateIso,
    setShowDeadlineIso,
    setShowDocPreview,
    setShowFullFacilityBoard,
    setShowIncludeArchivedEntries,
    setShowLocation,
    setShowName,
    setShowNotes,
    setShowSanction,
    setShowSpeciesConfigModal,
    settings,
    showAnimalIds,
    showBinderPreview,
    showBulkMigrateModal,
    showDateIso,
    showDateWithdrawalByAnimalId,
    showDeadlineIso,
    showDocPreview,
    showEditorDialogRef,
    showEditorOpen,
    showFullFacilityBoard,
    showIncludeArchivedEntries,
    showLocation,
    showName,
    showNotes,
    showPhotoBusyAnimalId,
    showPhotoError,
    showResultsByAnimalId,
    showSanction,
    showSpeciesConfigModal,
    showSubmitLock,
    snapshot,
    speciesProfile,
    store,
    submitShow,
    testingRecordCount,
    today,
    toggleAnimalShowAward,
    totalRecordCount,
    updateAnimalShowResult,
  } = deps;
  return (
    <>
      {/* Full-Screen Hutch-Row & Facility Pen Board Modal */}
      {showFullFacilityBoard && (
        <FacilityPenBoard
          fullScreen
          onCloseFullScreen={() => setShowFullFacilityBoard(false)}
          speciesProfile={speciesProfile}
          cages={cages}
          animals={animals}
          assignableAnimals={assignableAnimals}
          boardModel={facilityBoardModel}
          highlightedCageId={highlightedCageId}
          onClearHighlightedCage={() => store.setHighlightedCageId(null)}
          onOpenAnimal={(animalId) => {
            setShowFullFacilityBoard(false);
            onOpenAnimal(animalId);
          }}
          onSaveCage={store.saveCage}
          onDeleteCage={store.deleteCage}
          onAssignAnimalToCage={store.assignAnimalToCage}
          onSaveTask={store.saveTask}
          onPrintCageCardsForAnimals={handlePrintCageCardsForAnimals}
          feedBatches={feedBatches}
          onOpenFeedLedger={() => {
            setShowFullFacilityBoard(false);
            onNavigate('feed');
          }}
        />
      )}

      {/* Cage Card Print Preview (plain or QR-coded: single thermal card or 8-up batch sheet) */}
      {cageCardPreviewDoc && (
        <PrintPreviewModal
          title={cageCardPreviewDoc.title}
          filename={cageCardPreviewDoc.filename}
          htmlContent={cageCardPreviewDoc.html}
          includeCageCardQr={
            cageCardPreviewDoc.mode === 'single' && cageCardPreviewDoc.withQr
              ? includeSingleCardQr
              : undefined
          }
          onToggleIncludeCageCardQr={
            cageCardPreviewDoc.mode === 'single' && cageCardPreviewDoc.withQr
              ? setIncludeSingleCardQr
              : undefined
          }
          batchPrintOptions={
            cageCardPreviewDoc.mode === 'batch' ? cageBatchPrintOptions : undefined
          }
          onChangeBatchPrintOptions={
            cageCardPreviewDoc.mode === 'batch' ? setCageBatchPrintOptions : undefined
          }
          batchAnimalCount={
            cageCardPreviewDoc.mode === 'batch' ? cageCardPrintState?.animals.length : undefined
          }
          headerNotice={
            cageCardPreviewDoc.withQr ? (
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Scanning any printed QR code with a phone camera opens that animal&apos;s local
                profile directly in this PWA.
              </p>
            ) : undefined
          }
          onClose={() => setCageCardPrintState(null)}
        />
      )}

      {/* Show Entry Form & Remark Cards Print / Email Preview */}
      {showDocPreview && renderedShowDocument && (
        <PrintPreviewModal
          title={renderedShowDocument.title}
          filename={renderedShowDocument.filename}
          htmlContent={renderedShowDocument.html}
          mailtoUrl={renderedShowDocument.mailtoUrl}
          plainTextSummary={renderedShowDocument.plainTextSummary}
          onClose={() => setShowDocPreview(null)}
          extraToolbarContent={
            <div className="w-full flex flex-wrap items-end gap-2 pt-2 border-t border-[var(--workspace-border)] text-xs">
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
                  Document
                </span>
                <select
                  value={showDocPreview.kind}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev
                        ? {
                            ...prev,
                            kind: e.target.value === 'remark_cards' ? 'remark_cards' : 'entry_form',
                          }
                        : prev
                    )
                  }
                  className="min-h-[32px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                >
                  <option value="entry_form">Show Entry Form</option>
                  <option value="remark_cards">Show Remark Cards</option>
                </select>
              </label>

              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
                  Division
                </span>
                <select
                  value={showDocPreview.division}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev
                        ? { ...prev, division: e.target.value === 'Youth' ? 'Youth' : 'Open' }
                        : prev
                    )
                  }
                  className="min-h-[32px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                >
                  <option value="Open">Open</option>
                  <option value="Youth">Youth</option>
                </select>
              </label>

              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
                  Exhibitor
                </span>
                <input
                  type="text"
                  value={showDocPreview.exhibitorName}
                  onChange={(e) =>
                    setShowDocPreview((prev) =>
                      prev ? { ...prev, exhibitorName: e.target.value } : prev
                    )
                  }
                  placeholder="Exhibitor Name"
                  className="min-h-[32px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs w-36"
                />
              </label>

              {showDocPreview.kind === 'entry_form' ? (
                <>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
                      Secretary Email
                    </span>
                    <input
                      type="email"
                      value={showDocPreview.secretaryEmail}
                      onChange={(e) =>
                        setShowDocPreview((prev) =>
                          prev ? { ...prev, secretaryEmail: e.target.value } : prev
                        )
                      }
                      placeholder="secretary@club.org"
                      className="min-h-[32px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs w-40"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
                      Fee / Animal ($)
                    </span>
                    <input
                      type="text"
                      value={showDocPreview.entryFeePerAnimal}
                      onChange={(e) =>
                        setShowDocPreview((prev) =>
                          prev ? { ...prev, entryFeePerAnimal: e.target.value } : prev
                        )
                      }
                      placeholder="e.g. 5.00"
                      className="min-h-[32px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs w-20"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 min-h-[32px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showDocPreview.includeFurWool}
                      onChange={(e) =>
                        setShowDocPreview((prev) =>
                          prev ? { ...prev, includeFurWool: e.target.checked } : prev
                        )
                      }
                    />
                    <span>Enter Fur / Wool</span>
                  </label>
                </>
              ) : (
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
                    Card Layout
                  </span>
                  <select
                    value={showDocPreview.remarkLayout}
                    onChange={(e) =>
                      setShowDocPreview((prev) =>
                        prev
                          ? { ...prev, remarkLayout: e.target.value === '1up' ? '1up' : '4up' }
                          : prev
                      )
                    }
                    className="min-h-[32px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
                  >
                    <option value="4up">4-Up Letter Sheet</option>
                    <option value="1up">1-Up (4x6 Index / Thermal)</option>
                  </select>
                </label>
              )}
            </div>
          }
        />
      )}

      {/* Structured Show, Placements, Awards, Judge Notes & E-Leg Vault Editor Modal */}
      {showEditorOpen && (
        <DialogShell
          dialogRef={showEditorDialogRef}
          ariaLabel={editingShowId ? 'Edit Show & Results' : 'Add Show & Results'}
          onBackdropDismiss={() => {
            if (!showSubmitLock.isSubmitting) closeShowEditor();
          }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center kb-overlay overflow-y-auto"
        >
          <form
            onSubmit={submitShow}
            className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-3xl kb-sheet-92 flex flex-col overflow-hidden shadow-xl"
          >
            <SpeciesShowEditorHeader
              editingShowId={editingShowId}
              speciesName={speciesProfile.name}
              isSubmitting={showSubmitLock.isSubmitting}
              onClose={closeShowEditor}
            />

            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              <SpeciesShowFieldsGrid
                baseId={baseId}
                showName={showName}
                showLocation={showLocation}
                setShowName={setShowName}
                setShowLocation={setShowLocation}
                showSanction={showSanction}
                setShowSanction={setShowSanction}
                showDateIso={showDateIso}
                setShowDateIso={setShowDateIso}
                showDeadlineIso={showDeadlineIso}
                setShowDeadlineIso={setShowDeadlineIso}
                showNotes={showNotes}
                setShowNotes={setShowNotes}
                showPhotoError={showPhotoError}
                showIncludeArchivedEntries={showIncludeArchivedEntries}
                setShowIncludeArchivedEntries={setShowIncludeArchivedEntries}
                showAnimalIds={showAnimalIds}
                setShowAnimalIds={setShowAnimalIds}
                showDateWithdrawalByAnimalId={showDateWithdrawalByAnimalId}
                setPendingShowWithdrawalWarning={setPendingShowWithdrawalWarning}
                animals={animals}
                activeAnimals={activeData.activeAnimals}
                speciesProfile={activeData.speciesProfile}
              />


              {/* Per-Animal Structured Placements, Awards, Judge Notes & E-Leg Vault */}
              <SpeciesShowResultsEditor
                baseId={baseId}
                showName={showName}
                showPhotoBusyAnimalId={showPhotoBusyAnimalId}
                showAnimalIds={showAnimalIds}
                setShowAnimalIds={setShowAnimalIds}
                showResultsByAnimalId={showResultsByAnimalId}
                herdById={herdById}
                showDateWithdrawalByAnimalId={showDateWithdrawalByAnimalId}
                updateAnimalShowResult={updateAnimalShowResult}
                toggleAnimalShowAward={toggleAnimalShowAward}
                handleUploadELegFiles={handleUploadELegFiles}
                onOpenELegLightbox={setELegLightbox}
              />

              <SpeciesShowWithdrawalWarning
                warning={pendingShowWithdrawalWarning}
                isSubmitting={showSubmitLock.isSubmitting}
                onAdjustSelection={() => setPendingShowWithdrawalWarning(null)}
                onSaveAnyway={() => void executeSaveShow()}
              />
            </div>

            <SpeciesShowFooter
              showAnimalIds={showAnimalIds}
              showSubmitLock={showSubmitLock}
              showPhotoBusyAnimalId={showPhotoBusyAnimalId}
              editingShowId={editingShowId}
              closeShowEditor={closeShowEditor}
              openShowDocumentPreview={openShowDocumentPreview}
              speciesProfile={activeData.speciesProfile}
              showName={showName}
              showLocation={showLocation}
              showSanction={showSanction}
              showDateIso={showDateIso}
              showDeadlineIso={showDeadlineIso}
              showNotes={showNotes}
              today={today}
              showResultsByAnimalId={showResultsByAnimalId}
            />
          </form>
        </DialogShell>
      )}

      {eLegLightbox && (
        <CertificateLightbox
          eLegLightbox={eLegLightbox}
          closeELegLightbox={closeELegLightbox}
          eLegLightboxRef={eLegLightboxRef}
        />
      )}
    </>
  );
}
