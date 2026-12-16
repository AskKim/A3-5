/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shapes a report is made of, kept apart from the code that fills them in.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Verbatim move out of `src/domain/reportGenerators.ts`: the audience filter, its labels and the
 * `GeneratedReport` contract. Both the generators and the CSV/HTML serialisers need these, and
 * they may not import each other, so the shared types live here.
 */
import type { WeightUnit } from '../models';

export type ReportAudienceFilter =
  | 'All'
  | 'Male'
  | 'Female'
  | 'Non-Adult Male'
  | 'Non-Adult Female';

export const REPORT_AUDIENCE_FILTERS: ReadonlyArray<{
  value: ReportAudienceFilter;
  label: string;
}> = [
  { value: 'All', label: 'All (Male & Female)' },
  { value: 'Male', label: 'Male (All Ages)' },
  { value: 'Female', label: 'Female (All Ages)' },
  { value: 'Non-Adult Male', label: 'Non-Adult Male' },
  { value: 'Non-Adult Female', label: 'Non-Adult Female' },
];

export interface ReportGenerationOptions {
  filter?: ReportAudienceFilter;
  dateFromIso?: string;
  dateToIso?: string;
  referenceDateIso?: string;
  subjectAnimalId?: string;
  /**
   * The caller's answer for `isAppRouteEnabled('shows')` when it builds the report, so the show
   * columns leave with that module. Omitted, the columns stay.
   */
  showsModuleVisible?: boolean;
}

export interface ReportColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

export interface ReportRow {
  id: string;
  cells: Record<string, string | number>;
  animalId?: string;
  highlightTone?: 'normal' | 'warning' | 'danger' | 'success';
}

export interface ReportSummaryMetric {
  label: string;
  value: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
}

export interface GeneratedReport {
  reportId: string;
  title: string;
  category: string;
  description: string;
  speciesName: string;
  speciesAdded: boolean;
  audienceFilter: ReportAudienceFilter;
  /** Scope words printed beside the filter and count when the report lists part of the herd. */
  scopeNote?: string;
  generatedAtDateIso: string;
  weightUnit: WeightUnit;
  currencyCode: string;
  columns: ReportColumn[];
  rows: ReportRow[];
  summaryMetrics: ReportSummaryMetric[];
  emptyMessage: string;
}
