/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The intake allocations tab: the allocation form (batch, target type, quantity, unit, date, notes, cage-feed sync) and the allocation history table with its delete confirmations.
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
  FeedAllocationTargetType,
  formatReadableDate,
} from '../../domain/models';

import { isAppRouteEnabled } from '@app/ModuleHider';
import type { FeedLedgerBindings } from './useFeedLedgerBindings';
import { ConfirmDeletePrompt } from '../ConfirmDeletePrompt';
import { SampleDataModuleNote } from '../SampleDataModuleNote';

type FeedLedgerAllocationsTabProps = Pick<
  FeedLedgerBindings,
  | 'activeAnimals'
  | 'activeData'
  | 'activeTab'
  | 'allocBatchId'
  | 'allocCustomLabel'
  | 'allocDateIso'
  | 'allocFeedback'
  | 'allocNotes'
  | 'allocQty'
  | 'allocSubmitLock'
  | 'allocTargetId'
  | 'allocTargetType'
  | 'allocUnit'
  | 'batchById'
  | 'breedings'
  | 'cages'
  | 'confirmDeleteAllocId'
  | 'feedAllocations'
  | 'feedBatches'
  | 'handleSubmitAllocation'
  | 'onDeleteFeedAllocation'
  | 'onOpenAnimal'
  | 'openNewBatchModal'
  | 'rowActionLock'
  | 'setAllocBatchId'
  | 'setAllocCustomLabel'
  | 'setAllocDateIso'
  | 'setAllocNotes'
  | 'setAllocQty'
  | 'setAllocTargetId'
  | 'setAllocTargetType'
  | 'setAllocUnit'
  | 'setConfirmDeleteAllocId'
  | 'setSyncLinkedCageFeed'
  | 'speciesProfile'
  | 'syncLinkedCageFeed'
>;

/**
 * PART 1 — FOR HUMANS: the intake allocations tab: the allocation form (batch, target type, quantity, unit, date, notes, cage-feed sync) and the allocation history table with its delete confirmations.
 * PART 2 — FOR AI / DEVELOPERS: extracted verbatim from `FeedLedgerScreen.tsx`; it reads the
 * bindings the screen's hook returns, takes a `Pick<FeedLedgerBindings, …>` slice and keeps no
 * state, handler or effect of its own.
 */
export function FeedLedgerAllocationsTab({
  activeAnimals,
  activeData,
  activeTab,
  allocBatchId,
  allocCustomLabel,
  allocDateIso,
  allocFeedback,
  allocNotes,
  allocQty,
  allocSubmitLock,
  allocTargetId,
  allocTargetType,
  allocUnit,
  batchById,
  breedings,
  cages,
  confirmDeleteAllocId,
  feedAllocations,
  feedBatches,
  handleSubmitAllocation,
  onDeleteFeedAllocation,
  onOpenAnimal,
  openNewBatchModal,
  rowActionLock,
  setAllocBatchId,
  setAllocCustomLabel,
  setAllocDateIso,
  setAllocNotes,
  setAllocQty,
  setAllocTargetId,
  setAllocTargetType,
  setAllocUnit,
  setConfirmDeleteAllocId,
  setSyncLinkedCageFeed,
  speciesProfile,
  syncLinkedCageFeed,
}: FeedLedgerAllocationsTabProps) {
  const cagesEnabled = isAppRouteEnabled('cages');
  return (
    <>
      {/* TAB 2: INTAKE ALLOCATIONS */}
      {activeTab === 'allocations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSubmitAllocation(e)}
            className="lg:col-span-5 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-4"
          >
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-semibold">Log Intake / Allocation</h2>
              <p className="text-xs text-[var(--workspace-muted)]">
                Deducts feed from the selected batch and links the lot directly to a{' '}
                {cagesEnabled ? 'pen, litter, or animal' : 'litter or animal'} for full biosecurity
                traceability.
              </p>
            </div>

            {feedBatches.length === 0 ? (
              <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-4 text-xs text-[var(--workspace-muted)] space-y-2">
                <p>Add a purchased feed batch first before logging intake allocations.</p>
                <button
                  type="button"
                  onClick={openNewBatchModal}
                  className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold"
                >
                  Log Feed Purchase
                </button>
              </div>
            ) : (
              <>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">Feed Batch *</span>
                  <select
                    value={allocBatchId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setAllocBatchId(nextId);
                      const matched = batchById.get(nextId);
                      if (matched) setAllocUnit(matched.bagWeightUnit || 'lbs');
                    }}
                    aria-describedby={allocFeedback ? 'feed-alloc-error' : undefined}
                    aria-invalid={Boolean(allocFeedback)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                  >
                    {feedBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {[b.brand, b.productName].filter(Boolean).join(' ')}{' '}
                        {b.lotNumber ? `(Lot ${b.lotNumber})` : ''} — {b.remainingQuantity}{' '}
                        {b.bagWeightUnit} left
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--workspace-muted)]">Target Type</span>
                    <select
                      value={allocTargetType}
                      onChange={(e) =>
                        setAllocTargetType(e.target.value as FeedAllocationTargetType)
                      }
                      aria-describedby={allocFeedback ? 'feed-alloc-error' : undefined}
                      aria-invalid={Boolean(allocFeedback)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                    >
                      {cagesEnabled && <option value="cage">Cage / Pen ({cages.length})</option>}
                      <option value="litter">Litter / Pairing ({breedings.length})</option>
                      <option value="animal">Individual {speciesProfile.name} ({activeAnimals.length})</option>
                      <option value="general">Whole Facility</option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--workspace-muted)]">Date</span>
                    <input
                      type="date"
                      value={allocDateIso}
                      onChange={(e) => setAllocDateIso(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono"
                    />
                  </label>
                </div>

                {cagesEnabled && allocTargetType === 'cage' && (
                  <div className="space-y-2">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[var(--workspace-muted)]">
                        {speciesProfile.name} Cage / Pen
                      </span>
                      <select
                        value={allocTargetId}
                        onChange={(e) => setAllocTargetId(e.target.value)}
                        aria-describedby={allocFeedback ? 'feed-alloc-error' : undefined}
                        aria-invalid={Boolean(allocFeedback)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                      >
                        {cages.length === 0 ? (
                          <option value="">No cages/pens added yet</option>
                        ) : (
                          cages.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                              {c.section ? ` — ${c.section}` : ''}
                            </option>
                          ))
                        )}
                      </select>
                    </label>
                    <label className="inline-flex items-start gap-2 min-h-[44px] text-xs text-[var(--workspace-muted)] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={syncLinkedCageFeed}
                        onChange={(e) => setSyncLinkedCageFeed(e.target.checked)}
                        className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                      />
                      <span>
                        Also update linked Cage/Pen feed lot name &amp; remaining hopper stock
                      </span>
                    </label>
                  </div>
                )}

                {allocTargetType === 'litter' && (
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--workspace-muted)]">
                      Active Litter / Breeding Record
                    </span>
                    <select
                      value={allocTargetId}
                      onChange={(e) => setAllocTargetId(e.target.value)}
                      aria-describedby={allocFeedback ? 'feed-alloc-error' : undefined}
                      aria-invalid={Boolean(allocFeedback)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                    >
                      {breedings.length === 0 ? (
                        <option value="">No breedings/litters recorded</option>
                      ) : (
                        breedings.map((br) => {
                          const dam =
                            activeData.herdById.get(br.damId)?.name ||
                            speciesProfile.femaleLabel;
                          const sire =
                            activeData.herdById.get(br.sireId)?.name ||
                            speciesProfile.maleLabel;
                          return (
                            <option key={br.id} value={br.id}>
                              {dam} × {sire} · {br.status} ({br.actualBirthDateIso || br.bredDateIso})
                            </option>
                          );
                        })
                      )}
                    </select>
                  </label>
                )}

                {allocTargetType === 'animal' && (
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--workspace-muted)]">
                      Individual {speciesProfile.name}
                    </span>
                    <select
                      value={allocTargetId}
                      onChange={(e) => setAllocTargetId(e.target.value)}
                      aria-describedby={allocFeedback ? 'feed-alloc-error' : undefined}
                      aria-invalid={Boolean(allocFeedback)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                    >
                      {activeAnimals.length === 0 ? (
                        <option value="">No active animals</option>
                      ) : (
                        activeAnimals.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                            {a.tattoo ? ` (${a.tattoo})` : ''}
                          </option>
                        ))
                      )}
                    </select>
                  </label>
                )}

                {allocTargetType === 'general' && (
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--workspace-muted)]">
                      Group / Section Label
                    </span>
                    <input
                      type="text"
                      value={allocCustomLabel}
                      onChange={(e) => setAllocCustomLabel(e.target.value)}
                      placeholder="e.g. Growout Row B or Main Feed Bins"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                    />
                  </label>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--workspace-muted)]">Quantity *</span>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      required
                      value={allocQty}
                      onChange={(e) => setAllocQty(e.target.value)}
                      placeholder="e.g. 25"
                      aria-describedby={allocFeedback ? 'feed-alloc-error' : undefined}
                      aria-invalid={Boolean(allocFeedback)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[var(--workspace-muted)]">Unit</span>
                    <input
                      type="text"
                      value={allocUnit}
                      onChange={(e) => setAllocUnit(e.target.value)}
                      placeholder="lbs / kg / bags"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">Notes (Optional)</span>
                  <input
                    type="text"
                    value={allocNotes}
                    onChange={(e) => setAllocNotes(e.target.value)}
                    placeholder="e.g. Morning bin refill or creep feeder switch"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                  />
                </label>

                {allocFeedback && (
                  <div
                    id="feed-alloc-error"
                    role="alert"
                    className="rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] px-3 py-2 text-xs text-[var(--workspace-ink)]"
                  >
                    {allocFeedback}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={allocSubmitLock.isSubmitting}
                  aria-busy={allocSubmitLock.isSubmitting}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs sm:text-sm font-semibold disabled:opacity-55"
                >
                  {allocSubmitLock.isSubmitting ? 'Logging Intake...' : 'Save Feed Allocation'}
                </button>
              </>
            )}
          </form>

          <section className="lg:col-span-7 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold">
              Recent Intake Allocations ({feedAllocations.length})
            </h2>

            {feedAllocations.length === 0 ? (
              <div className="py-4 space-y-1">
                <p className="text-xs text-[var(--workspace-muted)]">
                  No intake allocations logged for {speciesProfile.name} yet. Every bag or scoop
                  allocated here automatically tracks lot exposure by{' '}
                  {cagesEnabled ? 'pen or litter' : 'litter, animal or facility'}.
                </p>
                <SampleDataModuleNote />
              </div>
            ) : (
              <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)]">
                {feedAllocations.map((al) => {
                  const batch = batchById.get(al.feedBatchId);
                  const isConfirmDelete = confirmDeleteAllocId === al.id;
                  return (
                    <div
                      key={al.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold tabular-nums text-[var(--workspace-ink)]">
                            {al.quantity} {al.unit}
                          </span>
                          <span className="text-[var(--workspace-muted)]">→</span>
                          {al.targetType === 'animal' && al.targetId ? (
                            <button
                              type="button"
                              onClick={() => onOpenAnimal(al.targetId)}
                              className="min-h-[44px] inline-flex items-center font-semibold text-[var(--workspace-sage)] hover:underline text-left"
                            >
                              {al.targetLabel}
                            </button>
                          ) : (
                            <span className="font-semibold text-[var(--workspace-ink)]">
                              {al.targetLabel}
                            </span>
                          )}
                          <span className="text-base uppercase tracking-wider text-[var(--workspace-muted)]">
                            ({al.targetType === 'cage' && !cagesEnabled ? 'group' : al.targetType})
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap gap-x-2">
                          <span>{formatReadableDate(al.dateIso)}</span>
                          <span>
                            ·{' '}
                            {batch
                              ? `${[batch.brand, batch.productName].filter(Boolean).join(' ')}${
                                  batch.lotNumber ? ` (Lot ${batch.lotNumber})` : ''
                                }`
                              : 'Removed batch'}
                          </span>
                          {al.notes && <span>· {al.notes}</span>}
                        </div>
                      </div>

                      {!isConfirmDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAllocId(al.id)}
                          className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:border-[var(--workspace-danger)] hover:text-[var(--workspace-danger)] text-[11px] font-medium shrink-0"
                        >
                          Remove
                        </button>
                      ) : (
                        <ConfirmDeletePrompt
                          message={`Remove ${al.quantity} ${al.unit} of feed from ${al.targetLabel}? The stock goes back to the batch. This cannot be undone.`}
                          confirmLabel="Restore & delete"
                          busy={rowActionLock.isKeyLocked(`delAlloc:${al.id}`)}
                          onConfirm={() =>
                            void rowActionLock.runKeyLocked(`delAlloc:${al.id}`, async () => {
                              await onDeleteFeedAllocation(al.id);
                              setConfirmDeleteAllocId(null);
                            })
                          }
                          onCancel={() => setConfirmDeleteAllocId(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

    </>
  );
}
