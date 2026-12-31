/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Folder, PDF preview and upload actions for the Health Reference panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Handles connecting and refreshing the vet-PDF folder, previewing and saving PDFs, and the backup reminder writes.
 */

import { useCallback } from 'react';
import React from 'react';
import { sanitizeFileName, validateUploadFileSize } from '../../domain/inputSanitization';
import { evaluateVetDocsBackupReminder, isPdfFileName } from '@askkim/health-reference/healthReference';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { downloadBlobDirect } from '@utils/webFileActions';
import { MAX_VET_PDF_PREVIEW_BYTES } from '@askkim/health-reference/healthReference';
import type { HealthReferencePanelProps } from '../HealthReferencePanelPluginProps';
import type { HealthReferencePanelState } from './healthReferencePanelStateType';

export function useHealthReferencePanelActionsFolder(
  props: HealthReferencePanelProps,
  state: HealthReferencePanelState
) {
  const { vetDocs, downloadPdf } = props;
  const {
    setPanelError,
    folderEntries,
    setFolderEntries,
    pickedEntries,
    setPickedEntries,
    scanTruncated,
    setScanTruncated,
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
    setStatus,
    revokePreview,
  } = state;
  const pdfFileInputRef = state.pdfFileInputRef;

  const handleConnectFolder = useCallback(() => {
    folderLock.runLocked(async () => {
      setPanelError(null);
      try {
        const { status: nextStatus, scan } = await vetDocs.connectVetDocsFolder();
        handleMapRef.current = scan.fileHandles;
        setFolderEntries(scan.entries);
        setScanTruncated(scan.truncated);
        setStatus(nextStatus);
        props.onStatusNotice?.(
          `Connected local vet PDF folder "${nextStatus.meta.folderName || 'Veterinary PDFs'}" (${scan.entries.length} PDF${scan.entries.length === 1 ? '' : 's'}).`
        );
      } catch (err: unknown) {
        // User-canceled picker returns; other errors surface via setPanelError.
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        setPanelError(
          'Could not connect the vet PDF folder. Choose the folder again and allow read access, or open PDF files directly instead.'
        );
      }
    });
  }, [folderLock, vetDocs, setPanelError, setFolderEntries, setScanTruncated, setStatus, props, handleMapRef]);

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
        setPanelError(
          'Could not allow read access to the vet PDF folder. Choose the folder again, or open PDF files directly instead.'
        );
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
      } catch {
        // Surfaced to user via setPanelError.
        setPanelError(
          'Could not refresh the vet PDF folder list. Try again, or open PDF files directly instead.'
        );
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
      props.onStatusNotice?.('Disconnected local veterinary PDF folder pointer.');
    });
  }, [folderLock, revokePreview, setFolderEntries, setScanTruncated, setStatus, props, handleMapRef, vetDocs]);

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
    props.onStatusNotice?.(
      updated.folderLocationNote
        ? 'Saved local veterinary PDF folder location note.'
        : 'Cleared local veterinary PDF folder location note.'
    );
  }, [locationNoteDraft, vetDocs, setBlockedNoteKey, setPanelError, setLocationNoteDraft, setNoteDirty, setStatus, props, lastNoteSaveRef]);

  const handlePickedPdfFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPanelError(null);
    const added: import('@askkim/health-reference/healthReference').VetDocFileEntry[] = [];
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
  }, [pickedEntries, setPickedEntries, setPanelError, pickedFileMapRef, pdfFileInputRef]);

  const handlePreviewEntry = useCallback((entry: import('@askkim/health-reference/healthReference').VetDocFileEntry) => {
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
              'This PDF is not in the folder list any more. Click "Refresh List" to scan the folder again, or open the PDF file directly instead.'
            );
          }
          const loaded = await vetDocs.readVetPdfFromHandle(fileHandle, entry.name);
          blob = loaded.blob;
          fileName = loaded.fileName;
          sizeBytes = loaded.sizeBytes;
        } else {
          const picked = pickedFileMapRef.current.get(entry.id);
          if (!picked) {
            throw new Error(
              'This PDF is no longer open in this tab. Open the PDF file directly instead.'
            );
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
        // Surfaced to the user via setPanelError; raw browser errors are replaced with plain words.
        const message = err instanceof Error ? err.message : '';
        const plain =
          message.startsWith('This PDF is not in the folder list') ||
          message.startsWith('This PDF is no longer open') ||
          message.startsWith('Could not open "') ||
          message.startsWith('"');
        setPanelError(
          plain
            ? message
            : 'Could not open this PDF from the connected folder. Refresh the list, or open the PDF file directly instead.'
        );
      }
    });
  }, [pdfOpenLock, setPanelError, handleMapRef, pickedFileMapRef, activePreviewUrlRef, setPreview, vetDocs]);

  const handleDownloadPreviewedPdf = useCallback(async () => {
    if (!preview) return;
    setPanelError(null);
    try {
      await downloadPdf(preview.fileName, preview.blob);
    } catch {
      // Surfaced to user via setPanelError.
      setPanelError(
        'Could not save a copy of this PDF. Try again, or use your browser share or save option instead.'
      );
    }
  }, [preview, setPanelError, downloadPdf]);

  return {
    handleConnectFolder,
    handleReauthorizeFolder,
    handleRefreshScan,
    handleDisconnectFolder,
    handleSaveLocationNote,
    handlePickedPdfFiles,
    handlePreviewEntry,
    handleDownloadPreviewedPdf,
  };
}
