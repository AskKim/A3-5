/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's interaction state and effects: the animal editor and
 * sample-data ask, the pending editor draft banner, the first-animal arrival ask, and the cold
 * store and species-settings modal flags.
 * PART 2 — FOR AI / DEVELOPERS: The interaction state and effects split out of HerdScreen (R9 herd child).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { FIRST_ANIMAL_DOOR_KEY } from '../../domain/models';
import type { Animal } from '../../domain/models';
import { animalEditorDraftKey, clearFormDraft, listFormDrafts } from '../../domain/models/helpers';
import { getSafeSessionStorage } from '../../app/ports/storageProbes';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdScreenStore } from '../herdScreenStoreProps';


interface PendingAnimalDraft {
  key: string;
  animalId: string | null;
  name: string;
  species: string;
}

export function useHerdScreenInteraction(
  store: HerdScreenStore,
  animals: Animal[],
  speciesProfile: ActiveSpeciesData['speciesProfile'],
  speciesSampleRecordCount: number,
  workspaceRestoreAtIso?: string
) {
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [showAnimalModal, setShowAnimalModal] = useState(false);
  const [pendingAnimalDraft, setPendingAnimalDraft] = useState<PendingAnimalDraft | null>(null);
  // One ask per species per session before the first own animal is written into a herd that still
  // holds sample rows: remove them first (the default) or knowingly keep both.
  const [showSampleBeforeAdd, setShowSampleBeforeAdd] = useState(false);
  const [sampleAddDecided, setSampleAddDecided] = useState<Record<string, boolean>>({});
  const beginAddAnimal = () => {
    if (speciesSampleRecordCount > 0 && !sampleAddDecided[speciesProfile.name]) {
      setShowSampleBeforeAdd(true);
      return;
    }
    setEditingAnimal(null);
    setShowAnimalModal(true);
  };
  const refreshPendingAnimalDraft = useCallback(() => {
    const keyPrefix = animalEditorDraftKey(workspaceRestoreAtIso, speciesProfile.name, '');
    const drafts = listFormDrafts<{ version?: number; fields?: unknown[] }>(keyPrefix).filter(
      (entry) => {
        const data = entry.data;
        if (!data || !Array.isArray(data.fields)) return false;
        if (data.version !== undefined && data.version !== 2) return false;
        if (data.fields.length !== 38 && data.fields.length !== 31) return false;
        const idPart = entry.key.slice(keyPrefix.length);
        if (idPart === 'new') return true;
        const animal = animals.find((item) => item.id === idPart);
        if (!animal) return false;
        if (animal.deletedAtIso) {
          clearFormDraft(entry.key);
          return false;
        }
        return true;
      }
    );
    const newest = drafts[0];
    if (!newest) {
      setPendingAnimalDraft(null);
      return;
    }
    const idPart = newest.key.slice(keyPrefix.length);
    const animal = idPart === 'new' ? null : animals.find((item) => item.id === idPart) ?? null;
    const rawName = newest.data.fields?.[1];
    const storedName = typeof rawName === 'string' ? rawName.trim() : '';
    setPendingAnimalDraft({
      key: newest.key,
      animalId: idPart === 'new' ? null : idPart,
      name: storedName || animal?.name || '',
      species: speciesProfile.name,
    });
  }, [animals, speciesProfile.name, workspaceRestoreAtIso]);
  useEffect(() => {
    if (showAnimalModal) return;
    refreshPendingAnimalDraft();
  }, [refreshPendingAnimalDraft, showAnimalModal]);
  const openPendingAnimalDraft = () => {
    if (!pendingAnimalDraft) return;
    if (pendingAnimalDraft.animalId === null) {
      beginAddAnimal();
      return;
    }
    const animal = animals.find((item) => item.id === pendingAnimalDraft.animalId);
    if (!animal || animal.deletedAtIso) {
      if (animal?.deletedAtIso) clearFormDraft(pendingAnimalDraft.key);
      refreshPendingAnimalDraft();
      return;
    }
    setEditingAnimal(animal);
    setShowAnimalModal(true);
  };
  // The Home first-animal card asked for this before it opened the screen: open the register form at
  // once, so the keeper types the animal instead of pressing a second Register button. The ask is
  // read on arrival only and removed as it is read, so a later visit to an empty herd keeps its own
  // door (keeper walk finding 2, 2026-12-14).
  const firstAnimalAskReadRef = useRef(false);
  useEffect(() => {
    if (firstAnimalAskReadRef.current) return;
    firstAnimalAskReadRef.current = true;
    let ask: string | null = null;
    try {
      const ss = getSafeSessionStorage();
      ask = ss?.getItem(FIRST_ANIMAL_DOOR_KEY) ?? null;
      if (ask !== null) ss?.removeItem(FIRST_ANIMAL_DOOR_KEY);
    } catch {
      // Blocked storage is the answer, not a failure: no ask was written, so this visit is a plain
      // one and the empty herd keeps its own Register button.
      ask = null;
    }
    if (ask && ask === speciesProfile.name) beginAddAnimal();
  }, []);

  const finishSampleAsk = async (removeFirst: boolean) => {
    setShowSampleBeforeAdd(false);
    setSampleAddDecided((prev) => ({ ...prev, [speciesProfile.name]: true }));
    if (removeFirst) await store.deleteSpeciesTestingData(speciesProfile.name);
    setEditingAnimal(null);
    setShowAnimalModal(true);
  };
  const [showColdStoreModal, setShowColdStoreModal] = useState(false);
  // The ear-number collision dialog sends the keeper here to change the species' uniqueness level.
  const [showSpeciesSettings, setShowSpeciesSettings] = useState(false);

  return [
    editingAnimal,
    setEditingAnimal,
    showAnimalModal,
    setShowAnimalModal,
    pendingAnimalDraft,
    showSampleBeforeAdd,
    setShowSampleBeforeAdd,
    beginAddAnimal,
    openPendingAnimalDraft,
    finishSampleAsk,
    showColdStoreModal,
    setShowColdStoreModal,
    showSpeciesSettings,
    setShowSpeciesSettings,
  ] as const;
}
