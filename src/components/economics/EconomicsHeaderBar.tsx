/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The economics header bar and its four section tabs, with the per-section action cluster and the dismissable action notice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `EconomicsLedgerScreen.tsx` on 2026-12-02 (IMP-568). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  Camera,
  Car,
  Check,
  DollarSign,
  Download,
  Edit3,
  ExternalLink,
  GraduationCap,
  Image as ImageIcon,
  Plus,
  Printer,
  Receipt,
  Scale,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateDressOutPercent,
  computeAnimalProfitMargins,
  computeLitterProfitMargins,
  evaluateProcessingSummary,
  evaluateSpeciesEconomicsSummary,
  evaluateYouthProjectSummary,
  formatEconomicsLedgerCsv,
  formatProcessingLogsCsv,
  generateYouthProjectReportHtml,
  getLedgerCategoryLabel,
} from '../../domain/economicsLedger';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import {
  WorkspaceSettings,
  formatCurrencyCents,
  formatReadableDate,
  formatWeight,
  formatWeightInputValue,
  generateUuid,
  getWeightInputMeta,
  LEDGER_CATEGORY_OPTIONS,
  LedgerCategory,
  LedgerEntry,
  LedgerEntryType,
  MileageLog,
  normalizeCurrencyCode,
  parseWeightInputToGrams,
  PELT_GRADE_OPTIONS,
  PeltGrade,
  ProcessingLog,
  ProcessingStatus,
  resolveSpeciesWeightUnit,
  todayDateIso,
  YOUTH_ORG_OPTIONS,
  YouthOrgType,
  YouthProjectBook,
  YouthProjectFeedLogEntry,
} from '../../domain/models';
import type {
  LedgerFormDraft,
  ProcessingFormDraft,
  YouthProjectFormDraft,
} from './ledgerDrafts';
import {
  formatCentsToInput,
  ledgerToDraft,
  makeEmptyLedgerDraft,
  makeEmptyProcessingDraft,
  makeEmptyProjectDraft,
  parseCurrencyInputToCents,
  processingToDraft,
  projectToDraft,
} from './ledgerDrafts';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import { useAccessibleDialog } from '../../utils/useAccessibleDialog';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import { downloadTextFile } from '../../utils/webFileActions';
import { MileageTaxPanel } from '../MileageTaxPanel';
import { PrintPreviewModal } from '../PrintPreviewModal';
import { DialogShell } from '../DialogShell';
import type { Dispatch, SetStateAction } from 'react';
import type { SpeciesProfile } from '../../domain/models';
type EconomicsTab = 'ledger' | 'processing' | 'youth' | 'mileage';

type ProcessingSummary = ReturnType<typeof evaluateProcessingSummary>;

export interface EconomicsHeaderBarProps {
  actionNotice: string | null;
  activeTab: EconomicsTab;
  handleExportLedgerCsv: () => Promise<void>;
  handleExportProcessingCsv: () => Promise<void>;
  ledgerEntries: LedgerEntry[];
  procSummary: ProcessingSummary;
  processingLogs: ProcessingLog[];
  setActionNotice: Dispatch<SetStateAction<string | null>>;
  setActiveTab: Dispatch<SetStateAction<EconomicsTab>>;
  setLedgerDraft: Dispatch<SetStateAction<LedgerFormDraft>>;
  setLedgerError: Dispatch<SetStateAction<string | null>>;
  setLedgerModalOpen: Dispatch<SetStateAction<boolean>>;
  setProcDraft: Dispatch<SetStateAction<ProcessingFormDraft>>;
  setProcError: Dispatch<SetStateAction<string | null>>;
  setProcModalOpen: Dispatch<SetStateAction<boolean>>;
  setProjectDraft: Dispatch<SetStateAction<YouthProjectFormDraft>>;
  setProjectError: Dispatch<SetStateAction<string | null>>;
  setProjectModalOpen: Dispatch<SetStateAction<boolean>>;
  speciesProfile: SpeciesProfile;
  youthProjectBooks: YouthProjectBook[];
  activeData: import('../../hooks/workspaceStore/storeFacades').ActiveSpeciesData;
  settings: import('../../domain/models').WorkspaceSettings;
  onBackToHub: () => void;
}

export function EconomicsHeaderBar({
  activeData,
  settings,
  onBackToHub,
  actionNotice,
  activeTab,
  handleExportLedgerCsv,
  handleExportProcessingCsv,
  ledgerEntries,
  procSummary,
  processingLogs,
  setActionNotice,
  setActiveTab,
  setLedgerDraft,
  setLedgerError,
  setLedgerModalOpen,
  setProcDraft,
  setProcError,
  setProcModalOpen,
  setProjectDraft,
  setProjectError,
  setProjectModalOpen,
  speciesProfile,
  youthProjectBooks,
}: EconomicsHeaderBarProps) {
  // 4-H and FFA books are separate switches; each one lists only its own organisation, and the tab
  // disappears when neither is on.
  const youth4hEnabled = isAppRouteEnabled('youth-4h-books');
  const youthFfaEnabled = isAppRouteEnabled('youth-ffa-books');
  const youthBooksEnabled = youth4hEnabled || youthFfaEnabled;
  const visibleYouthBooks = youthProjectBooks.filter((book) =>
    book.organization === '4-H' ? youth4hEnabled : youthFfaEnabled
  );

  return (
    <>
<section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
  <div className="space-y-1 min-w-0">
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onBackToHub}
        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to Hub
      </button>
      <span className="px-2.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 text-[11px] font-semibold text-[var(--workspace-sage)]">
        {speciesProfile.name} Only
      </span>
    </div>
    <h1
      id="page-title"
      className="font-display text-xl sm:text-2xl font-bold text-[var(--workspace-ink)]"
    >
      {speciesProfile.name} Economics, Yields &amp; 4-H Books
    </h1>
    <p className="text-xs text-[var(--workspace-muted)]">
      Track workspace expenses &amp; receipts, automated animal/litter P&amp;L margins, meat &amp; pelt
      harvest yields, and printable 4-H / FFA youth project record books.
    </p>
  </div>

  <div className="flex flex-wrap items-center gap-2">
    {activeTab === 'ledger' && (
      <>
        <button
          type="button"
          onClick={() => void handleExportLedgerCsv()}
          className="min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export Ledger CSV
        </button>
        <button
          type="button"
          onClick={() => {
            setLedgerDraft(makeEmptyLedgerDraft());
            setLedgerError(null);
            setLedgerModalOpen(true);
          }}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Expense / Income
        </button>
      </>
    )}

    {activeTab === 'processing' && (
      <>
        <button
          type="button"
          onClick={() => void handleExportProcessingCsv()}
          className="min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export Yields CSV
        </button>
        <button
          type="button"
          onClick={() => {
            setProcDraft(makeEmptyProcessingDraft());
            setProcError(null);
            setProcModalOpen(true);
          }}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Log Butcher / Harvest
        </button>
      </>
    )}

    {activeTab === 'youth' && youthBooksEnabled && (
      <button
        type="button"
        onClick={() => {
          setProjectDraft(
            makeEmptyProjectDraft(settings.breederName || '', youth4hEnabled ? '4-H' : 'FFA')
          );
          setProjectError(null);
          setProjectModalOpen(true);
        }}
        className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        New 4-H / FFA Book
      </button>
    )}
  </div>
</section>

{actionNotice && (
  <div
    role="status"
    className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-xl px-4 py-2.5 text-xs flex items-center justify-between gap-3"
  >
    <span>{actionNotice}</span>
    <button
      type="button"
      onClick={() => setActionNotice(null)}
      className="underline text-[11px] shrink-0"
    >
      Dismiss
    </button>
  </div>
)}

{/* Navigation Tabs */}
<div
  role="tablist"
  aria-label="Economics and Youth Project Sections"
  className="flex flex-wrap gap-2 border-b border-[var(--workspace-border)] pb-3"
>
  <button
    type="button"
    role="tab"
    aria-selected={activeTab === 'ledger'}
    onClick={() => setActiveTab('ledger')}
    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
      activeTab === 'ledger'
        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
        : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
    }`}
  >
    <DollarSign className="w-4 h-4" aria-hidden="true" />
    Expenses, Receipts &amp; P&amp;L ({ledgerEntries.length})
  </button>

  <button
    type="button"
    role="tab"
    aria-selected={activeTab === 'processing'}
    onClick={() => setActiveTab('processing')}
    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
      activeTab === 'processing'
        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
        : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
    }`}
  >
    <Scale className="w-4 h-4" aria-hidden="true" />
    Meat &amp; Pelt Yields ({processingLogs.length})
    {procSummary.overdueScheduledLogs.length > 0 && (
      <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta)] text-white text-[10px] font-bold">
        {procSummary.overdueScheduledLogs.length} due
      </span>
    )}
  </button>

  {youthBooksEnabled && (
  <button
    type="button"
    role="tab"
    aria-selected={activeTab === 'youth'}
    onClick={() => setActiveTab('youth')}
    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
      activeTab === 'youth'
        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
        : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
    }`}
  >
    <GraduationCap className="w-4 h-4" aria-hidden="true" />
    4-H / FFA Project Books ({visibleYouthBooks.length})
  </button>
  )}

  <button
    type="button"
    role="tab"
    aria-selected={activeTab === 'mileage'}
    onClick={() => setActiveTab('mileage')}
    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
      activeTab === 'mileage'
        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
        : 'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
    }`}
  >
    <Car className="w-4 h-4" aria-hidden="true" />
    Mileage &amp; Tax Log ({activeData.mileageLogs.length})
  </button>
</div>
    </>
  );
}
