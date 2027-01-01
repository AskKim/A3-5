/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Edits the biological schedule of a species - gestation length, milestones - and its master task list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Custom Livestock & Species Biological Schedule / Master Task List Milestone Editor Modal.
 *
 * Portable UI Note: Maps cleanly to React Native `Modal` + `ScrollView` + `TextInput` + `Pressable`.
 */

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  MilestoneRelativeTo,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TaskCategory,
  TaskPriority,
} from '../../domain/models';
import { describeMilestoneOffset } from '../../domain/taskMaster';
import {
  BORDER_CLASS,
  CANVAS_BORDER_CLASS,
  DIVIDER_SECTION_CLASS,
  FIELD_LABEL_SM_CLASS,
  HOVER_SUBTLE_CLASS,
  INK_TEXT_CLASS,
  LIST_GROUP_CLASS,
  LIST_ROW_CLASS,
  MUTED_11_CLASS,
  MUTED_TEXT_CLASS,
  MUTED_XS_CLASS,
  SMALL_INPUT_CODE_CLASS,
  SURFACE_BG_CLASS,
} from './speciesEditorClasses';
import type { SpeciesEditorFormState } from './useSpeciesEditorForm';

/**
 * The spoken name for a milestone's delete button.
 *
 * Most milestone names are noun phrases ("Palpation Check"), so the button supplies the verb, but the
 * rabbit preset's own name is already an instruction ("Remove Clean Nestbox") and the verb would be
 * said twice. A name that already starts with "Remove" therefore keeps its own capitals and is not
 * prefixed again.
 */
const MAX_CUSTOM_MILESTONES = 15;

function milestoneRemoveLabel(label: string): string {
  const trimmed = label.trim();
  if (trimmed === '') return 'Remove';
  if (/^remove\s/i.test(trimmed)) return trimmed;
  return `Remove ${trimmed}`;
}

interface SpeciesEditorRulesSectionProps {
  form: SpeciesEditorFormState;
}

export function SpeciesEditorRulesSection({ form }: SpeciesEditorRulesSectionProps) {
  const {
    baseId, milestones, setMilestones, birthEventLabel,
    breedOverrides, setBreedOverrides, gestationDays, weanDays,
    rebreedDays, maturityDays, breedSuggestions,
    overrideBreed, setOverrideBreed, overrideGestation, setOverrideGestation,
    overrideWean, setOverrideWean, overrideRebreed, setOverrideRebreed,
    overrideMaturity, setOverrideMaturity, overrideMilestoneOffsets,
    setOverrideMilestoneOffsets, overrideError, setOverrideError,
    clearBreedOverrideDraft, loadBreedOverrideIntoDraft, handleSaveBreedOverride,
    blockedBreedOverrideKey, breedOverrideKey,
  } = form;
  const [ruleLabel, setRuleLabel] = useState('');
  const [ruleRelativeTo, setRuleRelativeTo] = useState<MilestoneRelativeTo>('BEFORE_BIRTH');
  const [ruleDays, setRuleDays] = useState('3');
  const [ruleCategory, setRuleCategory] = useState<TaskCategory>('Care');
  const [rulePriority, setRulePriority] = useState<TaskPriority>('High');
  const handleAddMilestone = () => {
    if (!ruleLabel.trim()) return;
    if (milestones.length >= MAX_CUSTOM_MILESTONES) return;
    setMilestones((prev) => [
      ...prev,
      {
        label: ruleLabel.trim(),
        relativeTo: ruleRelativeTo,
        daysOffset: Math.max(0, Number(ruleDays) || 0),
        category: ruleCategory,
        priority: rulePriority,
      },
    ]);
    setRuleLabel('');
  };
  return (
    <>
          <div className={`${DIVIDER_SECTION_CLASS}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Custom Master Task List Milestone Dates ({milestones.length})
              </h3>
              <span className={`${MUTED_XS_CLASS}`}>
                Auto-scheduled whenever a breeding is logged
              </span>
            </div>

            {milestones.length > 0 && (
              <div className={LIST_GROUP_CLASS}>
                {milestones.map((m, idx) => (
                  <div
                    key={`${m.label}-${idx}`}
                    className={`${LIST_ROW_CLASS}`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium">{m.label}</div>
                      <div className={`${MUTED_XS_CLASS}`}>
                        {describeMilestoneOffset(
                          m.relativeTo,
                          m.daysOffset,
                          birthEventLabel || 'Birth'
                        )}{' '}
                        · {m.category} · {m.priority} priority
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <select
                          aria-label={`${m.label} timing`}
                          value={m.relativeTo}
                          onChange={(event) =>
                            setMilestones((prev) =>
                              prev.map((item, itemIdx) =>
                                itemIdx === idx
                                  ? {
                                      ...item,
                                      relativeTo: event.target.value as MilestoneRelativeTo,
                                    }
                                  : item
                              )
                            )
                          }
                          className={`min-h-[34px] px-1.5 rounded-lg ${CANVAS_BORDER_CLASS} text-xs`}
                        >
                          <option value="AFTER_BRED">After breeding</option>
                          <option value="BEFORE_BIRTH">Before birth</option>
                          <option value="AFTER_BIRTH">After birth</option>
                        </select>
                        <input
                          type="number"
                          aria-label={`${m.label} days offset`}
                          min={0}
                          value={m.daysOffset}
                          onChange={(event) => {
                            const next = Math.max(0, Math.floor(Number(event.target.value) || 0));
                            setMilestones((prev) =>
                              prev.map((item, itemIdx) =>
                                itemIdx === idx ? { ...item, daysOffset: next } : item
                              )
                            );
                          }}
                          className={`w-16 min-h-[34px] px-1.5 rounded-lg ${CANVAS_BORDER_CLASS} text-xs`}
                        />
                        <span className={`${MUTED_11_CLASS}`}>days</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setMilestones((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                      }
                      aria-label={milestoneRemoveLabel(m.label)}
                      className={`min-h-[38px] min-w-[38px] rounded-lg ${HOVER_SUBTLE_CLASS} ${MUTED_TEXT_CLASS} hover:text-[var(--workspace-danger)] flex items-center justify-center`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-stretch gap-2 pt-1">
              <input
                type="text"
                aria-label="New milestone label"
                placeholder="New milestone (e.g. Candling Eggs / Ultrasound)"
                value={ruleLabel}
                onChange={(e) => setRuleLabel(e.target.value)}
                className={`flex-1 min-w-0 basis-[220px] min-h-[40px] px-3 py-1.5 rounded-lg ${CANVAS_BORDER_CLASS} text-xs`}
              />
              <input
                type="number"
                aria-label="Days offset"
                min={0}
                max={700}
                value={ruleDays}
                onChange={(e) => setRuleDays(e.target.value)}
                className={`w-20 min-h-[40px] px-2.5 py-1.5 rounded-lg ${CANVAS_BORDER_CLASS} text-xs font-mono tabular-nums`}
              />
              <select
                aria-label="Milestone timing relative to event"
                value={ruleRelativeTo}
                onChange={(e) => setRuleRelativeTo(e.target.value as MilestoneRelativeTo)}
                className={`flex-1 min-w-0 basis-[200px] min-h-[40px] px-2.5 py-1.5 rounded-lg ${CANVAS_BORDER_CLASS} text-xs`}
              >
                <option value="AFTER_BRED">Days After Bred</option>
                <option value="BEFORE_BIRTH">Days Before {birthEventLabel || 'Birth'}</option>
                <option value="AFTER_BIRTH">Days After {birthEventLabel || 'Birth'}</option>
              </select>
              <select
                aria-label="Rule category"
                value={ruleCategory}
                onChange={(e) => setRuleCategory(e.target.value as TaskCategory)}
                className={`flex-1 min-w-0 basis-[120px] min-h-[40px] px-2 py-1.5 rounded-lg ${CANVAS_BORDER_CLASS} text-xs`}
              >
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={rulePriority}
                onChange={(e) => setRulePriority(e.target.value as TaskPriority)}
                aria-label="Rule priority"
                className={`flex-1 min-w-0 basis-[90px] min-h-[40px] px-2 py-1.5 rounded-lg ${CANVAS_BORDER_CLASS} text-xs`}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddMilestone}
                disabled={milestones.length >= MAX_CUSTOM_MILESTONES}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg border ${BORDER_CLASS} text-xs font-medium ${HOVER_SUBTLE_CLASS} disabled:opacity-60 inline-flex items-center gap-1.5`}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Custom Date Rule
              </button>
            </div>
            {milestones.length >= MAX_CUSTOM_MILESTONES && (
              <p role="status" className={`${MUTED_XS_CLASS} pt-1`}>
                Milestone limit reached ({MAX_CUSTOM_MILESTONES}). Remove one to add another.
              </p>
            )}
          </div>

          <div className={`${DIVIDER_SECTION_CLASS}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                Per-Breed Schedule Overrides ({breedOverrides.length})
              </h3>
              <span className={`${MUTED_XS_CLASS}`}>
                Optional day offsets by breed (e.g. dwarf vs. giant lines) — blank inherits species default
              </span>
            </div>

            {breedOverrides.length > 0 && (
              <div className={LIST_GROUP_CLASS}>
                {breedOverrides.map((ov) => {
                  const summaryParts: string[] = [];
                  if (ov.gestationDays !== undefined) summaryParts.push(`Gestation ${ov.gestationDays}d`);
                  if (ov.weanDaysAfterBirth !== undefined) summaryParts.push(`Wean +${ov.weanDaysAfterBirth}d`);
                  if (ov.rebreedDaysAfterBirth !== undefined) summaryParts.push(`Rebreed +${ov.rebreedDaysAfterBirth}d`);
                  if (ov.maturityDays !== undefined) summaryParts.push(`Maturity ${ov.maturityDays}d`);
                  for (const mo of ov.milestoneOverrides ?? []) {
                    summaryParts.push(`${mo.label}: ${mo.daysOffset}d`);
                  }
                  return (
                    <div
                      key={ov.breed}
                      className={`${LIST_ROW_CLASS}`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">{ov.breed}</div>
                        <div className={`${MUTED_XS_CLASS} font-mono tabular-nums`}>
                          {summaryParts.join(' · ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadBreedOverrideIntoDraft(ov)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border ${BORDER_CLASS} text-xs font-medium ${HOVER_SUBTLE_CLASS}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBreedOverrides((prev) =>
                              prev.filter(
                                (item) =>
                                  item.breed.trim().toLowerCase() !== ov.breed.trim().toLowerCase()
                              )
                            )
                          }
                          aria-label={`Remove ${ov.breed} override`}
                          className={`min-h-[34px] min-w-[34px] rounded-lg ${HOVER_SUBTLE_CLASS} ${MUTED_TEXT_CLASS} hover:text-[var(--workspace-danger)] flex items-center justify-center`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className={`p-3.5 rounded-xl ${CANVAS_BORDER_CLASS} space-y-3`}>
              {overrideError && (
                <div
                  role="alert"
                  className="text-xs font-medium text-[var(--workspace-danger)]"
                >
                  {overrideError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`${baseId}-override-breed`}
                    className={FIELD_LABEL_SM_CLASS}
                  >
                    Breed / Variety Name
                  </label>
                  <input
                    id={`${baseId}-override-breed`}
                    type="text"
                    list={`${baseId}-breed-suggestions`}
                    placeholder="e.g. Netherland Dwarf, Flemish Giant"
                    value={overrideBreed}
                    onChange={(e) => {
                      setOverrideBreed(e.target.value);
                      if (overrideError) setOverrideError('');
                    }}
                    className={`w-full min-h-[38px] px-2.5 py-1 rounded-lg ${SURFACE_BG_CLASS} border ${BORDER_CLASS} text-xs`}
                  />
                  {breedSuggestions.length > 0 && (
                    <datalist id={`${baseId}-breed-suggestions`}>
                      {breedSuggestions.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-override-gestation`}
                    className={FIELD_LABEL_SM_CLASS}
                  >
                    Gestation (d)
                  </label>
                  <input
                    id={`${baseId}-override-gestation`}
                    type="number"
                    min={1}
                    max={750}
                    placeholder={`${gestationDays || 31}d`}
                    value={overrideGestation}
                    onChange={(e) => setOverrideGestation(e.target.value)}
                    className={SMALL_INPUT_CODE_CLASS}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-override-wean`}
                    className={FIELD_LABEL_SM_CLASS}
                  >
                    Wean (+d)
                  </label>
                  <input
                    id={`${baseId}-override-wean`}
                    type="number"
                    min={1}
                    max={600}
                    placeholder={`${weanDays || 42}d`}
                    value={overrideWean}
                    onChange={(e) => setOverrideWean(e.target.value)}
                    className={SMALL_INPUT_CODE_CLASS}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-override-rebreed`}
                    className={FIELD_LABEL_SM_CLASS}
                  >
                    Rebreed (+d)
                  </label>
                  <input
                    id={`${baseId}-override-rebreed`}
                    type="number"
                    min={0}
                    max={600}
                    placeholder={`${rebreedDays || 28}d`}
                    value={overrideRebreed}
                    onChange={(e) => setOverrideRebreed(e.target.value)}
                    className={SMALL_INPUT_CODE_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor={`${baseId}-override-maturity`}
                    className={FIELD_LABEL_SM_CLASS}
                  >
                    Maturity Cutoff (d, opt.)
                  </label>
                  <input
                    id={`${baseId}-override-maturity`}
                    type="number"
                    min={14}
                    max={1500}
                    placeholder={maturityDays ? `${maturityDays}d` : 'Inherit'}
                    value={overrideMaturity}
                    onChange={(e) => setOverrideMaturity(e.target.value)}
                    className={`w-full min-h-[36px] px-2.5 py-1 rounded-lg ${SURFACE_BG_CLASS} border ${BORDER_CLASS} text-xs font-mono tabular-nums`}
                  />
                </div>
              </div>

              {milestones.length > 0 && (
                <div className={`space-y-1.5 pt-1 border-t ${BORDER_CLASS}/70`}>
                  <div className={`text-[11px] font-medium ${MUTED_TEXT_CLASS}`}>
                    Milestone Day Offsets (leave blank to inherit species default)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {milestones.map((rule, mIdx) => (
                      <div key={`${rule.label}-${mIdx}`} className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`${baseId}-override-ms-${mIdx}`}
                          className={`min-w-0 text-xs ${INK_TEXT_CLASS} leading-snug`}
                          title={`${rule.label} (${describeMilestoneOffset(rule.relativeTo, rule.daysOffset, birthEventLabel || 'Birth')})`}
                        >
                          {rule.label}
                        </label>
                        <input
                          id={`${baseId}-override-ms-${mIdx}`}
                          type="number"
                          min={0}
                          max={700}
                          placeholder={`${rule.daysOffset}d`}
                          value={overrideMilestoneOffsets[rule.label] ?? ''}
                          onChange={(e) =>
                            setOverrideMilestoneOffsets((prev) => ({
                              ...prev,
                              [rule.label]: e.target.value,
                            }))
                          }
                          className={`w-20 shrink-0 min-h-[34px] px-2 py-1 rounded-lg ${SURFACE_BG_CLASS} border ${BORDER_CLASS} text-xs font-mono tabular-nums text-right`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={blockedBreedOverrideKey === breedOverrideKey}
                  aria-busy={blockedBreedOverrideKey === breedOverrideKey}
                  onClick={handleSaveBreedOverride}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg border ${BORDER_CLASS} ${SURFACE_BG_CLASS} text-xs font-medium ${HOVER_SUBTLE_CLASS} inline-flex items-center gap-1.5 disabled:opacity-60`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save Breed Override
                </button>
                {(overrideBreed ||
                  overrideGestation ||
                  overrideWean ||
                  overrideRebreed ||
                  overrideMaturity ||
                  Object.values(overrideMilestoneOffsets).some(Boolean)) && (
                  <button
                    type="button"
                    onClick={clearBreedOverrideDraft}
                    className={`min-h-11 px-2.5 py-1 sm:min-h-[36px] ${MUTED_XS_CLASS} hover:${INK_TEXT_CLASS}`}
                  >
                    Clear Draft
                  </button>
                )}
              </div>
            </div>
          </div>
    </>
  );
}
