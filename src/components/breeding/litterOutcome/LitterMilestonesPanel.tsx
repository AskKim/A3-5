/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter weight-gain milestones panel in the litter outcome dialog: adds 3-week, 6-week or 8-week weaning checkpoints or a custom one, and edits the age, label, live count and weight for each checkpoint.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `LitterOutcomeModal.tsx`; takes the milestone state, live count, weight unit, species profile and id base from the dialog and renders the editable milestone rows.
 */

import { ModuleOwned } from '../../ModuleOwned';
import { WeightField } from '../../WeightUnitSelect';
import { Plus, Trash2 } from 'lucide-react';
import {
  pluralizeSpeciesLabel,
  formatWeight,
} from '../../../domain/models';
import { getWeightInputMeta, parseWeightInputToGrams } from '../../../domain/models/weightInput';
import { nowEpochMs } from '../../../domain/models/helpers';

import { inkSemibold, colNumInput, panelCanvas, mutedSmall, selectAllOnFocus } from './shared';
import { LitterOutcomeModalProps } from './shared';

interface LitterMilestonesPanelProps {
  outMilestones: LitterOutcomeModalProps['outMilestones'];
  setOutMilestones: LitterOutcomeModalProps['setOutMilestones'];
  outLive: LitterOutcomeModalProps['outLive'];
  effectiveWeightUnit: LitterOutcomeModalProps['effectiveWeightUnit'];
  weightInputMeta: LitterOutcomeModalProps['weightInputMeta'];
  speciesProfile: LitterOutcomeModalProps['speciesProfile'];
  baseId: LitterOutcomeModalProps['baseId'];
}

export function LitterMilestonesPanel({
  outMilestones,
  setOutMilestones,
  outLive,
  effectiveWeightUnit,
  weightInputMeta,
  speciesProfile,
  baseId,
}: LitterMilestonesPanelProps) {
  const updateMilestone = (
    id: string,
    patch: Partial<LitterOutcomeModalProps['outMilestones'][number]>
  ) => setOutMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const young = pluralizeSpeciesLabel(speciesProfile.offspringLabel).toLowerCase();
  const newMilestoneRow = (id: string, ageDaysInput: string, label: string): LitterOutcomeModalProps['outMilestones'][number] => ({
    id,
    ageDaysInput,
    label,
    liveCountInput: outLive || '1',
    weightInput: '',
    weightUnit: effectiveWeightUnit,
    entryMode: 'total',
  });
  return (
    <ModuleOwned moduleId="growth" label="Litter Weight-Gain Milestones">
    <div className={panelCanvas}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={inkSemibold}>
          Litter Weight-Gain Milestones ({weightInputMeta.shortUnit})
        </div>
        <div className="flex flex-wrap gap-1">
          {[
            { age: 21, label: '3-Week (21d)' },
            { age: 42, label: '6-Week (42d)' },
            { age: 56, label: '8-Week Weaning' },
          ].map((preset) => (
            <button
              key={preset.age}
              type="button"
              onClick={() =>
                setOutMilestones((prev) => [
                  ...prev,
                  newMilestoneRow(`lwm-${preset.age}-${nowEpochMs()}`, String(preset.age), preset.label),
                ])
              }
              className="min-h-[28px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] hover:bg-[var(--workspace-subtle)]"
            >
              +{preset.age}d
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setOutMilestones((prev) => [
                ...prev,
                newMilestoneRow(`lwm-custom-${nowEpochMs()}`, '', 'Custom Check'),
              ])
            }
            className="min-h-[28px] px-2 py-0.5 rounded-md border border-[var(--workspace-sage)]/60 bg-[var(--workspace-sage-tint)] text-[11px] font-medium inline-flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
            Custom
          </button>
        </div>
      </div>

      {outMilestones.length === 0 ? (
        <p className={mutedSmall}>
          Track litter totals at 21d, 42d, or 56d weaning to chart maternal milking &amp;
          sire growth curves across seasons.
        </p>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-1.5 text-[11px] text-[var(--workspace-muted)]" aria-hidden="true">
            <span className="col-span-2">Age (days)</span>
            <span className="col-span-7">Label</span>
            <span className="col-span-2">Count ({young})</span>
            <span className="col-span-1" />
          </div>
          {outMilestones.map((row, idx) => {
            const rowWeightMeta = getWeightInputMeta(row.weightUnit);
            const parsedGrams = parseWeightInputToGrams(row.weightInput, row.weightUnit);
            const countNum = Math.max(1, Number(row.liveCountInput) || Number(outLive) || 1);
            const avgGrams =
              parsedGrams > 0
                ? row.entryMode === 'avg'
                  ? parsedGrams
                  : Math.round(parsedGrams / countNum)
                : 0;
            return (
              <div
                key={row.id}
                className="p-1 sm:p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-1.5"
              >
                <div className="grid grid-cols-12 gap-1.5 items-center">
                  <input
                    type="number"
                    min={0}
                    max={365}
                    placeholder="Days"
                    aria-label={`Milestone ${idx + 1} age in days`}
                    value={row.ageDaysInput}
                    onChange={(e) => updateMilestone(row.id, { ageDaysInput: e.target.value })}
                    onFocus={selectAllOnFocus}
                    className={colNumInput}
                  />
                  <input
                    type="text"
                    placeholder="Label"
                    aria-label={`Milestone ${idx + 1} label`}
                    value={row.label}
                    onChange={(e) => updateMilestone(row.id, { label: e.target.value })}
                    className="col-span-7 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                  <input
                    type="number"
                    min={1}
                    max={50}
                    placeholder="Count"
                    aria-label={`Milestone ${idx + 1} live offspring weighed`}
                    value={row.liveCountInput}
                    onChange={(e) => updateMilestone(row.id, { liveCountInput: e.target.value })}
                    onFocus={selectAllOnFocus}
                    className={colNumInput}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setOutMilestones((prev) => prev.filter((m) => m.id !== row.id))
                    }
                    aria-label={`Remove milestone ${idx + 1}`}
                    className="col-span-1 min-h-[34px] flex items-center justify-center rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <WeightField
                  id={`${baseId}-out-milestone-${row.id}`}
                  value={row.weightInput}
                  unit={row.weightUnit}
                  placeholder={rowWeightMeta.placeholder}
                  ariaLabel={`Milestone ${idx + 1} weight in ${rowWeightMeta.shortUnit}`}
                  onValueChange={(val) => updateMilestone(row.id, { weightInput: val })}
                  onUnitChange={(unit) => updateMilestone(row.id, { weightUnit: unit })}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOutMilestones((prev) =>
                          prev.map((m) =>
                            m.id === row.id
                              ? { ...m, entryMode: m.entryMode === 'total' ? 'avg' : 'total' }
                              : m
                          )
                        )
                      }
                      className="underline hover:text-[var(--workspace-ink)]"
                    >
                      Input: {row.entryMode === 'total' ? 'Total Litter' : `Avg per ${speciesProfile.offspringLabel}`}
                    </button>
                  </div>
                  {avgGrams > 0 && (
                    <span className="font-mono tabular-nums">
                      Avg/{speciesProfile.offspringLabel}:{' '}
                      {formatWeight(avgGrams, row.weightUnit)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
    </ModuleOwned>
  );
}
