/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the Quick-Jump search index from the workspace: enabled screens, live animals, open tasks and memo pads, then ranks them against the typed query.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useQuickJumpIndex` memoizes active-only `QuickJumpItem` rows and an `IndexedEntry` map (sample, cross-species and duplicate-name metadata) from the snapshot and enabled routes, and ranks at most 25 matches with `rankQuickJumpItems`.
 */

import { useMemo } from 'react';

import {
  collectSampleManagedAnimalIds,
  isAnimalArchived,
  isSameSpecies,
  isSampleSpeciesMemo,
  type WorkspaceSnapshot,
} from '../../domain/models';
import {
  rankQuickJumpItems,
  type QuickJumpItem,
} from '../../domain/quickJumpIndex';
import { ROUTE_TITLES, type WorkspaceRoute } from '../../hooks/workspaceStore/workspaceRoutes';

import { ACTIVE_SCREEN_KEYWORDS, ALL_ROUTE_IDS, SETTINGS_SECTION_ENTRIES, type IndexedEntry } from './shared';

function stripLeadingHash(raw: string): string {
  return raw.replace(/^#+/, '').trim();
}

function multiSpeciesKeywords(
  route: string,
  profiles: WorkspaceSnapshot['speciesProfiles']
): string {
  if (profiles.length === 0) return '';
  const names = profiles.map((p) => p.name).join(' ');
  const births = profiles.map((p) => `${p.birthEventLabel} ${p.offspringLabel}`).join(' ');
  const parents = profiles.map((p) => `${p.maleLabel} ${p.femaleLabel}`).join(' ');
  const breeds = profiles.flatMap((p) => p.exampleBreeds ?? []).join(' ');
  if (route === 'herd') return `${names} ear tag tattoo id ${breeds} ${parents}`;
  if (route === 'breeding' || route === 'growth' || route === 'calendar') {
    return `${names} ${births} ${parents}`;
  }
  if (
    route === 'pedigree' ||
    route === 'genetics' ||
    route === 'shows' ||
    route === 'e-legs' ||
    route === 'reports'
  ) {
    return `${names} ${parents} ear tag tattoo id ${breeds}`;
  }
  if (route === 'tasks' || route === 'memo' || route === 'journal' || route === 'dashboard') {
    return `${names} ${births}`;
  }
  return names;
}

export function useQuickJumpIndex(
  snapshot: WorkspaceSnapshot,
  activeSpeciesName: string,
  isRouteEnabled: (route: string) => boolean,
  deferredQuery: string,
  sandboxOverrides?: Readonly<Partial<Record<string, string>>>
) {
  const indexed = useMemo(() => {
    const items: QuickJumpItem[] = [];
    const byId = new Map<string, IndexedEntry>();

    for (const route of ALL_ROUTE_IDS) {
      if (!isRouteEnabled(route)) continue;
      if (route === 'judge' && !snapshot.settings.enableJudgeNotebook) continue;
      const id = `screen:${route}`;
      const title = ROUTE_TITLES[route];
      const extraKeywords = `${ACTIVE_SCREEN_KEYWORDS[route] ?? ''} ${multiSpeciesKeywords(route, snapshot.speciesProfiles)}`.trim();
      const item: QuickJumpItem = {
        id,
        group: 'screen',
        title,
        subtitle: 'Open screen',
        keywords: `${route} ${title} ${extraKeywords}`.trim(),
      };
      items.push(item);
      byId.set(id, { item, target: { kind: 'screen', route } });
    }

    if (isRouteEnabled('settings')) {
      for (const section of SETTINGS_SECTION_ENTRIES) {
        if (section.id === 'calendar' && !isRouteEnabled('calendar')) continue;
        const id = `settings:${section.id}`;
        const item: QuickJumpItem = {
          id,
          group: 'screen',
          title: section.title,
          subtitle: 'Settings section',
          keywords: `${section.title} ${section.keywords}`.toLowerCase(),
        };
        items.push(item);
        byId.set(id, { item, target: { kind: 'settings', sectionId: section.id } });
      }
    }

    if (isRouteEnabled('herd')) {
      const cagesEnabled = isRouteEnabled('cages');
      const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
      const animalNameCounts = new Map<string, number>();
      const tattooCounts = new Map<string, number>();

      for (const animal of snapshot.animals) {
        if (animal.deletedAtIso) continue;
        const nameKey = animal.name.trim().toLowerCase();
        if (nameKey) animalNameCounts.set(nameKey, (animalNameCounts.get(nameKey) ?? 0) + 1);
        const cleanTattooKey = stripLeadingHash(animal.tattoo).toLowerCase();
        if (cleanTattooKey) {
          tattooCounts.set(cleanTattooKey, (tattooCounts.get(cleanTattooKey) ?? 0) + 1);
        }
      }

      for (const animal of snapshot.animals) {
        if (animal.deletedAtIso) continue;
        const rawTattoo = animal.tattoo.trim();
        const cleanTattoo = stripLeadingHash(rawTattoo);
        const name = animal.name.trim();
        const isSample = sampleManagedIds.has(animal.id);
        const archived = isAnimalArchived(animal);
        const isCrossSpecies =
          Boolean(activeSpeciesName) && !isSameSpecies(animal.species, activeSpeciesName);
        const hasDuplicateName = name !== '' && (animalNameCounts.get(name.toLowerCase()) ?? 0) > 1;
        const hasDuplicateTattoo =
          cleanTattoo !== '' && (tattooCounts.get(cleanTattoo.toLowerCase()) ?? 0) > 1;

        const statusLabel = archived
          ? animal.status === 'Sold' || animal.status === 'Deceased'
            ? `${animal.status} · Archived`
            : 'Archived'
          : animal.status;

        const subtitleParts: string[] = [animal.species, statusLabel];
        if (cleanTattoo) subtitleParts.push(`Ear #${cleanTattoo}`);
        if (hasDuplicateName || hasDuplicateTattoo) {
          if (animal.breed.trim()) subtitleParts.push(animal.breed.trim());
          if (animal.sex) subtitleParts.push(animal.sex);
          if (animal.birthDateIso && animal.birthDateIso.length >= 4) {
            subtitleParts.push(animal.birthDateIso.slice(0, 4));
          }
        }
        if (isSample) subtitleParts.push('Sample');

        const id = `animal:${animal.id}`;
        const item: QuickJumpItem = {
          id,
          group: 'animal',
          title: name || (cleanTattoo ? `Ear #${cleanTattoo}` : 'Unnamed animal'),
          subtitle: subtitleParts.join(' · '),
          keywords: [
            name,
            cleanTattoo,
            cleanTattoo ? `#${cleanTattoo}` : '',
            rawTattoo && rawTattoo !== cleanTattoo ? rawTattoo : '',
            animal.species,
            animal.breed,
            animal.variety,
            animal.sex,
            animal.status,
            animal.registrationNumber,
            cagesEnabled ? animal.cageLocation : '',
            archived ? 'archived' : '',
            isSample ? 'sample' : '',
          ]
            .filter(Boolean)
            .join(' '),
          species: animal.species,
        };
        items.push(item);
        byId.set(id, {
          item,
          target: {
            kind: 'animal',
            animalId: animal.id,
            species: animal.species,
            isCrossSpecies,
          },
          isSample,
          isCrossSpecies,
          switchSpeciesLabel: isCrossSpecies ? `Switch to ${animal.species}` : undefined,
        });
      }
    }

    if (isRouteEnabled('tasks')) {
      const ignoredIds = new Set(snapshot.settings.ignoredTaskIds ?? []);
      for (const task of snapshot.tasks) {
        if (task.completed || ignoredIds.has(task.id)) continue;
        const isCrossSpecies =
          Boolean(activeSpeciesName) && !isSameSpecies(task.species, activeSpeciesName);
        const subtitleParts: string[] = [
          task.species,
          task.dueDateIso ? `Due ${task.dueDateIso}` : 'No due date',
        ];
        if (task.linkedAnimalName.trim()) subtitleParts.push(task.linkedAnimalName.trim());

        const id = `task:${task.id}`;
        const item: QuickJumpItem = {
          id,
          group: 'task',
          title: task.title.trim() || 'Untitled task',
          subtitle: subtitleParts.join(' · '),
          keywords: [task.title, task.species, task.category, task.priority, task.dueDateIso, task.linkedAnimalName]
            .filter(Boolean)
            .join(' '),
          species: task.species,
        };
        items.push(item);
        byId.set(id, {
          item,
          target: {
            kind: 'task',
            taskId: task.id,
            species: task.species,
            isCrossSpecies,
          },
          isCrossSpecies,
          switchSpeciesLabel: isCrossSpecies ? `Switch to ${task.species}` : undefined,
        });
      }
    }

    if (isRouteEnabled('memo')) {
      const allMemo = (snapshot.settings.allSpeciesMemoText ?? '').trim();
      if (allMemo) {
        const id = 'note:all-species';
        const allMemoSnippet = allMemo.slice(0, 240).replace(/\s+/g, ' ');
        const item: QuickJumpItem = {
          id,
          group: 'note',
          title: 'All Species Memo',
          subtitle: 'Shared memo pad',
          keywords: `memo note all species ${allMemoSnippet}`,
        };
        items.push(item);
        byId.set(id, {
          item,
          target: { kind: 'note', scope: 'all', isCrossSpecies: false },
        });
      }

      for (const profile of snapshot.speciesProfiles) {
        const memo = (profile.memoText ?? '').trim();
        if (!memo) continue;
        const isSample = isSampleSpeciesMemo(profile.name, profile.memoText);
        const isCrossSpecies =
          Boolean(activeSpeciesName) && !isSameSpecies(profile.name, activeSpeciesName);
        const subtitleParts: string[] = [profile.name, 'Memo pad'];
        if (isSample) subtitleParts.push('Sample');

        const id = `note:species:${profile.id}`;
        const memoSnippet = memo.slice(0, 240).replace(/\s+/g, ' ');
        const item: QuickJumpItem = {
          id,
          group: 'note',
          title: `${profile.name} Memo`,
          subtitle: subtitleParts.join(' · '),
          keywords: `memo note ${profile.name} ${isSample ? 'sample ' : ''}${memoSnippet}`,
          species: profile.name,
        };
        items.push(item);
        byId.set(id, {
          item,
          target: {
            kind: 'note',
            scope: 'species',
            species: profile.name,
            isCrossSpecies,
          },
          isSample,
          isCrossSpecies,
          switchSpeciesLabel: isCrossSpecies ? `Switch to ${profile.name}` : undefined,
        });
      }
    }

    return { items, byId };
  }, [snapshot, activeSpeciesName, isRouteEnabled, sandboxOverrides]);

  const results = useMemo(
    () => rankQuickJumpItems(indexed.items, deferredQuery, 25),
    [indexed.items, deferredQuery]
  );

  return { indexed, results };
}
