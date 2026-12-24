/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: every behavior behind the importer, kept in one place so the sections stay presentational.
 * PART 2 — FOR AI / DEVELOPERS: props, state, parsers, probes, locks and handlers returned as typed bindings.
 */

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  readBlobAsArrayBuffer,
} from '@utils/es2018Shims';
import { COPY_CONFIRMATION_MS } from '@utils/timingConstants';
import { loadPendingKeeperAction } from '../../hooks/workspaceStore/pendingKeeperActionLazy';
import {
  analyzeWorkspaceAnimalConflicts,
} from '../../domain/animalConflicts';
import {
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import {
  AnimalConflictFieldKey,
  buildInitialConflictSelections,
  ConflictSelectionMap,
  FieldResolutionChoice,
  LikelyMatchChoice,
  makeConflictSelectionKey,
} from '../../domain/importers/conflictResolver';
import {
  makeCsvColumnOverrideKey,
} from '../../domain/importers/csvColumnMapper';
import {
  csvDateWindowPreset as csvDateWindowPresetBounds,
  type CsvDateWindow,
  type CsvDateWindowChoice,
} from '../../domain/importers/csvDateWindow';
import {
  buildStarterCsvTemplate,
  STARTER_CSV_REAL_ANIMALS_SENTENCE,
} from '../../domain/importers/csvStarterTemplate';
import {
  CsvColumnMappingSelection,
  CustomSpeciesImportOverride,
  PlatformImportPreview,
  SampleParentImportChoice,
  RawArchiveInput,
} from '../../domain/importers/importerTypes';
import {
  getPlatformImporterById,
  PLATFORM_IMPORTERS,
} from '../../domain/importers/registry';
import {
  AnimalPhoto,
  isSameSpecies,
  PREDEFINED_SPECIES_PRESETS,
  todayDateIso,
  WorkspaceSnapshot,
} from '../../domain/models';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import {
  getImageOptimizerPort,
  type BatchImportPhotoProgress,
} from '../../app/ports/imageOptimizer';
import {
  parseExternalImportOffThread,
} from '../../app/ports/offThreadWorkerClient';
import {
  formatReadableByteLimit,
  MAX_CSV_TEXT_BYTES,
  MAX_EXTERNAL_IMPORT_FILES,
  MAX_EXTERNAL_IMPORT_TOTAL_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import {
  copyTextWithFallback,
  downloadTextFile,
} from '@utils/webFileActions';
import {
  clampComboboxIndex,
} from '@utils/comboboxNav';
import type {
  ExternalImporterPanelProps,
} from './externalImporterTypes';
import {
  isOwnHerdRosterExportPreview,
  OWN_HERD_CSV_PLATFORM_NAME,
} from './ownHerdRosterExport';

/**
 * The one refusals this app writes for a file it could not read. A keeper may read these: each names
 * what is wrong and what to try. Anything else — a browser `NotReadableError`, a worker `Invalid
 * zip`, a stack — is replaced below by a sentence that says the same in the app's own words.
 */
const READER_OWNED_REFUSALS: readonly RegExp[] = [
  /^CSV ends inside a quoted field opened on row \d+/,
  /^Spreadsheet table ends inside a quoted field opened on row \d+/,
  /^File ".+" is empty \(\d+ bytes\) and cannot be imported\.$/,
  /^Text table is over the \d+ MB limit and cannot be imported\.$/,
  /^Spreadsheet table exceeds the [\d,]+-row safety limit\.$/,
];

/** Where the failure happened, so the sentence can say what to do next. */
/** Ids of likely-match rows the keeper left on Skip (the starting choice). */
const likelyMatchSkippedIds = (
  matches: { animalId: string }[] | undefined,
  choices: Record<string, LikelyMatchChoice>
) => new Set((matches ?? []).filter((m) => choices[m.animalId] !== 'import').map((m) => m.animalId));

type ExternalImportFailureStage = 'stage' | 'parse' | 'template' | 'commit';

/**
 * One sentence a keeper can read for a failed import step, and never a parser message.
 *
 * The quoted-field refusal is kept because it names the row the file stopped on; every other
 * failure is answered with the app's own words, because a browser or worker message (`The requested
 * file could not be read`, `Invalid zip data`) tells a keeper nothing they can act on.
 */
export function describeExternalImportFailure(
  stage: ExternalImportFailureStage,
  fileName: string,
  err: unknown
): string {
  const raw = err instanceof Error ? err.message : '';
  if (stage === 'parse' && READER_OWNED_REFUSALS.some((pattern) => pattern.test(raw))) {
    if (/is empty \(\d+ bytes\)/.test(raw)) {
      return `${raw} Pick a file that has data in it, then try again.`;
    }
    if (/^Text table is over /.test(raw)) {
      return `${raw} Split it into smaller files, then try again.`;
    }
    return `${raw} Open the file in a spreadsheet app and fix that row, then try again.`;
  }
  const named = fileName ? `"${fileName}"` : 'That file';
  switch (stage) {
    case 'stage':
      return `Could not read ${named} from this device. Pick the file again, or copy it to this device first.`;
    case 'parse':
      if (/\.vault\.zip$|^pedigree-(?:full-|pre-upgrade-|recovery-)?backup-.*\.(?:json|zip)$|^pedigree-(?:archive|photos)-.*\.zip$/i.test(fileName)) {
        return `${named} is a damaged Backup Copy from this app: it cannot be read. Nothing in your records were changed. If you have another Backup Copy, pick that one.`;
      }
      return `Could not read ${named} as a spreadsheet: no readable table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then try again.`;
    case 'template':
      return 'Could not save the starter spreadsheet to this device. Try the download again.';
    default:
      return `The import of ${named} did not finish. Look at your herd to see what arrived, then try the file again if anything is missing.`;
  }
}

/** What one merge receipt shows, in the order a keeper reads it. */
export interface ExternalImportReceipt {
  platformName: string;
  fileRows: number;
  rowsRead: number;
  rowsRefused: number;
  rowsAdded: number;
  rowsMatched: number;
  rowsRepeated: number;
  rowsSkipped: number;
  rowsLeftOutByDateWindow: number;
  sampleRemovedNote: string;
  ownHerdCsv: boolean;
}

function animalTablesReadByRow(preview: PlatformImportPreview) {
  return preview.diagnostics.filter(
    (table) => table.classification === 'animals' && typeof table.animalsRead === 'number'
  );
}

/** Every data row in the file's animal table; falls back to the animal count when rows are not counted. */
function countImportFileRows(preview: PlatformImportPreview): number {
  const tables = animalTablesReadByRow(preview);
  return tables.length > 0
    ? tables.reduce((total, table) => total + table.rowCount, 0)
    : preview.animals.length;
}

/** Animal rows the reader took from the file. */
function countImportRowsRead(preview: PlatformImportPreview): number {
  const tables = animalTablesReadByRow(preview);
  return tables.length > 0
    ? tables.reduce((total, table) => total + (table.animalsRead ?? 0), 0)
    : preview.animals.length;
}

/** Rows in a table that named no animal and were left behind by the reader, not date-window rows. */
function countSkippedImportRows(preview: PlatformImportPreview): number {
  return Math.max(
    0,
    countImportFileRows(preview) -
      countImportRowsRead(preview) -
      (preview.csvDateWindowLeftOutCount ?? 0) -
      (preview.duplicateRowsDropped ?? 0)
  );
}

/** The receipt's plain sentence for the rows that did not become animals. */
export function describeImportLeftOutRows(
  rowsSkipped: number,
  rowsLeftOutByDateWindow: number
): string {
  const rowWord = (count: number) => (count === 1 ? 'row' : 'rows');
  if (rowsLeftOutByDateWindow > 0) {
    const total = rowsSkipped + rowsLeftOutByDateWindow;
    if (rowsSkipped === 0) {
      return `Left out: ${total} ${rowWord(total)} — outside the date window, so ${
        total === 1 ? 'it was' : 'they were'
      } left out.`;
    }
    return `Left out: ${total} ${rowWord(total)} — ${rowsLeftOutByDateWindow} outside the date window, and ${rowsSkipped} had no animal name or ear tag.`;
  }
  if (rowsSkipped === 0) {
    return 'Left out: 0 rows — every row had an animal name or ear tag.';
  }
  return rowsSkipped === 1
    ? 'Left out: 1 row — no animal name or ear tag, so it was skipped.'
    : `Left out: ${rowsSkipped} rows — no animal name or ear tag, so they were skipped.`;
}

export type ExternalImporterBindings = ReturnType<typeof useExternalImporterBindings>;
/**
 * Builds the starter spreadsheet, downloads it and returns the notice sentence. Sections 2A and 2B
 * call this one path, so the file and its notice stay the same in both places.
 */
async function downloadStarterCsvTemplateFile(
  fallbackSpecies: string,
  activeSpeciesName: string,
  snapshot: WorkspaceSnapshot
): Promise<string> {
  const targetSpecies =
    fallbackSpecies.trim() || activeSpeciesName || snapshot.settings.defaultSpecies || 'Rabbit';
  const template = buildStarterCsvTemplate(targetSpecies, snapshot.speciesProfiles);
  await downloadTextFile(template.filename, template.content, 'text/csv;charset=utf-8');
  return `Downloaded ${template.filename} with all 15 columns and 3 example animals. Your browser saved it in your Downloads folder. ${STARTER_CSV_REAL_ANIMALS_SENTENCE} Fill it out in Excel or Google Sheets, then upload it from this screen.`;
}

export function useExternalImporterBindings(props: ExternalImporterPanelProps) {
  const {
    snapshot,
    activeSpeciesName,
    deviceCapabilityAssessment,
    externalOcrPreview = null,
    onClearExternalOcrPreview,
    nativeCsvSeed = null,
    availablePlatformIds,
    onCommitImport,
  } = props;
  const baseId = useId();
  const platformImporters = availablePlatformIds
    ? PLATFORM_IMPORTERS.filter((entry) => availablePlatformIds.includes(entry.id))
    : PLATFORM_IMPORTERS;
  const fallbackPlatformId = platformImporters[0]?.id ?? PLATFORM_IMPORTERS[0].id;
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>(fallbackPlatformId);
  const [fallbackSpecies, setFallbackSpecies] = useState<string>(
    activeSpeciesName || snapshot.settings.defaultSpecies || 'Rabbit'
  );
  const [speciesMenuOpen, setSpeciesMenuOpen] = useState<boolean>(false);
  const [isFilteringSpecies, setIsFilteringSpecies] = useState<boolean>(false);
  const [speciesActiveIndex, setSpeciesActiveIndex] = useState<number>(-1);

  const [customSpeciesOverrides, setCustomSpeciesOverrides] = useState<
    Record<string, CustomSpeciesImportOverride>
  >({});
  const [conflictSelections, setConflictSelections] = useState<ConflictSelectionMap>({});
  const [likelyMatchChoices, setLikelyMatchChoices] = useState<Record<string, LikelyMatchChoice>>({});
  const [expandedConflictIds, setExpandedConflictIds] = useState<Record<string, boolean>>({});
  const [archiveOverrides, setArchiveOverrides] = useState<Record<string, boolean>>({});
  const [showImportLifecycleList, setShowImportLifecycleList] = useState<boolean>(false);

  const [stagedArchives, setStagedArchives] = useState<RawArchiveInput[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [emptyFilesNotice, setEmptyFilesNotice] = useState<string | null>(null);
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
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
  const [createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked] =
    useState<boolean>(true);
  const [showDiagnostics, setShowDiagnostics] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [manualCopyDiagnostic, setManualCopyDiagnostic] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [importAndOptimizePhotos, setImportAndOptimizePhotos] = useState<boolean>(true);
  const [importPreset, setImportPreset] = useState<ImageOptimizationPresetId>(
    snapshot.settings.imageOptimizationPreset || 'balanced'
  );
  const [photoProgress, setPhotoProgress] = useState<BatchImportPhotoProgress | null>(null);
  const [notePhotoFilenames, setNotePhotoFilenames] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speciesComboRef = useRef<HTMLDivElement | null>(null);
  const speciesInputRef = useRef<HTMLInputElement | null>(null);
  const speciesOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // A hidden platform leaves the selector without a stale value: the first visible one takes over.
  const activePlatformId = platformImporters.some((entry) => entry.id === selectedPlatformId)
    ? selectedPlatformId
    : fallbackPlatformId;
  const importer = getPlatformImporterById(activePlatformId);
  useEffect(() => {
    if (snapshot.settings.imageOptimizationPreset) {
      setImportPreset(snapshot.settings.imageOptimizationPreset);
    }
  }, [snapshot.settings.imageOptimizationPreset]);

  // Close Default Species dropdown when clicking outside
  useEffect(() => {
    if (!speciesMenuOpen) return;
    const handleSpeciesComboOutsidePointerDown = (e: PointerEvent) => {
      if (
        speciesComboRef.current &&
        e.target instanceof Node &&
        !speciesComboRef.current.contains(e.target)
      ) {
        setSpeciesMenuOpen(false);
        setIsFilteringSpecies(false);
      }
    };
    document.addEventListener('pointerdown', handleSpeciesComboOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleSpeciesComboOutsidePointerDown);
  }, [speciesMenuOpen]);

  // Build combined list of configured species + any predefined presets not currently in snapshot
  const dropdownSpeciesOptions = useMemo(() => {
    const list: Array<{
      name: string;
      subtitle: string;
      isCustomConfigured: boolean;
    }> = [];
    const seen = new Set<string>();

    for (const sp of snapshot.speciesProfiles) {
      const key = sp.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const isPreset = PREDEFINED_SPECIES_PRESETS.some((p) => isSameSpecies(p.name, sp.name));
      list.push({
        name: sp.name,
        subtitle: `${sp.maleLabel} · ${sp.femaleLabel} · ${sp.offspringLabel} · ${sp.gestationDays}d`,
        isCustomConfigured: !isPreset,
      });
    }

    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      const key = preset.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        name: preset.name,
        subtitle: `${preset.maleLabel} · ${preset.femaleLabel} · ${preset.offspringLabel} · ${preset.gestationDays}d`,
        isCustomConfigured: false,
      });
    }

    if (!isFilteringSpecies || !fallbackSpecies.trim()) {
      return list;
    }

    const q = fallbackSpecies.trim().toLowerCase();
    const matching = list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
    );
    const others = list.filter(
      (item) =>
        !item.name.toLowerCase().includes(q) && !item.subtitle.toLowerCase().includes(q)
    );
    return [...matching, ...others];
  }, [snapshot.speciesProfiles, fallbackSpecies, isFilteringSpecies]);

  const typedSpeciesIsBrandNew = useMemo(() => {
    const clean = fallbackSpecies.trim();
    if (!clean) return false;
    const inConfigured = snapshot.speciesProfiles.some((sp) => isSameSpecies(sp.name, clean));
    const inPresets = PREDEFINED_SPECIES_PRESETS.some((p) => isSameSpecies(p.name, clean));
    return !inConfigured && !inPresets;
  }, [fallbackSpecies, snapshot.speciesProfiles]);

  const speciesDisplayOptions = useMemo(() => {
    const items: Array<
      | { kind: 'custom'; name: string }
      | { kind: 'preset'; name: string; subtitle: string; isCustomConfigured: boolean }
    > = [];
    if (typedSpeciesIsBrandNew && fallbackSpecies.trim()) {
      items.push({ kind: 'custom', name: fallbackSpecies.trim() });
    }
    for (const opt of dropdownSpeciesOptions) {
      items.push({ kind: 'preset', ...opt });
    }
    return items;
  }, [typedSpeciesIsBrandNew, fallbackSpecies, dropdownSpeciesOptions]);

  useEffect(() => {
    if (!speciesMenuOpen) {
      setSpeciesActiveIndex(-1);
      return;
    }
    setSpeciesActiveIndex((prev) => clampComboboxIndex(prev, speciesDisplayOptions.length));
  }, [speciesMenuOpen, speciesDisplayOptions.length]);

  useEffect(() => {
    if (!speciesMenuOpen || speciesActiveIndex < 0) return;
    speciesOptionRefs.current[speciesActiveIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [speciesMenuOpen, speciesActiveIndex]);

  const handleStageFiles = async (
    fileList: FileList | null,
    options?: { replaceStaged?: boolean }
  ) => {
    if (!fileList || fileList.length === 0) return;
    setParseError(null);
    setEmptyFilesNotice(null);
    setLikelyMatchChoices({});
    // A file picked for this importer is a new attempt: the restore door's refusal, if one is on
    // screen, belongs to the attempt that raised it and goes now.
    props.onImportAttempted?.();
    let stagedFileName = '';
    try {
      const pickedFiles = Array.from(fileList);
      const emptyFiles = pickedFiles.filter((f) => f.size === 0);
      const readableFiles = pickedFiles.filter((f) => f.size > 0);
      const quotedEmptyNames = emptyFiles.map((f) => `"${f.name}"`);
      const emptyNamesText =
        quotedEmptyNames.length <= 2
          ? quotedEmptyNames.join(' and ')
          : `${quotedEmptyNames.slice(0, -1).join(', ')} and ${quotedEmptyNames[quotedEmptyNames.length - 1]}`;
      if (readableFiles.length === 0) {
        setParseError(
          `The ${emptyFiles.length === 1 ? 'file' : 'files'} you picked (${emptyNamesText}) ${emptyFiles.length === 1 ? 'is' : 'are'} empty, so pick a file with data instead.`
        );
        return;
      }

      const stagedCount = options?.replaceStaged ? 0 : stagedArchives.length;
      if (stagedCount + readableFiles.length > MAX_EXTERNAL_IMPORT_FILES) {
        setParseError(
          `You can stage up to ${MAX_EXTERNAL_IMPORT_FILES} import files at once to protect mobile memory.`
        );
        return;
      }

      let cumulativeBytes = options?.replaceStaged
        ? 0
        : stagedArchives.reduce((sum, item) => sum + item.bytes.byteLength, 0);
      for (const f of readableFiles) {
        const isZip = f.name.toLowerCase().endsWith('.zip');
        const check = validateUploadFileSize(
          f.name,
          f.size,
          isZip ? MAX_ZIP_ARCHIVE_BYTES : MAX_CSV_TEXT_BYTES,
          isZip ? 'an import .ZIP archive' : 'an import table / pedigree file'
        );
        if (!check.ok) {
          setParseError(check.error);
          return;
        }
        cumulativeBytes += f.size;
        if (cumulativeBytes > MAX_EXTERNAL_IMPORT_TOTAL_BYTES) {
          setParseError(
            `Combined staged files exceed the ${formatReadableByteLimit(MAX_EXTERNAL_IMPORT_TOTAL_BYTES)} mobile memory limit. Stage fewer or smaller files.`
          );
          return;
        }
      }

      const additions: RawArchiveInput[] = [];
      for (const f of readableFiles) {
        stagedFileName = f.name;
        const buf = await readBlobAsArrayBuffer(f);
        additions.push({
          fileName: f.name,
          bytes: new Uint8Array(buf),
        });
      }
      onClearExternalOcrPreview?.();
      setStagedArchives((prev) => {
        const next = options?.replaceStaged ? [] : [...prev];
        for (const add of additions) {
          const dupIdx = next.findIndex((x) => x.fileName === add.fileName);
          if (dupIdx >= 0) next[dupIdx] = add;
          else next.push(add);
        }
        return next;
      });
      if (emptyFiles.length > 0) {
        setEmptyFilesNotice(
          `Left out ${emptyNamesText} because ${emptyFiles.length === 1 ? 'it is' : 'they are'} empty. The other file${readableFiles.length === 1 ? ' is' : 's are'} ready to review.`
        );
      }
    } catch (err: unknown) {
      // The staging tray's error line shows this; it is the app's own sentence, never the reader's.
      setParseError(describeExternalImportFailure('stage', stagedFileName, err));
    }
  };

  // The native door in 2A hands the app's own roster CSV here: it opens the spreadsheet reader and
  // replaces any earlier staged files, so the keeper reviews and merges it in this one panel.
  const lastNativeCsvSeedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!nativeCsvSeed || lastNativeCsvSeedRef.current === nativeCsvSeed.key) return;
    if (!platformImporters.some((entry) => entry.id === 'universal-pedigree')) return;
    lastNativeCsvSeedRef.current = nativeCsvSeed.key;
    setSelectedPlatformId('universal-pedigree');
    setCsvColumnMapping({});
    setConflictSelections({});
    setLikelyMatchChoices({});
    setArchiveOverrides({});
    const file = nativeCsvSeed.file;
    const list = { 0: file, length: 1, item: () => file } as unknown as FileList;
    void handleStageFiles(list, { replaceStaged: true });
  }, [nativeCsvSeed, platformImporters]);

  const [importReceipt, setImportReceipt] = useState<ExternalImportReceipt | null>(null);
  const dismissImportReceipt = () => setImportReceipt(null);

  const [archivePreview, setArchivePreview] = useState<PlatformImportPreview | null>(null);
  // The keeper's choice for imported animals a sample parent would make sample data. The safe
  // default keeps them as the keeper's; the preview section offers the other two choices.
  const [sampleParentChoice, setSampleParentChoice] =
    useState<SampleParentImportChoice>('keep-mine');
  const [previewParseError, setPreviewParseError] = useState<string | null>(null);
  const [isParsingArchive, setIsParsingArchive] = useState(false);
  const parseRequestSeqRef = useRef(0);

  useEffect(() => {
    if (externalOcrPreview?.key) {
      setStagedArchives([]);
      setCsvColumnMapping({});
      setConflictSelections({});
      setLikelyMatchChoices({});
      setArchiveOverrides({});
      setSampleParentChoice('keep-mine');
      setParseError(null);
    }
  }, [externalOcrPreview?.key]);

  useEffect(() => {
    const reqId = ++parseRequestSeqRef.current;
    if (stagedArchives.length === 0) {
      setArchivePreview(null);
      setPreviewParseError(null);
      setIsParsingArchive(false);
      setEmptyFilesNotice(null);
      return;
    }

    let cancelled = false;
    setIsParsingArchive(true);
    setPreviewParseError(null);

    const runOptions = {
      fallbackSpeciesName: fallbackSpecies.trim() || 'Rabbit',
      customSpeciesOverrides,
      appendDeferredImageFilenamesToNotes: notePhotoFilenames,
      csvColumnMapping:
        Object.keys(csvColumnMapping).length > 0 ? csvColumnMapping : undefined,
      createPlaceholderAncestorsForUnlinked: createPlaceholdersForUnlinked,
      ...(csvDateWindow ? { csvDateWindow } : {}),
      ocrScannerEnabled: isAppRouteEnabled('ocr-parser'),
    };
    void parseExternalImportOffThread(importer.id, stagedArchives, snapshot, runOptions)
      .then((parsed) => {
        if (cancelled || parseRequestSeqRef.current !== reqId) return;
        setArchivePreview(parsed);
        setPreviewParseError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || parseRequestSeqRef.current !== reqId) return;
        setArchivePreview(null);
        // The sentence names the file the keeper just added, the one whose parse this is; naming
        // the first staged file told them a file that had already parsed was the broken one.
        setPreviewParseError(
          describeExternalImportFailure(
            'parse',
            stagedArchives[stagedArchives.length - 1]?.fileName ?? '',
            err
          )
        );
      })
      .finally(() => {
        if (!cancelled && parseRequestSeqRef.current === reqId) {
          setIsParsingArchive(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    stagedArchives,
    importer.id,
    snapshot,
    fallbackSpecies,
    customSpeciesOverrides,
    notePhotoFilenames,
    csvColumnMapping,
    createPlaceholdersForUnlinked,
    csvDateWindow,
  ]);

  const rawPreview = stagedArchives.length > 0 ? archivePreview : externalOcrPreview?.preview ?? null;
  // A likely-match row starts on Skip, so it leaves the commit list until the keeper chooses Import.
  const preview = useMemo(() => {
    const skipped = likelyMatchSkippedIds(rawPreview?.likelyMatches, likelyMatchChoices);
    if (!rawPreview || skipped.size === 0) return rawPreview;
    return {
      ...rawPreview,
      animals: rawPreview.animals.filter((a) => !skipped.has(a.id)),
      stagedPhotos: rawPreview.stagedPhotos.filter((p) => !skipped.has(p.animalId)),
    };
  }, [rawPreview, likelyMatchChoices]);
  const effectiveParseError = parseError || previewParseError;

  // An open review, photo optimisation or merge can be cut off by a tab close. The mark is cleared
  // on cancel, preview replace, unmount, or a successful commit that clears the preview.
  const hasPreview = preview !== null;
  useEffect(() => {
    if (!hasPreview) return;
    void loadPendingKeeperAction().then((m) => m.b('import', snapshot));
    return () => {
      void loadPendingKeeperAction().then((m) => m.c());
    };
  }, [hasPreview, snapshot]);

  // Seed default choices for any newly detected preexisting animal contradictions without clobbering user picks
  useEffect(() => {
    if (!preview || preview.conflicts.length === 0) {
      return;
    }
    const defaults = buildInitialConflictSelections(preview.conflicts);
    setConflictSelections((prev) => {
      const next: ConflictSelectionMap = { ...defaults };
      for (const [key, val] of Object.entries(prev)) {
        if (key in next) {
          next[key] = val;
        }
      }
      return next;
    });
    setExpandedConflictIds((prev) => {
      const next = { ...prev };
      preview.conflicts.forEach((c, idx) => {
        if (next[c.animalId] === undefined) {
          // Auto-expand all when <= 5 conflicts, or the first 2 when larger
          next[c.animalId] = preview.conflicts.length <= 5 || idx < 2;
        }
      });
      return next;
    });
  }, [preview]);

  const rawStagedPhotoBytes = useMemo(() => {
    if (!preview) return 0;
    return preview.stagedPhotos.reduce((acc, p) => acc + p.bytes.byteLength, 0);
  }, [preview]);

  const totalContradictingFieldsCount = useMemo(() => {
    if (!preview) return 0;
    return preview.conflicts.reduce((acc, c) => acc + c.contradictions.length, 0);
  }, [preview]);

  const previewDataIntegritySummary = useMemo(() => {
    if (!preview || preview.animals.length === 0) return null;
    const incomingIds = new Set(preview.animals.map((a) => a.id));
    const combined = new Map(snapshot.animals.map((a) => [a.id, a]));
    for (const a of preview.animals) {
      combined.set(a.id, a);
    }
    const summaries = analyzeWorkspaceAnimalConflicts(Array.from(combined.values()));
    let dupCount = 0;
    let sexMismatchCount = 0;
    for (const summary of summaries.values()) {
      if (!summary.hasActiveConflict) continue;
      const involvesImport =
        incomingIds.has(summary.animalId) ||
        summary.duplicateTattooPeers.some((p) => incomingIds.has(p.peer.id)) ||
        (summary.sireSexMismatch ? incomingIds.has(summary.sireSexMismatch.parent.id) : false) ||
        (summary.damSexMismatch ? incomingIds.has(summary.damSexMismatch.parent.id) : false);
      if (!involvesImport) continue;
      if (summary.activeKinds.includes('duplicate_tattoo')) dupCount++;
      if (summary.activeKinds.includes('parent_sex_mismatch')) sexMismatchCount++;
    }
    if (dupCount === 0 && sexMismatchCount === 0) return null;
    return { dupCount, sexMismatchCount };
  }, [preview, snapshot.animals]);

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

  const setFieldChoice = (
    animalId: string,
    field: AnimalConflictFieldKey,
    choice: FieldResolutionChoice
  ) => {
    setConflictSelections((prev) => ({
      ...prev,
      [makeConflictSelectionKey(animalId, field)]: choice,
    }));
  };

  const setAllChoicesForAnimal = (animalId: string, target: 'existing' | 'incoming') => {
    if (!preview) return;
    const found = preview.conflicts.find((c) => c.animalId === animalId);
    if (!found) return;
    setConflictSelections((prev) => {
      const next = { ...prev };
      for (const item of found.contradictions) {
        next[makeConflictSelectionKey(animalId, item.field)] = target;
      }
      return next;
    });
  };

  const setLikelyMatchChoice = (animalId: string, choice: LikelyMatchChoice) => {
    setLikelyMatchChoices((prev) => ({ ...prev, [animalId]: choice }));
  };

  const setAllChoicesBulk = (target: 'existing' | 'incoming') => {
    if (!preview) return;
    setConflictSelections((prev) => {
      const next = { ...prev };
      for (const c of preview.conflicts) {
        for (const item of c.contradictions) {
          next[makeConflictSelectionKey(c.animalId, item.field)] = target;
        }
      }
      return next;
    });
  };

  const copiedReportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedReportTimerRef.current !== null) {
        clearTimeout(copiedReportTimerRef.current);
      }
    };
  }, []);

  const handleCopyDiagnostic = async () => {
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

  const commitImportPreview = async () => {
    if (!preview || isImporting) return;
    setIsImporting(true);
    setParseError(null);
    // The Windows shell updater waits for a running import; it reads this marker from the DOM.
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.pedigreeImporting = '1';
    }
    try {
      let optimizedPhotos: AnimalPhoto[] = [];
      if (importAndOptimizePhotos && preview.stagedPhotos.length > 0) {
        setPhotoProgress({
          completed: 0,
          total: preview.stagedPhotos.length,
          savedBytesSoFar: 0,
        });
        const batchResult = await getImageOptimizerPort().optimizeStagedImporterPhotos(
          preview.stagedPhotos,
          importPreset,
          (prog) => setPhotoProgress(prog)
        );
        optimizedPhotos = batchResult.photos;
      }

      const ownHerdExport = isOwnHerdRosterExportPreview(preview, csvColumnMapping);
      const commitPlatformName = ownHerdExport ? OWN_HERD_CSV_PLATFORM_NAME : preview.platformName;
      const hasArchiveOverrides = Object.keys(archiveOverrides).length > 0;
      const previewToCommit: PlatformImportPreview =
        ownHerdExport || hasArchiveOverrides || preview.sampleParentImpact
          ? {
              ...preview,
              sampleParentChoice,
              ...(ownHerdExport ? { platformName: OWN_HERD_CSV_PLATFORM_NAME } : {}),
              ...(hasArchiveOverrides
                ? {
                    animals: preview.animals.map((a) =>
                      a.id in archiveOverrides ? { ...a, archived: archiveOverrides[a.id] } : a
                    ),
                  }
                : {}),
            }
          : preview;

      const summary = await onCommitImport(previewToCommit, optimizedPhotos, conflictSelections);
      const applied = summary ?? null;
      setImportReceipt({
        platformName: applied?.platformName?.trim() || commitPlatformName,
        fileRows: countImportFileRows(preview),
        rowsRead: countImportRowsRead(preview),
        rowsRefused: preview.diagnostics.reduce(
          (total, table) => total + (table.refusedRowCount ?? 0),
          0
        ),
        rowsAdded:
          applied?.animalCount ??
          Math.max(0, preview.animals.length - preview.matchedExistingAnimalsCount),
        rowsMatched: preview.matchedExistingAnimalsCount,
        rowsRepeated:
          preview.duplicateRowsDropped ??
          Math.max(0, countImportRowsRead(preview) - preview.animals.length),
        rowsSkipped: countSkippedImportRows(preview),
        rowsLeftOutByDateWindow: preview.csvDateWindowLeftOutCount ?? 0,
        sampleRemovedNote: applied?.sampleRemovedNote?.trim() ?? '',
        ownHerdCsv: ownHerdExport,
      });
      setStagedArchives([]);
      setCsvColumnMapping({});
      setConflictSelections({});
      setLikelyMatchChoices({});
      setArchiveOverrides({});
      setSampleParentChoice('keep-mine');
      setShowImportLifecycleList(false);
      setShowDiagnostics(false);
      onClearExternalOcrPreview?.();
      props.onImportCommitted?.(summary ?? null);
    } catch (err: unknown) {
      // The commit bar and preview error line surface the failed import; the lock is released in finally.
      setParseError(
        describeExternalImportFailure('commit', stagedArchives[0]?.fileName ?? '', err)
      );
    } finally {
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.pedigreeImporting;
      }
      setPhotoProgress(null);
      setIsImporting(false);
    }
  };

  const hasImportableRecords = Boolean(
    preview &&
      (preview.animals.length > 0 ||
        preview.stagedPhotos.length > 0 ||
        preview.breedings.length > 0 ||
        preview.careLogs.length > 0 ||
        preview.cages.length > 0 ||
        preview.tasks.length > 0)
  );

  return {
    snapshot,
    activeSpeciesName,
    deviceCapabilityAssessment,
    externalOcrPreview,
    onClearExternalOcrPreview,
    availablePlatformIds,
    onCommitImport,
    baseId,
    platformImporters,
    fallbackPlatformId,
    selectedPlatformId,
    setSelectedPlatformId,
    fallbackSpecies,
    setFallbackSpecies,
    speciesMenuOpen,
    setSpeciesMenuOpen,
    isFilteringSpecies,
    setIsFilteringSpecies,
    speciesActiveIndex,
    setSpeciesActiveIndex,
    customSpeciesOverrides,
    setCustomSpeciesOverrides,
    conflictSelections,
    setConflictSelections,
    likelyMatchChoices,
    setLikelyMatchChoice,
    expandedConflictIds,
    setExpandedConflictIds,
    archiveOverrides,
    setArchiveOverrides,
    showImportLifecycleList,
    setShowImportLifecycleList,
    stagedArchives,
    setStagedArchives,
    parseError,
    setParseError,
    emptyFilesNotice,
    templateNotice,
    setTemplateNotice,
    csvColumnMapping,
    setCsvColumnMapping,
    csvDateWindowPreset,
    setCsvDateWindowPreset,
    csvDateWindowFromIso,
    setCsvDateWindowFromIso,
    csvDateWindowToIso,
    setCsvDateWindowToIso,
    csvDateWindow,
    createPlaceholdersForUnlinked,
    setCreatePlaceholdersForUnlinked,
    showDiagnostics,
    setShowDiagnostics,
    copiedReport,
    setCopiedReport,
    manualCopyDiagnostic,
    setManualCopyDiagnostic,
    isImporting,
    setIsImporting,
    importAndOptimizePhotos,
    setImportAndOptimizePhotos,
    importPreset,
    setImportPreset,
    photoProgress,
    setPhotoProgress,
    notePhotoFilenames,
    setNotePhotoFilenames,
    fileInputRef,
    speciesComboRef,
    speciesInputRef,
    speciesOptionRefs,
    activePlatformId,
    importer,
    dropdownSpeciesOptions,
    typedSpeciesIsBrandNew,
    speciesDisplayOptions,
    handleStageFiles,
    archivePreview,
    setArchivePreview,
    previewParseError,
    setPreviewParseError,
    isParsingArchive,
    setIsParsingArchive,
    parseRequestSeqRef,
    preview,
    sampleParentChoice,
    setSampleParentChoice,
    effectiveParseError,
    rawStagedPhotoBytes,
    totalContradictingFieldsCount,
    previewDataIntegritySummary,
    updateCustomSpeciesField,
    setFieldChoice,
    setAllChoicesForAnimal,
    setAllChoicesBulk,
    copiedReportTimerRef,
    handleCopyDiagnostic,
    handleDownloadStarterCsvTemplate,
    handleCsvColumnSelectionChange,
    commitImportPreview,
    hasImportableRecords,
    importReceipt,
    dismissImportReceipt,
  };
}
