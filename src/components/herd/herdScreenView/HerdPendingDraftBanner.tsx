/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The banner that offers to reopen a waiting animal editor draft.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders when a pending draft exists and the editor and sample ask are closed.
 */

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdPendingDraftBanner({ v }: { v: HerdScreenViewState }) {
const { showAnimalModal, pendingAnimalDraft, showSampleBeforeAdd, openPendingAnimalDraft } = v;
return (<>
{pendingAnimalDraft && !showAnimalModal && !showSampleBeforeAdd && (
<div
role="status"
className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs text-[var(--workspace-ink)]"
  >
<span>
{pendingAnimalDraft.name
? `Draft waiting: ${pendingAnimalDraft.name} (${pendingAnimalDraft.species}).`
: `Draft waiting for your ${pendingAnimalDraft.species}.`}
</span>
<button
type="button"
onClick={openPendingAnimalDraft}
className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
    >
      Open draft
</button>
</div>
)}
</>);
}
