/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Printable binder empty-scope notice when the selected scope holds no animals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/binderSections.ts` (R10(a), fifth file); the barrel re-exports `buildBinderEmptyDossierFallback`.
 */

import { escapeSafeHtml as escapeHtml } from '../inputSanitization';
import type { BinderSectionContext } from './types';

/** The notice printed when the selected scope holds no animals. */
export function buildBinderEmptyDossierFallback(ctx: BinderSectionContext): string {
  const { options, sp, includedAnimals, archivedAnimals } = ctx;
  return includedAnimals.length === 0
      ? `<section class="binder-page">
          <div class="sub-card">
            <div class="sub-card-title">No Animal Dossiers Selected</div>
            <p class="empty-msg">
              There are currently no ${options.includeArchived ? '' : 'active '}${escapeHtml(sp.name)} animals in the selected binder scope.
              ${!options.includeArchived && archivedAnimals.length > 0 ? `Enable <strong>Include Archived / Sold / Deceased</strong> in the Binder toolbar to print ${archivedAnimals.length} historical animal record${archivedAnimals.length === 1 ? '' : 's'}.` : ''}
            </p>
          </div>
        </section>`
      : '';
}

