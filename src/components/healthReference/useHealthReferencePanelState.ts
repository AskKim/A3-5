/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import {
  ALLOWED_VET_DOCS_REMINDER_INTERVALS,
  evaluateVetDocsBackupReminder,
  filterAndSortVetPdfEntries,
  getHealthWikiLinksForSpecies,
  HealthWikiReference,
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocFileEntry,
  VetDocsFolderMeta,
  VetDocsReminderIntervalDays,
} from '../../domain/healthReference';
import type { ActivePdfPreview } from './shared';
import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';
import * as vetDocsPort from '../../app/ports/vetDocsFolder';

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
  folderLock: ReturnType<typeof import('@utils/useAsyncSubmitLock').useAsyncSubmitLock>;
  pdfOpenLock: ReturnType<typeof import('@utils/useAsyncSubmitLock').useAsyncSubmitLock>;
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

export function useHealthReferencePanelState(props: HealthReferencePanelProps) {
  const { speciesName, onStatusNotice, vetDocs } = props;
  const headingId = useId();
  const folderDisabledReasonId = useId();
  const noteInputId = useId();
  const preferredNameInputId = useId();
  const preferredDomainInputId = useId();
  const preferredDescInputId = useId();
  const restrictedNameInputId = useId();
  const restrictedDomainInputId = useId();
  const restrictedReasonInputId = useId();
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);

  const [wikiScope, setWikiScope] = useState<'species' | 'all'>('species');
  const [allowedLanguages, setAllowedLanguages] = useState<string[]>(() =>
    vetDocs.readAllowedWikiLanguages()
  );
  const [preferredSources, setPreferredSources] = useState<PreferredWikiSource[]>(() =>
    vetDocs.readPreferredWikiSources()
  );
  const [showPreferredSources, setShowPreferredSources] = useState(false);
  const [preferredNameDraft, setPreferredNameDraft] = useState('');
  const [preferredDomainDraft, setPreferredDomainDraft] = useState('');
  const [preferredDescDraft, setPreferredDescDraft] = useState('');
  const [restrictedSources, setRestrictedSources] = useState<RestrictedWikiSource[]>(() =>
    vetDocs.readRestrictedWikiSources()
  );
  const [showRestrictedSources, setShowRestrictedSources] = useState(false);
  const [restrictedNameDraft, setRestrictedNameDraft] = useState('');
  const [restrictedDomainDraft, setRestrictedDomainDraft] = useState('');
  const [restrictedReasonDraft, setRestrictedReasonDraft] = useState('');
  const [status, setStatus] = useState<import('../HealthReferencePanelPluginProps').HealthReferenceVetDocsStatus | null>(null);
  const [folderEntries, setFolderEntries] = useState<VetDocFileEntry[]>([]);
  const [pickedEntries, setPickedEntries] = useState<VetDocFileEntry[]>([]);
  const [scanTruncated, setScanTruncated] = useState(false);
  const [pdfQuery, setPdfQuery] = useState('');
  const deferredPdfQuery = useDeferredValue(pdfQuery);
  const [locationNoteDraft, setLocationNoteDraft] = useState('');
  const [noteDirty, setNoteDirty] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ActivePdfPreview | null>(null);

  const handleMapRef = useRef<Map<string, import('../HealthReferencePanelPluginProps').HealthReferenceVetFileHandle>>(new Map());
  const pickedFileMapRef = useRef<Map<string, File>>(new Map());
  const activePreviewUrlRef = useRef<string | null>(null);

  const folderLock = useAsyncSubmitLock();
  const pdfOpenLock = useAsyncSubmitLock();
  const lastNoteSaveRef = useRef<{ key: string; at: number } | null>(null);
  const [blockedNoteKey, setBlockedNoteKey] = useState<string | null>(null);

  const revokePreview = useCallback(() => {
    if (activePreviewUrlRef.current) {
      try {
        URL.revokeObjectURL(activePreviewUrlRef.current);
      } catch {
        // Ignore URL revoke failure
      }
      activePreviewUrlRef.current = null;
    }
    setPreview(null);
  }, []);

  useEffect(() => {
    return () => {
      if (activePreviewUrlRef.current) {
        try {
          URL.revokeObjectURL(activePreviewUrlRef.current);
        } catch {
          // Ignore URL revoke failure
        }
        activePreviewUrlRef.current = null;
      }
      handleMapRef.current.clear();
      pickedFileMapRef.current.clear();
    };
  }, []);

  const loadFolderAndScan = useCallback(async () => {
    try {
      const currentStatus = await vetDocs.getVetDocsFolderStatus();
      setStatus(currentStatus);
      setLocationNoteDraft((prev) =>
        noteDirty ? prev : currentStatus.meta.folderLocationNote || ''
      );
      if (
        currentStatus.supported &&
        currentStatus.hasDirectoryHandle &&
        currentStatus.permissionState === 'granted'
      ) {
        const refreshed = await vetDocs.refreshVetDocsFolderScan();
        setStatus(refreshed.status);
        if (refreshed.scan) {
          handleMapRef.current = refreshed.scan.fileHandles;
          setFolderEntries(refreshed.scan.entries);
          setScanTruncated(refreshed.scan.truncated);
        }
      }
    } catch (err: unknown) {
      // Surfaced to user via setPanelError.
      setPanelError(
        err instanceof Error ? err.message : 'Could not check local veterinary PDF folder.'
      );
    }
  }, [noteDirty, vetDocs]);

  useEffect(() => {
    void loadFolderAndScan();
    const unsubscribeMeta = vetDocs.subscribeVetDocsMetaChange((nextMeta) => {
      setStatus((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          meta: nextMeta,
          reminder: evaluateVetDocsBackupReminder(
            nextMeta,
            Date.now(),
            prev.hasDirectoryHandle
          ),
        };
      });
    });
    const unsubscribeRestricted = vetDocs.subscribeRestrictedWikiSourcesChange((nextSources) => {
      setRestrictedSources(nextSources);
    });
    const unsubscribePreferred = vetDocs.subscribePreferredWikiSourcesChange((nextSources) => {
      setPreferredSources(nextSources);
    });
    const unsubscribeLanguages = vetDocs.subscribeAllowedWikiLanguagesChange((nextLanguages) => {
      setAllowedLanguages(nextLanguages);
    });
    return () => {
      unsubscribeMeta();
      unsubscribeRestricted();
      unsubscribePreferred();
      unsubscribeLanguages();
    };
  }, [loadFolderAndScan, vetDocs]);

  const wikiGroups = useMemo(
    () =>
      getHealthWikiLinksForSpecies(speciesName, {
        restrictedSources,
        allowedLanguages,
        preferredSources,
      }),
    [speciesName, restrictedSources, allowedLanguages, preferredSources]
  );

  const visibleWikis: HealthWikiReference[] = useMemo(() => {
    if (wikiScope === 'all') {
      return [
        ...wikiGroups.speciesMatches,
        ...wikiGroups.generalReferences,
        ...wikiGroups.otherSpeciesReferences,
      ];
    }
    return [...wikiGroups.speciesMatches, ...wikiGroups.generalReferences];
  }, [wikiGroups, wikiScope]);

  const combinedPdfEntries = useMemo(() => {
    return filterAndSortVetPdfEntries([...folderEntries, ...pickedEntries], deferredPdfQuery);
  }, [folderEntries, pickedEntries, deferredPdfQuery]);

  const totalWikiCount =
    wikiGroups.speciesMatches.length +
    wikiGroups.generalReferences.length +
    wikiGroups.otherSpeciesReferences.length;

  return {
    vetDocs: props.vetDocs,
    headingId,
    folderDisabledReasonId,
    noteInputId,
    preferredNameInputId,
    preferredDomainInputId,
    preferredDescInputId,
    restrictedNameInputId,
    restrictedDomainInputId,
    restrictedReasonInputId,
    pdfFileInputRef,
    wikiScope,
    setWikiScope,
    allowedLanguages,
    setAllowedLanguages,
    preferredSources,
    setPreferredSources,
    showPreferredSources,
    setShowPreferredSources,
    preferredNameDraft,
    setPreferredNameDraft,
    preferredDomainDraft,
    setPreferredDomainDraft,
    preferredDescDraft,
    setPreferredDescDraft,
    restrictedSources,
    setRestrictedSources,
    showRestrictedSources,
    setShowRestrictedSources,
    restrictedNameDraft,
    setRestrictedNameDraft,
    restrictedDomainDraft,
    setRestrictedDomainDraft,
    restrictedReasonDraft,
    setRestrictedReasonDraft,
    status,
    setStatus,
    folderEntries,
    setFolderEntries,
    pickedEntries,
    setPickedEntries,
    scanTruncated,
    setScanTruncated,
    pdfQuery,
    setPdfQuery,
    deferredPdfQuery,
    locationNoteDraft,
    setLocationNoteDraft,
    noteDirty,
    setNoteDirty,
    panelError,
    setPanelError,
    preview,
    setPreview,
    handleMapRef,
    pickedFileMapRef,
    activePreviewUrlRef,
    folderLock,
    pdfOpenLock,
    lastNoteSaveRef,
    blockedNoteKey,
    setBlockedNoteKey,
    wikiGroups,
    visibleWikis,
    combinedPdfEntries,
    totalWikiCount,
    revokePreview,
    loadFolderAndScan,
  };
}
