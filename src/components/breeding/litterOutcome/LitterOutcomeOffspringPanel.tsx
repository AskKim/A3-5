/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The offspring drafts review: placeholder names, name theme helper, ID and sex rows, and the duplicate ID override in the litter outcome dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `LitterOutcomeModal.tsx`; renders the offspring draft list, name theme helper and tattoo-conflict override.
 */
import type { Dispatch, SetStateAction } from 'react';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import {
  BiologicalSex,
  formatSexForSpecies,
  pluralizeSpeciesLabel,
} from '../../../domain/models';
import {
  LITTER_ALPHABET,
  LITTER_NAME_THEMES,
  sanitizeCustomLitterPrefix,
} from '../../../domain/litterNameThemes';
import { isAppRouteEnabled } from '../../../app/ModuleHider';
import { juniorAgeMonthsForSpecies } from '../../../domain/models/helpers';
import { RecordField } from '../../RecordField';
import { summarizeWeanSplit } from '../../../domain/weanSplitPlan';
import { mutedLabel, inkSemibold, hintRelaxed, mutedSmall } from './shared';
import type { LitterOutcomeModalProps } from './shared';

interface LitterOutcomeOffspringPanelProps {
  baseId: LitterOutcomeModalProps['baseId'];
  speciesProfile: LitterOutcomeModalProps['speciesProfile'];
  outOffspringDrafts: LitterOutcomeModalProps['outOffspringDrafts'];
  outStatus: LitterOutcomeModalProps['outStatus'];
  weanSplitOpen: boolean;
  setWeanSplitOpen: Dispatch<SetStateAction<boolean>>;
  idLabels: LitterOutcomeModalProps['idLabels'];
  outKitInheritance: LitterOutcomeModalProps['outKitInheritance'];
  onGoToHerd: LitterOutcomeModalProps['onGoToHerd'];
  closeOutcomeModal: LitterOutcomeModalProps['closeOutcomeModal'];
  litterTattooConflicts: LitterOutcomeModalProps['litterTattooConflicts'];
  hasLitterTattooConflict: LitterOutcomeModalProps['hasLitterTattooConflict'];
  outOverrideInput: LitterOutcomeModalProps['outOverrideInput'];
  setOutOverrideInput: LitterOutcomeModalProps['setOutOverrideInput'];
  outConflictError: LitterOutcomeModalProps['outConflictError'];
  setOutConflictError: LitterOutcomeModalProps['setOutConflictError'];
  emptyBirthDateMessage: string | null;
  kindlingDateMessage: string | null;
  kindlingFutureMessage: string | null;
  weaningDateMessage: string | null;
  themeHelperOpen: boolean;
  setThemeHelperOpen: Dispatch<SetStateAction<boolean>>;
  themePanelId: string;
  themeSelectId: string;
  selectedThemeId: string;
  setSelectedThemeId: Dispatch<SetStateAction<string>>;
  themeLetterId: string;
  selectedThemeLetter: string;
  setSelectedThemeLetter: Dispatch<SetStateAction<string>>;
  themeCustomId: string;
  customThemePrefix: string;
  setCustomThemePrefix: Dispatch<SetStateAction<string>>;
  themeFillStatus: string;
  setThemeFillStatus: Dispatch<SetStateAction<string>>;
  handleFillBlankNames: () => void;
  updateOutcomeDraft: (idx: number, patch: Partial<LitterOutcomeModalProps['outOffspringDrafts'][number]>) => void;
}

export function LitterOutcomeOffspringPanel({
  baseId,
  speciesProfile,
  outOffspringDrafts,
  outStatus,
  weanSplitOpen,
  setWeanSplitOpen,
  idLabels,
  outKitInheritance,
  onGoToHerd,
  closeOutcomeModal,
  litterTattooConflicts,
  hasLitterTattooConflict,
  outOverrideInput,
  setOutOverrideInput,
  outConflictError,
  setOutConflictError,
  emptyBirthDateMessage,
  kindlingDateMessage,
  kindlingFutureMessage,
  weaningDateMessage,
  themeHelperOpen,
  setThemeHelperOpen,
  themePanelId,
  themeSelectId,
  selectedThemeId,
  setSelectedThemeId,
  themeLetterId,
  selectedThemeLetter,
  setSelectedThemeLetter,
  themeCustomId,
  customThemePrefix,
  setCustomThemePrefix,
  themeFillStatus,
  setThemeFillStatus,
  handleFillBlankNames,
  updateOutcomeDraft,
}: LitterOutcomeOffspringPanelProps) {
  const weanSplit = summarizeWeanSplit(outOffspringDrafts);
  const weanSplitVisible = outStatus === 'Weaned' || weanSplitOpen;
  const weanSplitPanelId = `${baseId}-wean-split-panel`;
  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]';
  return (
    <>
            {outOffspringDrafts.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5">
                <div className={inkSemibold}>
                  Review {speciesProfile.offspringLabel} Names, {idLabels.shortLabel}s &amp; Sex
                </div>
                <p className={hintRelaxed}>
                  These are quick placeholder {pluralizeSpeciesLabel(speciesProfile.offspringLabel).toLowerCase()}.
                  Finish names, breeds, colors and details on the Herd page.
                </p>
                {outKitInheritance && (
                  <p className={hintRelaxed}>
                    {outKitInheritance}
                  </p>
                )}
                {onGoToHerd && (
                  <button
                    type="button"
                    onClick={() => {
                      closeOutcomeModal();
                      onGoToHerd();
                    }}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)]"
                  >
                    Go to the Herd page
                  </button>
                )}
                <div className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2.5 space-y-2">
                  <button
                    type="button"
                    onClick={() => setThemeHelperOpen((open) => !open)}
                    aria-expanded={themeHelperOpen}
                    aria-controls={themePanelId}
                    className="w-full min-h-11 px-2 flex items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--workspace-ink)] rounded-md hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                  >
                    <span>Name Theme Helper (optional)</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 motion-safe:transition-transform ${
                        themeHelperOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div id={themePanelId} hidden={!themeHelperOpen} className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <RecordField
                        className="min-w-0"
                        htmlFor={themeSelectId}
                        labelClassName={mutedLabel}
                        label={<>Name Theme</>}
                      >
                        <select
                          id={themeSelectId}
                          value={selectedThemeId}
                          onChange={(e) => {
                            setSelectedThemeId(e.target.value);
                            setThemeFillStatus('');
                          }}
                          className="w-full min-w-0 min-h-11 px-2.5 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                        >
                          {LITTER_NAME_THEMES.map((theme) => (
                            <option key={theme.id} value={theme.id}>
                              {theme.label}
                            </option>
                          ))}
                        </select>
                      </RecordField>

                      {selectedThemeId === 'letter' && (
                        <RecordField
                          className="min-w-0"
                          htmlFor={themeLetterId}
                          labelClassName={mutedLabel}
                          label={<>Starting Letter</>}
                        >
                          <select
                            id={themeLetterId}
                            value={selectedThemeLetter}
                            onChange={(e) => {
                              setSelectedThemeLetter(e.target.value);
                              setThemeFillStatus('');
                            }}
                            className="w-full min-w-0 min-h-11 px-2.5 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                          >
                            {LITTER_ALPHABET.map((letter) => (
                              <option key={letter} value={letter}>
                                {letter}-Litter
                              </option>
                            ))}
                          </select>
                        </RecordField>
                      )}

                      {selectedThemeId === 'custom' && (
                        <RecordField
                          className="min-w-0"
                          htmlFor={themeCustomId}
                          labelClassName={mutedLabel}
                          label={<>Custom Prefix</>}
                        >
                          <input
                            id={themeCustomId}
                            type="text"
                            maxLength={32}
                            placeholder="e.g., Meadow or OR-"
                            value={customThemePrefix}
                            onChange={(e) => {
                              setCustomThemePrefix(e.target.value);
                              setThemeFillStatus('');
                            }}
                            className="w-full min-w-0 min-h-11 px-2.5 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                          />
                        </RecordField>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleFillBlankNames}
                        disabled={selectedThemeId === 'custom' && !sanitizeCustomLitterPrefix(customThemePrefix)}
                        className="min-h-11 px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[var(--workspace-sage)]"
                      >
                        Fill blank names
                      </button>
                      <span className={mutedSmall}>
                        {selectedThemeId === 'custom' && !sanitizeCustomLitterPrefix(customThemePrefix)
                          ? 'Type a prefix above to fill blank names.'
                          : 'Existing typed and saved names stay untouched.'}
                      </span>
                    </div>

                    <p
                      role={themeFillStatus ? 'status' : undefined}
                      aria-live="polite"
                      className="text-[11px] font-medium text-[var(--workspace-ink)] min-h-4"
                    >
                      {themeFillStatus}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2.5 space-y-2">
                  <button
                    type="button"
                    onClick={() => setWeanSplitOpen((open) => !open)}
                    aria-expanded={weanSplitVisible}
                    aria-controls={weanSplitPanelId}
                    className={`w-full min-h-11 px-2 flex items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--workspace-ink)] rounded-md hover:bg-[var(--workspace-subtle)] ${focusRing}`}
                  >
                    <span>Wean &amp; Split View</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 motion-safe:transition-transform ${
                        weanSplitVisible ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div id={weanSplitPanelId} hidden={!weanSplitVisible} className="space-y-2 pt-1">
                    <p
                      role="status"
                      aria-live="polite"
                      className="text-[11px] font-medium text-[var(--workspace-ink)]"
                    >
                      Keep {weanSplit.keep} · For Sale {weanSplit.forSale} · Growout {weanSplit.growout}
                      {' · '}
                      {weanSplit.female} female · {weanSplit.male} male · {weanSplit.unknown} unknown
                    </p>
                    <p className={hintRelaxed}>
                      Optional per {speciesProfile.offspringLabel.toLowerCase()}: disposition, provisional
                      variety and cage. For Sale sets the For Sale flag; Growout adds a Growout note.
                    </p>
                  </div>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5 scrollbar-themed">
                  {outOffspringDrafts.map((row, idx) => {
                    const rowConflict = litterTattooConflicts.find((c) => c.rowIndex === idx);
                    return (
                      <div
                        key={row.index}
                        className={`grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center p-2 rounded-lg border ${
                          rowConflict
                            ? 'bg-[var(--workspace-terracotta-tint)]/70 border-[var(--workspace-terracotta)]'
                            : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)]'
                        }`}
                      >
                        <textarea
                          rows={3}
                          aria-label={`${speciesProfile.offspringLabel} #${idx + 1} name`}
                          placeholder="Name"
                          value={row.name}
                          onChange={(e) => updateOutcomeDraft(idx, { name: e.target.value })}
                          className="sm:col-span-5 min-h-[44px] px-2 py-2 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                        />
                        <input
                          type="text"
                          aria-label={`${speciesProfile.offspringLabel} #${idx + 1} ${idLabels.shortLabel}`}
                          placeholder={idLabels.shortLabel}
                          value={row.tattoo}
                          onChange={(e) => {
                            setOutConflictError(null);
                            updateOutcomeDraft(idx, { tattoo: e.target.value });
                          }}
                          className={`sm:col-span-4 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border font-mono text-xs ${
                            rowConflict
                              ? 'border-[var(--workspace-terracotta)]'
                              : 'border-[var(--workspace-border)]'
                          }`}
                        />
                        <select
                          aria-label={`${speciesProfile.offspringLabel} #${idx + 1} sex`}
                          value={row.sex}
                          onChange={(e) => {
                            setOutConflictError(null);
                            updateOutcomeDraft(idx, { sex: e.target.value as BiologicalSex });
                          }}
                          className="sm:col-span-3 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                        >
                          <option value="Female">
                            {formatSexForSpecies('Female', speciesProfile)}
                          </option>
                          <option value="Male">
                            {formatSexForSpecies('Male', speciesProfile)}
                          </option>
                          <option value="Unknown">Unknown</option>
                        </select>
                        {weanSplitVisible && (
                          <>
                            <select
                              aria-label={`${speciesProfile.offspringLabel} #${idx + 1} disposition`}
                              value={row.disposition ?? 'keep'}
                              onChange={(e) =>
                                updateOutcomeDraft(idx, {
                                  disposition: e.target.value as LitterOutcomeModalProps['outOffspringDrafts'][number]['disposition'],
                                })
                              }
                              className={`sm:col-span-4 min-w-0 min-h-11 px-2.5 rounded-full bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs ${focusRing}`}
                            >
                              <option value="keep">Keep</option>
                              <option value="for-sale">For Sale</option>
                              <option value="growout">Growout</option>
                            </select>
                            <input
                              type="text"
                              aria-label={`${speciesProfile.offspringLabel} #${idx + 1} provisional variety`}
                              placeholder="Provisional variety"
                              value={row.variety ?? ''}
                              onChange={(e) => updateOutcomeDraft(idx, { variety: e.target.value })}
                              className={`sm:col-span-4 min-w-0 min-h-11 px-2 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs ${focusRing}`}
                            />
                            <input
                              type="text"
                              aria-label={`${speciesProfile.offspringLabel} #${idx + 1} cage`}
                              placeholder="Cage"
                              value={row.cageLocation ?? ''}
                              onChange={(e) => updateOutcomeDraft(idx, { cageLocation: e.target.value })}
                              className={`sm:col-span-4 min-w-0 min-h-11 px-2 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs ${focusRing}`}
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className={hintRelaxed}>
                  Each {speciesProfile.offspringLabel.toLowerCase()} joins the Herd as{' '}
                  <strong className={inkSemibold}>Kit</strong> on the
                  birth date
                  {isAppRouteEnabled('cages')
                    ? ", in the dam's cage or pen when one is recorded"
                    : ''}
                  , and becomes{' '}
                  <strong className={inkSemibold}>Junior</strong> at{' '}
                  {juniorAgeMonthsForSpecies(speciesProfile)} months for{' '}
                  {speciesProfile.name} (set per species in Settings).
                </p>

                {hasLitterTattooConflict && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle
                        className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1 text-[11px]">
                        <div className={inkSemibold}>
                          Duplicate {idLabels.shortLabel} detected for same sex within{' '}
                          {speciesProfile.name}
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-[var(--workspace-muted)]">
                          {litterTattooConflicts.map((c) => {
                            const existingNames = c.existingMatches
                              .map((m) => `${m.name} (${m.tattoo})`)
                              .join(', ');
                            const peerNums = c.batchPeerIndices.map((pi) => `#${pi + 1}`).join(', ');
                            return (
                              <li key={c.rowIndex}>
                                Row #{c.rowIndex + 1} (
                                <span className="font-mono font-semibold text-[var(--workspace-ink)]">
                                  {c.tattoo}
                                </span>
                                , {formatSexForSpecies(c.sex, speciesProfile)}):
                                {existingNames ? ` matches existing ${existingNames}` : ''}
                                {existingNames && peerNums ? ' and' : ''}
                                {peerNums ? ` duplicates litter row ${peerNums}` : ''}.
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>

                    <RecordField
                      className="space-y-1 pt-1"
                      htmlFor={`${baseId}-litter-override`}
                      labelClassName="block text-[11px] font-medium text-[var(--workspace-ink)]"
                      label={<>Type <span className="font-mono font-bold">override</span> to allow duplicate {idLabels.shortLabel}(s), or change the IDs above:</>}
                    >
                      <input
                        id={`${baseId}-litter-override`}
                        type="text"
                        value={outOverrideInput}
                        onChange={(e) => {
                          setOutOverrideInput(e.target.value);
                          setOutConflictError(null);
                        }}
                        placeholder="Type override to confirm"
                        className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs"
                      />
                    </RecordField>
                  </div>
                )}

                {outConflictError &&
                  outConflictError !== emptyBirthDateMessage &&
                  outConflictError !== kindlingDateMessage &&
                  outConflictError !== kindlingFutureMessage &&
                  outConflictError !== weaningDateMessage && (
                  <div
                    role="alert"
                    className="text-[11px] font-semibold text-[var(--workspace-danger)]"
                  >
                    {outConflictError}
                  </div>
                )}
              </div>
            )}
    </>
  );
}
