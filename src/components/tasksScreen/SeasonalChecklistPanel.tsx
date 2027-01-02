/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The seasonal barn checklist menu, its preview and the add result message.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `TasksScreen.tsx` unchanged; presentational, driven by the screen's state and handlers.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { formatReadableDate } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { SeasonalPackDef, SeasonalPackId, SeasonalPackPlan } from '../../domain/seasonalTaskPacks';
interface SeasonalChecklistPanelProps {
  seasonalMenuOpen: boolean;
  visibleSeasonalPacks: readonly SeasonalPackDef[];
  selectedPackId: SeasonalPackId | null;
  setSelectedPackId: Dispatch<SetStateAction<SeasonalPackId | null>>;
  seasonalBusy: boolean;
  selectedSeasonalPack: SeasonalPackDef | null;
  seasonalPlan: SeasonalPackPlan | null;
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  confirmAddSeasonalPack: () => Promise<void>;
  updateSeasonalPackItem: (index: number, title: string) => void;
  seasonalCancelRef: RefObject<HTMLButtonElement | null>;
  seasonalTriggerRef: RefObject<HTMLButtonElement | null>;
  setSeasonalMessage: Dispatch<SetStateAction<string>>;
  seasonalMessage: string;
}

const INK_LABEL_CLASS = 'text-xs font-semibold text-[var(--workspace-ink)]';

export function SeasonalChecklistPanel({
  seasonalMenuOpen,
  visibleSeasonalPacks,
  selectedPackId,
  setSelectedPackId,
  seasonalBusy,
  selectedSeasonalPack,
  seasonalPlan,
  speciesProfile,
  confirmAddSeasonalPack,
  updateSeasonalPackItem,
  seasonalCancelRef,
  seasonalTriggerRef,
  setSeasonalMessage,
  seasonalMessage,
}: SeasonalChecklistPanelProps) {
  return (
    <>
    {seasonalMenuOpen && (
      <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3 space-y-2.5">
        <div className={INK_LABEL_CLASS}>
          Choose a seasonal barn checklist to preview
        </div>
        <div className="flex flex-wrap gap-2">
          {visibleSeasonalPacks.map((pack) => {
            const selected = selectedPackId === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                aria-pressed={selected}
                disabled={seasonalBusy}
                onClick={() => {
                  setSeasonalMessage('');
                  setSelectedPackId(selected ? null : pack.id);
                }}
                className={`min-h-11 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                  selected
                    ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                    : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                {pack.label}
              </button>
            );
          })}
        </div>

        {selectedSeasonalPack && seasonalPlan && (
          <div
            role="region"
            aria-label="Seasonal checklist preview"
            className="rounded-xl border border-[var(--workspace-sage)]/60 bg-[var(--workspace-canvas)] p-3 space-y-2"
          >
            <div>
              <div className={INK_LABEL_CLASS}>
                {selectedSeasonalPack.label}
              </div>
              <p className="text-xs text-[var(--workspace-muted)]">
                {selectedSeasonalPack.description}
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                To add ({seasonalPlan.toCreate.length}) — edit any step; clear one to skip it
              </div>
              <ul className="space-y-1.5">
                {selectedSeasonalPack.items.map((item, index) => {
                  const planned = seasonalPlan.toCreate.find((entry) => entry.title === item.title);
                  return (
                    <li key={index} className="space-y-0.5">
                      <input
                        type="text"
                        aria-label={`${selectedSeasonalPack.label} step ${index + 1}`}
                        value={item.title}
                        maxLength={120}
                        onChange={(event) => updateSeasonalPackItem(index, event.target.value)}
                        className="w-full min-h-11 px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs text-[var(--workspace-ink)]"
                      />
                      <div className="text-xs text-[var(--workspace-muted)]">
                        {item.category}, {item.priority}
                        {planned?.dueDateIso ? `, due ${formatReadableDate(planned.dueDateIso)}` : ''}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {seasonalPlan.toCreate.length === 0 && (
                <p className="text-xs text-[var(--workspace-muted)]">
                  Every chore in this checklist already exists as an open task for {speciesProfile.name}.
                </p>
              )}
            </div>
            {seasonalPlan.skippedTitles.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[var(--workspace-muted)]">
                  Skipped open duplicates ({seasonalPlan.skippedTitles.length})
                </div>
                <ul className="list-disc pl-5 text-xs text-[var(--workspace-muted)] space-y-0.5">
                  {seasonalPlan.skippedTitles.map((title) => (
                    <li key={title}>{title}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={seasonalPlan.toCreate.length === 0 || seasonalBusy}
                onClick={() => void confirmAddSeasonalPack()}
                className="min-h-11 px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-50"
              >
                {seasonalBusy
                  ? 'Adding…'
                  : `Add ${seasonalPlan.toCreate.length} ${seasonalPlan.toCreate.length === 1 ? 'task' : 'tasks'}`}
              </button>
              <button
                ref={seasonalCancelRef}
                type="button"
                disabled={seasonalBusy}
                onClick={() => {
                  setSelectedPackId(null);
                  seasonalTriggerRef.current?.focus();
                }}
                className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    )}

    {seasonalMessage && (
      <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--workspace-ink)]">
        {seasonalMessage}
      </p>
    )}
    </>
  );
}
