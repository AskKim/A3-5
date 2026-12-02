/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one place that maps a bid status to the tint its pill wears.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574) so the show cards and the
 * header can both call it; a pure `switch` over the status, no state and no formatting change.
 */
import type { JudgeBidStatus } from '../../domain/models';

export function getBidStatusToneClass(status: JudgeBidStatus): string {
  switch (status) {
    case 'Contracted':
    case 'Completed':
    case 'Bid Accepted':
      return 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]';
    case 'Declined':
    case 'Cancelled':
      return 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-ink)]';
    default:
      return 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]';
  }
}
