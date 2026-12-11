/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The + Assign menu on a pen card, and the soft over-capacity confirmation it can raise.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `FacilityPenBoard.tsx` so the pen card, its assign menu and its capacity confirmation are
 * separate units. The select, optgroups and alert are the board's original JSX moved verbatim, with the same
 * guards (`onAssignAnimalToCage && candidateAnimals.length > 0`, `pendingConfirm`) and the same handlers.
 */

import { AlertTriangle, UserPlus } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { CageAssignmentCapacityWarning } from '../../domain/alerts';
import type { Animal, CageLocation, SpeciesProfile } from '../../domain/models';
import type { useAsyncKeyedLock } from '../../utils/useAsyncSubmitLock';

export interface PendingCageAssignConfirm {
  cageId: string;
  cageLabel: string;
  animalId: string;
  animalName: string;
  warning: CageAssignmentCapacityWarning;
}

interface FacilityPenAssignmentProps {
  cage: CageLocation;
  speciesProfile: SpeciesProfile;
  onAssignAnimalToCage?: (animalId: string, nextCageLabel: string) => Promise<boolean | void> | void;
  candidateAnimals: Animal[];
  unassignedCandidates: Animal[];
  otherCageCandidates: Animal[];
  actionLock: ReturnType<typeof useAsyncKeyedLock>;
  handleQuickAssign: (cage: CageLocation, animalId: string) => Promise<void>;
  pendingConfirm: PendingCageAssignConfirm | null;
  handleConfirmOverCapacityAssign: () => Promise<void>;
  setPendingCageAssignConfirm: Dispatch<SetStateAction<PendingCageAssignConfirm | null>>;
}

export function FacilityPenAssignment({
  cage,
  speciesProfile,
  onAssignAnimalToCage,
  candidateAnimals,
  unassignedCandidates,
  otherCageCandidates,
  actionLock,
  handleQuickAssign,
  pendingConfirm,
  handleConfirmOverCapacityAssign,
  setPendingCageAssignConfirm,
}: FacilityPenAssignmentProps) {
  return (
    <>
        {/* Quick Occupant Assignment Dropdown */}
        {onAssignAnimalToCage && candidateAnimals.length > 0 && (
          <div className="relative">
            <UserPlus
              className="w-3.5 h-3.5 text-[var(--workspace-muted)] pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <select
              value=""
              disabled={actionLock.isKeyLocked(`assign:${cage.id}`)}
              aria-label={`Assign animal to ${cage.label}`}
              title={`Assign ${speciesProfile.name} to ${cage.label}`}
              onChange={(e) => {
                const picked = e.target.value;
                if (picked) {
                  void handleQuickAssign(cage, picked);
                }
              }}
              className="w-full min-h-[32px] pl-8 pr-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] text-[var(--workspace-ink)] disabled:opacity-55"
            >
              <option value="">
                {actionLock.isKeyLocked(`assign:${cage.id}`)
                  ? 'Assigning...'
                  : '+ Assign...'}
              </option>
              {unassignedCandidates.length > 0 && (
                <optgroup label="Unassigned">
                  {unassignedCandidates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.tattoo ? ` (${a.tattoo})` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              {otherCageCandidates.length > 0 && (
                <optgroup label="Move from another pen">
                  {otherCageCandidates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.tattoo ? ` (${a.tattoo})` : ''} · in {a.cageLocation}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        )}

        {/* IMP-028 Soft Over-Capacity Confirmation */}
        {pendingConfirm && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] px-2.5 py-2 space-y-1.5 text-[11px]"
          >
            <div className="font-semibold text-[var(--workspace-danger)] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{pendingConfirm.warning.headline}</span>
            </div>
            <p className="text-[var(--workspace-ink)]">{pendingConfirm.warning.detail}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={actionLock.isKeyLocked(`assign:${cage.id}`)}
                onClick={() => void handleConfirmOverCapacityAssign()}
                className="min-h-[28px] px-2.5 py-1 rounded-md bg-[var(--workspace-danger)] text-white font-semibold disabled:opacity-55"
              >
                Assign Anyway
              </button>
              <button
                type="button"
                onClick={() => setPendingCageAssignConfirm(null)}
                className="min-h-[28px] px-2.5 py-1 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
    </>
  );
}
