/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Database, Sprout, Upload } from 'lucide-react';
import { CLASSES } from './gettingStartedShared';
import type { GettingStartedModel } from './useGettingStartedScreen';
export function GettingStartedSampleEstimateForm(m: GettingStartedModel) {
  const { mode, setMode, sampleOverBudget, estimatesPending, sampleBudget, sampleAnimals, sampleRecords, selected, snapshot, keepOnlySmallSample, tier } = m;
  return (
    <>
            <fieldset className="space-y-2">
              <legend className="sr-only">How should this workspace start?</legend>
              <label className={`flex items-start gap-3 p-3 rounded-xl border min-h-[44px] ${ sampleOverBudget ? 'border-[var(--workspace-border)] opacity-60 cursor-not-allowed' : mode === 'sample' ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] cursor-pointer' : 'border-[var(--workspace-border)] cursor-pointer' }`} >
                <input type="radio" name="getting-started-mode" value="sample" checked={mode === 'sample'} disabled={sampleOverBudget || estimatesPending} onChange={() => setMode('sample')} className="mt-0.5 h-4 w-4" />
                <span className="min-w-0">
                  <span className={CLASSES.SHARED_CLASS_3}>
                    <Database className="w-4 h-4" aria-hidden="true" /> Explore with a sample herd <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
                      Recommended
                    </span>
                  </span>
                  <span className={CLASSES.SHARED_CLASS_2}>
                    {`Explore the app with sample animals. You can remove them any time.${snapshot.animals.length > 0 ? ' Your own herd is untouched.' : ''}`}
                  </span>
                  <span className={CLASSES.SHARED_CLASS_2}>
                    {estimatesPending
                      ? 'Calculating sample herd size…'
                      : `${sampleAnimals.toLocaleString()} sample animals · ${sampleRecords.toLocaleString()} sample records across ${selected.length} species.`}
                  </span>
                  {sampleOverBudget && (
                    <span className="block text-[11px] text-[var(--workspace-danger)] mt-1">
                      {sampleBudget.message} This device is Tier {tier}. Keep fewer species, or start
                      empty and add records as you go.
                      <button type="button" onClick={(event) => { event.preventDefault(); keepOnlySmallSample(); }} className="block mt-0.5 underline font-semibold min-h-[24px] text-left" >
                        Keep only the smallest sample herd
                      </button>
                    </span>
                  )}
                </span>
              </label>
              <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer min-h-[44px] ${ mode === 'empty' ? CLASSES.SHARED_CLASS_5 : CLASSES.SHARED_CLASS_6 }`} >
                <input type="radio" name="getting-started-mode" value="empty" checked={mode === 'empty'} onChange={() => setMode('empty')} className="mt-0.5 h-4 w-4" />
                <span className="min-w-0">
                  <span className={CLASSES.SHARED_CLASS_3}>
                    <Sprout className="w-4 h-4" aria-hidden="true" /> Add your first animal </span>
                  <span className={CLASSES.SHARED_CLASS_2}>
                    Your chosen species and nothing else. Add the animals you keep, one at a time.
                    Nothing is preloaded.
                  </span>
                </span>
              </label>
              <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer min-h-[44px] ${ mode === 'import' ? CLASSES.SHARED_CLASS_5 : CLASSES.SHARED_CLASS_6 }`} >
                <input type="radio" name="getting-started-mode" value="import" checked={mode === 'import'} onChange={() => setMode('import')} className="mt-0.5 h-4 w-4" />
                <span className="min-w-0">
                  <span className={CLASSES.SHARED_CLASS_3}>
                    <Upload className="w-4 h-4" aria-hidden="true" /> Import my records </span>
                  <span className={CLASSES.SHARED_CLASS_2}>
                    Finish setup and open Import / Export to bring in a backup, a spreadsheet or
                    another file.
                  </span>
                </span>
              </label>
            </fieldset>
            <p className={CLASSES.SHARED_CLASS_4}>
              You can remove sample data at any time from Home or Settings.
            </p>
    </>
  );
}
