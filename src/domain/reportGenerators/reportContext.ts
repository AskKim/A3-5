/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shape every report body builder receives and returns.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved from `reportGenerators.ts` unchanged: the per-report context, the shared helpers object and
 * the body a builder returns. No value lives here, so importing it never pulls a builder in.
 */

import type {
  Animal,
  BreedingRecord,
  CareLog,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSnapshot,
  WeightUnit,
} from '../models';
import type { ReportCatalogEntrySpec } from '@askkim/pedigree-reports/reportCatalog';
import type {
  ReportAudienceFilter,
  ReportColumn,
  ReportRow,
  ReportSummaryMetric,
} from '@askkim/pedigree-reports/reportTypes';

export interface ReportContext {
  snapshot: WorkspaceSnapshot;
  speciesProfile: SpeciesProfile;
  spec: ReportCatalogEntrySpec;
  filter: ReportAudienceFilter;
  dateFromIso: string;
  dateToIso: string;
  referenceDateIso: string;
  subjectAnimalId: string;
  weightUnit: WeightUnit;
  currencyCode: string;
  idShortLabel: string;
  birthLabel: string;
  offspringPlural: string;
  speciesAnimals: Animal[];
  animalById: Map<string, Animal>;
  speciesBreedings: BreedingRecord[];
  speciesCareLogs: CareLog[];
  /** This species' shows — empty when the `shows` module is hidden at generation time. */
  speciesShows: ShowEvent[];
  /** `false` when `shows` is hidden: the body leaves out every show column and metric. */
  showColumnsVisible: boolean;
  herdMap: Map<string, Animal>;
}

export interface ReportBody {
  columns: ReportColumn[];
  rows: ReportRow[];
  summaryMetrics: ReportSummaryMetric[];
  emptyMessage?: string;
  /** Scope words a keeper sees beside the count, e.g. the roster's `Active (2) · Active hides 1 archived.`. */
  scopeNote?: string;
}


export interface ReportBodyHelpers {
  spShows: ReportContext['snapshot']['shows'];
  showColumnsVisible: boolean;
  matchesFilter: (animal: Animal | undefined) => boolean;
  matchesBreedingFilter: (breeding: BreedingRecord) => boolean;
}

    // 1. Birth Calendar (By ID)
