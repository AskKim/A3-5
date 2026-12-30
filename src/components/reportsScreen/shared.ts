/** @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props, types and pure helpers for the Reports screen parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `ReportsScreenProps`, `PrintPreviewState` and catalogue, filter and export helpers.
 */
import {
  Baby,
  CalendarDays,
  ClipboardList,
  DollarSign,
  FileSpreadsheet,
  HeartPulse,
  Scale,
  Settings,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Tag,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { WorkspaceSnapshot, SpeciesProfile } from '../../domain/models';
import type { ReportCatalogEntrySpec, ReportIconKey } from '@askkim/pedigree-reports/reportCatalog';
import type { GeneratedReport } from '../../domain/reportGenerators/reportTypes';
import { WEIGHT_UNIT_OPTIONS } from '../../domain/models';
import { foldSearchText } from '../../domain/inputSanitization';

export const REPORT_ICON_MAP: Record<ReportIconKey, LucideIcon> = {
  calendar: CalendarDays,
  roster: ClipboardList,
  tag: Tag,
  income: DollarSign,
  weight: Scale,
  breeding: Sparkles,
  medicine: Stethoscope,
  health: HeartPulse,
  ultrasound: FileSpreadsheet,
  alert: ShieldAlert,
  offspring: Baby,
  users: Users,
  ownership: Settings,
};

export interface ReportsScreenProps {
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  speciesProfiles: SpeciesProfile[];
  onSelectSpecies?: (speciesName: string) => void;
  onOpenAnimal?: (animalId: string) => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

export interface PrintPreviewState {
  title: string;
  filename: string;
  html: string;
}

export function collectReportCategories(catalogEntries: ReportCatalogEntrySpec[]): string[] {
  const set = new Set<string>();
  for (const entry of catalogEntries) {
    set.add(entry.category);
  }
  return ['All', ...Array.from(set)];
}

export function filterCatalogEntries(
  catalogEntries: ReportCatalogEntrySpec[],
  query: string,
  selectedCategory: string
): ReportCatalogEntrySpec[] {
  const q = foldSearchText(query);
  return catalogEntries.filter((entry) => {
    if (selectedCategory !== 'All' && entry.category !== selectedCategory) {
      return false;
    }
    if (!q) return true;
    return (
      foldSearchText(entry.title).includes(q) ||
      foldSearchText(entry.description).includes(q) ||
      foldSearchText(entry.category).includes(q)
    );
  });
}

export function filterReportRows(
  activeReport: GeneratedReport,
  query: string
): GeneratedReport['rows'] {
  const q = foldSearchText(query);
  if (!q) return activeReport.rows;
  return activeReport.rows.filter((row) =>
    activeReport.columns.some((col) =>
      foldSearchText(String(row.cells[col.key] ?? '')).includes(q)
    )
  );
}

export function resolveWeightUnitShortLabel(rawWeightUnit: string): string {
  return WEIGHT_UNIT_OPTIONS.find((option) => option.value === rawWeightUnit)?.shortLabel ?? rawWeightUnit;
}

export function exportScopeNoteFor(
  activeReport: GeneratedReport | null,
  deferredTableSearch: string,
  displayedRowsLength: number
): string {
  return activeReport && deferredTableSearch.trim() && displayedRowsLength !== activeReport.rows.length
    ? 'CSV & Print match this search'
    : 'CSV & Print include all rows';
}

export function csvDownloadErrorMessage(error: unknown): string {
  const detail = error instanceof Error && error.message.trim() ? `: ${error.message.trim()}` : '.';
  return `Could not download CSV${detail}`;
}
