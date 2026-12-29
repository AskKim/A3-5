/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The page header, back-to-hub link, title block, actions cluster, the biosecurity recall warning banner, the KPI strip and the three section tabs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Feed Inventory Ledger, Pre-Compression Tag Lot-Number OCR & Biosecurity Auto-Purge
 * (`src/components/FeedLedgerScreen.tsx`).
 *
 * Features:
 * - Strictly species-isolated Feed Batch purchases & Intake Allocations linked to
 *   Cages/Pens, Active Litters, Animals, or General Facility.
 * - Pre-compression client-side OCR (`captureFeedTagWithPreCompressionOcr`) on feed tag
 *   photos to index mill lot numbers, mill codes, net weights, crude protein %, and brands,
 *   with clickable candidate chips and full manual override for faded mill stamps.
 * - Biosecurity Auto-Purge policy (30 / 60 / 90 days or Manual Only) that reclaims heavy
 *   tag photo storage once a lot number is indexed while preserving all lot metadata.
 * - Offline Manufacturer Emergency Directory & Lot Traceability lookup across pens/litters.
 */

import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import {
  formatCurrencyCents,
} from '../../domain/models';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Download,
} from 'lucide-react';

import { isAppRouteEnabled } from '@app/ModuleHider';
import type { FeedLedgerBindings } from './useFeedLedgerBindings';

type FeedLedgerHeaderProps = Pick<
  FeedLedgerBindings,
  | 'activeTab'
  | 'feedAllocations'
  | 'feedBatches'
  | 'downloadFeedLedgerCsv'
  | 'onBackToHub'
  | 'openNewBatchModal'
  | 'setActiveTab'
  | 'setLotTraceQuery'
  | 'settings'
  | 'speciesProfile'
  | 'stockSummaryText'
  | 'summary'
>;

/**
 * PART 1 — FOR HUMANS: the page header, back-to-hub link, title block, actions cluster, the biosecurity recall warning banner, the KPI strip and the three section tabs.
 * PART 2 — FOR AI / DEVELOPERS: extracted verbatim from `FeedLedgerScreen.tsx`; it reads the
 * bindings the screen's hook returns, takes a `Pick<FeedLedgerBindings, …>` slice and keeps no
 * state, handler or effect of its own.
 */
export function FeedLedgerHeader({
  activeTab,
  feedAllocations,
  feedBatches,
  downloadFeedLedgerCsv,
  onBackToHub,
  openNewBatchModal,
  setActiveTab,
  setLotTraceQuery,
  settings,
  speciesProfile,
  stockSummaryText,
  summary,
}: FeedLedgerHeaderProps) {
  const cagesEnabled = isAppRouteEnabled('cages');
  return (
    <>
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackToHub}
            className="min-h-[44px] text-xs font-medium text-[var(--workspace-sage)] hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to {speciesProfile.name} Hub
          </button>
          <h1 id="page-title" className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            {speciesProfile.name} Feed Inventory &amp; Lot Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[var(--workspace-muted)]">
            {cagesEnabled
              ? 'Track purchased feed lots, allocate intake to pens or litters, scan mill lot stamps'
              : 'Track purchased feed lots, allocate intake to litters, animals or the whole facility, scan mill lot stamps'}{' '}
            before compression, and auto-purge tag photos after indexing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={feedBatches.length === 0}
            onClick={() => void downloadFeedLedgerCsv()}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
          >
            <Download className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            Export Ledger (.CSV)
          </button>
          <button
            type="button"
            onClick={openNewBatchModal}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            Log Feed Purchase / Scan Tag
          </button>
        </div>
      </div>

      {/* Biosecurity Recall Warning Banner */}
      {summary.recallFlaggedBatches.length > 0 && (
        <section
          role="alert"
          aria-label="Feed recall and biosecurity watch alert"
          className="rounded-2xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle
              className="w-5 h-5 text-[var(--workspace-danger)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-xs">
              <div className="font-semibold text-[var(--workspace-ink)]">
                {summary.recallFlaggedBatches.length} Flagged Feed Lot
                {summary.recallFlaggedBatches.length === 1 ? '' : 's'} Under Biosecurity Watch
              </div>
              <div className="text-[var(--workspace-muted)] font-mono">
                {summary.recallFlaggedBatches
                  .map((b) => `${b.brand || b.productName} (Lot ${b.lotNumber || 'Unindexed'})`)
                  .join(' · ')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const firstFlaggedLot = summary.recallFlaggedBatches[0]?.lotNumber || '';
              setLotTraceQuery(firstFlaggedLot);
              setActiveTab('biosecurity');
            }}
            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-danger)] text-white text-xs font-semibold shrink-0"
          >
            {cagesEnabled ? 'Trace Exposed Pens & Litters' : 'Trace Exposed Litters'}
          </button>
        </section>
      )}

      {/* KPI Strip */}
      <section
        aria-label="Feed inventory summary metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-[var(--workspace-muted)] font-medium">
            Active Stock
          </div>
          <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-[var(--workspace-ink)] truncate">
            {stockSummaryText}
          </div>
          <div className="text-base text-[var(--workspace-muted)] font-mono tabular-nums">
            {summary.activeBatches} active · {summary.depletedBatches} finished
          </div>
        </div>

        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-[var(--workspace-muted)] font-medium">
            Total Logged Spend
          </div>
          <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-[var(--workspace-ink)]">
            <span className="privacy-sensitive">{formatCurrencyCents(summary.totalSpendCents, settings.currencyCode || 'USD')}</span>
          </div>
          <div className="text-base text-[var(--workspace-muted)] font-mono tabular-nums">
            {summary.totalBatches} batch{summary.totalBatches === 1 ? '' : 'es'} recorded
          </div>
        </div>

        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-[var(--workspace-muted)] font-medium">
            Lots &amp; Allocations
          </div>
          <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-[var(--workspace-ink)]">
            {summary.lotsIndexedCount} Lots · {summary.totalAllocationsCount} Feeds
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)]">
            {summary.lowStockBatches.length > 0 ? (
              <span className="text-[var(--workspace-terracotta)] font-semibold">
                {summary.lowStockBatches.length} batch low stock
              </span>
            ) : (
              'All active lots above threshold'
            )}
          </div>
        </div>

        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-[var(--workspace-muted)] font-medium">
            Tag Photo Footprint
          </div>
          <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-[var(--workspace-ink)]">
            {summary.retainedTagPhotosCount} kept ({formatByteSizePure(summary.retainedTagPhotoBytes)})
          </div>
          <div className="text-[11px] text-[var(--workspace-muted)]">
            {summary.purgeEligibleCandidates.length > 0 ? (
              <span className="text-[var(--workspace-sage)] font-semibold">
                {summary.purgeEligibleCandidates.length} ready for auto-purge
              </span>
            ) : (
              `${summary.purgedTagPhotosCount} purged (lots preserved)`
            )}
          </div>
        </div>
      </section>

      {/* Primary Section Tabs */}
      <div
        role="tablist"
        aria-label="Feed Ledger Views"
        className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] w-full sm:w-fit"
      >
        {(
          [
            {
              id: 'inventory',
              label: `Inventory & Lots (${feedBatches.length})`,
            },
            {
              id: 'allocations',
              label: `Intake Allocations (${feedAllocations.length})`,
            },
            {
              id: 'biosecurity',
              label: 'Biosecurity, Lot Trace & Manufacturers',
            },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                selected
                  ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                  : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
