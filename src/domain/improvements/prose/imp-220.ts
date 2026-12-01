/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-220, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_220: ImprovementProse = {
  summary: 'Renames `src/domain/barnBinder.ts` to `src/domain/binder.ts` with `BinderColorMode`, `BinderOptions`, `buildDefaultBinderOptions`, `buildBinderFileName` and `generateSpeciesBinderHtml`, and moves `barnBinder.test.ts` to `binder.test.ts`. The exporter id goes from `barn-binder-htm` to `binder-htm` and its label from "Printable Herd & Barn Binder" to "Printable Binder"; the printed cover and footer, automatic ZIP README lines, backup toasts, hub copy, preview titles and the default print-preview filename (`binder.htm`) say "Binder" as well. Generated files stay under the existing `binder/*.htm` archive path and the printed heading keeps its species name. The `BarnSettings` / `barnName` store, "Barn Color Picker", "Barn Section" and "Barn / Rabbitry Name" labels are deliberately untouched: those are field names from the barn store, which is still to be renamed as its own piece of work.',
  userIntent: 'The owner is stripping their own content out of the codebase so the framework can eventually be published on its own. The printable export was still called the "Barn Binder", a name built from a livestock word, so it comes down to plain "Binder" in the code and on screen.',
  restorePlaybook: [
    'Keep the printed document, its exporter and its module on the same word: a "Binder" that still imports `barnBinder` is the content leak this entry removes.',
    'The `barn` / `Barn` left in this area belongs to settings — `barnName`, `BarnSettings`, "Barn Section", "Barn Color Picker" — and moves only with the barn-store rename, never by a blanket search-and-replace over binder output.',
    'Build the filename through `buildBinderFileName`; the archive path stays `binder/*.htm` and takes no product or content prefix.',
  ],
};
