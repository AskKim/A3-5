/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types and helpers for the economics ledger tab and its parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `LedgerTabProps` and the shared draft, filter and margin helpers for the split ledger tab files.
 */

import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import type { Dispatch, SetStateAction } from 'react';

import type { Animal, SpeciesProfile, LedgerEntry } from '../../../domain/models';
import type { EconomicsTab, LedgerFormDraft } from '../ledgerDrafts';

import {
  computeAnimalProfitMargins,
  computeLitterProfitMargins,
  evaluateSpeciesEconomicsSummary,
} from '@askkim/pedigree-economics/economicsLedger';

type AnimalProfitMarginRow = ReturnType<typeof computeAnimalProfitMargins>[number];
type LitterProfitMarginRow = ReturnType<typeof computeLitterProfitMargins>[number];
type SpeciesEconomicsSummary = ReturnType<typeof evaluateSpeciesEconomicsSummary>;

type LedgerTypeFilter = 'all' | 'expense' | 'income';

export interface LedgerTabProps {
  activeTab: EconomicsTab;
  animalMargins: AnimalProfitMarginRow[];
  animals: Animal[];
  breedingLabelById: Map<string, string>;
  confirmDeleteLedgerId: string | null;
  currencyCode: string;
  dateFromIso: string;
  dateToIso: string;
  deleteLock: ReturnType<typeof useAsyncKeyedLock>;
  econSummary: SpeciesEconomicsSummary;
  filteredLedgerEntries: LedgerEntry[];
  herdById: Map<string, Animal>;
  ledgerCategoryFilter: string;
  ledgerSearch: string;
  ledgerTypeFilter: LedgerTypeFilter;
  litterMargins: LitterProfitMarginRow[];
  marginSubTab: "animals" | "litters";
  setConfirmDeleteLedgerId: Dispatch<SetStateAction<string | null>>;
  setDateFromIso: Dispatch<SetStateAction<string>>;
  setDateToIso: Dispatch<SetStateAction<string>>;
  setLedgerCategoryFilter: Dispatch<SetStateAction<string>>;
  setLedgerDraft: Dispatch<SetStateAction<LedgerFormDraft>>;
  setLedgerError: Dispatch<SetStateAction<string | null>>;
  setLedgerModalOpen: Dispatch<SetStateAction<boolean>>;
  setLedgerSearch: Dispatch<SetStateAction<string>>;
  setLedgerTypeFilter: Dispatch<SetStateAction<LedgerTypeFilter>>;
  setLightboxEntry: Dispatch<SetStateAction<LedgerEntry | null>>;
  setMarginSubTab: Dispatch<SetStateAction<"animals" | "litters">>;
  speciesProfile: SpeciesProfile;
  onOpenAnimal: (animalId: string) => void;
  onDeleteLedgerEntry: (id: string) => Promise<void> | void;
}
