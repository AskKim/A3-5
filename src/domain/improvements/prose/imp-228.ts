/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-228, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_228: ImprovementProse = {
  summary: 'The Evans printable was the last document export that assembled its download name inline in `src/domain/exporters/registry.ts` — a template plus a registry-local `sanitizeFileSlug` — while the printable binder and the shareable card each export `buildBinderFileName` / `buildShareablePedigreeCardFileName` from the module that owns the document. `src/domain/syncAndExports.ts` now exports `buildEvansPedigreeFileName(subject, generations, dateSlug?)` beside its generator and on the same shape: the optional date slug makes it deterministic in tests the way `buildBinderFileName` already does, the depth is normalized before it reaches the name, and the produced name is unchanged for every existing case (`pedigree-dzy-42-3gen-2026-11-16.htm`). The slug source now matches the card builder — tattoo, then name, then animal id, then `animal` — so a subject with neither tattoo nor name keeps a stable file name instead of the literal fallback. Output correctness is still unproven: there is no real Evans sample, and the owner is testing the export separately.',
  userIntent: 'The owner asked for the Evans naming convention to be fixed, leaving the output verification for another day.',
  restorePlaybook: [
    'Every document generator owns its own `build<Document>FileName` helper and takes an optional date slug (`buildBinderFileName`, `buildShareablePedigreeCardFileName`, and now `buildEvansPedigreeFileName`). Add the next one the same way rather than templating it inside the exporter registry.',
    'File-name slugs follow the card builder order: tattoo, then name, then id, then a literal fallback. Keep that order so the same animal produces the same name across documents.',
    'The Evans output itself is still unverified against a real exported file; its markup assertions prove self-consistency only.',
  ],
};
