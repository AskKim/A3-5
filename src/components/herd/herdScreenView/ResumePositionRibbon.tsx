/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS
 * One calm line when the app opens again after a call, a camera switch or a dead battery:
 * "Welcome back — we saved where you were." Two buttons pick the place back up or leave it.
 * It never stacks with the waiting-draft banner, and it never changes a saved record.
 *
 * PART 2 — FOR AI / DEVELOPERS
 * Reads the day-long pointer from `sessionPosition.ts` once on mount, offers the route's own
 * resume action (open the animal that was open) and drops the pointer either way. Silently absent
 * when there is no pointer, when a text draft banner is already showing, or when storage is off.
 */

import { useEffect, useState } from 'react';
import {
  clearSessionPosition,
  readSessionPosition,
  registerSessionPositionFlush,
  type SessionPosition,
} from '../../../domain/models/helpers/sessionPosition';
import type { HerdScreenViewState } from './useHerdScreenView';

export function ResumePositionRibbon({ v }: { v: HerdScreenViewState }) {
  const [position, setPosition] = useState<SessionPosition | null>(null);

  useEffect(() => {
    setPosition(readSessionPosition());
  }, []);

  // Keeps the pointer fresh while this screen is open: written when the phone puts the app away.
  const openAnimalId = v.editingAnimal?.id;
  useEffect(() => {
    return registerSessionPositionFlush({
      read: () => ({
        route: 'herd',
        ...(openAnimalId ? { animalId: openAnimalId } : {}),
        scrollTop: typeof window === 'undefined' ? 0 : window.scrollY,
      }),
    });
  }, [openAnimalId]);

  // One banner at a time: a waiting text draft speaks first, and so does an open editor.
  if (!position || v.pendingAnimalDraft || v.showAnimalModal) return null;

  const animal = position.animalId
    ? v.animals.find((item) => item.id === position.animalId)
    : undefined;

  const pickUp = () => {
    if (animal) {
      v.setEditingAnimal(animal);
      v.setShowAnimalModal(true);
    }
    try {
      window.scrollTo({ top: position.scrollTop, behavior: 'auto' });
    } catch {
      // A browser that refuses the scroll just opens at the top.
    }
    clearSessionPosition();
    setPosition(null);
  };

  const dismiss = () => {
    clearSessionPosition();
    setPosition(null);
  };

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs text-[var(--workspace-ink)]"
    >
      <span>
        {animal
          ? `Welcome back — we saved where you were on ${animal.name}.`
          : 'Welcome back — we saved where you were.'}
      </span>
      <span className="flex gap-2">
        <button
          type="button"
          onClick={pickUp}
          className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
        >
          Pick Up Where I Left Off
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] text-xs text-[var(--workspace-ink)]"
        >
          Dismiss
        </button>
      </span>
    </div>
  );
}
