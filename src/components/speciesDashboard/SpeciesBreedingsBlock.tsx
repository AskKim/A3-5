/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Upcoming Births & Active Pairings" card on the species hub — each
 * active pairing, its due date and the button that shifts stale post-birth chores.
 * PART 2 — FOR AI / DEVELOPERS: Presentational only (IMP-492). The screen still owns the reorder
 * controls, the per-breeding recalc lock and the store call, passed in as `reorderControls`,
 * `isRecalculating` and `onRecalculatePostBirth`, so the lock still blocks a double submit.
 */

import type { HTMLAttributes, ReactNode } from 'react';
import { GripVertical, Loader2, Pencil, RefreshCw } from 'lucide-react';
import {
  formatBreedingStatusForSpecies,
  formatReadableDate,
  type Animal,
  type BreedingRecord,
  type SpeciesProfile,
} from '../../domain/models';
import { listBreedingLitterKits } from '../../domain/animalConflicts';
import { formatPairingLabel } from '../../domain/pairingLabel';
import { SaveFailureNotice } from '../SaveFailureNotice';

export interface SpeciesBreedingsBlockProps {
  blockKey: string;
  dragProps: HTMLAttributes<HTMLElement>;
  cardClass: string;
  index: number;
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  activeGestations: BreedingRecord[];
  hasAnyBreedings: boolean;
  stalePostBirthByBreedingId: Map<string, number>;
  isRecalculating: (breedingId: string) => boolean;
  onRecalculatePostBirth: (breedingId: string) => void;
  onEditBreeding: (breedingId: string) => void;
  onOpenBreedingLab: () => void;
  reorderControls: ReactNode;
}

export function SpeciesBreedingsBlock({
  blockKey,
  dragProps,
  cardClass,
  index,
  speciesProfile,
  animals,
  activeGestations,
  hasAnyBreedings,
  stalePostBirthByBreedingId,
  isRecalculating,
  onRecalculatePostBirth,
  onEditBreeding,
  onOpenBreedingLab,
  reorderControls,
}: SpeciesBreedingsBlockProps) {
  return (
    <section key={blockKey} {...dragProps} className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-1.5 min-w-0">
          <span
            title="Drag block to reorder"
            className="text-[var(--workspace-muted)] cursor-grab active:cursor-grabbing hidden sm:inline-flex mt-1 shrink-0"
            aria-hidden="true"
          >
            <GripVertical className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-lg font-semibold break-words whitespace-normal">
                Upcoming {speciesProfile.birthEventLabel}s &amp; Active Pairings
              </h2>
              <span className="text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums shrink-0">
                #{index + 1}
              </span>
            </div>
            <p className="text-xs text-[var(--workspace-muted)]">
              Calculated from {speciesProfile.gestationDays}-day {speciesProfile.name}{' '}
              gestation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {reorderControls}
          <button
            type="button"
            onClick={onOpenBreedingLab}
            className="min-h-[38px] max-w-full px-3.5 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
          >
            Open Breeding Record
          </button>
        </div>
      </div>

      {activeGestations.length === 0 ? (
        <p className="text-sm text-[var(--workspace-muted)] py-2">
          {hasAnyBreedings
            ? `No active ${speciesProfile.name.toLowerCase()} pairings right now — none are open. Open Breeding Record to log a new pairing.`
            : `No ${speciesProfile.name.toLowerCase()} pairings logged yet. Open Breeding Record to log the first pairing.`}
        </p>
      ) : (
        <>
          <div className="divide-y divide-[var(--workspace-border)]">
          {activeGestations.map((b) => {
            const staleCount = stalePostBirthByBreedingId.get(b.id) ?? 0;
            const pairingLabel = formatPairingLabel(b.damName, b.sireName);
            const kitCount = listBreedingLitterKits(b, animals).length;
            return (
              <div key={b.id} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
                <button
                  type="button"
                  onClick={() => onEditBreeding(b.id)}
                  aria-label={`Edit pairing ${pairingLabel} in the pairing logger`}
                  className="block w-full text-left rounded-lg -mx-2 px-2 py-1 hover:bg-[var(--workspace-subtle)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="font-medium text-sm">{pairingLabel}</div>
                    <span className="text-xs font-mono tabular-nums text-[var(--workspace-sage)] font-medium">
                      {formatBreedingStatusForSpecies(b.status, speciesProfile)} · COI{' '}
                      {b.projectedCoiPercent.toFixed(2)}%
                    </span>
                  </div>
                  <div className="text-xs text-[var(--workspace-muted)] font-mono tabular-nums mt-1.5">
                    Bred {formatReadableDate(b.bredDateIso)} ·{' '}
                    {b.actualBirthDateIso
                      ? `${speciesProfile.birthEventLabel}: ${formatReadableDate(
                          b.actualBirthDateIso
                        )}`
                      : `Expected ${speciesProfile.birthEventLabel}: ${formatReadableDate(
                          b.expectedDueDateIso
                        )}`}
                    {b.liveCount > 0
                      ? ` · ${b.liveCount} live ${speciesProfile.offspringLabel}s`
                      : ''}
                    {kitCount > 0
                      ? ` · ${kitCount} ${speciesProfile.offspringLabel.toLowerCase()}s in the herd`
                      : ''}
                    {b.palpationResult
                      ? ` · Palpation: ${b.palpationResult}${
                          b.palpationDateIso ? ` (${formatReadableDate(b.palpationDateIso)})` : ''
                        }`
                      : ''}
                  </div>
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onEditBreeding(b.id)}
                    aria-label={`Edit pairing ${pairingLabel}`}
                    className="min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    Edit
                  </button>
                  {staleCount > 0 && (
                    <button
                      type="button"
                      disabled={isRecalculating(b.id)}
                      onClick={() => onRecalculatePostBirth(b.id)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-semibold text-[var(--workspace-ink)] hover:brightness-95 inline-flex items-center gap-1 disabled:opacity-55 whitespace-nowrap"
                    >
                      {isRecalculating(b.id) ? (
                        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                      ) : (
                        <RefreshCw className="w-3 h-3 text-[var(--workspace-sage)]" aria-hidden="true" />
                      )}
                      Shift {staleCount} Post-Birth Task{staleCount === 1 ? '' : 's'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </>
      )}
      <SaveFailureNotice scope="breeding" />
    </section>
  );
}
