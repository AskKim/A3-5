/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Builds the show-day packing checklist from show entries, care logs, active withdrawal holds and animal needs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import { Animal, CareLog, ShowEvent, YMD_DATE } from './models';
import { buildWithdrawalByAnimalMap } from './alerts';

export type ShowPackingCategory =
  | 'carrier'
  | 'feed_water'
  | 'grooming'
  | 'tattoo'
  | 'entry'
  | 'remark_cards'
  | 'withdrawal'
  | 'general';

export interface ShowPackingItem {
  id: string;
  label: string;
  category: ShowPackingCategory;
  animalId?: string;
  animalName?: string;
  note?: string;
}

export interface ShowPackingList {
  showId: string;
  showName: string;
  showDateIso: string;
  enteredCount: number;
  hasActiveWithdrawal: boolean;
  items: ShowPackingItem[];
}

function safeStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function safeAnimals(animals: unknown): Animal[] {
  return Array.isArray(animals) ? (animals as Animal[]) : [];
}

function safeCareLogs(logs: unknown): CareLog[] {
  return Array.isArray(logs) ? (logs as CareLog[]) : [];
}

export function buildShowPackingList(
  show: ShowEvent | null | undefined,
  animals: Animal[] | null | undefined,
  careLogs: CareLog[] | null | undefined,
  options?: { todayIso?: string }
): ShowPackingList {
  const empty: ShowPackingList = {
    showId: '',
    showName: '',
    showDateIso: '',
    enteredCount: 0,
    hasActiveWithdrawal: false,
    items: [],
  };
  if (!show || typeof show !== 'object') return empty;
  const showId = safeStr((show as ShowEvent).id);
  const showName = safeStr((show as ShowEvent).name);
  const showDateIsoRaw = safeStr((show as ShowEvent).eventDateIso);
  const showDateIso = YMD_DATE.test(showDateIsoRaw) ? showDateIsoRaw : '';
  const referenceIso = options?.todayIso && YMD_DATE.test(options.todayIso) ? options.todayIso : showDateIso || '';
  const animalsList = safeAnimals(animals);
  const logs = safeCareLogs(careLogs);
  const byId = new Map(animalsList.map((a) => [a.id, a]));
  const enteredIds = Array.isArray((show as ShowEvent).enteredAnimalIds)
    ? ((show as ShowEvent).enteredAnimalIds as string[]).filter((x) => typeof x === 'string')
    : [];
  const enteredAnimals: Animal[] = [];
  for (const id of enteredIds) {
    const a = byId.get(id);
    if (a) enteredAnimals.push(a);
  }
  const withdrawalMap = buildWithdrawalByAnimalMap(logs, { todayIso: referenceIso || showDateIso || undefined });
  const items: ShowPackingItem[] = [];
  let hasActiveWithdrawal = false;
  for (const animal of enteredAnimals) {
    items.push({
      id: `carrier-${animal.id}`,
      label: `Carrier for ${animal.tattoo || animal.name || animal.id}`,
      category: 'carrier',
      animalId: animal.id,
      animalName: animal.name || animal.tattoo || animal.id,
    });
    items.push({
      id: `tattoo-${animal.id}`,
      label: `Tattoo/ID check: ${animal.tattoo || animal.name || animal.id}`,
      category: 'tattoo',
      animalId: animal.id,
      animalName: animal.name || animal.tattoo || animal.id,
    });
    const w = withdrawalMap.get(animal.id);
    if (w && w.isActive) {
      hasActiveWithdrawal = true;
      items.push({
        id: `withdrawal-${animal.id}`,
        label: `Withdrawal hold: ${animal.tattoo || animal.name || animal.id} until ${w.clearDateIso}`,
        category: 'withdrawal',
        animalId: animal.id,
        animalName: animal.name || animal.tattoo || animal.id,
        note: w.medicationSummary,
      });
    }
  }
  items.push({ id: 'feed-water-gear', label: 'Feed and water gear', category: 'feed_water' });
  items.push({ id: 'grooming-kit', label: 'Grooming kit', category: 'grooming' });
  items.push({ id: 'entry-confirmation', label: 'Entry confirmation', category: 'entry' });
  items.push({ id: 'remark-cards', label: 'Remark cards', category: 'remark_cards' });
  return {
    showId,
    showName,
    showDateIso,
    enteredCount: enteredAnimals.length,
    hasActiveWithdrawal,
    items,
  };
}

// Aliases for common naming variants
export const buildPackingList = buildShowPackingList;
export const buildShowPackingChecklist = buildShowPackingList;
export const getShowPackingList = buildShowPackingList;
export const createShowPackingList = buildShowPackingList;

export type PackingItem = ShowPackingItem;
export type PackingList = ShowPackingList;
export type ShowPackingChecklist = ShowPackingList;
export type ShowPackingListResult = ShowPackingList;
