/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-120, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_120: ImprovementProse = {
  summary: 'The rename is complete rather than cosmetic: `TechyStuffScreen.tsx` → `DevelopmentScreen.tsx`, `TechyStuffErrorBoundary.tsx` → `DevelopmentErrorBoundary.tsx`, `domain/techyStuffGuardrails.ts` → `domain/developmentGuardrails.ts` (test included), `onOpenTechyStuff` → `onOpenDevelopment`, `onBackToTechyStuff` → `onBackToDevelopment`, and the `techyStuff` route key → `development` across the route table, `WorkspaceRoute`, the settings launcher and the isolated boundary mounts. The crash-dump filename became `pedigree-development-fault-*.txt`. Registry text, rationales, the extraction inventory and the generated docs were rewritten to match, and `src/App.tsx`’s boot-entry checksum was regenerated again in the same commit. One fallout fix: the OPFS multi-vault restore test legitimately takes ~6s in a full parallel suite, so `vitest.config.ts` now sets a 15s test timeout instead of letting a slow machine fail the build.',
  userIntent: 'Renaming only the labels left the old settings-section name everywhere else — file names, component names, prop names, the route key, the guardrails module and the crash-dump filename — so the codebase still called the page by the wrong name.',
  restorePlaybook: [
    'The page, its files and its route key are all “development”; only historical changelog prose may still name the old section.',
    'Any rename touching `src/App.tsx` must regenerate its boot-entry checksum in the same commit.',
  ],
};
