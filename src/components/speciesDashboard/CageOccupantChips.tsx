/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The little animal chips inside a cage row in the Cages & Pens list — each
 * name opens the animal, each × removes it from that cage.
 * PART 2 — FOR AI / DEVELOPERS: Presentational only (IMP-494), carved from the cages list body. The
 * per-animal unassign lock (`cageAssignLock.isKeyLocked('unassign:<id>')`) and the store call stay
 * in the screen, passed in as `isUnassignBusy` and `onUnassign`, so the chips cannot reset state or
 * bypass the lock.
 */

import { X } from 'lucide-react';
import type { Animal } from '../../domain/models';

export interface CageOccupantChipsProps {
  occupants: Animal[];
  cageId: string;
  cageLabel: string;
  isUnassignBusy: (animalId: string) => boolean;
  onOpenAnimal: (animalId: string) => void;
  onUnassign: (cageId: string, animalId: string) => void;
}

export function CageOccupantChips({
  occupants,
  cageId,
  cageLabel,
  isUnassignBusy,
  onOpenAnimal,
  onUnassign,
}: CageOccupantChipsProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--workspace-ink)]">
      {occupants.map((occ) => {
        const unassignBusy = isUnassignBusy(occ.id);
        return (
          <span
            key={occ.id}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2 py-0.5"
          >
            <button
              type="button"
              onClick={() => onOpenAnimal(occ.id)}
              className="font-medium hover:text-[var(--workspace-sage)] hover:underline text-left"
            >
              {occ.name}
              {occ.tattoo ? (
                <span className="font-mono text-[11px] text-[var(--workspace-muted)] ml-1">
                  ({occ.tattoo})
                </span>
              ) : null}
            </button>
            {(
              <button
                type="button"
                disabled={unassignBusy}
                onClick={() => onUnassign(cageId, occ.id)}
                aria-label={`Remove ${occ.name} from ${cageLabel}`}
                title={`Remove ${occ.name} from ${cageLabel}`}
                className="min-h-[24px] min-w-[24px] rounded text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center disabled:opacity-45"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}
