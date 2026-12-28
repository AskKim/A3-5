/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reports for one species, built from the records you already have.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive Per-Species Reports Screen (`ReportsScreen`).
 *
 * Strictly scoped to livestock species added in `snapshot.speciesProfiles`.
 * Supports live catalog search, category & audience filtering (`All`, `Male`,
 * `Female`, `Non-Adult Male`, `Non-Adult Female`), optional date windows,
 * interactive tabular previews, animal deep-links, UTF-8 CSV download, and
 * white-paper PDF printing via `PrintPreviewModal`.
 */

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Baby,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  DollarSign,
  Download,
  FileSpreadsheet,
  HeartPulse,
  Printer,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Tag,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  WorkspaceSnapshot,
  isAnimalAvailableForBreeding,
  isSameSpecies,
  SpeciesProfile,
  WEIGHT_UNIT_OPTIONS,
} from '../domain/models';
import { buildReportCatalogForSpecies, ReportIconKey } from '../domain/reportCatalog';
import {
  buildPrintableReportHtml,
  buildReportFileName,
  exportReportToCsv,
  generateSpeciesReport,
  REPORT_AUDIENCE_FILTERS,
  ReportAudienceFilter,
} from '../domain/reportGenerators';
import { foldSearchText } from '../domain/inputSanitization';
import { useVirtualWindow } from '@utils/useVirtualWindow';
import { downloadTextFile } from '@utils/webFileActions';
import { PrintPreviewModal } from './PrintPreviewModal';

const REPORT_ICON_MAP: Record<ReportIconKey, LucideIcon> = {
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

interface ReportsScreenProps {
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  speciesProfiles: SpeciesProfile[];
  onSelectSpecies?: (speciesName: string) => void;
  onOpenAnimal?: (animalId: string) => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

export function ReportsScreen({
  snapshot,
  activeSpeciesName,
  speciesProfiles,
  onSelectSpecies,
  onOpenAnimal,
  onGoToHerd,
  onOpenHerd,
}: ReportsScreenProps) {
  const openHerd = onGoToHerd ?? onOpenHerd;
  const [selectedSpeciesName, setSelectedSpeciesName] = useState<string>(activeSpeciesName);
  const [selectedReportId, setSelectedReportId] = useState<string>('roster-report');
  const [mobileView, setMobileView] = useState<'catalog' | 'preview'>('catalog');
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [audienceFilter, setAudienceFilter] = useState<ReportAudienceFilter>('All');
  const [dateFromIso, setDateFromIso] = useState<string>('');
  const [dateToIso, setDateToIso] = useState<string>('');
  const [subjectAnimalId, setSubjectAnimalId] = useState<string>('');
  const [tableSearch, setTableSearch] = useState<string>('');
  const deferredCatalogSearch = useDeferredValue(catalogSearch);
  const deferredTableSearch = useDeferredValue(tableSearch);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [printPreview, setPrintPreview] = useState<{
    title: string;
    filename: string;
    html: string;
  } | null>(null);
  const previewBackButtonRef = useRef<HTMLButtonElement | null>(null);
  const reportToRefocusRef = useRef<string | null>(null);

  useEffect(() => {
    const matchesActive = speciesProfiles.some((sp) => sp.name === activeSpeciesName);
    if (matchesActive) {
      setSelectedSpeciesName(activeSpeciesName);
    } else if (speciesProfiles.length > 0) {
      setSelectedSpeciesName((prev) =>
        speciesProfiles.some((sp) => sp.name === prev) ? prev : speciesProfiles[0].name
      );
    }
  }, [activeSpeciesName, speciesProfiles]);

  // Clear animal-specific focus when switching species
  useEffect(() => {
    setSubjectAnimalId('');
    setTableSearch('');
  }, [selectedSpeciesName]);

  const selectedSpeciesProfile = useMemo(() => {
    if (speciesProfiles.length === 0) return null;
    return (
      speciesProfiles.find((sp) => sp.name === selectedSpeciesName) ||
      speciesProfiles.find((sp) => sp.name === activeSpeciesName) ||
      speciesProfiles[0]
    );
  }, [speciesProfiles, selectedSpeciesName, activeSpeciesName]);

  const youth4hBooksEnabled = isAppRouteEnabled('youth-4h-books');
  const youthFfaBooksEnabled = isAppRouteEnabled('youth-ffa-books');
  const catalogEntries = useMemo(() => {
    if (!selectedSpeciesProfile) return [];
    return buildReportCatalogForSpecies(selectedSpeciesProfile, {
      youth4hBooksEnabled,
      youthFfaBooksEnabled,
    });
  }, [selectedSpeciesProfile, youth4hBooksEnabled, youthFfaBooksEnabled]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const entry of catalogEntries) {
      set.add(entry.category);
    }
    return ['All', ...Array.from(set)];
  }, [catalogEntries]);

  const filteredCatalogEntries = useMemo(() => {
    const q = foldSearchText(deferredCatalogSearch);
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
  }, [catalogEntries, deferredCatalogSearch, selectedCategory]);

  // Ensure selectedReportId remains valid when switching species
  useEffect(() => {
    if (catalogEntries.length === 0) return;
    if (!catalogEntries.some((e) => e.id === selectedReportId)) {
      setSelectedReportId(catalogEntries[0].id);
    }
  }, [catalogEntries, selectedReportId]);

  const eligibleBreedWithSubjects = useMemo(() => {
    if (!selectedSpeciesProfile) return [];
    return snapshot.animals
      .filter(
        (a) =>
          isSameSpecies(a.species, selectedSpeciesProfile.name) &&
          isAnimalAvailableForBreeding(a) &&
          (a.sex === 'Male' || a.sex === 'Female')
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [snapshot.animals, selectedSpeciesProfile]);

  const activeReport = useMemo(() => {
    if (!selectedSpeciesProfile) return null;
    return generateSpeciesReport(snapshot, selectedSpeciesProfile.name, selectedReportId, {
      filter: audienceFilter,
      dateFromIso: dateFromIso || undefined,
      dateToIso: dateToIso || undefined,
      subjectAnimalId: selectedReportId === 'breed-with-report' ? subjectAnimalId || undefined : undefined,
      // The show columns belong to the `shows` module, so they leave with it.
      showsModuleVisible: isAppRouteEnabled('shows'),
    });
  }, [
    snapshot,
    selectedSpeciesProfile,
    selectedReportId,
    audienceFilter,
    dateFromIso,
    dateToIso,
    subjectAnimalId,
  ]);

  const displayedRows = useMemo(() => {
    if (!activeReport) return [];
    const q = foldSearchText(deferredTableSearch);
    if (!q) return activeReport.rows;
    return activeReport.rows.filter((row) =>
      activeReport.columns.some((col) =>
        foldSearchText(String(row.cells[col.key] ?? '')).includes(q)
      )
    );
  }, [activeReport, deferredTableSearch]);

  const reportVirtual = useVirtualWindow({
    itemCount: displayedRows.length,
    estimateSize: 44,
    overscan: 10,
    initialFallbackCount: 40,
    resetKey: `${selectedSpeciesName}::${selectedReportId}::${tableSearch}::${dateFromIso}::${dateToIso}::${audienceFilter}::${subjectAnimalId}`,
  });

  const windowedRows = useMemo(
    () =>
      displayedRows.length > 0 &&
      reportVirtual.windowRange.endIndex >= reportVirtual.windowRange.startIndex
        ? displayedRows.slice(
            reportVirtual.windowRange.startIndex,
            reportVirtual.windowRange.endIndex + 1
          )
        : [],
    [
      displayedRows,
      reportVirtual.windowRange.startIndex,
      reportVirtual.windowRange.endIndex,
    ]
  );

  const reportTableColCount =
    (activeReport?.columns.length ?? 0) + (onOpenAnimal ? 1 : 0);

  const handleSelectSpecies = (name: string) => {
    setSelectedSpeciesName(name);
    setCsvError(null);
    onSelectSpecies?.(name);
  };

  const handleSelectReport = (reportId: string) => {
    setSelectedReportId(reportId);
    setTableSearch('');
    setCsvError(null);
    setMobileView('preview');
  };

  useEffect(() => {
    if (mobileView === 'preview') {
      // On phones the chosen catalog button is now display:none, so focus falls to <body>.
      if (document.activeElement === document.body) previewBackButtonRef.current?.focus();
      return;
    }
    const reportId = reportToRefocusRef.current;
    reportToRefocusRef.current = null;
    if (reportId) document.getElementById(`report-option-${reportId}`)?.focus();
  }, [mobileView]);

  const handleDownloadCsv = async () => {
    if (!activeReport) return;
    setCsvError(null);
    const reportForExport =
      deferredTableSearch.trim() && displayedRows.length !== activeReport.rows.length
        ? { ...activeReport, rows: displayedRows }
        : activeReport;
    const csv = exportReportToCsv(reportForExport);
    const filename = buildReportFileName(reportForExport, 'csv', snapshot.settings.workspaceName);
    try {
      await downloadTextFile(filename, csv, 'text/csv');
    } catch (error) {
      // The visible alert below is the error report; the failed download must not fail silently.
      const detail = error instanceof Error && error.message.trim() ? `: ${error.message.trim()}` : '.';
      setCsvError(`Could not download CSV${detail}`);
    }
  };

  const handleOpenPrintPreview = () => {
    if (!activeReport) return;
    const reportForPrint =
      deferredTableSearch.trim() && displayedRows.length !== activeReport.rows.length
        ? { ...activeReport, rows: displayedRows }
        : activeReport;
    const html = buildPrintableReportHtml(reportForPrint, snapshot.settings);
    const filename = buildReportFileName(reportForPrint, 'htm', snapshot.settings.workspaceName);
    setPrintPreview({
      title: `${reportForPrint.speciesName} — ${reportForPrint.title}`,
      filename,
      html,
    });
  };

  const isInvertedDateRange = Boolean(
    dateFromIso && dateToIso && dateFromIso > dateToIso
  );

  const hasActiveFilters =
    audienceFilter !== 'All' ||
    Boolean(dateFromIso) ||
    Boolean(dateToIso) ||
    Boolean(tableSearch.trim()) ||
    Boolean(subjectAnimalId);

  const handleResetFilters = () => {
    setAudienceFilter('All');
    setDateFromIso('');
    setDateToIso('');
    setSubjectAnimalId('');
    setTableSearch('');
  };

  const handleSwapDates = () => {
    setDateFromIso(dateToIso);
    setDateToIso(dateFromIso);
  };

  const rawWeightUnit = activeReport?.weightUnit || 'lbs_oz';
  const weightUnitShortLabel =
    WEIGHT_UNIT_OPTIONS.find((option) => option.value === rawWeightUnit)?.shortLabel ??
    rawWeightUnit;
  const exportScopeNote =
    activeReport && deferredTableSearch.trim() && displayedRows.length !== activeReport.rows.length
      ? 'CSV & Print match this search'
      : 'CSV & Print include all rows';

  return (
    <div className="space-y-4">
      {/* Screen Header & Added Species Switcher */}
      <header className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div className="space-y-1">
            <h1
              id="page-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance"
            >
              Reports
            </h1>
            <p className="text-base text-[var(--workspace-muted)]">
              {selectedSpeciesProfile ? (
                <>
                  <span>{selectedSpeciesProfile.name} Only</span>
                  <span aria-hidden="true"> &middot; </span>
                  <span className="font-mono tabular-nums">{catalogEntries.length}</span>{' '}
                  <span>reports</span>
                  <span aria-hidden="true"> &middot; </span>
                  <span>Unit: {weightUnitShortLabel}</span>
                </>
              ) : (
                <>No species added yet &middot; Add a species in Settings to run reports</>
              )}
            </p>
          </div>

          {speciesProfiles.length > 0 && (
            <div
              aria-label="Added Species Reports Filter"
              className="flex flex-wrap items-center gap-1.5"
            >
              {speciesProfiles.map((sp) => {
                const isSelected = selectedSpeciesProfile?.name === sp.name;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => handleSelectSpecies(sp.name)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                        : 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                    }`}
                  >
                    {sp.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Global Audience, Category & Date Range Filter Strip */}
        {selectedSpeciesProfile && (
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-3 flex flex-wrap items-end gap-2.5 rpt-f">
            <div className="flex-1 min-w-[180px]">
              <label
                htmlFor="report-audience-filter"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                Sex &amp; Age Filter
              </label>
              <select
                id="report-audience-filter"
                value={audienceFilter}
                onChange={(e) => setAudienceFilter(e.target.value as ReportAudienceFilter)}
                className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
              >
                {REPORT_AUDIENCE_FILTERS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[150px]">
              <label
                htmlFor="report-category-filter"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                Category
              </label>
              <select
                id="report-category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[140px]">
              <label
                htmlFor="report-date-from"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                From Date
              </label>
              <input
                id="report-date-from"
                type="date"
                value={dateFromIso}
                onChange={(e) => setDateFromIso(e.target.value)}
                className="w-full min-h-[44px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
              />
            </div>

            <div className="min-w-[140px]">
              <label
                htmlFor="report-date-to"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                To Date
              </label>
              <input
                id="report-date-to"
                type="date"
                value={dateToIso}
                onChange={(e) => setDateToIso(e.target.value)}
                className="w-full min-h-[44px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        )}

        {isInvertedDateRange && (
          <div
            role="status"
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              <strong>From Date</strong> (<span className="font-mono">{dateFromIso}</span>) is after{' '}
              <strong>To Date</strong> (<span className="font-mono">{dateToIso}</span>), so no dated
              records can match.
            </span>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={handleSwapDates}
                className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-semibold hover:bg-[var(--workspace-subtle)]"
              >
                Swap Dates
              </button>
              <button
                type="button"
                onClick={() => {
                  setDateFromIso('');
                  setDateToIso('');
                }}
                className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </header>

      {csvError && (
        <div
          id="report-csv-error"
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base flex flex-wrap items-center justify-between gap-2"
        >
          <span className="font-medium">{csvError}</span>
          <button
            type="button"
            onClick={() => setCsvError(null)}
            className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-semibold hover:bg-[var(--workspace-subtle)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Workspace (Desktop) / Switchable Catalog <-> Preview (Mobile) */}
      {selectedSpeciesProfile && activeReport ? (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
          {/* Left Column: Searchable Report Directory */}
          <section
            aria-label={`${selectedSpeciesProfile.name} Reports Directory`}
            className={`${
              mobileView === 'preview' ? 'hidden lg:block' : 'block'
            } bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden`}
          >
            <div className="p-3 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/50">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={`Filter ${selectedSpeciesProfile.name} reports...`}
                  aria-label="Filter report templates"
                  className="w-full min-h-[44px] pl-8 pr-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs placeholder:text-[var(--workspace-muted)]"
                />
              </div>
            </div>

            {filteredCatalogEntries.length > 0 ? (
              <ul className="divide-y divide-[var(--workspace-border)]/70 lg:max-h-[68vh] lg:overflow-y-auto scrollbar-themed">
                {filteredCatalogEntries.map((entry) => {
                  const Icon = REPORT_ICON_MAP[entry.iconKey] || ClipboardList;
                  const isActive = entry.id === selectedReportId;
                  return (
                    <li key={entry.id}>
                      <button
                        id={`report-option-${entry.id}`}
                        type="button"
                        onClick={() => handleSelectReport(entry.id)}
                        aria-current={isActive ? 'true' : undefined}
                        className={`text-left px-2 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors focus-visible:outline-offset-[-2px] ${
                          isActive
                            ? 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                            : 'hover:bg-[var(--workspace-canvas)]/70'
                        }`}
                      >
                        <span className="flex flex-wrap items-start gap-2.5 flex-1 min-w-[44px]">
                          <span
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                              isActive
                                ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                                : 'border-[var(--workspace-border)]/80 bg-[var(--workspace-canvas)] text-[var(--workspace-slate)]'
                            }`}
                            aria-hidden="true"
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="rpt-w flex-1 min-w-[44px]">
                            <div className="text-base font-semibold text-[var(--workspace-ink)]">
                              {entry.title}
                            </div>
                            <div className="text-base text-[var(--workspace-muted)]">
                              {entry.category} &middot; {entry.description}
                            </div>
                          </div>
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[var(--workspace-sage)]' : 'text-[var(--workspace-muted)]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="p-6 text-center text-base text-[var(--workspace-muted)] space-y-2">
                <p>No report templates matched &ldquo;{catalogSearch}&rdquo;.</p>
                <button
                  type="button"
                  onClick={() => {
                    setCatalogSearch('');
                    setSelectedCategory('All');
                  }}
                  className="min-h-[44px] inline-flex items-center px-2 text-xs font-medium underline text-[var(--workspace-ink)]"
                >
                  Show all {catalogEntries.length} reports
                </button>
              </div>
            )}
          </section>

          {/* Right Column: Live Report Table & Export Toolbar */}
          <section
            aria-label={`${activeReport.title} Preview`}
            className={`${
              mobileView === 'catalog' ? 'hidden lg:block' : 'block'
            } bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden min-w-0`}
          >
            {/* Mobile Back-to-Catalog Bar */}
            <div className="rpt-b lg:hidden px-3.5 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/70 flex items-center justify-between gap-2">
              <button
                ref={previewBackButtonRef}
                type="button"
                onClick={() => {
                  reportToRefocusRef.current = selectedReportId;
                  setMobileView('catalog');
                }}
                className="rpt-k min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                All {selectedSpeciesProfile.name} Reports
              </button>
              <span className="text-base font-mono tabular-nums text-[var(--workspace-muted)]">
                {displayedRows.length} rows
              </span>
            </div>

            {/* Active Report Header + Export Controls */}
            <div className="rpt-p p-4 border-b border-[var(--workspace-border)] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="text-base text-[var(--workspace-muted)]">
                  <span>{activeReport.speciesName} Only</span>
                  <span aria-hidden="true"> &middot; </span>
                  <span>{activeReport.category}</span>
                  <span aria-hidden="true"> &middot; </span>
                  <span>Sex &amp; Age: {activeReport.audienceFilter}</span>
                  {activeReport.scopeNote && (
                    <>
                      <span aria-hidden="true"> &middot; </span>
                      <span>{activeReport.scopeNote}</span>
                    </>
                  )}
                  <span aria-hidden="true"> &middot; </span>
                  <span className="font-mono tabular-nums">
                    {displayedRows.length} row{displayedRows.length === 1 ? '' : 's'}
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--workspace-ink)] text-balance">
                  {activeReport.title}
                </h2>
                <p className="text-base text-[var(--workspace-muted)]">{activeReport.description}</p>
              </div>

              <div className="rpt-x flex flex-wrap items-center gap-2 max-w-full">
                {openHerd && (
                  <button
                    type="button"
                    onClick={openHerd}
                    className="min-h-[44px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    Open Herd
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={displayedRows.length === 0}
                  aria-describedby={
                    displayedRows.length === 0
                      ? 'report-export-disabled-reason'
                      : csvError
                      ? 'report-csv-error'
                      : undefined
                  }
                  className="min-h-[44px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenPrintPreview}
                  disabled={displayedRows.length === 0}
                  aria-describedby={
                    displayedRows.length === 0 ? 'report-export-disabled-reason' : undefined
                  }
                  className="min-h-[44px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] hover:opacity-95 text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Print / Save PDF</span>
                </button>
                {displayedRows.length === 0 && (
                  <p
                    id="report-export-disabled-reason"
                    className="text-xs text-[var(--workspace-muted)]"
                  >
                    Export is off because this report has no rows.
                  </p>
                )}
              </div>
            </div>

            {/* Inline Summary Metrics Strip (Flat Hairline Dividers, Zero Nested Cards) */}
            {activeReport.summaryMetrics.length > 0 && (
              <div className="px-4 py-3 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/45 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-x-6 gap-y-2">
                {activeReport.summaryMetrics.map((metric) => (
                  <div key={metric.label} className="min-w-0">
                    <div className="text-base text-[var(--workspace-muted)]">
                      {metric.label}
                    </div>
                    <div
                      className={`text-base font-semibold font-mono tabular-nums ${
                        metric.tone === 'danger'
                          ? 'text-red-700 dark:text-red-400'
                          : metric.tone === 'warning'
                          ? 'text-[var(--workspace-terracotta)]'
                          : metric.tone === 'positive'
                          ? 'text-[var(--workspace-sage)]'
                          : 'text-[var(--workspace-ink)]'
                      }`}
                    >
                      {metric.tone === 'danger' && (
                        <>
                          <ShieldAlert
                            className="inline w-4 h-4 mr-1 align-[-2px]"
                            aria-hidden="true"
                          />
                          <span className="sr-only">Alert: </span>
                        </>
                      )}
                      {metric.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Report-Specific Controls (Breed With Subject Focus + In-Table Search) */}
            {(activeReport.reportId === 'breed-with-report' || activeReport.rows.length > 0) && (
              <div className="rpt-c px-4 py-2.5 border-b border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2.5">
                {activeReport.reportId === 'breed-with-report' ? (
                  <div className="rpt-g flex items-center gap-2 min-w-[220px] flex-1 max-w-sm">
                    <label
                      htmlFor="breed-with-subject"
                      className="text-base text-[var(--workspace-muted)]"
                    >
                      Focus Animal:
                    </label>
                    <select
                      id="breed-with-subject"
                      value={subjectAnimalId}
                      onChange={(e) => setSubjectAnimalId(e.target.value)}
                      className="flex-1 min-w-0 min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                    >
                      <option value="">All Active Males &times; Females</option>
                      {eligibleBreedWithSubjects.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                          {a.tattoo ? ` (${a.tattoo})` : ''} &middot; {a.sex}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="text-base text-[var(--workspace-muted)]">
                    Showing{' '}
                    <span className="font-mono tabular-nums font-medium text-[var(--workspace-ink)]">
                      {displayedRows.length}
                    </span>{' '}
                    of{' '}
                    <span className="font-mono tabular-nums">{activeReport.rows.length}</span>{' '}
                    entries
                  </span>
                )}

                {activeReport.rows.length > 0 && (
                  <div className="rpt-s relative w-full sm:w-64">
                    <Search
                      className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      placeholder="Search rows in this report..."
                      aria-label="Search report rows"
                      className="w-full min-h-[44px] pl-8 pr-3 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs placeholder:text-[var(--workspace-muted)]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Interactive Tabular Output */}
            {displayedRows.length > 0 ? (
              <div>
                <div
                  ref={reportVirtual.scrollContainerRef}
                  role="region"
                  tabIndex={0}
                  aria-label={`${activeReport.title} results table`}
                  className="max-h-[65vh] overflow-auto scrollbar-themed"
                >
                  <table
                    aria-label="Report results"
                    aria-rowcount={displayedRows.length + 1}
                    className="w-full border-collapse text-base"
                  >
                    <thead className="sticky top-0 z-(--z-raised) bg-[var(--workspace-surface)] shadow-[0_1px_0_var(--workspace-border)]">
                      <tr className="border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/90">
                        {activeReport.columns.map((col) => (
                          <th
                            key={col.key}
                            scope="col"
                            className={`px-3 py-2.5 font-semibold text-[var(--workspace-muted)] whitespace-nowrap ${
                              col.align === 'right' ? 'text-right' : 'text-left'
                            }`}
                          >
                            {col.label}
                          </th>
                        ))}
                        {onOpenAnimal && (
                          <th
                            scope="col"
                            className="px-3 py-2.5 font-semibold text-[var(--workspace-muted)] text-right whitespace-nowrap"
                          >
                            Record
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--workspace-border)]/70">
                      {reportVirtual.windowRange.paddingTop > 0 && (
                        <tr aria-hidden="true">
                          <td
                            colSpan={reportTableColCount}
                            style={{
                              height: `${reportVirtual.windowRange.paddingTop}px`,
                              padding: 0,
                              border: 0,
                            }}
                          />
                        </tr>
                      )}
                      {windowedRows.map((row, localIdx) => {
                        const rowIndex = reportVirtual.windowRange.startIndex + localIdx;
                        const rowBg =
                          row.highlightTone === 'danger'
                            ? 'bg-red-500/5 hover:bg-red-500/10'
                            : row.highlightTone === 'warning'
                            ? 'bg-[var(--workspace-terracotta-tint)]/35 hover:bg-[var(--workspace-terracotta-tint)]/55'
                            : row.highlightTone === 'success'
                            ? 'bg-[var(--workspace-sage-tint)]/25 hover:bg-[var(--workspace-sage-tint)]/45'
                            : 'hover:bg-[var(--workspace-canvas)]/60';
                        return (
                          <tr
                            key={row.id}
                            ref={reportVirtual.measureRowRef(rowIndex)}
                            aria-rowindex={rowIndex + 2}
                            className={`${rowBg} transition-colors`}
                          >
                            {activeReport.columns.map((col, colIdx) => {
                              const val = row.cells[col.key] ?? '';
                              return (
                                <td
                                  key={col.key}
                                  className={`px-3 py-2.5 align-top ${
                                    col.align === 'right'
                                      ? 'text-right font-mono tabular-nums whitespace-nowrap'
                                      : 'text-left'
                                  }`}
                                >
                                  {colIdx === 0 && row.highlightTone === 'danger' && (
                                    <>
                                      <ShieldAlert
                                        className="inline w-3.5 h-3.5 mr-1 text-red-700 dark:text-red-400 align-[-2px]"
                                        aria-hidden="true"
                                      />
                                      <span className="sr-only">Alert: </span>
                                    </>
                                  )}
                                  {String(val)}
                                </td>
                              );
                            })}
                            {onOpenAnimal && (
                              <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                {row.animalId ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (row.animalId) onOpenAnimal(row.animalId);
                                    }}
                                    className="rpt-open inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--workspace-sage)] hover:underline"
                                  >
                                    Open
                                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                ) : (
                                  <span className="text-[var(--workspace-muted)]">&mdash;</span>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                      {reportVirtual.windowRange.paddingBottom > 0 && (
                        <tr aria-hidden="true">
                          <td
                            colSpan={reportTableColCount}
                            style={{
                              height: `${reportVirtual.windowRange.paddingBottom}px`,
                              padding: 0,
                              border: 0,
                            }}
                          />
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 border-t border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/45 flex flex-wrap items-center justify-between gap-2 text-base">
                  <span className="text-[var(--workspace-muted)]">
                    Viewing{' '}
                    <span className="font-mono tabular-nums font-medium">
                      {reportVirtual.windowRange.startIndex + 1}–
                      {reportVirtual.windowRange.endIndex + 1}
                    </span>{' '}
                    of{' '}
                    <span className="font-mono tabular-nums font-medium">
                      {displayedRows.length}
                    </span>{' '}
                    rows ({exportScopeNote})
                  </span>
                  {reportVirtual.windowRange.startIndex > 0 && (
                    <button
                      type="button"
                      onClick={reportVirtual.scrollToTop}
                      className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-medium"
                    >
                      Back to Top
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center space-y-3">
                <p className="text-base text-[var(--workspace-muted)]">
                  {tableSearch.trim()
                    ? `No rows in ${activeReport.title} matched "${tableSearch}".`
                    : activeReport.emptyMessage}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[44px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 text-center text-base text-[var(--workspace-muted)]">
          No species have been added yet. Add a species in Settings to view and export its
          per-species reports.
        </section>
      )}

      {printPreview && (
        <PrintPreviewModal
          title={printPreview.title}
          filename={printPreview.filename}
          htmlContent={printPreview.html}
          onClose={() => setPrintPreview(null)}
        />
      )}
    </div>
  );
}
