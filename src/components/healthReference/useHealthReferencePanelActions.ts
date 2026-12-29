/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useCallback } from 'react';
import React from 'react';
import {
  findMatchingRestrictedWikiSource,
  evaluateVetDocsBackupReminder,
} from '../../domain/healthReference';
import { sanitizeFileName, validateUploadFileSize } from '../../domain/inputSanitization';
import { isPdfFileName } from '../../domain/healthReference';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { downloadBlobDirect } from '@utils/webFileActions';
import { MAX_VET_PDF_PREVIEW_BYTES } from '../../domain/healthReference';
import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';
import type { HealthReferencePanelState } from './useHealthReferencePanelState';

export function useHealthReferencePanelActions(
  props: HealthReferencePanelProps,
  state: HealthReferencePanelState
) {
  const { speciesName, onStatusNotice, openExternalUrl, vetDocs, downloadPdf, isOnline, offlineLinkMessage } = props;
  const {
    setPanelError,
    setWikiScope,
    setPreferredSources,
    setPreferredNameDraft,
    setPreferredDomainDraft,
    setPreferredDescDraft,
    setRestrictedSources,
    setRestrictedNameDraft,
    setRestrictedDomainDraft,
    setRestrictedReasonDraft,
    setShowPreferredSources,
    setShowRestrictedSources,
    preferredNameDraft,
    preferredDomainDraft,
    preferredDescDraft,
    restrictedNameDraft,
    restrictedDomainDraft,
    restrictedReasonDraft,
    preferredSources,
    restrictedSources,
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
    locationNoteDraft,
    setLocationNoteDraft,
    noteDirty,
    setNoteDirty,
    preview,
    setPreview,
    handleMapRef,
    pickedFileMapRef,
    activePreviewUrlRef,
    folderLock,
    pdfOpenLock,
    lastNoteSaveRef,
    setBlockedNoteKey,
    wikiGroups,
    revokePreview,
    loadFolderAndScan,
  } = state;

  const handleOpenWiki = useCallback((ref: import('../../domain/healthReference').HealthWikiReference) => {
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
  }, [isOnline, offlineLinkMessage, restrictedSources, openExternalUrl, setPanelError]);

  const handleAddRestrictedSource = useCallback((e: React.FormEvent) => {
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
  }, [restrictedNameDraft, restrictedDomainDraft, restrictedReasonDraft, vetDocs, setRestrictedSources, setRestrictedNameDraft, setRestrictedDomainDraft, setRestrictedReasonDraft, setPanelError, onStatusNotice]);

  const handleRemoveRestrictedSource = useCallback((source: import('../../domain/healthReference').RestrictedWikiSource) => {
    if (source.builtIn) return;
    setPanelError(null);
    const next = vetDocs.removeCustomRestrictedWikiSource(source.id);
    setRestrictedSources(next);
    onStatusNotice?.(`Removed "${source.name}" from custom restricted wiki sources.`);
  }, [vetDocs, setRestrictedSources, setPanelError, onStatusNotice]);

  const handleAddPreferredSource = useCallback((e: React.FormEvent) => {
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
  }, [preferredNameDraft, preferredDomainDraft, preferredDescDraft, vetDocs, setPreferredSources, setPreferredNameDraft, setPreferredDomainDraft, setPreferredDescDraft, setPanelError, onStatusNotice]);

  const handleRemovePreferredSource = useCallback((source: import('../../domain/healthReference').PreferredWikiSource) => {
    if (source.builtIn) return;
    setPanelError(null);
    const next = vetDocs.removeCustomPreferredWikiSource(source.id);
    setPreferredSources(next);
    onStatusNotice?.(`Removed "${source.name}" from custom preferred wiki sources.`);
  }, [vetDocs, setPreferredSources, setPanelError, onStatusNotice]);

  const handleConnectFolder = useCallback(() => {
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
  }, [folderLock, vetDocs, setPanelError, setFolderEntries, setScanTruncated, setStatus, onStatusNotice, handleMapRef]);

  const handleReauthorizeFolder = useCallback(() => {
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
  }, [folderLock, vetDocs, setPanelError, setStatus, setFolderEntries, setScanTruncated, handleMapRef]);

  const handleRefreshScan = useCallback(() => {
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
  }, [folderLock, vetDocs, setPanelError, setStatus, setFolderEntries, setScanTruncated, handleMapRef]);

  const handleDisconnectFolder = useCallback(() => {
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
  }, [folderLock, revokePreview, setFolderEntries, setScanTruncated, setStatus, onStatusNotice, handleMapRef, vetDocs]);

  const handleSaveLocationNote = useCallback((e: React.FormEvent) => {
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
  }, [locationNoteDraft, vetDocs, setBlockedNoteKey, setPanelError, setLocationNoteDraft, setNoteDirty, setStatus, onStatusNotice, lastNoteSaveRef]);

  const handlePickedPdfFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPanelError(null);
    const added: import('../../domain/healthReference').VetDocFileEntry[] = [];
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
    if (state.pdfFileInputRef.current) {
      state.pdfFileInputRef.current.value = '';
    }
  }, [pickedEntries, setPickedEntries, setPanelError, pickedFileMapRef, state.pdfFileInputRef]);

  const handlePreviewEntry = useCallback((entry: import('../../domain/healthReference').VetDocFileEntry) => {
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
  }, [pdfOpenLock, setPanelError, handleMapRef, pickedFileMapRef, activePreviewUrlRef, setPreview, vetDocs]);

  const handleDownloadPreviewedPdf = useCallback(async () => {
    if (!preview) return;
    setPanelError(null);
    try {
      await downloadPdf(preview.fileName, preview.blob);
    } catch (err: unknown) {
      // Surfaced to user via setPanelError.
      setPanelError(err instanceof Error ? err.message : 'Could not save PDF copy.');
    }
  }, [preview, setPanelError, downloadPdf]);

  const applyReminderMeta = useCallback((updated: import('../../domain/healthReference').VetDocsFolderMeta) => {
    setStatus((prev) =>
      prev
        ? {
            ...prev,
            meta: updated,
            reminder: evaluateVetDocsBackupReminder(updated, Date.now(), prev.hasDirectoryHandle),
          }
        : prev
    );
  }, [setStatus]);

  const handleMarkBackedUpToday = useCallback(() => {
    setPanelError(null);
    applyReminderMeta(vetDocs.markVetDocsBackedUpNow());
    onStatusNotice?.('Recorded external veterinary PDF folder backup date.');
  }, [setPanelError, applyReminderMeta, vetDocs, onStatusNotice]);

  const handleSnooze7Days = useCallback(() => {
    setPanelError(null);
    applyReminderMeta(vetDocs.snoozeVetDocsBackupReminder(7));
  }, [setPanelError, applyReminderMeta, vetDocs]);

  const handleIntervalChange = useCallback((days: import('../../domain/healthReference').VetDocsReminderIntervalDays) => {
    setPanelError(null);
    applyReminderMeta(vetDocs.setVetDocsReminderIntervalDays(days));
  }, [setPanelError, applyReminderMeta, vetDocs]);

  return {
    handleOpenWiki: handleOpenWiki,
    handleAddRestrictedSource,
    handleRemoveRestrictedSource,
    handleAddPreferredSource,
    handleRemovePreferredSource,
    handleConnectFolder,
    handleReauthorizeFolder,
    handleRefreshScan,
    handleDisconnectFolder,
    handleSaveLocationNote,
    handlePickedPdfFiles,
    handlePreviewEntry,
    handleDownloadPreviewedPdf,
    handleMarkBackedUpToday,
    handleSnooze7Days,
    handleIntervalChange,
  };
}
