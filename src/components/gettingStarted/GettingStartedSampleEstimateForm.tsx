/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Getting Started start-mode form: choose an empty workspace, sample herd or import, with sample-size estimate and low-memory refusal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import { Database, Sprout, Upload } from 'lucide-react';
import { CLASSES } from './gettingStartedShared';
import type { GettingStartedModel } from './useGettingStartedScreen';
export function GettingStartedSampleEstimateForm([mode, setMode, sampleOverBudget, estimatesPending, sampleBudget, sampleAnimals, sampleRecords, selected, snapshot, keepOnlySmallSample, tier]: GettingStartedModel) {
  const iconProps = { className: 'w-4 h-4', 'aria-hidden': true };
  const isSample = mode === 'sample'; const isEmpty = mode === 'empty'; const isImport = mode === 'import';
  return (
    <>
            <fieldset className="space-y-2">
              <legend className="sr-only">How should this workspace start?</legend>
              <label className={`flex items-start gap-3 p-3 rounded-xl border min-h-[44px] ${ sampleOverBudget ? 'border-[var(--workspace-border)] opacity-60 cursor-not-allowed' : isSample ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] cursor-pointer' : 'border-[var(--workspace-border)] cursor-pointer' }`} >
                <input type="radio" name="getting-started-mode" value="sample" checked={isSample} disabled={sampleOverBudget || estimatesPending} onChange={() => setMode('sample')} className="mt-0.5 h-4 w-4" />
                <span className="min-w-0">
                  <span className={CLASSES.c}>
                    <Database {...iconProps} /> Explore with a sample herd <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
                      Recommended
                    </span>
                  </span>
                  <span className={CLASSES.b}>
                    {`Explore the app with sample animals. You can remove them any time.${snapshot.animals.length > 0 ? ' Your own herd is untouched.' : ''}`}
                  </span>
                  <span className={CLASSES.b}>
                    {estimatesPending
                      ? 'Calculating sample herd size…'
                      : `${sampleAnimals.toLocaleString()} sample animals · ${sampleRecords.toLocaleString()} sample records across ${selected.length} species.`}
                  </span>
                  {sampleOverBudget && (
                    <span className="block text-[11px] text-[var(--workspace-danger)] mt-1">
                      {sampleBudget.message} This device is Tier {tier}. Keep fewer species, or start
                      empty and add records as you go.
                    </span>
                  )}
                </span>
              </label>
              <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer min-h-[44px] ${ isEmpty ? CLASSES.e : CLASSES.f }`} >
                <input type="radio" name="getting-started-mode" value="empty" checked={isEmpty} onChange={() => setMode('empty')} className="mt-0.5 h-4 w-4" />
                <span className="min-w-0">
                  <span className={CLASSES.c}>
                    <Sprout {...iconProps} /> Add your first animal </span>
                  <span className={CLASSES.b}>
                    Your chosen species and nothing else. Add the animals you keep, one at a time.
                    Nothing is preloaded.
                  </span>
                </span>
              </label>
              <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer min-h-[44px] ${ isImport ? CLASSES.e : CLASSES.f }`} >
                <input type="radio" name="getting-started-mode" value="import" checked={isImport} onChange={() => setMode('import')} className="mt-0.5 h-4 w-4" />
                <span className="min-w-0">
                  <span className={CLASSES.c}>
                    <Upload {...iconProps} /> Import my records </span>
                  <span className={CLASSES.b}>
                    Finish setup and open Import / Export to bring in a backup, a spreadsheet or
                    another file.
                  </span>
                </span>
              </label>
            </fieldset>
            {sampleOverBudget && (
              <div className="space-y-2 rounded-xl border border-[var(--workspace-danger)]/40 bg-[var(--workspace-canvas)] p-3">
                <p className="text-xs font-medium text-[var(--workspace-ink)]">
                  Start with a sample herd that fits this device.
                </p>
                <button
                  type="button"
                  onClick={keepOnlySmallSample}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-center text-left"
                >
                  Keep only the smallest sample herd
                </button>
              </div>
            )}
            <p className={CLASSES.d}>
              You can remove sample data at any time from Home or Settings.
            </p>
    </>
  );
}
