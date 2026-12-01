/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-309, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_309: ImprovementProse = {
  summary: 'The chart moves to `ModuleReferenceScreen` on its own `modules` route, opened from a third Admin tool card; Admin drops the two module tables plus the hide-behaviour and legend blocks and keeps only its doors. The new page prints the same chart from `buildAdminModuleChart()` and adds a jump bar that scrolls to either group in place, so the summary line keeps counting the whole registry instead of a filtered view. `modules` is registered as a framework module owned by `admin` (`MODULE_OWNERS`), so hiding the owner toolkit still takes every screen at once, and the Admin copy names the third screen it owns. `src/App.tsx` gained one lazy route and lost a footer hint, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated in the same change. The new lazy chunk re-rolled placement around `domain/animalConflicts` and produced an `animalConflicts <-> domain-foundations` cycle the ratchet rejected; grouping that file into `domain-foundations` where `dataHealthCheck` already sits fixed it, and the ratchet tightened: 113 chunks, 642 → 637 static edges, 22 → 21 cycles, boot 31 → 30 chunks at 1,219 KiB, with the stale `animalConflicts <-> domain-foundations <-> index` allowlist row and its boot-list entry deleted.',
  userIntent: 'The owner asked for the module chart to leave the Admin page and become a page of its own, linked from the Admin tool list, with a quick jump to the framework and content halves — the Admin page was carrying a full registry table it could not read as a tool list.',
  restorePlaybook: [
    'Admin stays a list of doors: a new operator surface is a card that opens an existing screen, never a table rendered in place.',
    'A page owned by the admin cluster is registered in `FRAMEWORK_MODULE_IDS` and listed in `MODULE_OWNERS` as `admin`, so one word still hides the whole toolkit.',
    'The module chart reads `buildAdminModuleChart()` only; the copy for a module lives in `@app/adminModuleReference`, where the compiler requires an entry per registered id.',
  ],
};
