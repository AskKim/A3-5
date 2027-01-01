/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The read-only Peek dialog for one offloaded animal archive: search its animals and see what it holds.
 * PART 2 — FOR AI / DEVELOPERS: Split from `ColdStoreModal.tsx`; owned state stays in the parent and this component renders the same peek dialog.
 */

import { Eye, X } from 'lucide-react';
import { useMemo, type RefObject } from 'react';
import type { ColdStoreIndexEntry, UnpackedColdStoreBundle } from '../domain/backupVaultMerge';
import {
  MAX_COLD_STORE_PEEK_ROWS,
  filterColdStorePreviewAnimals,
} from '../domain/coldStorePeek';
import { DialogScrollBody, DialogShell } from './DialogShell';

interface ColdStorePeekDialogProps {
  dialogRef?: RefObject<HTMLDivElement | null>;
  baseId: string;
  entry: ColdStoreIndexEntry | null;
  tag: string;
  loading: boolean;
  error: string | null;
  bundle: UnpackedColdStoreBundle | null;
  query: string;
  onQueryChange: (value: string) => void;
  onClose: () => void;
}

export function ColdStorePeekDialog({
  dialogRef,
  baseId,
  entry,
  tag,
  loading,
  error,
  bundle,
  query,
  onQueryChange,
  onClose,
}: ColdStorePeekDialogProps) {
  const filteredPeekAnimals = useMemo(
    () =>
      filterColdStorePreviewAnimals(
        bundle?.animals ?? [],
        query,
        MAX_COLD_STORE_PEEK_ROWS
      ),
    [bundle, query]
  );

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy={`${baseId}-peek-title`}
      onBackdropDismiss={onClose}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/65 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh flex flex-col overflow-hidden focus:outline-none">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--workspace-border)]">
          <div className="space-y-0.5 min-w-0">
            <h3
              id={`${baseId}-peek-title`}
              className="font-display text-lg font-semibold flex items-center gap-2"
            >
              <Eye className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Peek inside archived herd (read-only)</span>
            </h3>
            {entry && (
              <p className="text-sm text-[var(--workspace-muted)] break-words">
                {entry.fileName}
                {tag ? ` · ${tag}` : ''}
              </p>
            )}
            {bundle?.refusedPhotos && bundle.refusedPhotos.length > 0 && (
              <p className="text-xs text-[var(--workspace-muted)]">
                Note: {bundle.refusedPhotos.length} photo file
                {bundle.refusedPhotos.length === 1 ? '' : 's'} could not be read as an image.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close archive peek dialog"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <DialogScrollBody className="p-5" contentClassName="space-y-3">
          {loading ? (
            <p role="status" aria-live="polite" className="text-sm text-[var(--workspace-muted)]">
              Reading offloaded archive...
            </p>
          ) : error ? (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-sm text-[var(--workspace-ink)]"
            >
              {error}
            </div>
          ) : (
            <>
              <div>
                <label htmlFor={`${baseId}-peek-search`} className="block text-xs font-medium text-[var(--workspace-muted)] mb-1">
                  Filter animals in this archive
                </label>
                <input
                  id={`${baseId}-peek-search`}
                  type="search"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="Search name, ID, species, breed, or variety..."
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
                />
              </div>
              {filteredPeekAnimals.items.length === 0 ? (
                <p className="text-sm text-[var(--workspace-muted)]">
                  No animals in this archive match your search.
                </p>
              ) : (
                <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] overflow-hidden">
                  {filteredPeekAnimals.items.map((animal) => (
                    <div key={animal.id} className="p-3 text-sm space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <strong className="font-semibold text-[var(--workspace-ink)] break-words">
                          {animal.name || 'Unnamed'}
                        </strong>
                        <span className="font-mono text-[var(--workspace-muted)]">
                          {animal.tattoo || 'No ID'}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{animal.species || 'Unknown species'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{animal.sex || 'Unknown sex'}</span>
                        <span aria-hidden="true">·</span>
                        <span>DOB: {animal.birthDateIso || 'Unknown'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{animal.status || 'Unknown status'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {filteredPeekAnimals.hiddenCount > 0 && (
                <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)] font-medium">
                  + {filteredPeekAnimals.hiddenCount} more matching animal
                  {filteredPeekAnimals.hiddenCount === 1 ? '' : 's'}
                </p>
              )}
            </>
          )}
        </DialogScrollBody>
      </div>
    </DialogShell>
  );
}
