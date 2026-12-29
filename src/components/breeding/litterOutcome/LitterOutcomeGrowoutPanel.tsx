/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The growout space estimate panel in the litter outcome dialog: max per pen and the optional sex-count preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `LitterOutcomeModal.tsx`; renders the growout space estimate and its preview inputs.
 */
import type { Dispatch, SetStateAction } from 'react';
import { pluralizeSpeciesLabel } from '../../../domain/models';
import { inkSemibold } from './shared';
import type { LitterOutcomeModalProps } from './shared';

interface LitterOutcomeGrowoutPanelProps {
  outStatus: LitterOutcomeModalProps['outStatus'];
  speciesProfile: LitterOutcomeModalProps['speciesProfile'];
  growoutMaxPerPenId: string;
  growoutMaxPerPenInput: string;
  setGrowoutMaxPerPenInput: Dispatch<SetStateAction<string>>;
  parsedMaxPerPen: number;
  growoutResult: { summaryText: string };
  usingDraftSexes: boolean;
  growoutPreviewMaleId: string;
  previewMaleInput: string;
  setPreviewMaleInput: Dispatch<SetStateAction<string>>;
  parsedPreviewMale: number;
  growoutPreviewFemaleId: string;
  previewFemaleInput: string;
  setPreviewFemaleInput: Dispatch<SetStateAction<string>>;
  parsedPreviewFemale: number;
  growoutPreviewUnknownId: string;
  previewUnknownInput: string;
  setPreviewUnknownInput: Dispatch<SetStateAction<string>>;
  parsedPreviewUnknown: number;
}

export function LitterOutcomeGrowoutPanel({
  outStatus,
  speciesProfile,
  growoutMaxPerPenId,
  growoutMaxPerPenInput,
  setGrowoutMaxPerPenInput,
  parsedMaxPerPen,
  growoutResult,
  usingDraftSexes,
  growoutPreviewMaleId,
  previewMaleInput,
  setPreviewMaleInput,
  parsedPreviewMale,
  growoutPreviewFemaleId,
  previewFemaleInput,
  setPreviewFemaleInput,
  parsedPreviewFemale,
  growoutPreviewUnknownId,
  previewUnknownInput,
  setPreviewUnknownInput,
  parsedPreviewUnknown,
}: LitterOutcomeGrowoutPanelProps) {
  return (
    <>
          {outStatus !== 'Missed' && (
          <section
            aria-label="Growout Space Estimate"
            className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={inkSemibold}>Growout Space Estimate</div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor={growoutMaxPerPenId}
                  className="text-xs font-medium text-[var(--workspace-ink)] whitespace-nowrap"
                >
                  Max per pen
                </label>
                <input
                  id={growoutMaxPerPenId}
                  type="number"
                  min={1}
                  max={999}
                  step={1}
                  inputMode="numeric"
                  value={growoutMaxPerPenInput}
                  onChange={(e) => setGrowoutMaxPerPenInput(e.target.value)}
                  onBlur={() => setGrowoutMaxPerPenInput(String(parsedMaxPerPen))}
                  className="w-20 min-h-11 px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                />
              </div>
            </div>
            <p className="text-sm font-medium text-[var(--workspace-ink)]">
              {growoutResult.summaryText}
            </p>
            <p className="text-xs text-[var(--workspace-muted)]">
              {usingDraftSexes
                ? `Counts come from the ${pluralizeSpeciesLabel(speciesProfile.offspringLabel).toLowerCase()} above. Known ${pluralizeSpeciesLabel(speciesProfile.maleLabel).toLowerCase()}, ${pluralizeSpeciesLabel(speciesProfile.femaleLabel).toLowerCase()}, and unknown-sex ${pluralizeSpeciesLabel(speciesProfile.offspringLabel).toLowerCase()} are counted in separate pens.`
                : 'Optional preview only — nothing here is saved with the litter.'}
            </p>
            {!usingDraftSexes && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label
                    htmlFor={growoutPreviewMaleId}
                    className="block text-xs font-medium text-[var(--workspace-ink)] mb-1"
                  >
                    {pluralizeSpeciesLabel(speciesProfile.maleLabel)}
                  </label>
                  <input
                    id={growoutPreviewMaleId}
                    type="number"
                    min={0}
                    max={999}
                    step={1}
                    inputMode="numeric"
                    value={previewMaleInput}
                    onChange={(e) => setPreviewMaleInput(e.target.value)}
                    onBlur={() => setPreviewMaleInput(String(parsedPreviewMale))}
                    className="w-full min-h-11 px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor={growoutPreviewFemaleId}
                    className="block text-xs font-medium text-[var(--workspace-ink)] mb-1"
                  >
                    {pluralizeSpeciesLabel(speciesProfile.femaleLabel)}
                  </label>
                  <input
                    id={growoutPreviewFemaleId}
                    type="number"
                    min={0}
                    max={999}
                    step={1}
                    inputMode="numeric"
                    value={previewFemaleInput}
                    onChange={(e) => setPreviewFemaleInput(e.target.value)}
                    onBlur={() => setPreviewFemaleInput(String(parsedPreviewFemale))}
                    className="w-full min-h-11 px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor={growoutPreviewUnknownId}
                    className="block text-xs font-medium text-[var(--workspace-ink)] mb-1"
                  >
                    Unknown sex
                  </label>
                  <input
                    id={growoutPreviewUnknownId}
                    type="number"
                    min={0}
                    max={999}
                    step={1}
                    inputMode="numeric"
                    value={previewUnknownInput}
                    onChange={(e) => setPreviewUnknownInput(e.target.value)}
                    onBlur={() => setPreviewUnknownInput(String(parsedPreviewUnknown))}
                    className="w-full min-h-11 px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-sm text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                  />
                </div>
              </div>
            )}
          </section>
          )}
    </>
  );
}
