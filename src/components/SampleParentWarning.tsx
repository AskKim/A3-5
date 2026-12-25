/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one warning shown whenever a sample parent is chosen: the animal,
 * pairing offspring or kits will be sample data too.
 * PART 2 — FOR AI / DEVELOPERS: Shared by the animal editor, quick-add, pairing logger and litter
 * registration so every creation door says the same thing in the same words.
 */

import { AlertTriangle } from 'lucide-react';

/** True when the id names an animal that belongs to the sample data set. */
export function isSampleParentId(id: string, sampleManagedIds: ReadonlySet<string>): boolean {
  return Boolean(id) && sampleManagedIds.has(id);
}

const WHO = { animal: 'this animal', offspring: 'the offspring', kits: 'these kits' } as const;
const KEEP = { animal: 'save it', offspring: 'keep them', kits: 'save them' } as const;

export function SampleParentWarning({ subject = 'animal' }: { subject?: keyof typeof WHO }) {
  const who = WHO[subject];
  return (
    <div
      role="alert"
      data-testid="sample-parent-warning"
      className="mt-3 p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border-2 border-[var(--workspace-terracotta)] text-xs flex gap-2.5"
    >
      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">Sample parent selected — {who} will be sample data too</p>
        <p>Remove the sample parent to {KEEP[subject]} as your own.</p>
      </div>
    </div>
  );
}
