/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The meat and pelt section — butcher-schedule alerts, yield KPIs, the status filter and the harvest log list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `EconomicsLedgerScreen.tsx` on 2026-12-02 (IMP-568). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { ConfirmDeletePrompt } from '../ConfirmDeletePrompt';
import {
  AlertTriangle,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';

import {
  calculateDressOutPercent,
  evaluateProcessingSummary,
} from '@askkim/pedigree-economics/economicsLedger';


import {
  formatCurrencyCents,
  formatReadableDate,
  formatWeight,
  ProcessingLog,
  ProcessingStatus,
} from '../../domain/models';
import type {
  EconomicsTab,
  ProcessingFormDraft,
} from './ledgerDrafts';
import {
  makeEmptyProcessingDraft,
  processingToDraft,
} from './ledgerDrafts';

import { useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Animal, SpeciesProfile, WeightUnit } from '../../domain/models';

type ProcessingSummary = ReturnType<typeof evaluateProcessingSummary>;

interface ProcessingTabProps {
  activeTab: EconomicsTab;
  confirmDeleteProcId: string | null;
  currencyCode: string;
  deleteLock: ReturnType<typeof useAsyncKeyedLock>;
  filteredProcessingLogs: ProcessingLog[];
  herdById: Map<string, Animal>;
  procStatusFilter: "all" | ProcessingStatus;
  procSummary: ProcessingSummary;
  setConfirmDeleteProcId: Dispatch<SetStateAction<string | null>>;
  setProcDraft: Dispatch<SetStateAction<ProcessingFormDraft>>;
  setProcError: Dispatch<SetStateAction<string | null>>;
  setProcModalOpen: Dispatch<SetStateAction<boolean>>;
  setProcStatusFilter: Dispatch<SetStateAction<"all" | ProcessingStatus>>;
  speciesProfile: SpeciesProfile;
  weightUnit: WeightUnit;
  onOpenAnimal: (animalId: string) => void;
  onDeleteProcessingLog: (id: string) => Promise<void> | void;
}

export function ProcessingTab({
  onOpenAnimal,
  onDeleteProcessingLog,
  activeTab,
  confirmDeleteProcId,
  currencyCode,
  deleteLock,
  filteredProcessingLogs,
  herdById,
  procStatusFilter,
  procSummary,
  setConfirmDeleteProcId,
  setProcDraft,
  setProcError,
  setProcModalOpen,
  setProcStatusFilter,
  speciesProfile,
  weightUnit,
}: ProcessingTabProps) {
  const lossSummary = useMemo(() => {
    const animals = Array.from(herdById.values()).filter(
      (a) =>
        a.species === speciesProfile.name &&
        (a.status === 'Deceased' ||
          a.culled === true ||
          Boolean(a.deceasedDateIso?.trim()) ||
          Boolean(a.cullReason?.trim()) ||
          Boolean(a.deathCause?.trim()) ||
          Boolean(a.cullDateIso?.trim()))
    );
    const tagCounts = new Map<string, number>();
    const seasonCounts = new Map<string, number>();
    const ageCounts = new Map<string, number>();
    const zoneCounts = new Map<string, number>();
    const UNSPEC = 'Unspecified';
    for (const a of animals) {
      const tag = (a.deathCause || a.cullReason || '').trim() || UNSPEC;
      const date = (a.deceasedDateIso || a.cullDateIso || '').trim();
      let season = UNSPEC;
      if (date) {
        const m = Number(date.slice(5, 7));
        const y = Number(date.slice(0, 4));
        const name =
          m >= 3 && m <= 5
            ? 'Spring'
            : m >= 6 && m <= 8
            ? 'Summer'
            : m >= 9 && m <= 11
            ? 'Fall'
            : 'Winter';
        season = `${name} ${y}`;
      }
      let age = UNSPEC;
      const status = (a.status || '').trim();
      if (status === 'Kit') age = 'Kit';
      else if (status === 'Junior') age = 'Junior';
      else if (a.birthDateIso && date) {
        const juniorMonths = speciesProfile.juniorAgeMonths && speciesProfile.juniorAgeMonths > 0 ? speciesProfile.juniorAgeMonths : 4;
        const birthMs = Date.parse(`${a.birthDateIso}T00:00:00Z`);
        const dateMs = Date.parse(`${date}T00:00:00Z`);
        if (Number.isFinite(birthMs) && Number.isFinite(dateMs) && dateMs >= birthMs) {
          const months = (dateMs - birthMs) / (1000 * 60 * 60 * 24 * 30.4);
          if (months < juniorMonths) age = 'Kit';
          else if (status === 'Active' || status === 'Retired' || status === 'Archived' || status === 'Sold' || status === 'Deceased' || !status) age = 'Senior';
        }
      }
      const zone = (a.cageLocation || '').trim() || UNSPEC;
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      seasonCounts.set(season, (seasonCounts.get(season) || 0) + 1);
      ageCounts.set(age, (ageCounts.get(age) || 0) + 1);
      zoneCounts.set(zone, (zoneCounts.get(zone) || 0) + 1);
    }
    const toCounts = (m: Map<string, number>) =>
      Array.from(m.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    return {
      totalCount: animals.length,
      isEmpty: animals.length === 0,
      byTag: toCounts(tagCounts),
      bySeason: toCounts(seasonCounts),
      byAgeGroup: toCounts(ageCounts),
      byCageZone: toCounts(zoneCounts),
    };
  }, [herdById, speciesProfile]);

  return (
    <>
{/* TAB 2: MEAT & PELT PROCESSING YIELDS */}
{activeTab === 'processing' && (
  <div className="space-y-6">
    {/* Overdue / Upcoming Butcher Schedule Alerts */}
    {(procSummary.overdueScheduledLogs.length > 0 ||
      procSummary.upcomingScheduledLogs.length > 0) && (
      <section
        aria-label="Scheduled butcher dates"
        className={`rounded-2xl border p-4 space-y-2 ${
          procSummary.overdueScheduledLogs.length > 0
            ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
            : 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-bold">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Butcher Schedule: {procSummary.overdueScheduledLogs.length} overdue ·{' '}
            {procSummary.upcomingScheduledLogs.length} upcoming
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[...procSummary.overdueScheduledLogs, ...procSummary.upcomingScheduledLogs].map(
            (log) => (
              <button
                key={log.id}
                type="button"
                onClick={() => {
                  setProcDraft(processingToDraft(log, weightUnit));
                  setProcError(null);
                  setProcModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium hover:border-[var(--workspace-sage)]"
              >
                {log.title} — {formatReadableDate(log.scheduledDateIso)} ({log.animalCount})
              </button>
            )
          )}
        </div>
      </section>
    )}

    {/* Yield KPIs */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Processed Head
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums">
          {procSummary.totalAnimalsProcessed}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          Across {procSummary.processedCount} harvested batch
          {procSummary.processedCount === 1 ? '' : 'es'}
        </div>
      </div>

      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Weighted Dress-Out %
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-sage)]">
          {procSummary.averageDressOutPercent !== null
            ? `${procSummary.averageDressOutPercent.toFixed(1)}%`
            : 'N/A'}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          {procSummary.totalDressedWeightGrams > 0
            ? `${formatWeight(procSummary.totalDressedWeightGrams, weightUnit)} dressed`
            : 'Log live & dressed weights'}
        </div>
      </div>

      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Pelts Saved
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums">
          {procSummary.totalPelts}
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)] truncate">
          {Object.entries(procSummary.peltGradeCounts)
            .map(([grade, count]) => `${grade}: ${count}`)
            .join(' · ') || 'No pelt grades yet'}
        </div>
      </div>

      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Meat + Pelt Value
        </div>
        <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[var(--workspace-sage)]">
          <span className="privacy-sensitive">
            {formatCurrencyCents(
              procSummary.totalMeatValueCents + procSummary.totalPeltValueCents,
              currencyCode
            )}
          </span>
        </div>
        <div className="text-[11px] text-[var(--workspace-muted)]">
          Processing costs:{' '}
          <span className="privacy-sensitive">{formatCurrencyCents(procSummary.totalProcessingCostCents, currencyCode)}</span>
        </div>
      </div>
    </div>

    {/* Processing Logs List */}
    <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
          Meat &amp; Pelt Processing Logs ({filteredProcessingLogs.length})
        </h2>
        <select
          aria-label="Filter processing status"
          value={procStatusFilter}
          onChange={(e) =>
            setProcStatusFilter(e.target.value as 'all' | ProcessingStatus)
          }
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Processed">Processed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {filteredProcessingLogs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-6 text-center space-y-2">
          <p className="text-xs text-[var(--workspace-muted)]">
            No meat or pelt processing logs recorded for {speciesProfile.name} yet. Track
            scheduled butcher dates, live vs. dressed carcass yields, and pelt grades.
          </p>
          <button
            type="button"
            onClick={() => {
              setProcDraft(makeEmptyProcessingDraft());
              setProcError(null);
              setProcModalOpen(true);
            }}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Schedule or Log Harvest
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredProcessingLogs.map((log) => {
            const pct =
              log.dressOutPercent ??
              calculateDressOutPercent(log.liveWeightGrams, log.dressedWeightGrams);
            const linkedAnimal = log.linkedAnimalId
              ? herdById.get(log.linkedAnimalId)
              : undefined;
            const deleting = deleteLock.isKeyLocked(`proc:${log.id}`);

            return (
              <div
                key={log.id}
                className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[var(--workspace-ink)]">
                      {log.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        log.status === 'Processed'
                          ? 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)]'
                          : log.status === 'Scheduled'
                          ? 'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)]'
                          : 'bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]'
                      }`}
                    >
                      {log.status} · {log.animalCount} head
                    </span>
                    {pct !== undefined && (
                      <span className="px-2 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[10px] font-mono font-bold">
                        {pct.toFixed(1)}% Dress-Out
                      </span>
                    )}
                    {log.peltGrade && (
                      <span className="px-2 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[10px] font-medium">
                        Pelt: {log.peltGrade} ({log.peltCount})
                      </span>
                    )}
                  </div>

                  <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    {log.scheduledDateIso && (
                      <span>Scheduled: {formatReadableDate(log.scheduledDateIso)}</span>
                    )}
                    {log.harvestDateIso && (
                      <span>Harvested: {formatReadableDate(log.harvestDateIso)}</span>
                    )}
                    {log.liveWeightGrams > 0 && (
                      <span>Live: {formatWeight(log.liveWeightGrams, weightUnit)}</span>
                    )}
                    {log.dressedWeightGrams > 0 && (
                      <span>Dressed: {formatWeight(log.dressedWeightGrams, weightUnit)}</span>
                    )}
                    {linkedAnimal && (
                      <button
                        type="button"
                        onClick={() => onOpenAnimal(linkedAnimal.id)}
                        className="underline text-[var(--workspace-sage)]"
                      >
                        {linkedAnimal.name}
                      </button>
                    )}
                  </div>

                  {log.notes && (
                    <p className="text-[11px] text-[var(--workspace-muted)] break-words">
                      {log.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                  <div className="text-right font-mono text-xs tabular-nums">
                    {((log.meatValueCents || 0) > 0 || (log.peltValueCents || 0) > 0) && (
                      <div className="font-bold text-[var(--workspace-sage)]">
                        +
                        <span className="privacy-sensitive">
                          {formatCurrencyCents(
                            (log.meatValueCents || 0) + (log.peltValueCents || 0),
                            currencyCode
                          )}
                        </span>
                      </div>
                    )}
                    {(log.processingCostCents || 0) > 0 && (
                      <div className="text-[11px] text-[var(--workspace-muted)]">
                        Cost: <span className="privacy-sensitive">{formatCurrencyCents(log.processingCostCents, currencyCode)}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProcDraft(processingToDraft(log, weightUnit));
                      setProcError(null);
                      setProcModalOpen(true);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  {confirmDeleteProcId === log.id ? (
                    <ConfirmDeletePrompt
                      message={`Delete the processing log “${log.title}”? The linked animal and its records stay. This cannot be undone.`}
                      busy={deleting}
                      onConfirm={() =>
                        void deleteLock.runKeyLocked(`proc:${log.id}`, async () => {
                          await onDeleteProcessingLog(log.id);
                          setConfirmDeleteProcId(null);
                        })
                      }
                      onCancel={() => setConfirmDeleteProcId(null)}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProcId(log.id)}
                      aria-label={`Delete ${log.title}`}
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

    <section
      aria-label="Cause of loss and morbidity trend summary"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-3"
    >
      <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
        Cause of loss &amp; morbidity trend
      </h2>
      {lossSummary.isEmpty ? (
        <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
          No loss records for {speciesProfile.name} yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="font-semibold text-[var(--workspace-muted)] mb-1">By tag</div>
            <ul className="space-y-0.5">
              {lossSummary.byTag.map((x) => (
                <li key={x.label} className="flex justify-between gap-2">
                  <span>{x.label}</span>
                  <span className="font-mono tabular-nums">{x.count}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-semibold text-[var(--workspace-muted)] mb-1">By season</div>
            <ul className="space-y-0.5">
              {lossSummary.bySeason.map((x) => (
                <li key={x.label} className="flex justify-between gap-2">
                  <span>{x.label}</span>
                  <span className="font-mono tabular-nums">{x.count}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-semibold text-[var(--workspace-muted)] mb-1">By age group</div>
            <ul className="space-y-0.5">
              {lossSummary.byAgeGroup.map((x) => (
                <li key={x.label} className="flex justify-between gap-2">
                  <span>{x.label}</span>
                  <span className="font-mono tabular-nums">{x.count}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-semibold text-[var(--workspace-muted)] mb-1">By cage zone</div>
            <ul className="space-y-0.5">
              {lossSummary.byCageZone.map((x) => (
                <li key={x.label} className="flex justify-between gap-2">
                  <span>{x.label}</span>
                  <span className="font-mono tabular-nums">{x.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  </div>
)}
    </>
  );
}