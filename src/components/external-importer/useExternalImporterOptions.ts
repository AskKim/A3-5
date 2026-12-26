/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The importer's review options: column mapping, date window, photo settings, diagnostics copy and starter spreadsheet download.
 * PART 2 — FOR AI / DEVELOPERS: Review-options concern split out of `useExternalImporterBindings`.
 */

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { COPY_CONFIRMATION_MS } from '@utils/timingConstants';
import { copyTextWithFallback } from '@utils/webFileActions';
import { makeCsvColumnOverrideKey } from '../../domain/importers/csvColumnMapper';
import {
  csvDateWindowPreset as csvDateWindowPresetBounds,
  type CsvDateWindow,
  type CsvDateWindowChoice,
} from '../../domain/importers/csvDateWindow';
import type {
  CsvColumnMappingSelection,
  CustomSpeciesImportOverride,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';
import type { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import { todayDateIso, type WorkspaceSnapshot } from '../../domain/models';
import {
  describeExternalImportFailure,
  downloadStarterCsvTemplateFile,
} from './externalImporterMessages';

export function useExternalImporterOptions(
  snapshot: WorkspaceSnapshot,
  activeSpeciesName: string,
  fallbackSpecies: string,
  hookRef: MutableRefObject<{
    preview: PlatformImportPreview | null;
    setParseError: (message: string | null) => void;
  }>
) {

  const [csvColumnMapping, setCsvColumnMapping] = useState<
    Record<string, CsvColumnMappingSelection>
  >({});
  const [csvDateWindowPreset, setCsvDateWindowPresetState] = useState<CsvDateWindowChoice>(
    'all'
  );
  const [csvDateWindowFromIso, setCsvDateWindowFromIso] = useState<string>('');
  const [csvDateWindowToIso, setCsvDateWindowToIso] = useState<string>('');
  const setCsvDateWindowPreset = (preset: CsvDateWindowChoice) => {
    if (preset === 'custom' && !csvDateWindowFromIso && !csvDateWindowToIso) {
      const recent = csvDateWindowPresetBounds('recent', todayDateIso());
      setCsvDateWindowFromIso(recent.fromIso);
      setCsvDateWindowToIso(recent.toIso);
    }
    setCsvDateWindowPresetState(preset);
  };
  const csvDateWindowTodayIso = todayDateIso();
  const csvDateWindow = useMemo<CsvDateWindow | null>(() => {
    if (csvDateWindowPreset === 'all') return null;
    if (csvDateWindowPreset === 'custom') {
      if (!csvDateWindowFromIso && !csvDateWindowToIso) return null;
      return { fromIso: csvDateWindowFromIso, toIso: csvDateWindowToIso };
    }
    return csvDateWindowPresetBounds(csvDateWindowPreset, csvDateWindowTodayIso);
  }, [csvDateWindowPreset, csvDateWindowFromIso, csvDateWindowToIso, csvDateWindowTodayIso]);

  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked] =
    useState<boolean>(true);
  const [showDiagnostics, setShowDiagnostics] = useState<boolean>(false);
  const [showImportLifecycleList, setShowImportLifecycleList] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [manualCopyDiagnostic, setManualCopyDiagnostic] = useState<boolean>(false);
  const [importAndOptimizePhotos, setImportAndOptimizePhotos] = useState<boolean>(true);
  const [importPreset, setImportPreset] = useState<ImageOptimizationPresetId>(
    snapshot.settings.imageOptimizationPreset || 'balanced'
  );
  const [notePhotoFilenames, setNotePhotoFilenames] = useState<boolean>(false);
  const [customSpeciesOverrides, setCustomSpeciesOverrides] = useState<
    Record<string, CustomSpeciesImportOverride>
  >({});

  const updateCustomSpeciesField = (
    speciesName: string,
    patch: Partial<CustomSpeciesImportOverride>
  ) => {
    const key = speciesName.trim().toLowerCase();
    setCustomSpeciesOverrides((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        ...patch,
      },
    }));
  };

  useEffect(() => {
    if (snapshot.settings.imageOptimizationPreset) {
      setImportPreset(snapshot.settings.imageOptimizationPreset);
    }
  }, [snapshot.settings.imageOptimizationPreset]);

  const copiedReportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedReportTimerRef.current !== null) {
        clearTimeout(copiedReportTimerRef.current);
      }
    };
  }, []);

  const handleCopyDiagnostic = async () => {
    const preview = hookRef.current.preview;
    if (!preview) return;
    const mode = await copyTextWithFallback(preview.schemaDiagnosticReport);
    if (mode !== 'unsupported') {
      setManualCopyDiagnostic(false);
      setCopiedReport(true);
      if (copiedReportTimerRef.current !== null) {
        clearTimeout(copiedReportTimerRef.current);
      }
      copiedReportTimerRef.current = setTimeout(() => {
        copiedReportTimerRef.current = null;
        setCopiedReport(false);
      }, COPY_CONFIRMATION_MS);
      return;
    }
    setCopiedReport(false);
    setManualCopyDiagnostic(true);
  };

  const handleDownloadStarterCsvTemplate = async () => {
    const { setParseError } = hookRef.current;
    setParseError(null);
    setTemplateNotice(null);
    try {
      setTemplateNotice(
        await downloadStarterCsvTemplateFile(fallbackSpecies, activeSpeciesName, snapshot)
      );
    } catch (err: unknown) {
      // The template notice under the staging controls carries the failure to the owner.
      setParseError(describeExternalImportFailure('template', '', err));
    }
  };

  const handleCsvColumnSelectionChange = (
    entryPath: string,
    header: string,
    autoMatchedField: string,
    nextValue: string
  ) => {
    const key = makeCsvColumnOverrideKey(entryPath, header);
    setCsvColumnMapping((prev) => {
      const next = { ...prev };
      if (nextValue === '') {
        if (autoMatchedField) {
          next[key] = '__ignore__';
        } else {
          delete next[key];
        }
      } else if (nextValue === autoMatchedField) {
        delete next[key];
      } else {
        next[key] = nextValue as CsvColumnMappingSelection;
      }
      return next;
    });
  };

  return {
    copiedReport,
    copiedReportTimerRef,
    createPlaceholdersForUnlinked,
    csvColumnMapping,
    customSpeciesOverrides,
    csvDateWindow,
    csvDateWindowFromIso,
    csvDateWindowPreset,
    csvDateWindowToIso,
    handleCopyDiagnostic,
    handleCsvColumnSelectionChange,
    handleDownloadStarterCsvTemplate,
    importAndOptimizePhotos,
    importPreset,
    manualCopyDiagnostic,
    notePhotoFilenames,
    setCopiedReport,
    setCreatePlaceholdersForUnlinked,
    setCsvColumnMapping,
    setCsvDateWindowFromIso,
    setCsvDateWindowPreset,
    setCsvDateWindowToIso,
    setCustomSpeciesOverrides,
    setImportAndOptimizePhotos,
    setImportPreset,
    setManualCopyDiagnostic,
    setNotePhotoFilenames,
    setShowDiagnostics,
    setShowImportLifecycleList,
    setTemplateNotice,
    showDiagnostics,
    showImportLifecycleList,
    templateNotice,
    updateCustomSpeciesField,
  };
}
