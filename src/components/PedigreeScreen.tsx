/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree explorer: browse five to eight generations of ancestry for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 5- to 8-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 3/4/5/6-gen depth selector
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 */

import { useSyncExternalStore } from 'react';
import {
  PHONE_TREE_VIEWPORT_MAX_WIDTH,
  type PedigreeScreenProps,
} from './pedigree/pedigreeTypes';
import { usePedigreeScreenBindings } from './pedigree/usePedigreeScreenBindings';
import { PedigreeControlsPanel } from './pedigree/PedigreeControlsPanel';
import { PedigreeCanvas } from './pedigree/PedigreeCanvas';
import { PedigreeBreadcrumb } from './pedigree/PedigreeBreadcrumb';
import { PedigreeOffspringStrip } from './pedigree/PedigreeOffspringStrip';
import { PedigreeFounderAnalytics } from './pedigree/PedigreeFounderAnalytics';
import { PedigreeLinkParentDialog } from './pedigree/PedigreeLinkParentDialog';
import { BlankTemplatePrintPreview } from './pedigree/BlankTemplatePrintPreview';
import { PedigreeEmptyState } from './pedigree/PedigreeEmptyState';

/** Phone width is the same 640 px line the opening zoom uses (`PHONE_TREE_VIEWPORT_MAX_WIDTH`). */
const PHONE_ORDER_QUERY = `(max-width: ${PHONE_TREE_VIEWPORT_MAX_WIDTH - 0.02}px)`;

function phoneOrderMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  return window.matchMedia(PHONE_ORDER_QUERY);
}

function subscribeToPhoneOrder(onChange: () => void): () => void {
  const media = phoneOrderMediaQuery();
  if (!media) return () => {};
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }
  media.addListener(onChange);
  return () => media.removeListener(onChange);
}

function readPhoneOrder(): boolean {
  return phoneOrderMediaQuery()?.matches ?? false;
}

/**
 * PART 2 — FOR AI / DEVELOPERS: the pedigree route is a composition shell. Every hook, handler, memo,
 * ref and lock lives in `pedigree/usePedigreeScreenBindings`; every render region lives in a panel
 * under `pedigree/`, each taking a Pick of the same bindings. This file decides only which regions
 * appear and in what order.
 */
export function PedigreeScreen(props: PedigreeScreenProps) {
  const bindings = usePedigreeScreenBindings(props);
  const phoneLayout = useSyncExternalStore(subscribeToPhoneOrder, readPhoneOrder, () => false);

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
      {/* At phone width the tree is the first block and the controls follow it (C11): the screen's
          one job is ancestry. Desktop keeps the controls above the chart. */}
      {phoneLayout ? (
        <>
          <PedigreeCanvas {...bindings} />
          <PedigreeControlsPanel {...bindings} />
        </>
      ) : (
        <>
          <PedigreeControlsPanel {...bindings} />
          <PedigreeCanvas {...bindings} />
        </>
      )}
      <PedigreeBreadcrumb {...bindings} />
      <PedigreeOffspringStrip {...bindings} />
      <PedigreeFounderAnalytics {...bindings} />
      <PedigreeLinkParentDialog {...bindings} />
      <BlankTemplatePrintPreview {...bindings} />
    </div>
  );
}
