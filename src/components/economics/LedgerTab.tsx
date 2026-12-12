/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The expenses, receipts and P&L section — KPI cards, category breakdown, filter bar, ledger table with its two-step delete, and the per-animal/litter margins.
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
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import { useAccessibleDialog } from '../../utils/useAccessibleDialog';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import { downloadTextFile } from '../../utils/webFileActions';
import { MileageTaxPanel } from '../MileageTaxPanel';
import { PrintPreviewModal } from '../PrintPreviewModal';
import { DialogShell } from '../DialogShell';
import type { Dispatch, SetStateAction } from 'react';
type AnimalProfitMarginRow = ReturnType<typeof computeAnimalProfitMargins>[number];
type LitterProfitMarginRow = ReturnType<typeof computeLitterProfitMargins>[number];
type SpeciesEconomicsSummary = ReturnType<typeof evaluateSpeciesEconomicsSummary>;
import type { Animal, SpeciesProfile } from '../../domain/models';
import { SampleDataModuleNote } from '../SampleDataModuleNote';
type EconomicsTab = 'ledger' | 'processing' | 'youth' | 'mileage';
type LedgerTypeFilter = 'all' | 'expense' | 'income';

export interface LedgerTabProps {
  activeTab: EconomicsTab;
  animalMargins: AnimalProfitMarginRow[];
  animals: Animal[];
  breedingLabelById: Map<string, string>;
  confirmDeleteLedgerId: string | null;
  currencyCode: string;
  dateFromIso: string;
  dateToIso: string;
  deleteLock: { lockedKeys: string[]; hasAnyLocked: boolean; isKeyLocked: (key: string) => boolean; runKeyLocked: <T>(key: string, fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  econSummary: SpeciesEconomicsSummary;
  filteredLedgerEntries: LedgerEntry[];
  herdById: Map<string, Animal>;
  ledgerCategoryFilter: string;
  ledgerSearch: string;
  ledgerTypeFilter: LedgerTypeFilter;
  litterMargins: LitterProfitMarginRow[];
  marginSubTab: "animals" | "litters";
  setConfirmDeleteLedgerId: Dispatch<SetStateAction<string | null>>;
  setDateFromIso: Dispatch<SetStateAction<string>>;
  setDateToIso: Dispatch<SetStateAction<string>>;
  setLedgerCategoryFilter: Dispatch<SetStateAction<string>>;
  setLedgerDraft: Dispatch<SetStateAction<LedgerFormDraft>>;
  setLedgerError: Dispatch<SetStateAction<string | null>>;
  setLedgerModalOpen: Dispatch<SetStateAction<boolean>>;
  setLedgerSearch: Dispatch<SetStateAction<string>>;
  setLedgerTypeFilter: Dispatch<SetStateAction<LedgerTypeFilter>>;
  setLightboxEntry: Dispatch<SetStateAction<LedgerEntry | null>>;
  setMarginSubTab: Dispatch<SetStateAction<"animals" | "litters">>;
  speciesProfile: SpeciesProfile;
  onOpenAnimal: (animalId: string) => void;
  onDeleteLedgerEntry: (id: string) => Promise<void> | void;
}

export function LedgerTab({
  onOpenAnimal,
  onDeleteLedgerEntry,
  activeTab,
  animalMargins,
  animals,
  breedingLabelById,
  confirmDeleteLedgerId,
  currencyCode,
  dateFromIso,
  dateToIso,
  deleteLock,
  econSummary,
  filteredLedgerEntries,
  herdById,
  ledgerCategoryFilter,
  ledgerSearch,
  ledgerTypeFilter,
  litterMargins,
  marginSubTab,
  setConfirmDeleteLedgerId,
  setDateFromIso,
  setDateToIso,
  setLedgerCategoryFilter,
  setLedgerDraft,
  setLedgerError,
  setLedgerModalOpen,
  setLedgerSearch,
  setLedgerTypeFilter,
  setLightboxEntry,
  setMarginSubTab,
  speciesProfile,
}: LedgerTabProps) {
  return (
    <>
{/* TAB 1: EXPENSES, RECEIPTS & PROFIT MARGINS */}
{activeTab === 'ledger' && (
  <div className="space-y-6">
    {/* 4 KPI Summary Cards */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)] flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
          Gross Revenue
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-ink)]">
          {formatCurrencyCents(econSummary.totalRevenueCents, currencyCode)}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          Sales + stud fees + ledger + meat/pelts
        </div>
      </div>

      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)] flex items-center gap-1.5">
          <TrendingDown className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
          Total Expenses
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-ink)]">
          {formatCurrencyCents(econSummary.totalExpenseCents, currencyCode)}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          Feed, bedding, vet, gear &amp; stock buys
        </div>
      </div>

      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Net Profit / Margin
        </div>
        <div
          className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${
            econSummary.netProfitCents >= 0
              ? 'text-[var(--workspace-sage)]'
              : 'text-[var(--workspace-terracotta)]'
          }`}
        >
          {formatCurrencyCents(econSummary.netProfitCents, currencyCode)}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
          Margin:{' '}
          {econSummary.marginPercent !== null
            ? `${econSummary.marginPercent.toFixed(1)}%`
            : 'N/A'}
        </div>
      </div>

      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)] flex items-center gap-1.5">
          <Receipt className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
          Receipt Photos
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-ink)]">
          {econSummary.receiptAttachedCount}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          Compressed WebP/JPEG attachments
        </div>
      </div>
    </div>

    {/* Expense Breakdown by Category */}
    {econSummary.expenseBreakdown.length > 0 && (
      <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
          Expense Breakdown by Category
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {econSummary.expenseBreakdown.map((item) => (
            <div key={item.categoryKey} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-medium truncate">{item.label}</span>
                <span className="font-mono tabular-nums whitespace-nowrap">
                  {formatCurrencyCents(item.amountCents, currencyCode)} (
                  {item.sharePercent.toFixed(1)}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--workspace-canvas)] overflow-hidden border border-[var(--workspace-border)]">
                <div
                  className="h-full bg-[var(--workspace-sage)]"
                  style={{ width: `${Math.min(100, Math.max(2, item.sharePercent))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    )}

    {/* Filter Bar & General Facility Ledger Table */}
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
          General Facility Ledger ({filteredLedgerEntries.length})
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={ledgerSearch}
              onChange={(e) => setLedgerSearch(e.target.value)}
              placeholder="Search title, vendor, animal..."
              aria-label="Search ledger entries"
              className="min-h-[36px] pl-8 pr-3 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
            />
          </div>

          <select
            aria-label="Filter ledger entry type"
            value={ledgerTypeFilter}
            onChange={(e) => setLedgerTypeFilter(e.target.value as LedgerTypeFilter)}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses Only</option>
            <option value="income">Income Only</option>
          </select>

          <select
            aria-label="Filter ledger category"
            value={ledgerCategoryFilter}
            onChange={(e) => setLedgerCategoryFilter(e.target.value)}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          >
            <option value="all">All Categories</option>
            {LEDGER_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filter from date"
            value={dateFromIso}
            onChange={(e) => setDateFromIso(e.target.value)}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />
          <input
            type="date"
            aria-label="Filter to date"
            value={dateToIso}
            onChange={(e) => setDateToIso(e.target.value)}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />
          {(dateFromIso || dateToIso || ledgerSearch || ledgerTypeFilter !== 'all' || ledgerCategoryFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setLedgerSearch('');
                setLedgerTypeFilter('all');
                setLedgerCategoryFilter('all');
                setDateFromIso('');
                setDateToIso('');
              }}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-xs hover:bg-[var(--workspace-subtle)]"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {filteredLedgerEntries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-6 text-center space-y-2">
          <p className="text-xs text-[var(--workspace-muted)]">
            No ledger entries match the current filter. Record bedding, vet bills, equipment,
            show entries, or sales with compressed receipt photos.
          </p>
          <SampleDataModuleNote />
          <button
            type="button"
            onClick={() => {
              setLedgerDraft(makeEmptyLedgerDraft());
              setLedgerError(null);
              setLedgerModalOpen(true);
            }}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add First Ledger Entry
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredLedgerEntries.map((entry) => {
            const safeThumb = sanitizeSafeRasterImageDataUrl(
              entry.receiptPhotoThumbnailDataUrl || entry.receiptPhotoDataUrl
            );
            const linkedAnimal = entry.linkedAnimalId
              ? herdById.get(entry.linkedAnimalId)
              : undefined;
            const linkedBreedingLabel = entry.linkedBreedingId
              ? breedingLabelById.get(entry.linkedBreedingId)
              : undefined;
            const deleting = deleteLock.isKeyLocked(`ledger:${entry.id}`);

            return (
              <div
                key={entry.id}
                className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {safeThumb ? (
                    <button
                      type="button"
                      onClick={() => setLightboxEntry(entry)}
                      aria-label={`View receipt photo for ${entry.title}`}
                      className="w-12 h-12 rounded-lg overflow-hidden border border-[var(--workspace-border)] shrink-0 hover:opacity-90"
                    >
                      <img
                        src={safeThumb}
                        alt={`Receipt thumbnail for ${entry.title}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="w-12 h-12 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] flex items-center justify-center shrink-0 text-[var(--workspace-muted)]">
                      <Receipt className="w-5 h-5" aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[var(--workspace-ink)]">
                        {entry.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          entry.entryType === 'income'
                            ? 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)]'
                            : 'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)]'
                        }`}
                      >
                        {entry.entryType === 'income' ? 'Income' : 'Expense'} ·{' '}
                        {getLedgerCategoryLabel(entry.category)}
                      </span>
                    </div>

                    <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span>{formatReadableDate(entry.dateIso)}</span>
                      {entry.vendorOrParty && <span>Party: {entry.vendorOrParty}</span>}
                      {linkedAnimal && (
                        <button
                          type="button"
                          onClick={() => onOpenAnimal(linkedAnimal.id)}
                          className="underline text-[var(--workspace-sage)] inline-flex items-center gap-0.5"
                        >
                          {linkedAnimal.name}
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                      {linkedBreedingLabel && <span>Litter: {linkedBreedingLabel}</span>}
                    </div>

                    {entry.notes && (
                      <p className="text-[11px] text-[var(--workspace-muted)] break-words">
                        {entry.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span
                    className={`text-sm font-bold font-mono tabular-nums ${
                      entry.entryType === 'income'
                        ? 'text-[var(--workspace-sage)]'
                        : 'text-[var(--workspace-ink)]'
                    }`}
                  >
                    {entry.entryType === 'income' ? '+' : '-'}
                    {formatCurrencyCents(entry.amountCents, currencyCode)}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setLedgerDraft(ledgerToDraft(entry));
                      setLedgerError(null);
                      setLedgerModalOpen(true);
                    }}
                    aria-label={`Edit ${entry.title}`}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  {confirmDeleteLedgerId === entry.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() =>
                          void deleteLock.runKeyLocked(`ledger:${entry.id}`, async () => {
                            await onDeleteLedgerEntry(entry.id);
                            setConfirmDeleteLedgerId(null);
                          })
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-terracotta)] text-white text-xs font-semibold disabled:opacity-60"
                      >
                        {deleting ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLedgerId(null)}
                        className="min-h-[34px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLedgerId(entry.id)}
                      aria-label={`Delete ${entry.title}`}
                      className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-terracotta)] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>

    {/* Automated Per-Litter & Per-Animal Profit/Loss Margins */}
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
            Automated Net Profit &amp; Loss Margins
          </h2>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            Combines animal sales, stock purchases, stud fees, allocated feed lot costs,
            processing yields/costs, and linked ledger items automatically.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5">
          <button
            type="button"
            onClick={() => setMarginSubTab('litters')}
            className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold ${
              marginSubTab === 'litters'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'text-[var(--workspace-muted)]'
            }`}
          >
            Per Litter ({litterMargins.length})
          </button>
          <button
            type="button"
            onClick={() => setMarginSubTab('animals')}
            className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold ${
              marginSubTab === 'animals'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'text-[var(--workspace-muted)]'
            }`}
          >
            Per Animal ({animalMargins.length})
          </button>
        </div>
      </div>

      {marginSubTab === 'litters' ? (
        litterMargins.length === 0 ? (
          <p className="text-xs text-[var(--workspace-muted)]">
            No breeding / litter records found for this species and date window yet.
          </p>
        ) : (
          <div
            role="region"
            tabIndex={0}
            aria-label="Litter margin breakdown table"
            className="overflow-x-auto"
          >
            <table aria-label="Litter margin breakdown" className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--workspace-border)] text-left text-[11px] uppercase text-[var(--workspace-muted)]">
                  <th scope="col" className="py-2 pr-3">Litter / Pairing</th>
                  <th scope="col" className="py-2 px-2 text-right">Revenue</th>
                  <th scope="col" className="py-2 px-2 text-right">Allocated Feed</th>
                  <th scope="col" className="py-2 px-2 text-right">Total Cost</th>
                  <th scope="col" className="py-2 px-2 text-right">Cost / Weaned</th>
                  <th scope="col" className="py-2 pl-2 text-right">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--workspace-border)]">
                {litterMargins.map((row) => (
                  <tr key={row.breeding.id}>
                    <td className="py-2.5 pr-3 font-medium">
                      <div>{row.label}</div>
                      <div className="text-[11px] text-[var(--workspace-muted)]">
                        {row.offspringMatchedCount} matched {speciesProfile.offspringLabel.toLowerCase()}
                        (s)
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {formatCurrencyCents(row.totalRevenueCents, currencyCode)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {formatCurrencyCents(row.allocatedFeedCostCents, currencyCode)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {formatCurrencyCents(row.totalCostCents, currencyCode)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {row.costPerWeanedCents !== null
                        ? formatCurrencyCents(row.costPerWeanedCents, currencyCode)
                        : '—'}
                    </td>
                    <td
                      className={`py-2.5 pl-2 text-right font-mono font-bold tabular-nums ${
                        row.netProfitCents >= 0
                          ? 'text-[var(--workspace-sage)]'
                          : 'text-[var(--workspace-terracotta)]'
                      }`}
                    >
                      {formatCurrencyCents(row.netProfitCents, currencyCode)}
                      {row.marginPercent !== null ? ` (${row.marginPercent.toFixed(0)}%)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : animalMargins.length === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">
          No individual animals have financial revenue or expenses in this window yet.
        </p>
      ) : (
        <div
          role="region"
          tabIndex={0}
          aria-label="Animal margin breakdown table"
          className="overflow-x-auto"
        >
          <table aria-label="Animal margin breakdown" className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--workspace-border)] text-left text-[11px] uppercase text-[var(--workspace-muted)]">
                <th scope="col" className="py-2 pr-3">Animal</th>
                <th scope="col" className="py-2 px-2 text-right">Sales + Stud</th>
                <th scope="col" className="py-2 px-2 text-right">Harvest / Ledger</th>
                <th scope="col" className="py-2 px-2 text-right">Purchase + Feed + Costs</th>
                <th scope="col" className="py-2 pl-2 text-right">Net P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--workspace-border)]">
              {animalMargins.map((row) => (
                <tr key={row.animal.id}>
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onOpenAnimal(row.animal.id)}
                      className="font-semibold text-[var(--workspace-sage)] underline inline-flex items-center gap-1"
                    >
                      {row.animal.name}
                      {row.animal.tattoo ? ` (${row.animal.tattoo})` : ''}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatCurrencyCents(
                      row.directSaleCents + row.studFeesEarnedCents,
                      currencyCode
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatCurrencyCents(
                      row.processingRevenueCents + row.ledgerIncomeCents,
                      currencyCode
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatCurrencyCents(row.totalCostCents, currencyCode)}
                  </td>
                  <td
                    className={`py-2.5 pl-2 text-right font-mono font-bold tabular-nums ${
                      row.netProfitCents >= 0
                        ? 'text-[var(--workspace-sage)]'
                        : 'text-[var(--workspace-terracotta)]'
                    }`}
                  >
                    {formatCurrencyCents(row.netProfitCents, currencyCode)}
                    {row.marginPercent !== null ? ` (${row.marginPercent.toFixed(0)}%)` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  </div>
)}
    </>
  );
}
