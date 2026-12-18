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
import type { SetupState } from '../domain/onboarding';
import { evaluateSampleDataNudges } from '../domain/sampleDataNudges';

interface SampleDataNudgesProps {
  snapshot: WorkspaceSnapshot;
  variant: 'home' | 'export';
  /** Removes every sample animal (the existing sample-data purge). Never required to export. */
  onRemoveSampleAnimals?: (() => void | Promise<void>) | undefined;
  /** The sample herd's own door on Home, when the herd module is enabled. */
  onOpenSpecies?: ((speciesName: string) => void) | undefined;
  /** Home already computes setup for its empty-state prompt; export leaves this out. */
  sampleSetup?: SetupState | null;
}

export function SampleDataNudges({
  snapshot,
  variant,
  onRemoveSampleAnimals,
  onOpenSpecies,
  sampleSetup,
}: SampleDataNudgesProps) {
  const nudges = useMemo(() => evaluateSampleDataNudges(snapshot), [snapshot]);
  const isExport = variant === 'export';
  const setup = isExport ? null : (sampleSetup ?? null);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (dismissedKey === nudges.dismissKey) return null;

  const runRemove = async () => {
    if (busy || !onRemoveSampleAnimals) return;
    setBusy(true);
    try {
      await onRemoveSampleAnimals();
    } finally {
      setBusy(false);
    }
  };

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

  if (isExport) {
    if (nudges.sampleAnimalCount === 0) return null;
    return (
      <section
        aria-label="Sample data in this backup"
        className="bg-[var(--workspace-surface)] border border-dashed border-[var(--workspace-border)] rounded-2xl px-4 py-3 space-y-2"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-[var(--workspace-ink)]">
                {`${nudges.sampleAnimalCount.toLocaleString()} sample animal${
                  nudges.sampleAnimalCount === 1 ? '' : 's'
                } will be in this backup`}
              </p>
              <p className="text-[11px] text-[var(--workspace-muted)]">
                You can still export. Remove the sample animals first if this backup is for your own herd.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Keep sample animals in this backup"
            onClick={() => setDismissedKey(nudges.dismissKey)}
            className="min-h-[36px] px-2 py-1.5 text-[11px] text-[var(--workspace-muted)] underline"
          >
            Dismiss
          </button>
        </div>
      </section>
    );
  }

  // Home: one compact notice for the sample states; real-only workspaces show nothing here.
  if (nudges.rows.length > 0) {
    const firstSampleSpecies = setup?.sampleSpeciesNames[0];
    return (
      <section
        aria-label="Sample data beside real records"
        className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] rounded-2xl px-4 py-2.5 space-y-1.5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-[var(--workspace-ink)]">
                Real records sit beside sample animals
              </p>
              <p className="text-[11px] text-[var(--workspace-muted)]">{speciesList}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenSpecies && firstSampleSpecies && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onOpenSpecies(firstSampleSpecies)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                Open {firstSampleSpecies} herd
              </button>
            )}
            {onRemoveSampleAnimals && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void runRemove()}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove sample animals
              </button>
            )}
            <button
              type="button"
              aria-label="Hide this sample-data reminder"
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

  if (setup && setup.sampleRecordCount > 0) {
    const speciesCount = setup.sampleSpeciesNames.length;
    const recordWord = setup.sampleRecordCount === 1 ? 'record' : 'records';
    const firstSampleSpecies = setup.sampleSpeciesNames[0];
    return (
      <section
        aria-label="Sample data"
        className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl px-4 py-2.5 space-y-1.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <Sparkles
              className="w-4 h-4 text-[var(--workspace-sage)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-[var(--workspace-ink)]">
                {`Sample data: ${setup.sampleRecordCount.toLocaleString()} ${recordWord} across ${speciesCount} ${speciesCount === 1 ? 'species' : 'species'}`}
              </p>
              <p className="text-[11px] text-[var(--workspace-muted)]">
                {`${setup.sampleAnimalCount.toLocaleString()} sample animal${
                  setup.sampleAnimalCount === 1 ? '' : 's'
                } — demo only, not your own.`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenSpecies && firstSampleSpecies && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onOpenSpecies(firstSampleSpecies)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                Open {firstSampleSpecies} herd
              </button>
            )}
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
              aria-label="Hide this sample-data reminder"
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

  return null;
}
