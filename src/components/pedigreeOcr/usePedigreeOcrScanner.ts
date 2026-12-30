/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pedigree OCR scanner state and handlers: scan session, page navigation, slot drafts and import preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owns the screen state and returns the model object its parts receive.
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react';

import {
  createEmptyPedigreeOcrSlots,
  PedigreeOcrSlotDraft,
  PedigreeOcrSlotKey,
} from '../../domain/importers/pedigreeOcrParser';
import { buildPlatformImportPreviewFromOcrDrafts } from '../../domain/importers/pedigreeOcrLayoutAndPreview';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import {
  WorkspaceSnapshot,
  BiologicalSex,
  formatWeight,
  PREDEFINED_SPECIES_PRESETS,
  nowEpochMs,
} from '../../domain/models';
import {
  PedigreeScanSessionResult,
  scanPedigreeDocumentFile,
} from '../../app/ports/pedigreeOcrScanner';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';

import type { PedigreeOcrScannerPanelProps, H } from './shared';

export function usePedigreeOcrScanner(props: PedigreeOcrScannerPanelProps): H {
  const { snapshot, activeSpeciesName, constrainedDevice = false, onStagePreviewToImportQueue } = props;

  const baseId = useId();
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultFallbackSpecies =
    activeSpeciesName || snapshot.settings.defaultSpecies || 'Rabbit';
  const preferredUnit = snapshot.settings.preferredUnit || 'lbs_oz';

  const scanLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const [scanProgress, setScanProgress] = useState<{
    label: string;
    pct: number;
  } | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [stagedSuccessMessage, setStagedSuccessMessage] = useState<string | null>(null);

  const [session, setSession] = useState<PedigreeScanSessionResult | null>(null);
  const [activePageArrayIdx, setActivePageArrayIdx] = useState<number>(0);
  const [slotsByPageIdx, setSlotsByPageIdx] = useState<
    Record<number, PedigreeOcrSlotDraft[]>
  >({});
  const [targetSpecies, setTargetSpecies] = useState<string>(defaultFallbackSpecies);
  const [attachScanPhotoToSubject, setAttachScanPhotoToSubject] = useState<boolean>(true);
  const [showRawOcrText, setShowRawOcrText] = useState<boolean>(false);
  const [expandedSlotKeys, setExpandedSlotKeys] = useState<Record<string, boolean>>({
    subject: true,
    sire: true,
    dam: true,
  });
  const [openGenerations, setOpenGenerations] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: false,
    3: false,
  });

  const activePage = session?.pages[activePageArrayIdx] ?? null;
  const activeSlots = slotsByPageIdx[activePageArrayIdx] ?? [];

  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  useEffect(() => {
    const blob = activePage?.previewBlob ?? null;
    if (!blob) {
      setPreviewObjectUrl(null);
      return;
    }
    let url: string;
    try {
      url = URL.createObjectURL(blob);
    } catch {
      // A failed preview is no preview; the scan review still works without it.
      setPreviewObjectUrl(null);
      return;
    }
    setPreviewObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [activePage]);

  const speciesSuggestions = useMemo(() => {
    const names = new Set<string>();
    for (const sp of snapshot.speciesProfiles) {
      if (sp.name.trim()) names.add(sp.name.trim());
    }
    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      if (preset.name.trim()) names.add(preset.name.trim());
    }
    return Array.from(names);
  }, [snapshot.speciesProfiles]);

  const includedSlots = useMemo(
    () =>
      activeSlots.filter(
        (s) =>
          s.included &&
          Boolean(
            s.name.trim() ||
              s.tattoo.trim() ||
              s.registrationNumber.trim() ||
              s.grandChampionNumber.trim()
          )
      ),
    [activeSlots]
  );

  const initializeEditorStateFromSession = (res: PedigreeScanSessionResult) => {
    const initialByPage: Record<number, PedigreeOcrSlotDraft[]> = {};
    res.pages.forEach((p, idx) => {
      initialByPage[idx] = p.parseResult.slots.map((slot) => ({
        ...slot,
        weightText:
          slot.weightGrams > 0 && !slot.weightText
            ? formatWeight(slot.weightGrams, preferredUnit)
            : slot.weightText,
      }));
    });

    const recIdx = Math.max(
      0,
      Math.min(res.pages.length - 1, res.recommendedPageIndex || 0)
    );
    const recPage = res.pages[recIdx];
    const recSlots = initialByPage[recIdx] ?? [];

    const hasGen2 = recSlots.some((s) => s.generation === 2 && s.included);
    const hasGen3 = recSlots.some((s) => s.generation === 3 && s.included);
    const nextExpanded: Record<string, boolean> = {
      subject: true,
      sire: true,
      dam: true,
    };
    for (const s of recSlots) {
      if (
        s.included &&
        (s.weightText ||
          s.birthDateIso ||
          s.variety ||
          s.breed ||
          s.grandChampionNumber ||
          s.legsCount > 0 ||
          s.genotypeRaw)
      ) {
        nextExpanded[s.slotKey] = true;
      }
    }

    setSession(res);
    setActivePageArrayIdx(recIdx);
    setSlotsByPageIdx(initialByPage);
    setTargetSpecies(recPage?.parseResult.detectedSpecies || defaultFallbackSpecies);
    setAttachScanPhotoToSubject(Boolean(recPage?.attachablePhoto));
    setOpenGenerations({
      0: true,
      1: true,
      2: hasGen2,
      3: hasGen3,
    });
    setExpandedSlotKeys(nextExpanded);
    setShowRawOcrText(false);
    setStagedSuccessMessage(null);
  };

  const handleSelectedFile = async (file: File | undefined) => {
    if (!file) return;
    await scanLock.runLocked(async () => {
      setScanError(null);
      setStagedSuccessMessage(null);
      setScanProgress({ label: 'Preparing pedigree scan...', pct: 5 });
      try {
        const res = await scanPedigreeDocumentFile(file, {
          fallbackSpecies: defaultFallbackSpecies,
          preferredUnit,
          constrainedDevice,
          onProgress: (label, pct) => {
            setScanProgress({
              label,
              pct: typeof pct === 'number' ? pct : 50,
            });
          },
        });

        if (res.status === 'invalid_file') {
          setScanError(res.errorMessage || 'Selected file could not be scanned.');
          return;
        }

        if (res.status === 'pdf_unsupported' && res.errorMessage) {
          setScanError(res.errorMessage);
        }

        if (res.pages.length > 0) {
          initializeEditorStateFromSession(res);
        }
      } catch (err: unknown) {
        // Surfaced to user via setScanError.
        setScanError(
          err instanceof Error
            ? err.message
            : 'Could not scan pedigree document. Try a clearer photo or enter slots manually.'
        );
      } finally {
        setScanProgress(null);
      }
    });
  };

  const handleOpenManualTemplate = () => {
    setScanError(null);
    setStagedSuccessMessage(null);
    const blankSlots = createEmptyPedigreeOcrSlots('');
    if (blankSlots[0]) blankSlots[0].included = true;
    const manualSession: PedigreeScanSessionResult = {
      status: 'no_text_found',
      sourceFileName: 'manual-paper-pedigree.txt',
      isPdf: false,
      pages: [
        {
          pageIndex: 0,
          sourceLabel: 'Blank 3-Generation Manual Entry',
          engine: 'none',
          confidence: 0,
          rawText: '',
          imageWidth: 0,
          imageHeight: 0,
          parseResult: {
            slots: blankSlots,
            detectedSpecies: defaultFallbackSpecies,
            detectedBreed: '',
            sanitizedRawText: '',
            layoutMode: 'manual_empty',
            populatedSlotCount: 0,
            warnings: [],
          },
          previewBlob: null,
        },
      ],
      recommendedPageIndex: 0,
      warnings: [],
    };
    initializeEditorStateFromSession(manualSession);
    setOpenGenerations({ 0: true, 1: true, 2: true, 3: false });
  };

  const resetOcrScanner = () => {
    setSession(null);
    setSlotsByPageIdx({});
    setScanError(null);
    setStagedSuccessMessage(null);
    setScanProgress(null);
    setShowRawOcrText(false);
  };

  const updateSlot = (
    slotKey: PedigreeOcrSlotKey,
    patch: Partial<PedigreeOcrSlotDraft>
  ) => {
    setSlotsByPageIdx((prev) => {
      const current = prev[activePageArrayIdx] ?? [];
      return {
        ...prev,
        [activePageArrayIdx]: current.map((s) =>
          s.slotKey === slotKey ? { ...s, ...patch } : s
        ),
      };
    });
  };

  const handleStageToImportQueue = () => {
    if (!session || !activePage || includedSlots.length === 0) return;
    setScanError(null);
    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: activeSlots,
      speciesName: targetSpecies.trim() || defaultFallbackSpecies,
      sourceFileName: session.sourceFileName,
      existingSnapshot: snapshot,
      attachedScanPhoto:
        attachScanPhotoToSubject && activePage.attachablePhoto
          ? activePage.attachablePhoto
          : undefined,
    });
    const stagedKey = `ocr-${nowEpochMs()}-${session.sourceFileName}`;
    onStagePreviewToImportQueue({ key: stagedKey, preview });
    setStagedSuccessMessage(
      `Staged ${preview.animals.length} pedigree animal${preview.animals.length === 1 ? '' : 's'} (${preview.parentLinksResolved} parent link${preview.parentLinksResolved === 1 ? '' : 's'}) to the Import Review Queue below.`
    );
  };

  const engineLabel =
    activePage?.engine === 'pdf-vector-text'
      ? 'Searchable PDF Vector Text'
      : activePage?.engine === 'native-text-detector'
        ? 'On-Device Chromium TextDetector'
        : activePage?.engine === 'tesseract-js'
          ? 'On-Device OCR (bundled engine)'
          : 'Manual 3-Generation Entry';

  const handlePrintBlankIntakeSheet = () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Blank Intake Sheet</title><style>
  @page { size: letter portrait; margin: 10mm; }
  body { margin:0; padding:0; font-family: Helvetica, Arial, sans-serif; background:#ffffff; color:#000000; }
  .sheet { width:740px; max-width:100%; margin:0 auto; background:#ffffff; color:#000000; }
  .card { border:2px solid #000000; border-radius:8px; padding:10px; margin-bottom:12px; break-inside:avoid; background:#ffffff; }
  .card h2 { font-size:14px; margin:0 0 6px; border-bottom:1px solid #000000; padding-bottom:4px; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:6px 10px; }
  .field { display:flex; flex-direction:column; gap:2px; }
  .label { font-size:10.5px; font-weight:bold; text-transform:uppercase; letter-spacing:0.04em; }
  .box { height:26px; border:1.5px solid #000000; border-radius:4px; background:#ffffff; }
  .footer { border-top:1px solid #000000; margin-top:10px; padding-top:4px; font-size:9.5px; }
  </style></head><body><main class="sheet"><h1>Blank Intake Sheet</h1>
  <section class="card"><h2>Buy / Intake Card #1</h2><div class="grid">
  ${['Name','Ear #','Breed','Variety','Sex','DOB','Price','Sire/Dam','Breeder Contact'].map((l) => `<div class="field"><div class="label">${l}</div><div class="box"></div></div>`).join('')}
  </div></section>
  <footer class="footer">Printed from The Free Pedigree Project. Black ink on white. Fill by pen; scan back into the app.</footer></main></body></html>`;
    const win = window.open('', '_blank');
    if (win) { win.document.write(html); win.document.close(); win.focus(); }
  };

  return {
    baseId,
    cameraInputRef,
    fileInputRef,
    defaultFallbackSpecies,
    preferredUnit,
    scanLock,
    scanProgress,
    setScanProgress,
    scanError,
    setScanError,
    stagedSuccessMessage,
    setStagedSuccessMessage,
    session,
    setSession,
    activePageArrayIdx,
    setActivePageArrayIdx,
    slotsByPageIdx,
    setSlotsByPageIdx,
    targetSpecies,
    setTargetSpecies,
    attachScanPhotoToSubject,
    setAttachScanPhotoToSubject,
    showRawOcrText,
    setShowRawOcrText,
    expandedSlotKeys,
    setExpandedSlotKeys: setExpandedSlotKeys as H['setExpandedSlotKeys'],
    openGenerations,
    setOpenGenerations,
    activePage,
    activeSlots,
    previewObjectUrl,
    speciesSuggestions,
    includedSlots,
    initializeEditorStateFromSession,
    handleSelectedFile,
    handleOpenManualTemplate,
    resetOcrScanner,
    updateSlot,
    handleStageToImportQueue,
    handlePrintBlankIntakeSheet,
    engineLabel,
  };
}
