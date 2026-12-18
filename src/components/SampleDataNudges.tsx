/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A gentle reminder about sample animals. Home names each species that has
 * real records beside sample animals; the import/export hub says the backup will include them. Both
 * can be dismissed, and neither ever blocks a save, a load or an export.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational strip over `evaluateSampleDataNudges`. `home` appears only when real records sit
 * beside sample animals; `export` appears whenever sample animals exist. The dismissal is keyed to
 * the current counts, so a later purge or import shows the nudge again.
 */

import { AlertTriangle, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { WorkspaceSnapshot } from '../domain/models';
import { evaluateSampleDataNudges } from '../domain/sampleDataNudges';

interface SampleDataNudgesProps {
  snapshot: WorkspaceSnapshot;
  variant: 'home' | 'export';
  /** Removes every sample animal (the existing sample-data purge). Never required to export. */
  onRemoveSampleAnimals?: (() => void | Promise<void>) | undefined;
  /** Home keeps the warning as one visible compact row without the long demo sentence. */
  compact?: boolean;
}

export function SampleDataNudges({
  snapshot,
  variant,
  onRemoveSampleAnimals,
  compact = false,
}: SampleDataNudgesProps) {
  const nudges = useMemo(() => evaluateSampleDataNudges(snapshot), [snapshot]);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (dismissedKey === nudges.dismissKey) return null;
  if (variant === 'home' && nudges.rows.length === 0) return null;
  if (variant === 'export' && nudges.sampleAnimalCount === 0) return null;

  const runRemove = async () => {
    if (busy || !onRemoveSampleAnimals) return;
    setBusy(true);
    try {
      await onRemoveSampleAnimals();
    } finally {
      setBusy(false);
    }
  };

  const compactHome = variant === 'home' && compact;
  const speciesList = nudges.rows
    .map(
      (row) =>
        `${row.speciesName}: ${row.realRecordCount.toLocaleString()} real record${
          row.realRecordCount === 1 ? '' : 's'
        }, ${row.sampleAnimalCount.toLocaleString()} sample animal${
          row.sampleAnimalCount === 1 ? '' : 's'
        }`
    )
    .join(' · ');

  return (
    <section
      aria-label={variant === 'export' ? 'Sample data in this backup' : 'Sample data beside real records'}
      className={
        compactHome
          ? 'bg-[var(--workspace-surface)] border border-dashed border-[var(--workspace-terracotta)] rounded-xl px-3 py-2 space-y-2'
          : 'bg-[var(--workspace-surface)] border border-dashed border-[var(--workspace-border)] rounded-2xl px-4 py-3 space-y-2'
      }
    >
      <div
        className={
          compactHome
            ? 'flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between'
            : 'flex flex-wrap items-start justify-between gap-2'
        }
      >
        <div className="flex items-start gap-2 min-w-0">
          {variant === 'export' || compactHome ? (
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <Sparkles
              className="w-4 h-4 text-[var(--workspace-sage)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-[var(--workspace-ink)]">
              {variant === 'export'
                ? `${nudges.sampleAnimalCount.toLocaleString()} sample animal${
                    nudges.sampleAnimalCount === 1 ? '' : 's'
                  } will be in this backup`
                : 'Real records sit beside sample animals'}
            </p>
            <p className="text-[11px] text-[var(--workspace-muted)]">
              {variant === 'export'
                ? 'You can still export. Remove the sample animals first if this backup is for your own herd.'
                : speciesList}
            </p>
            {variant === 'home' && !compactHome && (
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Sample data is demo-only — remove it whenever you like. Nothing here is blocked.
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onRemoveSampleAnimals && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void runRemove()}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Remove sample animals
            </button>
          )}
          <button
            type="button"
            aria-label={
              variant === 'export' ? 'Keep sample animals in this backup' : 'Hide this sample-data reminder'
            }
            onClick={() => setDismissedKey(nudges.dismissKey)}
            className="min-h-[36px] px-2 py-1.5 text-[11px] text-[var(--workspace-muted)] underline"
          >
            Dismiss
          </button>
        </div>
      </div>
    </section>
  );
}
