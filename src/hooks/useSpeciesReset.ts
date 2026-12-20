/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One switch-species reset, so every screen clears its own filters and
 * selections the same way instead of each carrying a slightly different copy.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-switch reset trigger (`src/hooks/useSpeciesReset.ts` — Pedigree content-layer glue kept out
 * of the V4 engine split). Ten screens used to hand-copy the
 * same effect with a different field list each; three suppressed the dependency warning. The hook
 * owns only the trigger, so screens keep their own field list and no suppression is needed.
 */

import { useEffect, useRef } from 'react';

/**
 * Runs a screen's local-state reset whenever the active species changes.
 *
 * Every screen resets a different set of fields, so the caller supplies the reset callback and the
 * hook only owns the trigger — one trigger per screen instead of ten hand-copied effects that drifted
 * apart. The callback is read through a ref, so an inline `() => { setX(...) }` needs no dependency
 * entry and no `eslint-disable` when it captures the current render's values (the pattern that hid
 * stale-dependency bugs in three of the copies).
 *
 * The reset also runs on mount, exactly as the copied effects did.
 */
export function useSpeciesReset(speciesName: string, reset: () => void): void {
  const resetRef = useRef(reset);
  resetRef.current = reset;

  useEffect(() => {
    resetRef.current();
  }, [speciesName]);
}
