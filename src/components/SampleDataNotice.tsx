/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sample-data strip: how much sample data is in the workspace, one click to
 * load a sample herd, and one click to remove every sample record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sample data notice (`SampleDataNotice`), shared by Home and Settings.
 *
 * Sample rows are the built-in `seed-` entities. They are never pre-populated any more, but a keeper
 * who explored them must always be able to see how much is left and clear it in one action — that
 * visibility is what stops sample records and real records being silently mixed.
 *
 * Removal is a two-step confirmation that names the computed counts, and it is explicitly not the
 * typed factory-wipe phrase: removing sample data does not destroy the keeper's own records, and the
 * copy says so. Every count is computed from the snapshot at render time.
 */

import { Database, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { countSpeciesTestingRecords, type WorkspaceSnapshot } from '../domain/models';
import { evaluateSetupState } from '../domain/onboarding';

interface SampleDataNoticeProps {
  snapshot: WorkspaceSnapshot;
  /** `home` is a full strip; `settings` adds the per-species breakdown. */
  variant?: 'home' | 'settings';
  onRemoveAllSampleData?: () => void | Promise<void>;
  /** Removes one species' sample rows; every row gets its own button beside "Remove all". */
  onRemoveSpeciesSampleData?: (speciesName: string) => void | Promise<void>;
  onLoadSampleData?: (speciesNames: string[]) => void | Promise<void>;
}

export function SampleDataNotice({
  snapshot,
  variant = 'home',
  onRemoveAllSampleData,
  onRemoveSpeciesSampleData,
  onLoadSampleData,
}: SampleDataNoticeProps) {
  /** `'all'`, one species name, or `null` when no confirmation is open. */
  const [confirming, setConfirming] = useState<'all' | string | null>(null);
  /** The confirmation panel can sit below a long per-species list; bring it into view when it opens. */
  const confirmRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (confirming !== null) confirmRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [confirming]);
  const [busy, setBusy] = useState(false);
  const setup = useMemo(() => evaluateSetupState(snapshot), [snapshot]);

  /**
   * Species that have a profile but no sample records yet — the only thing "Explore more" can add.
   *
   * Computed at render instead of inside the click so the button is not offered when there is
   * nothing left to load: pressing it there ended in "Choose at least one species", an error with
   * no species control on this surface to satisfy.
   */
  const missingSampleSpecies = useMemo(() => {
    const withSamples = new Set(setup.sampleSpeciesNames.map((name) => name.trim().toLowerCase()));
    return snapshot.speciesProfiles
      .filter((profile) => !withSamples.has(profile.name.trim().toLowerCase()))
      .map((profile) => profile.name);
  }, [setup.sampleSpeciesNames, snapshot.speciesProfiles]);

  const perSpecies = useMemo(
    () =>
      snapshot.speciesProfiles
        .map((sp) => ({ name: sp.name, count: countSpeciesTestingRecords(snapshot, sp.name) }))
        .filter((row) => row.count > 0),
    [snapshot]
  );

  const run = async (action: () => void | Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  };

  if (setup.sampleRecordCount > 0) {
    const speciesCount = setup.sampleSpeciesNames.length;
    return (
      <section
        aria-label="Sample data"
        className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl px-4 py-3 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[var(--workspace-sage)] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--workspace-ink)]">
                Sample data: {setup.sampleRecordCount.toLocaleString()} records across{' '}
                {speciesCount} {speciesCount === 1 ? 'species' : 'species'}
              </p>
              <p className="text-[11px] text-[var(--workspace-muted)]">
                {setup.sampleAnimalCount.toLocaleString()} sample animals. These are demo records, not
                your own — remove them whenever you like.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onLoadSampleData && missingSampleSpecies.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void run(() => onLoadSampleData(missingSampleSpecies))}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                Explore more
              </button>
            )}
            {onRemoveAllSampleData && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming('all')}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta)] text-white text-[11px] font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove all sample data
              </button>
            )}
          </div>
        </div>

        {(variant === 'settings' || onRemoveSpeciesSampleData) && perSpecies.length > 0 && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--workspace-muted)]">
            {perSpecies.map((row) => (
              <li key={row.name} className="inline-flex items-center gap-1.5">
                <span>
                  {row.name}: {row.count.toLocaleString()}
                </span>
                {onRemoveSpeciesSampleData && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirming(row.name)}
                    aria-label={`Remove ${row.name} sample data`}
                    className="min-h-[24px] px-1.5 py-0.5 rounded-md border border-[var(--workspace-terracotta)]/60 text-[var(--workspace-terracotta)] font-semibold hover:bg-[var(--workspace-terracotta-tint)] disabled:opacity-50"
                  >
                    Remove {row.name} sample data
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {confirming !== null && (
          <div
            ref={confirmRef}
            role="group"
            aria-label="Confirm sample-data removal"
            className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-surface)] p-3 space-y-2 scroll-mt-4"
          >
            <p className="text-xs text-[var(--workspace-ink)]">
              {confirming === 'all'
                ? `Remove ${setup.sampleRecordCount.toLocaleString()} sample records (${setup.sampleAnimalCount.toLocaleString()} sample animals) across ${speciesCount} species? Only sample data is removed — your own and imported records are not touched.`
                : `Remove ${(perSpecies.find((row) => row.name === confirming)?.count ?? 0).toLocaleString()} sample records in ${confirming}? Only sample data is removed — your own and imported records are not touched.`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void run(() =>
                    confirming === 'all'
                      ? onRemoveAllSampleData?.()
                      : onRemoveSpeciesSampleData?.(confirming)
                  )
                }
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-terracotta)] text-white text-xs font-semibold disabled:opacity-50"
              >
                {busy
                  ? 'Removing…'
                  : confirming === 'all'
                    ? 'Remove sample data'
                    : `Remove ${confirming} sample data`}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(null)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (setup.realRecordCount > 0 || setup.sampleAnimalCount > 0) return null;
  if (!onLoadSampleData || snapshot.speciesProfiles.length === 0) return null;

  return (
    <section
      aria-label="Sample data"
      className="bg-[var(--workspace-surface)] border border-dashed border-[var(--workspace-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-start gap-2 min-w-0">
        <Database className="w-4 h-4 text-[var(--workspace-muted)] mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs text-[var(--workspace-muted)]">
          Trying things out? Load a sample herd to explore the screens — it is labelled and removable
          in one click.
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          void run(() => onLoadSampleData(snapshot.speciesProfiles.map((sp) => sp.name)))
        }
        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
      >
        Load a sample herd
      </button>
    </section>
  );
}
