/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Add, view and remove one optional photo on a journal entry. If photo
 * storage is blocked or full, a plain notice says so and the entry text stays untouched.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-111 Slice B photo control. The sidecar attachment lives in guarded storage through the
 * helpers in `journalOnThisDay.ts`; no schema field and no network call. `Escape` closes the photo
 * dialog through `useAccessibleDialog`, which also restores focus to the View button.
 */
import { Camera, Eye, Trash2, X } from 'lucide-react';
import { useId, useState, type ChangeEvent } from 'react';
import {
  JOURNAL_PHOTO_MAX_DATA_URL_LENGTH,
  loadJournalPhotoAttachment,
  normalizeJournalPhotoAttachment,
  removeJournalPhotoAttachment,
  saveJournalPhotoAttachment,
  type JournalPhotoAttachment,
} from '../../domain/journalOnThisDay';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';

interface JournalEntryPhotoControlProps {
  entryId: string;
  entryTitle: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('File reader unavailable'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('Photo read failed'));
    reader.readAsDataURL(file);
  });
}

const PHOTO_BUTTON_CLASS =
  'min-h-11 px-3 py-2 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-ink)]';

export function JournalEntryPhotoControl({
  entryId,
  entryTitle,
}: JournalEntryPhotoControlProps) {
  const inputId = useId();
  const dialogTitleId = useId();
  const [attachment, setAttachment] = useState<JournalPhotoAttachment | null>(() =>
    loadJournalPhotoAttachment(entryId)
  );
  const [notice, setNotice] = useState('');
  const [viewOpen, setViewOpen] = useState(false);

  const closeView = () => setViewOpen(false);
  const dialogRef = useAccessibleDialog({
    isOpen: viewOpen && attachment !== null,
    onClose: closeView,
  });

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setNotice('');
    if (file.type && !file.type.startsWith('image/')) {
      setNotice('Choose an image file to attach.');
      input.value = '';
      return;
    }
    let dataUrl = '';
    try {
      dataUrl = await readFileAsDataUrl(file);
    } catch {
      // File read failed or was blocked: show the plain notice and leave the entry untouched.
      setNotice('The photo could not be read. The entry text is still safe.');
      input.value = '';
      return;
    }
    input.value = '';
    if (!dataUrl) {
      setNotice('The photo could not be read. The entry text is still safe.');
      return;
    }
    if (dataUrl.length > JOURNAL_PHOTO_MAX_DATA_URL_LENGTH) {
      setNotice('This photo is too large to keep here. Choose a smaller image.');
      return;
    }
    const payload = {
      dataUrl,
      fileName: file.name,
      caption: '',
      addedAtIso: new Date().toISOString(),
    };
    let saved = false;
    try {
      saved = saveJournalPhotoAttachment(entryId, payload);
    } catch {
      // Storage threw despite its own guard: treat the photo as not saved and keep the entry safe.
      saved = false;
    }
    const normalized = saved ? normalizeJournalPhotoAttachment(entryId, payload) : null;
    if (!normalized) {
      setNotice('Photo could not be saved on this device. The entry text is still safe.');
      return;
    }
    setAttachment(normalized);
    setNotice('Photo saved with this entry.');
  };

  const handleRemove = () => {
    let removed = false;
    try {
      removed = removeJournalPhotoAttachment(entryId);
    } catch {
      // Storage threw despite its own guard: report not removed instead of crashing the entry.
      removed = false;
    }
    if (!removed) {
      setNotice('The photo could not be removed from this device.');
      return;
    }
    setAttachment(null);
    setViewOpen(false);
    setNotice('Photo removed from this entry.');
  };

  return (
    <div className="space-y-2 pt-2 border-t border-[var(--workspace-border)]/70">
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only peer"
          onChange={(e) => void handleFileChange(e)}
        />
        <label
          htmlFor={inputId}
          className={`${PHOTO_BUTTON_CLASS} cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--workspace-ink)]`}
        >
          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
          {attachment ? 'Replace photo' : 'Add photo'}
        </label>
        {attachment && (
          <>
            <button type="button" onClick={() => setViewOpen(true)} className={PHOTO_BUTTON_CLASS}>
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              View photo
            </button>
            <button type="button" onClick={handleRemove} className={PHOTO_BUTTON_CLASS}>
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Remove photo
            </button>
          </>
        )}
      </div>

      {attachment && (
        <p className="text-[11px] text-[var(--workspace-muted)]">
          Photo attached{attachment.fileName ? `: ${attachment.fileName}` : ''}.
        </p>
      )}

      <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
        {notice}
      </p>

      {viewOpen && attachment && (
        <DialogShell
          dialogRef={dialogRef}
          ariaLabelledBy={dialogTitleId}
          onBackdropDismiss={closeView}
          className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-5 space-y-3 shadow-2xl scrollbar-themed">
            <div className="flex items-start justify-between gap-3">
              <h2 id={dialogTitleId} className="font-display text-base font-semibold">
                Photo for {entryTitle}
              </h2>
              <button
                type="button"
                onClick={closeView}
                aria-label="Close photo"
                className="min-h-11 min-w-11 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-ink)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={attachment.dataUrl}
              alt={`Attached photo for ${entryTitle}`}
              className="max-h-[65vh] w-auto max-w-full mx-auto rounded-xl border border-[var(--workspace-border)]"
            />
            {attachment.fileName ? (
              <p className="text-xs font-mono text-[var(--workspace-muted)] text-center">
                {attachment.fileName}
              </p>
            ) : null}
          </div>
        </DialogShell>
      )}
    </div>
  );
}
