/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's parent lineage pickers and cull-decision panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `AnimalEditorLineageParents` and `AnimalEditorCullPanel`.
 */
import {Animal, CoiProjection, CullKind, EDITOR_CHECK_ACCENT_CLASS, EDITOR_CHECK_ROW_CLASS, EDITOR_ERROR_TEXT_CLASS, EDITOR_FORM_GRID_4_CLASS, EDITOR_INPUT38_CLASS, EDITOR_MUTED_HINT_CLASS, FIELD_LABEL_CLASS, MUTED_TEXT_XS_MEDIUM_CLASS, ParentPicker, ROW_BETWEEN_CLASS, RecordField, SECTION_DIVIDER_CLASS, SampleParentWarning, SpeciesProfile, TEXT_INK_CLASS, WithdrawalDispositionWarning, getPedigreeCompletenessSummary, getSpeciesParentLabels, isSampleParentId, todayDateIso,} from './shared';

export function AnimalEditorLineageParents({
  baseId,
  speciesProfile,
  archivedParentCount,
  includeArchivedParents,
  setIncludeArchivedParents,
  projectedCoi,
  sireId,
  setSireId,
  sireCandidates,
  currentSireObj,
  hasMismatchedCurrentSire,
  damId,
  setDamId,
  damCandidates,
  currentDamObj,
  hasMismatchedCurrentDam,
  editingSampleAnimal,
  sampleManagedIds,
}: {
  baseId: string;
  speciesProfile: SpeciesProfile;
  archivedParentCount: number;
  includeArchivedParents: boolean;
  setIncludeArchivedParents: (value: boolean) => void;
  projectedCoi: CoiProjection | null;
  sireId: string;
  setSireId: (value: string) => void;
  sireCandidates: Animal[];
  currentSireObj: Animal | undefined;
  hasMismatchedCurrentSire: boolean;
  damId: string;
  setDamId: (value: string) => void;
  damCandidates: Animal[];
  currentDamObj: Animal | undefined;
  hasMismatchedCurrentDam: boolean;
  editingSampleAnimal: boolean;
  sampleManagedIds: ReadonlySet<string>;
}) {
  const parentLabels = getSpeciesParentLabels(speciesProfile);
  const sampleSireSelected = isSampleParentId(sireId, sampleManagedIds);
  const sampleDamSelected = isSampleParentId(damId, sampleManagedIds);
  const showSampleParentWarning = !editingSampleAnimal && (sampleSireSelected || sampleDamSelected);
  return (
          <div className={SECTION_DIVIDER_CLASS}>
            <div className={ROW_BETWEEN_CLASS}>
              <div className="flex flex-wrap items-center gap-3">
                <span className={MUTED_TEXT_XS_MEDIUM_CLASS}>
                  Parents ({speciesProfile.name} only)
                </span>
                {archivedParentCount > 0 && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-[var(--workspace-ink)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeArchivedParents}
                      onChange={(e) => setIncludeArchivedParents(e.target.checked)}
                      className="min-w-11 min-h-11 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                    />
                    Include Archived ({archivedParentCount})
                  </label>
                )}
              </div>
              {projectedCoi && (() => {
                const comp = getPedigreeCompletenessSummary(projectedCoi);
                return (
                  <span className="text-xs font-mono tabular-nums text-[var(--workspace-sage)]">
                    Projected COI: {projectedCoi.coiPercent.toFixed(2)}% ({projectedCoi.risk.label}) ·{' '}
                    {comp.known3Gen}/{comp.max3Gen} 3-gen
                    {comp.isIncompleteZeroOutcross ? ' (incomplete pedigree)' : ''}
                  </span>
                );
              })()}
            </div>

            <div className={EDITOR_FORM_GRID_4_CLASS}>
              <RecordField
                htmlFor={`${baseId}-sire`}
                labelClassName={FIELD_LABEL_CLASS}
                label={<>{parentLabels.sire}</>}
              >
                <ParentPicker
                  id={`${baseId}-sire`}
                  label={parentLabels.sire}
                  value={sireId}
                  candidates={sireCandidates}
                  includeArchivedParents={includeArchivedParents}
                  unknownLabel={`Unknown or outside herd ${speciesProfile.maleLabel}`}
                  placeholder={`Search ${speciesProfile.maleLabel}s...`}
                  emptyOptionLabel={`Unknown or outside herd ${speciesProfile.maleLabel}`}
                  currentParent={currentSireObj}
                  missingIdLabel="Sire"
                  onChange={(id) => setSireId(id)}
                />
                {hasMismatchedCurrentSire && currentSireObj && (
                  <p className={EDITOR_ERROR_TEXT_CLASS}>
                    Warning: Linked sire &ldquo;{currentSireObj.name}&rdquo; is recorded as{' '}
                    {currentSireObj.sex}. Select a {speciesProfile.maleLabel} or Unknown to resolve.
                  </p>
                )}
              </RecordField>

              <RecordField
                htmlFor={`${baseId}-dam`}
                labelClassName={FIELD_LABEL_CLASS}
                label={<>{parentLabels.dam}</>}
              >
                <ParentPicker
                  id={`${baseId}-dam`}
                  label={parentLabels.dam}
                  value={damId}
                  candidates={damCandidates}
                  includeArchivedParents={includeArchivedParents}
                  unknownLabel={`Unknown or outside herd ${speciesProfile.femaleLabel}`}
                  placeholder={`Search ${speciesProfile.femaleLabel}s...`}
                  emptyOptionLabel={`Unknown or outside herd ${speciesProfile.femaleLabel}`}
                  currentParent={currentDamObj}
                  missingIdLabel="Dam"
                  onChange={(id) => setDamId(id)}
                />
                {hasMismatchedCurrentDam && currentDamObj && (
                  <p className={EDITOR_ERROR_TEXT_CLASS}>
                    Warning: Linked dam &ldquo;{currentDamObj.name}&rdquo; is recorded as{' '}
                    {currentDamObj.sex}. Select a {speciesProfile.femaleLabel} or Unknown to resolve.
                  </p>
                )}
              </RecordField>
            </div>

            {showSampleParentWarning && <SampleParentWarning />}

          </div>
  );
}

export function AnimalEditorCullPanel({
  baseId,
  culled,
  setCulled,
  cullKind,
  setCullKind,
  setPendingWithdrawalWarning,
  cullDateIso,
  setCullDateIso,
  cullReason,
  setCullReason,
}: {
  baseId: string;
  culled: boolean;
  setCulled: (value: boolean) => void;
  cullKind: CullKind;
  setCullKind: (value: CullKind) => void;
  setPendingWithdrawalWarning: (value: WithdrawalDispositionWarning | null) => void;
  cullDateIso: string;
  setCullDateIso: (value: string) => void;
  cullReason: string;
  setCullReason: (value: string) => void;
}) {
  return (
          <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3 space-y-3 text-xs">
            <label className={EDITOR_CHECK_ROW_CLASS}>
              <input
                type="checkbox"
                checked={culled}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setCulled(checked);
                  setPendingWithdrawalWarning(null);
                  if (checked && !cullDateIso) {
                    setCullDateIso(todayDateIso());
                  }
                }}
                className={EDITOR_CHECK_ACCENT_CLASS}
              />
              <span>
                <strong className={TEXT_INK_CLASS}>
                  Cull flag — remove from breeding
                </strong>
                <span className={EDITOR_MUTED_HINT_CLASS}>
                  A flag on the animal. The animal leaves the working herd and the breeding pickers.
                  Choose soft (sell) or hard (terminal), with an optional date and reason.
                </span>
              </span>
            </label>

            {culled && (
              <fieldset className="space-y-2">
                <legend className="text-[11px] font-medium text-[var(--workspace-muted)] mb-1">
                  Cull kind
                </legend>
                {(
                  [
                    ['Soft', 'Soft cull — sell or retire from breeding'],
                    ['Hard', 'Hard cull — terminal, butcher'],
                  ] as const
                ).map(([kind, label]) => (
                  <label
                    key={kind}
                    className="flex items-start gap-2.5 cursor-pointer min-h-[32px]"
                  >
                    <input
                      type="radio"
                      name={`${baseId}-cull-kind`}
                      value={kind}
                      checked={cullKind === kind}
                      onChange={() => setCullKind(kind)}
                      className="mt-0.5 accent-[var(--workspace-terracotta)]"
                    />
                    <span>
                      <span className={TEXT_INK_CLASS}>{label}</span>
                      <span className={EDITOR_MUTED_HINT_CLASS}>
                        {kind === 'Soft'
                          ? 'Waits in the Cull list until it is sold. Nothing is archived yet.'
                          : 'Waits in the Cull list until the cull is finished; finishing archives the animal.'}
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}

            {culled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <RecordField
                  htmlFor={`${baseId}-cull-date`}
                  labelClassName={FIELD_LABEL_CLASS}
                  label={<>Cull / Decision Date</>}
                >
                  <input
                    id={`${baseId}-cull-date`}
                    type="date"
                    value={cullDateIso}
                    onChange={(e) => setCullDateIso(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm font-mono"
                  />
                </RecordField>
                <RecordField
                  htmlFor={`${baseId}-cull-reason`}
                  labelClassName={FIELD_LABEL_CLASS}
                  label={<>Cull Reason</>}
                >
                  <input
                    id={`${baseId}-cull-reason`}
                    type="text"
                    list="cull-reason-suggestions"
                    placeholder="e.g. Poor conformation"
                    value={cullReason}
                    onChange={(e) => setCullReason(e.target.value)}
                    className={EDITOR_INPUT38_CLASS}
                  />
                  <datalist id="cull-reason-suggestions">
                    <option value="Conformation" />
                    <option value="Low Production" />
                    <option value="Mothering / Fertility" />
                    <option value="Disposition" />
                    <option value="Chronic Health" />
                    <option value="Herd Size Reduction" />
                  </datalist>
                </RecordField>
              </div>
            )}
          </div>
  );
}


