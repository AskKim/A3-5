/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Fixture builders and light contract mocks for the Herd screen filter and bulk suite. The herd
 * screen, filters, selectors, conflict rules, show honors and genetics surfaces stay real; heavy
 * modules no assertion reads are replaced by light contracts of the same shape.
 */
import { createElement, useSyncExternalStore, type ReactNode } from 'react';
import type { ActiveSpeciesData } from '../../../hooks/workspaceStore/storeFacades';
import type { Animal, CareLog, ShowEvent, WorkspaceSnapshot } from '../../../domain/models';
import { addDaysIso, todayDateIso } from '../../../domain/models';
import { analyzeWorkspaceAnimalConflicts } from '../../../domain/animalConflicts';
import { activeDataFrom } from '../activeSpeciesDataFixture';
import {
  getSandboxModuleOverrides,
  isModulePanelOn,
  subscribeSandboxModuleOverrides,
  type AppModuleId,
} from '../../../app/moduleHiderIds';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  breed: 'New Zealand',
  variety: 'Red',
  cageLocation: 'R-1',
  registrationNumber: 'REG-77',
  grandChampionNumber: 'GC-4',
  birthDateIso: '2025-03-01',
  forSale: true,
  askingPriceCents: 4500,
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  cageLocation: 'R-2',
  birthDateIso: '2024-06-01',
  needsAttention: true,
});
const pip = makeAnimal('a-junior', {
  name: 'Pip',
  sex: 'Female',
  status: 'Junior',
  tattoo: 'P-3',
  variety: 'Blue',
  cageLocation: 'R-3',
  birthDateIso: '2026-01-05',
});
const hazel = makeAnimal('a-arch', {
  name: 'Hazel',
  sex: 'Female',
  status: 'Archived',
  tattoo: 'H-4',
  birthDateIso: '2023-04-01',
});
/** Shares Willow's tattoo, so the conflict engine flags both sides of the duplicate. */
const sage = makeAnimal('a-sage', {
  name: 'Sage',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  birthDateIso: '2025-05-01',
});
/** Willow's recorded offspring. */
const clover = makeAnimal('a-clover', {
  name: 'Clover',
  sex: 'Female',
  status: 'Junior',
  tattoo: 'K-8',
  damId: 'a-doe',
  birthDateIso: '2026-02-01',
});

const roster: Animal[] = [willow, cedar, pip, hazel, sage, clover];

const baseLogs: CareLog[] = [
  {
    id: 'log-vet',
    species: 'Rabbit',
    animalId: 'a-buck',
    dateIso: todayDateIso(),
    type: 'Health / Vet',
    title: 'Deworming',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Ivermectin',
    withdrawalDays: 3,
    withdrawalClearDateIso: addDaysIso(todayDateIso(), 3),
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  },
];

function showEvent(overrides: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id: 'show-1',
    species: 'Rabbit',
    name: 'Spring Classic',
    location: 'Hall B',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-04-11',
    entryDeadlineIso: '',
    enteredAnimalIds: ['a-doe'],
    results: [
      {
        animalId: 'a-doe',
        classPlacement: '1st of 6',
        awards: ['BOB'],
        judgeName: 'M. Okafor',
        judgeNotes: 'Best coat density in the class.',
        legsEarned: 2,
        pointsEarned: 12,
        legCertificateNumber: 'LC-0912',
        eLegAttachments: [
          {
            id: 'eleg-1',
            fileName: 'leg-0912.png',
            mimeType: 'image/png',
            width: 1,
            height: 1,
            storedBytes: 68,
            thumbnailDataUrl: PIXEL,
            dataUrl: PIXEL,
            caption: 'Leg 2 of 3',
            addedAtIso: TS,
          },
        ],
      },
    ],
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

interface HarnessOptions {
  selectedAnimalId?: string | null;
  animals?: Animal[];
  logs?: CareLog[];
  shows?: ShowEvent[];
  settings?: WorkspaceSnapshot['settings'];
}

const settings = makeSettings({ preferredUnit: 'grams' });
const speciesProfile = makeSpeciesProfile('Rabbit');

function activeDataFor(snapshot: WorkspaceSnapshot, animals: Animal[]): ActiveSpeciesData {
  const conflictsByAnimalId = analyzeWorkspaceAnimalConflicts(animals);
  let conflicted = 0;
  let activeConflicts = 0;
  for (const summary of conflictsByAnimalId.values()) {
    if (summary.hasAnyConflict) conflicted++;
    if (summary.hasActiveConflict) activeConflicts++;
  }
  return activeDataFrom(snapshot, 'Rabbit', {
    animals,
    activeAnimals: animals.filter((animal) => animal.status !== 'Archived'),
    archivedAnimals: animals.filter((animal) => animal.status === 'Archived'),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId,
    conflictedAnimalCount: conflicted,
    activeConflictAnimalCount: activeConflicts,
  });
}

const defaultSnapshot: WorkspaceSnapshot = makeEmptySnapshot({
  settings,
  speciesProfiles: [speciesProfile],
  animals: roster,
  careLogs: baseLogs,
  shows: [],
});
const defaultActiveData: ActiveSpeciesData = activeDataFor(defaultSnapshot, roster);

const ignoredWillow: Animal = { ...willow, ignoredConflicts: ['duplicate_tattoo'] };
const ignoredSage: Animal = { ...sage, ignoredConflicts: ['duplicate_tattoo'] };

export {
  TS,
  PIXEL,
  willow,
  cedar,
  pip,
  hazel,
  sage,
  clover,
  roster,
  baseLogs,
  showEvent,
  settings,
  speciesProfile,
  activeDataFor,
  defaultSnapshot,
  defaultActiveData,
  ignoredWillow,
  ignoredSage,
};
export type { HarnessOptions };

/** Light backup-status predicate: only the non-seed record test onboarding reads. */
export function backupStatus() {
  const isSampleId = (id: unknown): boolean => typeof id === 'string' && id.startsWith('seed-');
  const rowsHaveReal = (rows: readonly { id: string }[] | undefined): boolean =>
    (rows ?? []).some((row) => !isSampleId(row.id));
  return {
    hasNonTestingWorkspaceData: (snapshot: WorkspaceSnapshot): boolean => {
      const collections = [
        snapshot.animals,
        snapshot.animalPhotos,
        snapshot.breedings,
        snapshot.cages,
        snapshot.tasks,
        snapshot.careLogs,
        snapshot.shows,
        snapshot.feedBatches,
        snapshot.feedAllocations,
        snapshot.ledgerEntries,
        snapshot.processingLogs,
        snapshot.youthProjectBooks,
        snapshot.clientContacts,
        snapshot.waitlistEntries,
        snapshot.animalReservations,
        snapshot.woolHarvests,
        snapshot.mileageLogs,
        snapshot.journalEntries,
        snapshot.judgeClubs,
        snapshot.judgeAssignments,
        snapshot.judgeExpenses,
      ];
      if (collections.some((rows) => rowsHaveReal(rows))) return true;
      if (snapshot.speciesProfiles.some((profile) => !['rabbit', 'cavy', 'guinea pig'].includes(profile.name.trim().toLowerCase()))) {
        return true;
      }
      return Boolean(
        snapshot.settings.workspaceNameOnboarded ||
          snapshot.settings.setupCompletedAt ||
          (snapshot.settings.breederName || '').trim()
      );
    },
  };
}


/** Light ModuleOwned wrapper: keeps the same module gate and DOM tags without the badge inspector. */
export function moduleOwned() {
  function ModuleOwned(props: {
    moduleId: AppModuleId;
    label?: string;
    children?: ReactNode;
  }) {
    const { moduleId, label, children } = props;
    useSyncExternalStore(
      subscribeSandboxModuleOverrides,
      getSandboxModuleOverrides,
      getSandboxModuleOverrides
    );
    if (!isModulePanelOn(moduleId)) return null;
    return createElement(
      'div',
      { 'data-module-owner': moduleId, 'data-module-label': label, style: { display: 'contents' } },
      children
    );
  }
  return { ModuleOwned };
}

/** Light saved-view helpers: same scope and store shape, with no assertion on saved presets. */
export function savedViews() {
  type ViewRecord<TFilter> = {
    id: string;
    name: string;
    filter: TFilter;
    createdAt: string;
  };
  type ViewStore<TFilter> = {
    version?: number;
    lastByScope: Record<string, TFilter>;
    presetsByScope: Record<string, ViewRecord<TFilter>[]>;
  };
  const empty = <TFilter,>(): ViewStore<TFilter> => ({
    version: 1,
    lastByScope: {},
    presetsByScope: {},
  });
  const cleanName = (raw: unknown): string =>
    typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, 40) : '';
  return {
    HERD_SAVED_VIEWS_STORAGE_KEY: 'pedigree.herd.savedViews.v1',
    MAX_SAVED_VIEWS_PER_SCOPE: 12,
    MAX_SAVED_VIEW_NAME_LENGTH: 40,
    resolveSavedViewsScope: (speciesId?: string | null, isSampleHerd = false): string => {
      const normalized = (speciesId ?? '').trim().toLowerCase() || 'default';
      if (normalized.startsWith('sample:')) return normalized;
      if (normalized.startsWith('real:')) {
        return isSampleHerd ? `sample:${normalized.slice(5) || 'default'}` : normalized;
      }
      return isSampleHerd ? `sample:${normalized}` : `real:${normalized}`;
    },
    createEmptySavedViewsStore: empty,
    loadSavedViews: <TFilter,>() => empty<TFilter>(),
    persistSavedViews: <TFilter,>(_key: string, _store: ViewStore<TFilter>) => ({
      ok: true,
      quotaExceeded: false,
    }),
    saveLastView: <TFilter,>(
      store: ViewStore<TFilter>,
      scope: string,
      filter: TFilter
    ): ViewStore<TFilter> => ({
      ...store,
      lastByScope: { ...store.lastByScope, [scope]: filter },
    }),
    upsertPresetView: <TFilter,>(
      store: ViewStore<TFilter>,
      scope: string,
      name: string,
      filter: TFilter,
      id?: string
    ) => {
      const cleaned = cleanName(name);
      if (!cleaned) {
        return {
          ok: false as const,
          reason: 'empty_name' as const,
          message: 'Enter a name for this view.',
          store,
        };
      }
      const existing = store.presetsByScope[scope] ?? [];
      const found = id ? existing.find((item) => item.id === id) : undefined;
      const record: ViewRecord<TFilter> = found
        ? { ...found, name: cleaned, filter }
        : {
            id: id || `preset-${existing.length + 1}`,
            name: cleaned,
            filter,
            createdAt: new Date().toISOString(),
          };
      const nextList = found
        ? existing.map((item) => (item.id === record.id ? record : item))
        : [...existing, record];
      return {
        ok: true as const,
        updated: Boolean(found),
        record,
        store: {
          ...store,
          presetsByScope: { ...store.presetsByScope, [scope]: nextList },
        },
      };
    },
    deletePresetView: <TFilter,>(store: ViewStore<TFilter>, scope: string, id: string) => {
      const existing = store.presetsByScope[scope] ?? [];
      const deleted = existing.find((item) => item.id === id) ?? null;
      if (!deleted) return { store, deleted: null };
      const nextList = existing.filter((item) => item.id !== id);
      const presetsByScope = { ...store.presetsByScope };
      if (nextList.length > 0) presetsByScope[scope] = nextList;
      else delete presetsByScope[scope];
      return { deleted, store: { ...store, presetsByScope } };
    },
  };
}
