/**
 * PART 1 — FOR HUMANS: Seasonal checklist state, effects and add handler for the Tasks screen.
 * PART 2 — FOR AI / DEVELOPERS: Seasonal checklist state, effects and add handler for the Tasks screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Seasonal checklist state, effects and add handler for the Tasks screen.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceTask } from '../../domain/models';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { localSaveNotice } from '../../app/localSaveNotice';
import {
  SEASONAL_TASK_PACKS,
  applySeasonalPackEdits,
  editSeasonalPackItem,
  normalizeSeasonalPackEdits,
  planSeasonalPackTasks,
  type SeasonalPackDef,
  type SeasonalPackEdits,
  type SeasonalPackId,
} from '../../domain/seasonalTaskPacks';
import type { useActionNotice } from '@utils/useActionNotice';
import type { TasksScreenProps } from './shared';

export function useSeasonalChecklist(
  tasks: WorkspaceTask[],
  speciesProfile: ActiveSpeciesData['speciesProfile'],
  todayIso: string,
  onSaveTask: TasksScreenProps['onSaveTask'],
  actionNotice: ReturnType<typeof useActionNotice>,
  savedEdits?: SeasonalPackEdits,
  onSaveEdits?: (edits: SeasonalPackEdits) => void | Promise<unknown>,
) {
  const [seasonalMenuOpen, setSeasonalMenuOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<SeasonalPackId | null>(null);
  const [packEdits, setPackEdits] = useState<SeasonalPackEdits>(() =>
    normalizeSeasonalPackEdits(savedEdits)
  );
  const [seasonalBusy, setSeasonalBusy] = useState(false);
  const [seasonalMessage, setSeasonalMessage] = useState('');
  const seasonalBusyRef = useRef(false);
  const seasonalCancelRef = useRef<HTMLButtonElement | null>(null);
  const seasonalTriggerRef = useRef<HTMLButtonElement | null>(null);
  const showsEnabled = isAppRouteEnabled('shows');
  const visibleSeasonalPacks = useMemo(
    () =>
      SEASONAL_TASK_PACKS.filter((pack) => pack.id !== 'show-season' || showsEnabled),
    [showsEnabled]
  );
  const selectedSeasonalPack = useMemo(() => {
    const base = visibleSeasonalPacks.find((pack) => pack.id === selectedPackId) ?? null;
    return base ? applySeasonalPackEdits(base, packEdits) : null;
  }, [visibleSeasonalPacks, selectedPackId, packEdits]);
  const updateSeasonalPackItem = (index: number, title: string) => {
    if (!selectedSeasonalPack) return;
    const edited = editSeasonalPackItem(selectedSeasonalPack, index, title);
    const next = normalizeSeasonalPackEdits({
      ...packEdits,
      [edited.id]: edited.items.map((item) => item.title),
    });
    setPackEdits(next);
    void onSaveEdits?.(next);
  };
  const seasonalPlan = useMemo(() => {
    if (!selectedSeasonalPack) return null;
    return planSeasonalPackTasks(
      selectedSeasonalPack.id,
      tasks,
      speciesProfile.name,
      todayIso,
      selectedSeasonalPack
    );
  }, [selectedSeasonalPack, tasks, speciesProfile.name, todayIso]);

  useEffect(() => {
    if (!selectedPackId) return;
    seasonalCancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (seasonalBusyRef.current) return;
        event.preventDefault();
        setSelectedPackId(null);
        seasonalTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPackId]);

  const confirmAddSeasonalPack = async () => {
    if (!selectedSeasonalPack || !seasonalPlan || seasonalPlan.toCreate.length === 0) return;
    if (seasonalBusyRef.current) return;
    seasonalBusyRef.current = true;
    setSeasonalBusy(true);
    setSeasonalMessage('');
    let okCount = 0;
    const total = seasonalPlan.toCreate.length;
    try {
      for (const item of seasonalPlan.toCreate) {
        try {
          const ok = await onSaveTask({
            species: item.species,
            title: item.title,
            category: item.category,
            priority: item.priority,
            dueDateIso: item.dueDateIso,
            linkedAnimalId: '',
            linkedAnimalName: '',
            linkedBreedingId: '',
            completed: false,
          });
          if (ok) okCount += 1;
        } catch {
          // Count as failed below; keep trying remaining items.
        }
      }
      const failedCount = total - okCount;
      if (failedCount === 0) {
        const msg = `Added ${okCount} ${okCount === 1 ? 'task' : 'tasks'} from ${selectedSeasonalPack.label}.`;
        setSeasonalMessage(msg);
        actionNotice.showSuccess(localSaveNotice(msg));
        setSelectedPackId(null);
        requestAnimationFrame(() => seasonalTriggerRef.current?.focus());
      } else {
        const msg = `Added ${okCount} of ${total} tasks — ${failedCount} failed to save.`;
        setSeasonalMessage(msg);
        actionNotice.showError(msg);
      }
    } finally {
      seasonalBusyRef.current = false;
      setSeasonalBusy(false);
    }
  };

  return [
    seasonalMenuOpen, setSeasonalMenuOpen, selectedPackId, setSelectedPackId,
    seasonalBusy, seasonalMessage, setSeasonalMessage, seasonalBusyRef,
    seasonalCancelRef, seasonalTriggerRef, visibleSeasonalPacks, selectedSeasonalPack,
    seasonalPlan, confirmAddSeasonalPack, updateSeasonalPackItem,
  ] as const;
}
