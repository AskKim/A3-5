/** @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Reports screen's state hook: species and report selection, search, rows, export and print preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds the report catalogue and generated rows and returns `ReportsState`.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { useSandboxModuleOverrides } from '../ModuleBadgeInspectorHost';
import { WorkspaceSnapshot, isAnimalAvailableForBreeding, isSameSpecies, SpeciesProfile } from '../../domain/models';
import { buildReportCatalogForSpecies } from '@askkim/pedigree-reports/reportCatalog';
import {
  buildPrintableReportHtml,
  buildReportFileName,
  exportReportToCsv,
  generateSpeciesReport,
  ReportAudienceFilter,
} from '../../domain/reportGenerators';
import { useVirtualWindow } from '@utils/useVirtualWindow';
import { downloadTextFile } from '@utils/webFileActions';
import {
  collectReportCategories,
  csvDownloadErrorMessage,
  exportScopeNoteFor,
  filterCatalogEntries,
  filterReportRows,
  resolveWeightUnitShortLabel,
} from './shared';
import type { PrintPreviewState, ReportsScreenProps } from './shared';

export function useReportsScreen({
  snapshot,
  activeSpeciesName,
  speciesProfiles,
  onSelectSpecies,
  onOpenAnimal,
  onGoToHerd,
  onOpenHerd,
}: ReportsScreenProps) {
  const openHerd = onGoToHerd ?? onOpenHerd;
  // Subscribe to browser-local sandbox module overrides so report visibility re-renders on toggle.
  const sandboxOverrides = useSandboxModuleOverrides();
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
  const [printPreview, setPrintPreview] = useState<PrintPreviewState | null>(null);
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
  // T3-08a: report cards leave with the module that owns them.
  const economicsEnabled = isAppRouteEnabled('economics');
  const crmEnabled = isAppRouteEnabled('crm');
  const cagesEnabled = isAppRouteEnabled('cages');
  const binderEnabled = isAppRouteEnabled('binder');
  const catalogEntries = useMemo(() => {
    if (!selectedSpeciesProfile) return [];
    return buildReportCatalogForSpecies(selectedSpeciesProfile, {
      youth4hBooksEnabled,
      youthFfaBooksEnabled,
      economicsEnabled,
      crmEnabled,
    });
  }, [selectedSpeciesProfile, youth4hBooksEnabled, youthFfaBooksEnabled, economicsEnabled, crmEnabled]);

  const categories = useMemo(() => collectReportCategories(catalogEntries), [catalogEntries]);
  const filteredCatalogEntries = useMemo(
    () => filterCatalogEntries(catalogEntries, deferredCatalogSearch, selectedCategory),
    [catalogEntries, deferredCatalogSearch, selectedCategory]
  );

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
  }, [snapshot, selectedSpeciesProfile, selectedReportId, audienceFilter, dateFromIso, dateToIso, subjectAnimalId, sandboxOverrides]);

  const displayedRows = useMemo(
    () => (activeReport ? filterReportRows(activeReport, deferredTableSearch) : []),
    [activeReport, deferredTableSearch]
  );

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
        ? displayedRows.slice(reportVirtual.windowRange.startIndex, reportVirtual.windowRange.endIndex + 1)
        : [],
    [displayedRows, reportVirtual.windowRange.startIndex, reportVirtual.windowRange.endIndex]
  );

  const reportTableColCount = (activeReport?.columns.length ?? 0) + (onOpenAnimal ? 1 : 0);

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
      setCsvError(csvDownloadErrorMessage(error));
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

  const isInvertedDateRange = Boolean(dateFromIso && dateToIso && dateFromIso > dateToIso);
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
  const weightUnitShortLabel = resolveWeightUnitShortLabel(rawWeightUnit);
  const exportScopeNote = exportScopeNoteFor(activeReport, deferredTableSearch, displayedRows.length);

  return {
    speciesProfiles,
    selectedSpeciesProfile,
    catalogEntries,
    categories,
    filteredCatalogEntries,
    catalogSearch,
    setCatalogSearch,
    selectedCategory,
    setSelectedCategory,
    selectedReportId,
    mobileView,
    setMobileView,
    audienceFilter,
    setAudienceFilter,
    dateFromIso,
    setDateFromIso,
    dateToIso,
    setDateToIso,
    subjectAnimalId,
    setSubjectAnimalId,
    tableSearch,
    setTableSearch,
    csvError,
    setCsvError,
    printPreview,
    setPrintPreview,
    previewBackButtonRef,
    reportToRefocusRef,
    eligibleBreedWithSubjects,
    activeReport,
    displayedRows,
    reportVirtual,
    windowedRows,
    reportTableColCount,
    openHerd,
    onOpenAnimal,
    isInvertedDateRange,
    hasActiveFilters,
    cagesEnabled,
    binderEnabled,
    weightUnitShortLabel,
    exportScopeNote,
    handleSelectSpecies,
    handleSelectReport,
    handleDownloadCsv,
    handleOpenPrintPreview,
    handleResetFilters,
    handleSwapDates,
  };
}

export type ReportsState = ReturnType<typeof useReportsScreen>;
