/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The state shape returned by the Health Reference panel's state hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Declares `HealthReferencePanelState` for the panel hooks and their part components.
 */

import React from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import {
  getHealthWikiLinksForSpecies,
  HealthWikiReference,
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocFileEntry,
} from '@askkim/health-reference/healthReference';
import type { ActivePdfPreview } from './shared';
import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';

export type HealthReferencePanelState = {
  vetDocs: HealthReferencePanelProps['vetDocs'];
  headingId: string;
  folderDisabledReasonId: string;
  noteInputId: string;
  preferredNameInputId: string;
  preferredDomainInputId: string;
  preferredDescInputId: string;
  restrictedNameInputId: string;
  restrictedDomainInputId: string;
  restrictedReasonInputId: string;
  pdfFileInputRef: React.RefObject<HTMLInputElement | null>;
  wikiScope: 'species' | 'all';
  setWikiScope: React.Dispatch<React.SetStateAction<'species' | 'all'>>;
  allowedLanguages: string[];
  setAllowedLanguages: React.Dispatch<React.SetStateAction<string[]>>;
  preferredSources: PreferredWikiSource[];
  setPreferredSources: React.Dispatch<React.SetStateAction<PreferredWikiSource[]>>;
  showPreferredSources: boolean;
  setShowPreferredSources: React.Dispatch<React.SetStateAction<boolean>>;
  preferredNameDraft: string;
  setPreferredNameDraft: React.Dispatch<React.SetStateAction<string>>;
  preferredDomainDraft: string;
  setPreferredDomainDraft: React.Dispatch<React.SetStateAction<string>>;
  preferredDescDraft: string;
  setPreferredDescDraft: React.Dispatch<React.SetStateAction<string>>;
  restrictedSources: RestrictedWikiSource[];
  setRestrictedSources: React.Dispatch<React.SetStateAction<RestrictedWikiSource[]>>;
  showRestrictedSources: boolean;
  setShowRestrictedSources: React.Dispatch<React.SetStateAction<boolean>>;
  restrictedNameDraft: string;
  setRestrictedNameDraft: React.Dispatch<React.SetStateAction<string>>;
  restrictedDomainDraft: string;
  setRestrictedDomainDraft: React.Dispatch<React.SetStateAction<string>>;
  restrictedReasonDraft: string;
  setRestrictedReasonDraft: React.Dispatch<React.SetStateAction<string>>;
  status: import('../HealthReferencePanelPluginProps').HealthReferenceVetDocsStatus | null;
  setStatus: React.Dispatch<React.SetStateAction<import('../HealthReferencePanelPluginProps').HealthReferenceVetDocsStatus | null>>;
  folderEntries: VetDocFileEntry[];
  setFolderEntries: React.Dispatch<React.SetStateAction<VetDocFileEntry[]>>;
  pickedEntries: VetDocFileEntry[];
  setPickedEntries: React.Dispatch<React.SetStateAction<VetDocFileEntry[]>>;
  scanTruncated: boolean;
  setScanTruncated: React.Dispatch<React.SetStateAction<boolean>>;
  pdfQuery: string;
  setPdfQuery: React.Dispatch<React.SetStateAction<string>>;
  deferredPdfQuery: string;
  locationNoteDraft: string;
  setLocationNoteDraft: React.Dispatch<React.SetStateAction<string>>;
  noteDirty: boolean;
  setNoteDirty: React.Dispatch<React.SetStateAction<boolean>>;
  panelError: string | null;
  setPanelError: React.Dispatch<React.SetStateAction<string | null>>;
  preview: ActivePdfPreview | null;
  setPreview: React.Dispatch<React.SetStateAction<ActivePdfPreview | null>>;
  handleMapRef: React.MutableRefObject<Map<string, import('../HealthReferencePanelPluginProps').HealthReferenceVetFileHandle>>;
  pickedFileMapRef: React.MutableRefObject<Map<string, File>>;
  activePreviewUrlRef: React.MutableRefObject<string | null>;
  folderLock: ReturnType<typeof useAsyncSubmitLock>;
  pdfOpenLock: ReturnType<typeof useAsyncSubmitLock>;
  lastNoteSaveRef: React.MutableRefObject<{ key: string; at: number } | null>;
  blockedNoteKey: string | null;
  setBlockedNoteKey: React.Dispatch<React.SetStateAction<string | null>>;
  wikiGroups: ReturnType<typeof getHealthWikiLinksForSpecies>;
  visibleWikis: HealthWikiReference[];
  combinedPdfEntries: VetDocFileEntry[];
  totalWikiCount: number;
  revokePreview: () => void;
  loadFolderAndScan: () => Promise<void>;
};
