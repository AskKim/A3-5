/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Which animal the pedigree shows, its primary photo, and the history trail for moving between animals.
 * PART 2 — FOR AI / DEVELOPERS: Subject and history concern split out of `usePedigreeScreenBindings`.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animal,
  selectDefaultPedigreeSubjectId,
} from '../../domain/models';

export function usePedigreeHistory(
  selectedSubjectId: string | null,
  herdById: Map<string, Animal>,
  animals: Animal[],
  primaryPhotoByAnimalId: Map<string, { id: string; dataUrl?: string; thumbnailDataUrl?: string }>,
  speciesProfileName: string,
  onSelectSubject: (id: string) => void
) {

  const viewportRef = useRef<HTMLDivElement | null>(null);

  const subject = useMemo(() => {
    if (selectedSubjectId && herdById.has(selectedSubjectId)) {
      const selected = herdById.get(selectedSubjectId);
      if (selected) return selected;
    }
    const defaultId = selectDefaultPedigreeSubjectId(animals);
    return (defaultId ? herdById.get(defaultId) : undefined) ?? animals[0] ?? null;
  }, [selectedSubjectId, herdById, animals]);

  const subjectPrimaryPhoto = subject ? primaryPhotoByAnimalId.get(subject.id) : undefined;

  const [historyIds, setHistoryIds] = useState<string[]>(() =>
    selectedSubjectId ? [selectedSubjectId] : []
  );
  const internalNavIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!subject) {
      setHistoryIds([]);
      return;
    }
    if (internalNavIdRef.current === subject.id) {
      internalNavIdRef.current = null;
      return;
    }
    setHistoryIds([subject.id]);
  }, [subject?.id, speciesProfileName]);

  const historyAnimals = useMemo(() => {
    const resolved = historyIds
      .map((id) => herdById.get(id))
      .filter((a): a is Animal => Boolean(a));
    if (subject && (resolved.length === 0 || resolved[resolved.length - 1].id !== subject.id)) {
      return [...resolved, subject];
    }
    return resolved;
  }, [historyIds, herdById, subject]);

  const handleSelectRootFromDropdown = (id: string) => {
    internalNavIdRef.current = id;
    setHistoryIds([id]);
    onSelectSubject(id);
    if (viewportRef.current) {
      viewportRef.current.scrollLeft = 0;
    }
  };

  const handleDrillToAnimal = (id: string) => {
    if (subject && id === subject.id) return;
    const base = historyIds.filter((entry) => herdById.has(entry));
    const currentTrail =
      subject && base[base.length - 1] !== subject.id ? [...base, subject.id] : base;
    const nextHistory =
      currentTrail.length > 0 && id === currentTrail[0] ? [id] : [...currentTrail, id];
    internalNavIdRef.current = id;
    setHistoryIds(nextHistory);
    onSelectSubject(id);
    if (viewportRef.current) {
      viewportRef.current.scrollLeft = 0;
    }
  };

  const handleJumpToHistoryIndex = (index: number) => {
    const validIds = historyAnimals.map((a) => a.id);
    if (index < 0 || index >= validIds.length) return;
    const nextHistory = validIds.slice(0, index + 1);
    const targetId = nextHistory[nextHistory.length - 1];
    setHistoryIds(nextHistory);
    if (targetId && targetId !== subject?.id) {
      internalNavIdRef.current = targetId;
      onSelectSubject(targetId);
      if (viewportRef.current) {
        viewportRef.current.scrollLeft = 0;
      }
    }
  };

  return {
    handleDrillToAnimal,
    handleJumpToHistoryIndex,
    handleSelectRootFromDropdown,
    historyAnimals,
    historyIds,
    internalNavIdRef,
    setHistoryIds,
    subject,
    subjectPrimaryPhoto,
    viewportRef,
  };
}
