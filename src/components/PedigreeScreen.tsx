/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree explorer: browse three to eight generations of ancestry for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 3- to 8-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 3/4/5/6-gen depth selector
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 */

import type { PedigreeScreenProps } from './pedigree/pedigreeTypes';
import { usePedigreeScreenBindings } from './pedigree/usePedigreeScreenBindings';
import { PedigreeControlsPanel } from './pedigree/PedigreeControlsPanel';
import { PedigreeCanvas } from './pedigree/PedigreeCanvas';
import { PedigreeBreadcrumb } from './pedigree/PedigreeBreadcrumb';
import { PedigreeOffspringStrip } from './pedigree/PedigreeOffspringStrip';
import { PedigreeFounderAnalytics } from './pedigree/PedigreeFounderAnalytics';
import { PedigreeLinkParentDialog } from './pedigree/PedigreeLinkParentDialog';
import { BlankTemplatePrintPreview } from './pedigree/BlankTemplatePrintPreview';
import { PedigreeEmptyState } from './pedigree/PedigreeEmptyState';

/**
 * PART 2 — FOR AI / DEVELOPERS: the pedigree route is a composition shell. Every hook, handler, memo,
 * ref and lock lives in `pedigree/usePedigreeScreenBindings`; every render region lives in a panel
 * under `pedigree/`, each taking a Pick of the same bindings. This file decides only which regions
 * appear and in what order.
 */
export function PedigreeScreen(props: PedigreeScreenProps) {
  const bindings = usePedigreeScreenBindings(props);

  if (!bindings.subject) {
    return (
      <>
        <PedigreeEmptyState {...bindings} />
        <BlankTemplatePrintPreview {...bindings} />
      </>
    );
  }

  return (
    <div className="space-y-4">
      {/* The controls come first at every width, so the subject name, Gen buttons and export buttons
          are on screen before the chart. */}
      <PedigreeControlsPanel {...bindings} />
      <PedigreeCanvas {...bindings} />
      <PedigreeBreadcrumb {...bindings} />
      <PedigreeOffspringStrip {...bindings} />
      <PedigreeFounderAnalytics {...bindings} />
      <PedigreeLinkParentDialog {...bindings} />
      <BlankTemplatePrintPreview {...bindings} />
    </div>
  );
}
