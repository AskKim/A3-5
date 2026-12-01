/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-145, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_145: ImprovementProse = {
  summary: '`scripts/audit-layers.ts` now counts component→storage runtime imports (type-only imports are erased, so they are exempt) and checks them against `scripts/ui-storage-coupling-budget.json`, a burn-down ledger that may only shrink: a new edge fails the audit, and a cleared edge must be pruned. `scripts/layer-allowlist.json` stays empty, so no legacy exception list was introduced. The counted baseline is 50 edges across 24 component files, and `PWAInstallButton`/`OfflineIndicator` now read `useInstallPromptPort()` from `src/app/ports/installPrompt.tsx`, which owns the storage import and can be replaced through `InstallPromptPortProvider` in a test.',
  userIntent: 'The modularity handoff requires the layer checks to cover components and storage, but nothing measured how many UI files still load a storage module at runtime, so the UI decoupling milestone had no denominator and could regress silently. The install button and offline banner were also the simplest example of a presentational header component reaching into `src/storage/storageProtection` for the PWA prompt and connectivity.',
  restorePlaybook: [
    'A component that needs storage behaviour takes an `@app/ports/*` capability (context hook with a browser default plus a provider) or a narrow prop — never a direct `../storage/*` import.',
    'Type-only imports from storage are allowed: they are erased at compile time and create no runtime edge.',
    'After migrating a seam run `npx tsx scripts/audit-layers.ts --write-ui-budget` so the ledger records the smaller set; never edit the budget upward.',
  ],
};
