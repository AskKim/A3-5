/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Shared class strings, memo scope types, screen fields and field length helper for the Species Memo screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
export const CLASSES = {
  a: 'border border-[var(--workspace-border)]',
  b: 'bg-[var(--workspace-surface)]',
  c: 'bg-[var(--workspace-canvas)]',
  d: 'hover:bg-[var(--workspace-subtle)]',
  e: 'text-[var(--workspace-muted)]',
  f: 'text-[var(--workspace-ink)]',
  g: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]',
  h: 'min-h-8 min-w-8 px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1 shrink-0',
  i: 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]',
  j: 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]',
  k: 'text-xs text-[var(--workspace-muted)]',
  l: 'w-3.5 h-3.5',
  m: 'w-4 h-4',
  n: 'hidden sm:inline',
  o: 'flex items-center gap-1.5',
  p: 'min-h-8 px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]',
  q: '__all-species-memo__',
  r: '__all-species__',
};
import type { FeedBatch, SpeciesProfile } from '../../domain/models';
export type MemoScope = 'species' | 'all';
export interface SpeciesMemoScreenFields {
  speciesProfile: SpeciesProfile; onSaveMemo: (speciesId: string, memoText: string, options?: { silent?: boolean }) => Promise<boolean | void> | boolean | void;
  onBackToHub: () => void; onOpenJournal?: () => void;
  /** Every species pad offered in the scope dropdown, beside the All species entry. */
  speciesProfiles?: readonly Pick<SpeciesProfile, 'id' | 'name'>[];
  /** Which pad is showing: the active species pad or the shared All species pad. */
  memoScope?: MemoScope;
  /** Called with 'all' or a species name when the scope dropdown changes. */
  onSelectMemoScope?: (scope: 'all' | string) => void; allSpeciesMemoText?: string; allSpeciesMemoUpdatedAt?: string;
  /** Feed batches for the active species, used by the feed-run list action. */
  feedBatches?: readonly FeedBatch[];
  onUpdateSettings?: (patch: { allSpeciesMemoText: string; allSpeciesMemoUpdatedAt: string }, options?: { silent?: boolean }) => Promise<unknown> | void;
}
export function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return !remaining
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}
