/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props, generation groups and helper types for the Pedigree OCR scanner panel parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import type { PedigreeOcrSlotDraft, PedigreeOcrSlotKey } from '../../domain/importers/pedigreeOcrParser';
import type { PedigreeScanSessionResult } from '../../app/ports/pedigreeOcrScanner';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useRef, useState, useMemo, useEffect } from 'react';
import type { RefObject, SetStateAction, Dispatch } from 'react';

export interface PedigreeOcrScannerPanelProps {
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  constrainedDevice?: boolean;
  onStagePreviewToImportQueue: (staged: {
    key: string;
    preview: PlatformImportPreview;
  }) => void;
}

export const GENERATION_GROUPS: ReadonlyArray<{
  gen: 0 | 1 | 2 | 3;
  title: string;
  subtitle: string;
}> = [
  { gen: 0, title: 'Subject Animal', subtitle: 'Primary animal at root of scanned pedigree' },
  { gen: 1, title: 'Gen 1 · Parents', subtitle: 'Sire & Dam' },
  { gen: 2, title: 'Gen 2 · Grandparents', subtitle: 'Paternal & Maternal Grandparents' },
  { gen: 3, title: 'Gen 3 · Great-Grandparents', subtitle: '8 Great-Grandparent Ancestors' },
];

export interface H {
  baseId: string;
  cameraInputRef: RefObject<HTMLInputElement | null>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  defaultFallbackSpecies: string;
  preferredUnit: string;
  scanLock: ReturnType<typeof useAsyncSubmitLock>;
  scanProgress: { label: string; pct: number } | null;
  setScanProgress: (v: { label: string; pct: number } | null) => void;
  scanError: string | null;
  setScanError: (v: string | null) => void;
  stagedSuccessMessage: string | null;
  setStagedSuccessMessage: (v: string | null) => void;
  session: PedigreeScanSessionResult | null;
  setSession: (v: PedigreeScanSessionResult | null) => void;
  activePageArrayIdx: number;
  setActivePageArrayIdx: (v: number) => void;
  slotsByPageIdx: Record<number, PedigreeOcrSlotDraft[]>;
  setSlotsByPageIdx: Dispatch<SetStateAction<Record<number, PedigreeOcrSlotDraft[]>>>;
  targetSpecies: string;
  setTargetSpecies: (v: string) => void;
  attachScanPhotoToSubject: boolean;
  setAttachScanPhotoToSubject: (v: boolean) => void;
  showRawOcrText: boolean;
  setShowRawOcrText: Dispatch<SetStateAction<boolean>>;
  expandedSlotKeys: Record<string, boolean>;
  setExpandedSlotKeys: Dispatch<SetStateAction<Record<string, boolean>>>;
  openGenerations: Record<number, boolean>;
  setOpenGenerations: Dispatch<SetStateAction<Record<number, boolean>>>;
  activePage: PedigreeScanSessionResult['pages'][number] | null;
  activeSlots: PedigreeOcrSlotDraft[];
  previewObjectUrl: string | null;
  speciesSuggestions: string[];
  includedSlots: PedigreeOcrSlotDraft[];
  initializeEditorStateFromSession: (res: PedigreeScanSessionResult) => void;
  handleSelectedFile: (file: File | undefined) => Promise<void>;
  handleOpenManualTemplate: () => void;
  resetOcrScanner: () => void;
  updateSlot: (slotKey: PedigreeOcrSlotKey, patch: Partial<PedigreeOcrSlotDraft>) => void;
  handleStageToImportQueue: () => void;
  handlePrintBlankIntakeSheet: () => void;
  engineLabel: string;
}