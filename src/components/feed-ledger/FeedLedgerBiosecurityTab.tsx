/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The biosecurity tab: the tag-photo auto-purge policy, the lot traceability lookup and the offline manufacturer emergency directory.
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

import { useState } from 'react';
import {
  FeedDirectoryCategory,
} from '@askkim/pedigree-feed/feedManufacturerDirectory';
import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import {
  FEED_PURGE_WINDOW_OPTIONS,
  formatReadableDate,
} from '../../domain/models';
import {
  Check,
  Copy,
  ExternalLink,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react';

import { isAppRouteEnabled } from '@app/ModuleHider';
import type { FeedLedgerBindings } from './useFeedLedgerBindings';

type FeedLedgerBiosecurityTabProps = Pick<
  FeedLedgerBindings,
  | 'activeData'
  | 'activeTab'
  | 'copiedPhoneId'
  | 'dirCategory'
  | 'dirSearch'
  | 'dirSpeciesOnly'
  | 'directoryMatches'
  | 'distinctIndexedLots'
  | 'handleCopyPhone'
  | 'lotTraceQuery'
  | 'lotTraces'
  | 'onOpenAnimal'
  | 'onRunBiosecurityPurge'
  | 'onUpdateSettings'
  | 'purgeSubmitLock'
  | 'purgeWindowDays'
  | 'setActiveTab'
  | 'setDirCategory'
  | 'setDirSearch'
  | 'setDirSpeciesOnly'
  | 'setLotTraceQuery'
  | 'speciesProfile'
  | 'summary'
> & {
  onOpenInventory?: () => void;
  onGoToInventory?: () => void;
};

/**
 * PART 1 — FOR HUMANS: the biosecurity tab: the tag-photo auto-purge policy, the lot traceability lookup and the offline manufacturer emergency directory.
 * PART 2 — FOR AI / DEVELOPERS: extracted verbatim from `FeedLedgerScreen.tsx`; it reads the
 * bindings the screen's hook returns, takes a `Pick<FeedLedgerBindings, …>` slice and keeps no
 * state, handler or effect of its own.
 */
export function FeedLedgerBiosecurityTab({
  activeData,
  activeTab,
  copiedPhoneId,
  dirCategory,
  dirSearch,
  dirSpeciesOnly,
  directoryMatches,
  distinctIndexedLots,
  handleCopyPhone,
  lotTraceQuery,
  lotTraces,
  onOpenAnimal,
  onRunBiosecurityPurge,
  onUpdateSettings,
  purgeSubmitLock,
  purgeWindowDays,
  setDirCategory,
  setDirSearch,
  setDirSpeciesOnly,
  setLotTraceQuery,
  setActiveTab,
  onOpenInventory,
  onGoToInventory,
  speciesProfile,
  summary,
}: FeedLedgerBiosecurityTabProps) {
  const openInventory = onOpenInventory ?? onGoToInventory ?? (setActiveTab ? () => setActiveTab('inventory') : undefined);
  const [confirmingPurge, setConfirmingPurge] = useState(false);
  const cagesEnabled = isAppRouteEnabled('cages');
  return (
    <>
      {/* TAB 3: BIOSECURITY, LOT TRACEABILITY & MANUFACTURER DIRECTORY */}
      {activeTab === 'biosecurity' && (
        <div className="space-y-6">
          {/* 1. Biosecurity Tag-Photo Auto-Purge Policy */}
          <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-2xl">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
                  Biosecurity Tag-Photo Auto-Purge Policy
                </h2>
                <p className="text-xs text-[var(--workspace-muted)]">
                  To protect device storage from accumulating heavy receipt &amp; tag photos,
                  compressed tag images are automatically purged after your chosen window{' '}
                  <strong>only once a mill lot number is indexed</strong>. Lot numbers, mill codes,
                  and OCR text always stay permanently in the ledger.
                </p>
              </div>

              {!confirmingPurge ? (
                <button
                  type="button"
                  disabled={
                    purgeSubmitLock.isSubmitting ||
                    purgeWindowDays === 0 ||
                    summary.purgeEligibleCandidates.length === 0
                  }
                  aria-busy={purgeSubmitLock.isSubmitting}
                  onClick={() => setConfirmingPurge(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-45 shrink-0"
                >
                  {purgeSubmitLock.isSubmitting
                    ? 'Purging...'
                    : `Purge Eligible Tag Photos Now (${summary.purgeEligibleCandidates.length})`}
                </button>
              ) : (
                <div
                  role="group"
                  aria-label="Confirm tag-photo purge"
                  className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs"
                >
                  <p className="text-[var(--workspace-ink)]">
                    Purge {summary.purgeEligibleCandidates.length} indexed tag photo
                    {summary.purgeEligibleCandidates.length === 1 ? '' : 's'}? Lot numbers, mill
                    codes and OCR text stay in the ledger. This cannot be undone.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={purgeSubmitLock.isSubmitting}
                      aria-busy={purgeSubmitLock.isSubmitting}
                      onClick={() => {
                        setConfirmingPurge(false);
                        void purgeSubmitLock.runLocked(() =>
                          onRunBiosecurityPurge({ windowDays: purgeWindowDays })
                        );
                      }}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold disabled:opacity-45"
                    >
                      {purgeSubmitLock.isSubmitting ? 'Purging...' : 'Confirm Purge'}
                    </button>
                    <button
                      type="button"
                      disabled={purgeSubmitLock.isSubmitting}
                      onClick={() => setConfirmingPurge(false)}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div
              role="radiogroup"
              aria-label="Feed tag photo biosecurity retention window"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
            >
              {FEED_PURGE_WINDOW_OPTIONS.map((opt) => {
                const selected = purgeWindowDays === opt.days;
                return (
                  <button
                    key={opt.days}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      onUpdateSettings({ feedTagPurgeWindowDays: opt.days }, { silent: true })
                    }
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
                        : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] hover:border-[var(--workspace-sage)]/50'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[var(--workspace-ink)]">{opt.label}</div>
                    <div className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>

            {summary.purgeEligibleCandidates.length > 0 && (
              <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-[var(--workspace-ink)]">
                  Ready to Purge ({summary.purgeEligibleCandidates.length} indexed photo
                  {summary.purgeEligibleCandidates.length === 1 ? '' : 's'}):
                </div>
                <div className="space-y-1">
                  {summary.purgeEligibleCandidates.map((cand) => (
                    <div
                      key={cand.batch.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)]"
                    >
                      <span>
                        <strong className="text-[var(--workspace-ink)]">
                          {cand.batch.brand || cand.batch.productName}
                        </strong>{' '}
                        · Lot <span className="font-mono">{cand.batch.lotNumber}</span> · captured{' '}
                        {formatReadableDate(cand.capturedDateIso)}
                      </span>
                      <span className="font-mono tabular-nums">
                        {cand.daysSinceCapture}d old ·{' '}
                        {formatByteSizePure(cand.bytesToReclaim)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 2. Lot Traceability Lookup */}
          <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold">
                Lot Traceability &amp; Recall Exposure Lookup
              </h2>
              <p className="text-xs text-[var(--workspace-muted)]">
                Enter any mill lot number, plant code, or feed brand to immediately locate every{' '}
                {cagesEnabled ? 'cage, pen, active litter, and animal' : 'active litter and animal'} fed
                from that lot.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search
                  className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Trace feed lot number or mill code"
                  value={lotTraceQuery}
                  onChange={(e) => setLotTraceQuery(e.target.value)}
                  placeholder="Enter lot # (e.g. 4291A-0814) or brand..."
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono"
                />
              </div>
              {distinctIndexedLots.slice(0, 6).map((item) => (
                <button
                  key={item.lotNumber}
                  type="button"
                  onClick={() => setLotTraceQuery(item.lotNumber)}
                  className={`min-h-[44px] px-2.5 py-1 rounded-lg border font-mono text-xs ${
                    item.recallFlagged
                      ? 'border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)] font-semibold'
                      : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:border-[var(--workspace-sage)]'
                  }`}
                >
                  {item.lotNumber}
                </button>
              ))}
            </div>

            {lotTraces.length === 0 ? (
              <div className="text-xs text-[var(--workspace-muted)] space-y-2">
                <p>
                  {lotTraceQuery.trim()
                    ? `No batches matched "${lotTraceQuery.trim()}".`
                    : cagesEnabled
                      ? 'No recall-flagged lots right now. Type or tap a lot code above to trace exposed cages & litters.'
                      : 'No recall-flagged lots right now. Type or tap a lot code above to trace exposed litters.'}
                </p>
                {openInventory && (
                  <div>
                    <button
                      type="button"
                      onClick={openInventory}
                      className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                    >
                      Open Inventory
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {lotTraces.map((trace) => (
                  <div
                    key={trace.lotKey}
                    className={`rounded-xl border p-4 space-y-2 text-xs ${
                      trace.hasRecallFlag
                        ? 'border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)]/55'
                        : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono font-semibold text-sm text-[var(--workspace-ink)]">
                        Lot {trace.lotNumber}
                        {trace.hasRecallFlag && (
                          <span className="ml-2 text-xs text-[var(--workspace-danger)]">
                            (RECALL WATCH)
                          </span>
                        )}
                      </div>
                      <div className="font-mono tabular-nums text-[var(--workspace-muted)]">
                        {trace.batches.length} batch{trace.batches.length === 1 ? '' : 'es'} ·{' '}
                        {trace.allocations.length} allocation
                        {trace.allocations.length === 1 ? '' : 's'} (
                        {trace.allocatedByUnit.length > 0
                          ? trace.allocatedByUnit
                              .map((u) => `${u.quantity} ${u.unit}`)
                              .join(' + ')
                          : '0 units'}{' '}
                        fed)
                      </div>
                    </div>

                    <div className={`grid grid-cols-1 ${cagesEnabled ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-2 pt-1`}>
                      {cagesEnabled && (
                        <div className="rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-2.5">
                          <div className="font-semibold text-[var(--workspace-ink)] mb-1">
                            Cages / Pens ({trace.linkedCages.length})
                          </div>
                          {trace.linkedCages.length === 0 ? (
                            <span className="text-[var(--workspace-muted)]">None linked</span>
                          ) : (
                            <ul className="space-y-0.5 text-[var(--workspace-muted)]">
                              {trace.linkedCages.map((c) => (
                                <li key={c.id}>
                                  {c.label}
                                  {c.section ? ` (${c.section})` : ''}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      <div className="rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-2.5">
                        <div className="font-semibold text-[var(--workspace-ink)] mb-1">
                          Litters / Pairings ({trace.linkedBreedings.length})
                        </div>
                        {trace.linkedBreedings.length === 0 ? (
                          <span className="text-[var(--workspace-muted)]">None linked</span>
                        ) : (
                          <ul className="space-y-0.5 text-[var(--workspace-muted)]">
                            {trace.linkedBreedings.map((br) => {
                              const dam = activeData.herdById.get(br.damId)?.name || 'Dam';
                              const sire = activeData.herdById.get(br.sireId)?.name || 'Sire';
                              return (
                                <li key={br.id}>
                                  {dam} × {sire} ({br.status})
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-2.5">
                        <div className="font-semibold text-[var(--workspace-ink)] mb-1">
                          Animals ({trace.linkedAnimals.length})
                        </div>
                        {trace.linkedAnimals.length === 0 ? (
                          <span className="text-[var(--workspace-muted)]">None linked</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {trace.linkedAnimals.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => onOpenAnimal(a.id)}
                                className="min-h-[44px] inline-flex items-center text-[var(--workspace-sage)] font-semibold hover:underline"
                              >
                                {a.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Offline Manufacturer Emergency Directory */}
          <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold">
                  Offline Feed Manufacturer Emergency &amp; Recall Directory
                </h2>
                <p className="text-xs text-[var(--workspace-muted)]">
                  Bundled directly inside the offline PWA so mill hotlines, lot-code decoding
                  tips, FDA CVM reporting, and ARBA feed-issue watch links remain available even
                  without workspace cell signal.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search
                  className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search feed manufacturer directory"
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Search Purina, Nutrena, Kent, Kalmbach, FDA..."
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter directory by category"
                  value={dirCategory}
                  onChange={(e) =>
                    setDirCategory(e.target.value as FeedDirectoryCategory | 'all')
                  }
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                >
                  <option value="all">All Categories</option>
                  <option value="manufacturer">Manufacturers</option>
                  <option value="regulatory">Regulatory (FDA CVM)</option>
                  <option value="community_watch">Feed Watch</option>
                </select>

                <label className="inline-flex items-center gap-1.5 min-h-[44px] text-xs text-[var(--workspace-muted)] cursor-pointer select-none px-2">
                  <input
                    type="checkbox"
                    checked={dirSpeciesOnly}
                    onChange={(e) => setDirSpeciesOnly(e.target.checked)}
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                  />
                  <span>Match {speciesProfile.name}</span>
                </label>
              </div>
            </div>

            {!directoryMatches.length && (
              <p className="text-xs text-(--workspace-muted)">
                No feed source matches; clear search or filter.
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {directoryMatches.map((entry) => {
                const telHref = `tel:${entry.hotlinePhone.replace(/[^0-9+]/g, '')}`;
                const copied = copiedPhoneId === entry.id;
                return (
                  <article
                    key={entry.id}
                    className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-sm text-[var(--workspace-ink)]">
                          {entry.name}
                        </h3>
                        <div className="text-[11px] text-[var(--workspace-muted)]">
                          {entry.parentCompany} · {entry.hotlineHours}
                        </div>
                      </div>
                      <span className="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--workspace-sage)] shrink-0">
                        {entry.category.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={telHref}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-mono font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        {entry.hotlinePhone}
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleCopyPhone(entry.id, entry.hotlinePhone)}
                        className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 font-medium"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copy #
                          </>
                        )}
                      </button>
                    </div>

                    <div className="rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-2.5 text-[11px] space-y-1">
                      <div>
                        <strong className="text-[var(--workspace-ink)]">Lot Stamp Hint:</strong>{' '}
                        <span className="text-[var(--workspace-muted)]">{entry.lotCodeHint}</span>
                      </div>
                      <div className="text-[var(--workspace-muted)]">{entry.communityWatchNote}</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] font-semibold">
                      <a
                        href={entry.qualityReportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] text-[var(--workspace-sage)] hover:underline inline-flex items-center gap-1"
                      >
                        Report Quality Issue
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                      <a
                        href={entry.recallWatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] text-[var(--workspace-terracotta)] hover:underline inline-flex items-center gap-1"
                      >
                        Recall &amp; Safety Watch
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

    </>
  );
}
