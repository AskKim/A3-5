/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Links to health reading, points at a folder of vet PDFs on your device, and reminds you to back those documents up separately.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Health Reference Wiki Links, Local Veterinary PDF Folder Pointer &
 * External Document-Folder Backup Reminder Panel (`HealthReferencePanel` & `HealthReferenceModal`).
 *
 * Lazy-loaded to keep cold-start bundle weight minimal. Enforces read-only folder
 * access, revokes all temporary PDF Object URLs on close/switch/unmount, keeps
 * unsupported folder-picker controls visible and disabled with explanation (`IMP-019`),
 * and uses zero-pill typographic hierarchy.
 */

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  FolderOpen,
  HeartPulse,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ALLOWED_VET_DOCS_REMINDER_INTERVALS,
  evaluateVetDocsBackupReminder,
  filterAndSortVetPdfEntries,
  findMatchingRestrictedWikiSource,
  getHealthWikiLinksForSpecies,
  HealthWikiReference,
  isPdfFileName,
  MAX_VET_PDF_PREVIEW_BYTES,
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocFileEntry,
  VetDocsBackupReminderEvaluation,
  VetDocsFolderMeta,
  VetDocsReminderIntervalDays,
} from '../domain/healthReference';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import { sanitizeFileName, validateUploadFileSize } from '../domain/inputSanitization';
import { formatIsoDateForDisplay } from '../domain/models';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import * as vetDocsPort from '../app/ports/vetDocsFolder';
import {
  MANUAL_OFFLINE_LINK_MESSAGE,
  useConnectivityStatus,
} from '../app/ports/storageProtection';
import { downloadBlobDirect } from '@utils/webFileActions';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { DialogShell } from './DialogShell';
import { ModuleBadge } from './ModuleBadgeInspectorHost';
import { HealthWikiCardsSection } from './settings-sync/HealthReferenceCards';

function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

interface ActivePdfPreview {
  id: string;
  fileName: string;
  sizeBytes: number;
  objectUrl: string;
  blob: Blob;
}

export type HealthReferenceVetDocsPermissionState =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported';

export interface HealthReferenceVetDocsStatus {
  supported: boolean;
  hasDirectoryHandle: boolean;
  permissionState: HealthReferenceVetDocsPermissionState;
  meta: VetDocsFolderMeta;
  reminder: VetDocsBackupReminderEvaluation;
}

export interface HealthReferenceVetFileHandle {
  readonly kind?: 'file' | 'directory';
  readonly name?: string;
  getFile?(): Promise<Blob | File>;
}

export interface HealthReferenceVetDocsScan {
  entries: VetDocFileEntry[];
  fileHandles: Map<string, HealthReferenceVetFileHandle>;
  truncated: boolean;
  scannedAtIso: string;
}

/** Host-supplied storage port for the local veterinary PDF folder and wiki source settings. */
export interface HealthReferenceVetDocsPort {
  getVetDocsFolderStatus(): Promise<HealthReferenceVetDocsStatus>;
  connectVetDocsFolder(): Promise<{
    status: HealthReferenceVetDocsStatus;
    scan: HealthReferenceVetDocsScan;
  }>;
  reauthorizeVetDocsFolder(): Promise<{
    status: HealthReferenceVetDocsStatus;
    scan: HealthReferenceVetDocsScan | null;
  }>;
  refreshVetDocsFolderScan(): Promise<{
    status: HealthReferenceVetDocsStatus;
    scan: HealthReferenceVetDocsScan | null;
  }>;
  disconnectVetDocsFolder(): Promise<HealthReferenceVetDocsStatus>;
  saveVetDocsLocationNote(note: string): VetDocsFolderMeta;
  markVetDocsBackedUpNow(): VetDocsFolderMeta;
  snoozeVetDocsBackupReminder(days?: number): VetDocsFolderMeta;
  setVetDocsReminderIntervalDays(intervalDays: VetDocsReminderIntervalDays): VetDocsFolderMeta;
  readVetPdfFromHandle(
    handle: HealthReferenceVetFileHandle,
    fallbackName: string
  ): Promise<{ blob: Blob; fileName: string; sizeBytes: number }>;
  subscribeVetDocsMetaChange(listener: (meta: VetDocsFolderMeta) => void): () => void;
  subscribeRestrictedWikiSourcesChange(listener: (sources: RestrictedWikiSource[]) => void): () => void;
  subscribePreferredWikiSourcesChange(listener: (sources: PreferredWikiSource[]) => void): () => void;
  subscribeAllowedWikiLanguagesChange(listener: (languages: string[]) => void): () => void;
  readAllowedWikiLanguages(): string[];
  readPreferredWikiSources(): PreferredWikiSource[];
  readRestrictedWikiSources(): RestrictedWikiSource[];
  addCustomRestrictedWikiSource(input: {
    name: string;
    domain?: string;
    reason?: string;
  }): RestrictedWikiSource[];
  removeCustomRestrictedWikiSource(id: string): RestrictedWikiSource[];
  addCustomPreferredWikiSource(input: {
    name: string;
    domain?: string;
    domainSuffix?: string;
    description?: string;
  }): PreferredWikiSource[];
  removeCustomPreferredWikiSource(id: string): PreferredWikiSource[];
}

export interface HealthReferencePanelProps {
  speciesName: string;
  initialSection?: 'all' | 'wikis' | 'pdfs';
  onStatusNotice?: (msg: string) => void;
  isOnline: boolean;
  offlineLinkMessage: string;
  vetDocs: HealthReferenceVetDocsPort;
  openExternalUrl?: (url: string, purpose: string) => boolean | void;
  downloadPdf: (fileName: string, blob: Blob) => Promise<void> | void;
}

export function HealthReferencePanel({
  speciesName,
  initialSection = 'all',
  onStatusNotice,
  isOnline,
  offlineLinkMessage,
  vetDocs,
  openExternalUrl,
  downloadPdf,
}: HealthReferencePanelProps) {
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
  const [status, setStatus] = useState<HealthReferenceVetDocsStatus | null>(null);
  const [folderEntries, setFolderEntries] = useState<VetDocFileEntry[]>([]);
  const [pickedEntries, setPickedEntries] = useState<VetDocFileEntry[]>([]);
  const [scanTruncated, setScanTruncated] = useState(false);
  const [pdfQuery, setPdfQuery] = useState('');
  const deferredPdfQuery = useDeferredValue(pdfQuery);
  const [locationNoteDraft, setLocationNoteDraft] = useState('');
  const [noteDirty, setNoteDirty] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ActivePdfPreview | null>(null);

  const handleMapRef = useRef<Map<string, HealthReferenceVetFileHandle>>(new Map());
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
  }, [noteDirty]);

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
  }, [loadFolderAndScan]);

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

  const handleOpenWiki = (ref: HealthWikiReference) => {
    setPanelError(null);
    if (!isOnline) {
      setPanelError(offlineLinkMessage);
      return;
    }
    const matchedRestriction = findMatchingRestrictedWikiSource(ref, restrictedSources);
    if (matchedRestriction) {
      setPanelError(
        `Blocked external wiki link "${ref.title}" because "${matchedRestriction.name}" is on the restricted sources list.`
      );
      return;
    }
    const opened = Boolean(openExternalUrl?.(ref.url, 'health_wiki'));
    if (!opened) {
      setPanelError(`Could not open external link for "${ref.title}".`);
    }
  };

  const handleAddRestrictedSource = (e: React.FormEvent) => {
    e.preventDefault();
    setPanelError(null);
    const cleanName = restrictedNameDraft.trim();
    const cleanDomain = restrictedDomainDraft.trim();
    if (!cleanName && !cleanDomain) {
      setPanelError('Enter a restricted source name or domain (e.g., example.org).');
      return;
    }
    const next = vetDocs.addCustomRestrictedWikiSource({
      name: cleanName || cleanDomain,
      domain: cleanDomain,
      reason: restrictedReasonDraft.trim(),
    });
    setRestrictedSources(next);
    setRestrictedNameDraft('');
    setRestrictedDomainDraft('');
    setRestrictedReasonDraft('');
    onStatusNotice?.(`Restricted wiki source "${cleanName || cleanDomain}" added.`);
  };

  const handleRemoveRestrictedSource = (source: RestrictedWikiSource) => {
    if (source.builtIn) return;
    setPanelError(null);
    const next = vetDocs.removeCustomRestrictedWikiSource(source.id);
    setRestrictedSources(next);
    onStatusNotice?.(`Removed "${source.name}" from custom restricted wiki sources.`);
  };

  const handleAddPreferredSource = (e: React.FormEvent) => {
    e.preventDefault();
    setPanelError(null);
    const cleanName = preferredNameDraft.trim();
    const cleanDomain = preferredDomainDraft.trim();
    if (!cleanName && !cleanDomain) {
      setPanelError('Enter a preferred source name or domain (e.g., extension.umn.edu).');
      return;
    }
    const isSuffix = cleanDomain.startsWith('.');
    const next = vetDocs.addCustomPreferredWikiSource({
      name: cleanName || cleanDomain,
      domain: isSuffix ? undefined : cleanDomain,
      domainSuffix: isSuffix ? cleanDomain : undefined,
      description: preferredDescDraft.trim(),
    });
    setPreferredSources(next);
    setPreferredNameDraft('');
    setPreferredDomainDraft('');
    setPreferredDescDraft('');
    onStatusNotice?.(`Preferred wiki source "${cleanName || cleanDomain}" added.`);
  };

  const handleRemovePreferredSource = (source: PreferredWikiSource) => {
    if (source.builtIn) return;
    setPanelError(null);
    const next = vetDocs.removeCustomPreferredWikiSource(source.id);
    setPreferredSources(next);
    onStatusNotice?.(`Removed "${source.name}" from custom preferred wiki sources.`);
  };

  const handleConnectFolder = () =>
    folderLock.runLocked(async () => {
      setPanelError(null);
      try {
        const { status: nextStatus, scan } = await vetDocs.connectVetDocsFolder();
        handleMapRef.current = scan.fileHandles;
        setFolderEntries(scan.entries);
        setScanTruncated(scan.truncated);
        setStatus(nextStatus);
        onStatusNotice?.(
          `Connected local vet PDF folder "${nextStatus.meta.folderName || 'Veterinary PDFs'}" (${scan.entries.length} PDF${scan.entries.length === 1 ? '' : 's'}).`
        );
      } catch (err: unknown) {
        // User-canceled picker returns; other errors surface via setPanelError.
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        setPanelError(
          err instanceof Error ? err.message : 'Could not connect veterinary PDF folder.'
        );
      }
    });

  const handleReauthorizeFolder = () =>
    folderLock.runLocked(async () => {
      setPanelError(null);
      try {
        const { status: nextStatus, scan } = await vetDocs.reauthorizeVetDocsFolder();
        setStatus(nextStatus);
        if (scan) {
          handleMapRef.current = scan.fileHandles;
          setFolderEntries(scan.entries);
          setScanTruncated(scan.truncated);
        }
      } catch (err: unknown) {
        // User-canceled picker returns; other errors surface via setPanelError.
        if (err instanceof Error && err.name === 'AbortError') return;
        setPanelError(err instanceof Error ? err.message : 'Folder permission request failed.');
      }
    });

  const handleRefreshScan = () =>
    folderLock.runLocked(async () => {
      setPanelError(null);
      try {
        const { status: nextStatus, scan } = await vetDocs.refreshVetDocsFolderScan();
        setStatus(nextStatus);
        if (scan) {
          handleMapRef.current = scan.fileHandles;
          setFolderEntries(scan.entries);
          setScanTruncated(scan.truncated);
        }
      } catch (err: unknown) {
        // Surfaced to user via setPanelError.
        setPanelError(err instanceof Error ? err.message : 'Could not refresh PDF folder list.');
      }
    });

  const handleDisconnectFolder = () =>
    folderLock.runLocked(async () => {
      setPanelError(null);
      revokePreview();
      handleMapRef.current.clear();
      setFolderEntries([]);
      setScanTruncated(false);
      const nextStatus = await vetDocs.disconnectVetDocsFolder();
      setStatus(nextStatus);
      onStatusNotice?.('Disconnected local veterinary PDF folder pointer.');
    });

  const handleSaveLocationNote = (e: React.FormEvent) => {
    e.preventDefault();
    const key = locationNoteDraft;
    const now = Date.now();
    const last = lastNoteSaveRef.current;
    if (last && last.key === key && now - last.at < 400) return;
    lastNoteSaveRef.current = { key, at: now };
    setBlockedNoteKey(key);
    window.setTimeout(() => setBlockedNoteKey((cur) => (cur === key ? null : cur)), 400);
    setPanelError(null);
    const updated = vetDocs.saveVetDocsLocationNote(locationNoteDraft);
    setLocationNoteDraft(updated.folderLocationNote);
    setNoteDirty(false);
    setStatus((prev) =>
      prev
        ? {
            ...prev,
            meta: updated,
            reminder: evaluateVetDocsBackupReminder(updated, Date.now(), prev.hasDirectoryHandle),
          }
        : prev
    );
    onStatusNotice?.(
      updated.folderLocationNote
        ? 'Saved local veterinary PDF folder location note.'
        : 'Cleared local veterinary PDF folder location note.'
    );
  };

  const handlePickedPdfFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPanelError(null);
    const added: VetDocFileEntry[] = [];
    const skipped: string[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const f = files[i];
      const safeName = sanitizeFileName(f.name);
      if (!isPdfFileName(f.name, f.type)) {
        skipped.push(`${safeName} (not a PDF)`);
        continue;
      }
      const sizeCheck = validateUploadFileSize(
        safeName,
        f.size,
        MAX_VET_PDF_PREVIEW_BYTES,
        'a veterinary PDF'
      );
      if (!sizeCheck.ok) {
        skipped.push(sizeCheck.error);
        continue;
      }
      let head = new Uint8Array(0);
      try {
        head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
      } catch {
        // An unreadable pick is reported with the same non-PDF sentence below.
      }
      if (!(head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46)) {
        skipped.push(`${safeName} (not a PDF)`);
        continue;
      }
      const id = `picked:${safeName}:${f.size}:${f.lastModified}`;
      pickedFileMapRef.current.set(id, f);
      if (!pickedEntries.some((item) => item.id === id) && !added.some((item) => item.id === id)) {
        added.push({
          id,
          name: safeName,
          relativePath: safeName,
          sizeBytes: f.size,
          lastModifiedMs: f.lastModified || 0,
          source: 'picked_file',
        });
      }
    }

    if (added.length > 0) {
      setPickedEntries((prev) => [...prev, ...added]);
    }
    if (skipped.length > 0) {
      setPanelError(skipped.slice(0, 2).join(' '));
    }
    if (pdfFileInputRef.current) {
      pdfFileInputRef.current.value = '';
    }
  };

  const handlePreviewEntry = (entry: VetDocFileEntry) =>
    pdfOpenLock.runLocked(async () => {
      setPanelError(null);
      try {
        let blob: Blob;
        let fileName = entry.name;
        let sizeBytes = entry.sizeBytes;

        if (entry.source === 'folder_handle') {
          const fileHandle = handleMapRef.current.get(entry.id);
          if (!fileHandle) {
            throw new Error(
              'PDF file handle is unavailable. Click "Refresh List" to re-scan the folder.'
            );
          }
          const loaded = await vetDocs.readVetPdfFromHandle(fileHandle, entry.name);
          blob = loaded.blob;
          fileName = loaded.fileName;
          sizeBytes = loaded.sizeBytes;
        } else {
          const picked = pickedFileMapRef.current.get(entry.id);
          if (!picked) {
            throw new Error('Selected file is no longer cached in this browser session.');
          }
          blob =
            picked.type === 'application/pdf'
              ? picked
              : new Blob([picked], { type: 'application/pdf' });
          sizeBytes = picked.size;
        }

        const nextUrl = URL.createObjectURL(blob);
        if (activePreviewUrlRef.current) {
          try {
            URL.revokeObjectURL(activePreviewUrlRef.current);
          } catch {
            // Ignore revoke error
          }
        }
        activePreviewUrlRef.current = nextUrl;
        setPreview({
          id: entry.id,
          fileName,
          sizeBytes,
          objectUrl: nextUrl,
          blob,
        });
      } catch (err: unknown) {
        // Surfaced to user via setPanelError.
        setPanelError(err instanceof Error ? err.message : 'Could not open PDF document.');
      }
    });

  const handleDownloadPreviewedPdf = async () => {
    if (!preview) return;
    setPanelError(null);
    try {
      await downloadPdf(preview.fileName, preview.blob);
    } catch (err: unknown) {
      // Surfaced to user via setPanelError.
      setPanelError(err instanceof Error ? err.message : 'Could not save PDF copy.');
    }
  };

  const applyReminderMeta = (updated: VetDocsFolderMeta) => {
    setStatus((prev) =>
      prev
        ? {
            ...prev,
            meta: updated,
            reminder: evaluateVetDocsBackupReminder(updated, Date.now(), prev.hasDirectoryHandle),
          }
        : prev
    );
  };

  const handleMarkBackedUpToday = () => {
    setPanelError(null);
    applyReminderMeta(vetDocs.markVetDocsBackedUpNow());
    onStatusNotice?.('Recorded external veterinary PDF folder backup date.');
  };

  const handleSnooze7Days = () => {
    setPanelError(null);
    applyReminderMeta(vetDocs.snoozeVetDocsBackupReminder(7));
  };

  const handleIntervalChange = (days: VetDocsReminderIntervalDays) => {
    setPanelError(null);
    applyReminderMeta(vetDocs.setVetDocsReminderIntervalDays(days));
  };

  const totalWikiCount =
    wikiGroups.speciesMatches.length +
    wikiGroups.generalReferences.length +
    wikiGroups.otherSpeciesReferences.length;

  return (
    <div
      aria-labelledby={headingId}
      className="relative space-y-6 text-[var(--workspace-ink)]"
    >
      <ModuleBadge moduleId="healthReference" />
      {/* Header Summary */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 id={headingId} className="font-display text-lg font-semibold flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Health Reference Wikis &amp; Offline Veterinary PDFs</span>
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            Curated online veterinary manuals for {speciesName} alongside a read-only local device
            folder pointer for your personal offline veterinary PDFs.
          </p>
        </div>

        <div className="text-xs text-[var(--workspace-muted)] font-mono tabular-nums whitespace-nowrap">
          {isOnline ? 'Online links ready' : 'Offline mode · local PDFs ready'}
        </div>
      </div>

      {panelError && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs flex items-start justify-between gap-2"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span className="break-words">{panelError}</span>
          </div>
          <button
            type="button"
            onClick={() => setPanelError(null)}
            aria-label="Dismiss error"
            className="text-[11px] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Section 1: Curated External Health Wiki Links */}
      {initialSection !== 'pdfs' && (
        <HealthWikiCardsSection
          speciesName={speciesName}
          allowedLanguages={allowedLanguages}
          wikiScope={wikiScope}
          setWikiScope={setWikiScope}
          wikiGroups={wikiGroups}
          totalWikiCount={totalWikiCount}
          isOnline={isOnline}
          visibleWikis={visibleWikis}
          preferredSources={preferredSources}
          restrictedSources={restrictedSources}
          handleOpenWiki={handleOpenWiki}
          showPreferredSources={showPreferredSources}
          setShowPreferredSources={setShowPreferredSources}
          handleRemovePreferredSource={handleRemovePreferredSource}
          handleAddPreferredSource={handleAddPreferredSource}
          preferredNameInputId={preferredNameInputId}
          preferredDomainInputId={preferredDomainInputId}
          preferredDescInputId={preferredDescInputId}
          preferredNameDraft={preferredNameDraft}
          setPreferredNameDraft={setPreferredNameDraft}
          preferredDomainDraft={preferredDomainDraft}
          setPreferredDomainDraft={setPreferredDomainDraft}
          preferredDescDraft={preferredDescDraft}
          setPreferredDescDraft={setPreferredDescDraft}
          showRestrictedSources={showRestrictedSources}
          setShowRestrictedSources={setShowRestrictedSources}
          handleRemoveRestrictedSource={handleRemoveRestrictedSource}
          handleAddRestrictedSource={handleAddRestrictedSource}
          restrictedNameInputId={restrictedNameInputId}
          restrictedDomainInputId={restrictedDomainInputId}
          restrictedReasonInputId={restrictedReasonInputId}
          restrictedNameDraft={restrictedNameDraft}
          setRestrictedNameDraft={setRestrictedNameDraft}
          restrictedDomainDraft={restrictedDomainDraft}
          setRestrictedDomainDraft={setRestrictedDomainDraft}
          restrictedReasonDraft={restrictedReasonDraft}
          setRestrictedReasonDraft={setRestrictedReasonDraft}
        />
      )}

      {/* Section 2: Local Veterinary PDF Folder Pointer */}
      {initialSection !== 'wikis' && (
        <section className="space-y-4 border-t border-[var(--workspace-border)] pt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0 flex-1">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Local Veterinary PDF Folder Pointer (Offline)</span>
              </h3>
              <p id={folderDisabledReasonId} className="text-[11px] text-[var(--workspace-muted)]">
                {!status
                  ? 'Checking folder pointer availability...'
                  : !status.supported
                    ? 'This browser cannot keep a folder link for vet PDFs. Save a folder path note, or pick PDF files directly instead.'
                    : status.hasDirectoryHandle
                      ? `Connected read-only to "${status.meta.folderName || 'Veterinary PDFs'}" · Files stay on your device and are never modified or copied into workspace exports.`
                      : 'Point Pedigree to a local device folder holding Merck/extension PDFs, vet instructions, or lab reports for quick offline access.'}
              </p>
              {status?.supported && status.hasDirectoryHandle && (
                <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)] pt-0.5">
                  Permission:{' '}
                  <span className="text-[var(--workspace-ink)] font-semibold">
                    {status.permissionState === 'granted'
                      ? 'Ready (read-only)'
                      : status.permissionState === 'prompt'
                        ? 'Needs re-authorization'
                        : status.permissionState}
                  </span>
                  {status.meta.pdfCount !== null ? ` · ${status.meta.pdfCount} PDF(s)` : ''}
                  {status.meta.lastScannedAtIso
                    ? ` · Scanned ${formatIsoDateForDisplay(status.meta.lastScannedAtIso)}`
                    : ''}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {status?.hasDirectoryHandle && status.supported ? (
                <>
                  {status.permissionState !== 'granted' && (
                    <button
                      type="button"
                      disabled={folderLock.isSubmitting}
                      onClick={() => void handleReauthorizeFolder()}
                      className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                    >
                      Re-authorize Read Access
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={folderLock.isSubmitting}
                    onClick={() => void handleRefreshScan()}
                    className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Refresh List</span>
                  </button>
                  <button
                    type="button"
                    disabled={folderLock.isSubmitting}
                    onClick={() => void handleDisconnectFolder()}
                    className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Disconnect</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={!status?.supported || folderLock.isSubmitting}
                  aria-describedby={folderDisabledReasonId}
                  onClick={() => void handleConnectFolder()}
                  className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {folderLock.isSubmitting ? 'Opening Picker...' : 'Connect Vet PDF Folder'}
                  </span>
                </button>
              )}

              <input
                ref={pdfFileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                aria-label="Open local veterinary PDF files directly"
                onChange={(e) => void handlePickedPdfFiles(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => pdfFileInputRef.current?.click()}
                className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Open PDF File(s)</span>
              </button>
            </div>
          </div>

          {/* Cross-Browser Folder Location Note */}
          <form
            onSubmit={handleSaveLocationNote}
            className="flex flex-col sm:flex-row sm:items-end gap-2 pt-1"
          >
            <div className="flex-1 min-w-0 space-y-1">
              <label
                htmlFor={noteInputId}
                className="text-[11px] font-semibold text-[var(--workspace-muted)] block"
              >
                Device Folder Path / Location Note (cross-browser reference)
              </label>
              <input
                id={noteInputId}
                type="text"
                maxLength={180}
                placeholder="e.g. Files > On My iPad > Vet PDFs  or  D:\Livestock\Vet-Guides"
                value={locationNoteDraft}
                onChange={(e) => {
                  setLocationNoteDraft(e.target.value);
                  setNoteDirty(true);
                }}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              />
              <p className="text-[11px] text-[var(--workspace-muted)] tabular-nums">
                {fieldLengthHint(locationNoteDraft, 180)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                disabled={blockedNoteKey === locationNoteDraft}
                aria-busy={blockedNoteKey === locationNoteDraft}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold whitespace-nowrap disabled:opacity-60"
              >
                Save Path Note
              </button>
              {status?.meta.folderLocationNote && (
                <button
                  type="button"
                  onClick={() => {
                    setLocationNoteDraft('');
                    setNoteDirty(false);
                    const updated = vetDocs.saveVetDocsLocationNote('');
                    setStatus((prev) =>
                      prev
                        ? {
                            ...prev,
                            meta: updated,
                            reminder: evaluateVetDocsBackupReminder(
                              updated,
                              Date.now(),
                              prev.hasDirectoryHandle
                            ),
                          }
                        : prev
                    );
                  }}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          {/* Scanned / Picked PDF List */}
          {(folderEntries.length > 0 || pickedEntries.length > 0) && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Filter local veterinary PDFs"
                    placeholder="Search PDF filenames or subfolders..."
                    value={pdfQuery}
                    onChange={(e) => setPdfQuery(e.target.value)}
                    className="w-full min-h-[36px] pl-8 pr-3 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                  />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                  Showing {combinedPdfEntries.length} PDF{combinedPdfEntries.length === 1 ? '' : 's'}
                  {scanTruncated ? ' (capped at 250 files)' : ''}
                </span>
              </div>

              {combinedPdfEntries.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-[var(--workspace-muted)]">
                  <p>
                    No PDF filenames matched &ldquo;{pdfQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPdfQuery('')}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] scrollbar-themed">
                  {combinedPdfEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex items-start gap-2">
                        <FileText
                          className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="font-medium truncate text-[var(--workspace-ink)]">
                            {entry.name}
                          </div>
                          <div className="text-[11px] text-[var(--workspace-muted)] font-mono tabular-nums truncate">
                            {entry.relativePath !== entry.name ? `${entry.relativePath} · ` : ''}
                            {formatByteSizePure(entry.sizeBytes)}
                            {entry.lastModifiedMs > 0
                              ? ` · ${new Date(entry.lastModifiedMs).toLocaleDateString('en-US')}`
                              : ''}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={pdfOpenLock.isSubmitting}
                        onClick={() => void handlePreviewEntry(entry)}
                        className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                      >
                        {preview?.id === entry.id ? 'Viewing' : 'Open PDF'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Inline PDF Preview Box (revokes Object URL on close/unmount) */}
          {preview && (
            <div className="border border-[var(--workspace-sage)] rounded-xl bg-[var(--workspace-canvas)] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-surface)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{preview.fileName}</div>
                  <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                    {formatByteSizePure(preview.sizeBytes)} · Local read-only preview
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDownloadPreviewedPdf()}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save / Share Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={revokePreview}
                    aria-label="Close PDF preview"
                    className="min-h-11 rounded-lg border border-[var(--workspace-border)] px-2.5 py-1 text-xs hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 sm:min-h-[34px]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Close</span>
                  </button>
                </div>
              </div>
              {/* UNVERIFIED-safe: no `sandbox` here on purpose — Chrome refuses to render a
                  blob: PDF inside any sandboxed frame (checked with allow-same-origin and with
                  allow-same-origin + allow-scripts: both show the broken-file icon), so a
                  sandbox would break the preview instead of hardening it. The renderer is
                  Chrome's own PDF viewer, and the blob is the PDF the user just picked. */}
              <iframe
                title={`PDF preview: ${preview.fileName}`}
                src={preview.objectUrl}
                referrerPolicy="no-referrer"
                className="w-full h-[380px] bg-white"
              />
            </div>
          )}

          {/* Section 3: Periodic External Document Folder Backup Reminder */}
          <div className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  {status?.reminder.needsReminder ? (
                    <AlertTriangle
                      className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="w-4 h-4 text-[var(--workspace-sage)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {status?.reminder.headline || 'External Document Folder Backup Reminder'}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  {status?.reminder.detail ||
                    'External PDF folders remain outside Pedigree .ZIP backups; set a reminder interval to back them up separately.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!status?.reminder.isConfigured}
                  onClick={handleMarkBackedUpToday}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Mark Backed Up Today
                </button>
                {status?.reminder.showBanner && (
                  <button
                    type="button"
                    onClick={handleSnooze7Days}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
                  >
                    Snooze 7d
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[11px] text-[var(--workspace-muted)]">
                Reminder cadence for external vet folder backups:
              </span>
              <div
                role="group"
                aria-label="Veterinary folder backup reminder interval"
                className="inline-flex items-center p-0.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
              >
                {ALLOWED_VET_DOCS_REMINDER_INTERVALS.map((days) => {
                  const active = (status?.meta.reminderIntervalDays ?? 30) === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleIntervalChange(days)}
                      className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] font-semibold shadow-sm'
                          : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                      }`}
                    >
                      {days}d
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export interface HealthReferenceModalProps {
  speciesName: string;
  initialSection?: 'all' | 'wikis' | 'pdfs';
  onStatusNotice?: (msg: string) => void;
  onClose: () => void;
}

export function HealthReferenceModal({
  speciesName,
  initialSection = 'all',
  onStatusNotice,
  onClose,
}: HealthReferenceModalProps) {
  const connectivity = useConnectivityStatus();
  const platformBridge = usePlatformBridge();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({
    isOpen: true,
    onClose,
  });

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-[1px] flex items-center justify-center overflow-y-auto scrollbar-themed"
    >
      <DialogShell
        dialogRef={dialogRef}
        ariaLabel={`Health Reference Wikis & Veterinary PDFs for ${speciesName}`}
        className="w-full max-w-3xl kb-sheet-90vh overflow-y-auto rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] shadow-xl p-5 sm:p-6 space-y-4 focus:outline-none scrollbar-themed"
      >
        <div className="flex items-center justify-between gap-2 pb-1">
          <span className="text-xs font-mono text-[var(--workspace-muted)]">
            {speciesName} Health Library
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close health reference modal"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <HealthReferencePanel
          speciesName={speciesName}
          initialSection={initialSection}
          onStatusNotice={onStatusNotice}
          isOnline={connectivity.navigatorOnline}
          offlineLinkMessage={MANUAL_OFFLINE_LINK_MESSAGE}
          vetDocs={vetDocsPort}
          openExternalUrl={(url, purpose) =>
            Boolean(platformBridge.openExternalUrl?.(url, purpose))
          }
          downloadPdf={(fileName, blob) => downloadBlobDirect(fileName, blob)}
        />
      </DialogShell>
    </div>
  );
}
