/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists retired herds that were packed into archive files, so you can see what was set aside and restore one if you need it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cold store Management Dialog (`ColdStoreModal`).
 *
 * Lists compressed `.cold.zip` bundles stored in OPFS `/cold` for retired,
 * sold, or deceased livestock. Supports searching, species filtering, 1-click full
 * restore (with original status or back to Active), `.ZIP` download, permanent
 * deletion, and toggling `autoOffloadRetiredToOpfs`.
 */

import {
  Archive,
  ArchiveRestore,
  Download,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ColdStoreIndexEntry } from '../domain/backupVault';
import { formatBreedVariety } from '../domain/models';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import { foldSearchText } from '../domain/inputSanitization';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { ConfirmDeletePrompt } from './ConfirmDeletePrompt';
import { DialogScrollBody, DialogShell } from './DialogShell';

interface ColdStoreModalProps {
  isOpen: boolean;
  opfsSupported: boolean;
  coldBundles: ColdStoreIndexEntry[];
  autoOffloadEnabled: boolean;
  onToggleAutoOffload: (enabled: boolean) => void;
  onRestoreArchive: (
    coldKey: string,
    options?: { restoreToActiveStatus?: boolean; deleteColdBundleAfterRestore?: boolean }
  ) => Promise<void>;
  onDownloadArchive: (coldKey: string) => Promise<void>;
  onDeleteArchive: (coldKey: string) => Promise<void>;
  onClose: () => void;
}

export function ColdStoreModal({
  isOpen,
  opfsSupported,
  coldBundles,
  autoOffloadEnabled,
  onToggleAutoOffload,
  onRestoreArchive,
  onDownloadArchive,
  onDeleteArchive,
  onClose,
}: ColdStoreModalProps) {
  const [query, setQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const dialogRef = useAccessibleDialog({ isOpen, onClose });

  const availableSpecies = useMemo(() => {
    const set = new Set<string>();
    for (const entry of coldBundles) {
      for (const sp of entry.speciesSummary) {
        if (sp) set.add(sp);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [coldBundles]);

  const filteredArchives = useMemo(() => {
    const q = foldSearchText(query);
    return coldBundles.filter((entry) => {
      if (
        speciesFilter !== 'all' &&
        !entry.speciesSummary.some((sp) => sp.toLowerCase() === speciesFilter.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        entry.speciesSummary.some((sp) => foldSearchText(sp).includes(q)) ||
        entry.animals.some(
          (a) =>
            foldSearchText(a.name).includes(q) ||
            foldSearchText(a.tattoo).includes(q) ||
            foldSearchText(a.breed).includes(q) ||
            foldSearchText(a.status).includes(q) ||
            foldSearchText(a.buyerName).includes(q)
        )
      );
    });
  }, [coldBundles, query, speciesFilter]);

  if (!isOpen) return null;

  const runArchiveAction = async (
    coldKey: string,
    run: (key: string) => Promise<void>,
    error: string,
    done?: () => void
  ) => {
    if (busyKey) return;
    setActionError(null);
    setBusyKey(coldKey);
    try {
      await run(coldKey);
      done?.();
    } catch {
      // Surfaced to user via setActionError; a delete prompt stays open so the keeper can retry.
      setActionError(error);
    } finally {
      setBusyKey(null);
    }
  };

  const handleRestore = (coldKey: string, restoreToActiveStatus: boolean) =>
    runArchiveAction(
      coldKey,
      (key) => onRestoreArchive(key, { restoreToActiveStatus, deleteColdBundleAfterRestore: true }),
      'Could not restore the archived herd. Check device storage, then try again.'
    );

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy="archived-herds-modal-title"
      onBackdropDismiss={onClose}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-3xl kb-sheet-90vh flex flex-col overflow-hidden focus:outline-none">
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-[var(--workspace-border)]">
          <div className="space-y-0.5">
            <h2
              id="archived-herds-modal-title"
              className="font-display text-lg font-semibold flex items-center gap-2"
            >
              <Archive className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span>Offloaded animals</span>
            </h2>
            <p className="text-base text-[var(--workspace-muted)]">
              Offloaded animals are kept in this browser, not in your active herd. Their photos
              and care logs stay with them. Press Restore to Active to bring one back. Clearing
              this browser's site data removes them.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close offloaded animals dialog"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <DialogScrollBody className="p-6" contentClassName="space-y-4">
          <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base cursor-pointer">
            <input
              type="checkbox"
              checked={autoOffloadEnabled}
              disabled={!opfsSupported}
              onChange={(e) => onToggleAutoOffload(e.target.checked)}
              className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
            />
            <span>
              <strong className="text-[var(--workspace-ink)]">
                Automatically offload Sold &amp; Deceased animals when saved
              </strong>
              <span className="block text-base text-[var(--workspace-muted)] mt-0.5">
                Moves their photos and care logs out of your active herd in this browser. Restore
                them from here at any time.
              </span>
            </span>
          </label>

          {coldBundles.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search offloaded animals"
                  placeholder="Search by animal name, ID, breed, buyer, or status..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base"
                />
              </div>

              <select
                aria-label="Filter offloaded animals by species"
                value={speciesFilter}
                onChange={(e) => setSpeciesFilter(e.target.value)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base font-medium"
              >
                <option value="all">All Species ({coldBundles.length})</option>
                {availableSpecies.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base text-[var(--workspace-ink)]"
            >
              {actionError}
            </div>
          )}

          {!opfsSupported ? (
            <div className="p-5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base text-[var(--workspace-muted)]">
              This browser cannot store offloaded animals, so Sold and Deceased stay in Herd → Archived. Use a newer browser.
            </div>
          ) : filteredArchives.length === 0 ? (
            <div className="p-6 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-center text-base text-[var(--workspace-muted)] space-y-3">
              {coldBundles.length === 0 ? (
                'No animals are offloaded yet. Open an animal, change its Herd Status to Sold or Deceased, and save; the app will offer to offload its photos and care logs.'
              ) : (
                <>
                  <p>
                    No offloaded animals match your current filter. Clear the search or set the
                    species filter to All Species to see them again.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSpeciesFilter('all');
                    }}
                    className="min-h-[44px] px-4 py-1.5 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-base font-medium"
                  >
                    Reset Offloaded Filter
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] overflow-hidden">
              {filteredArchives.map((bundle) => {
                const isBusy = busyKey === bundle.coldKey;
                const isConfirmDelete = confirmDeleteKey === bundle.coldKey;
                const stubCount = bundle.animals.filter((a) => a.hasPedigreeStubInDb).length;

                return (
                  <div key={bundle.coldKey} className="p-4 space-y-2.5 text-base">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-semibold text-[var(--workspace-ink)]">
                          {bundle.speciesSummary.join(', ')} · {bundle.animalCount} animal
                          {bundle.animalCount === 1 ? '' : 's'}
                        </div>
                        <div className="text-base font-mono tabular-nums text-[var(--workspace-muted)]">
                          Offloaded {new Date(bundle.createdAtIso).toLocaleString('en-US')} ·{' '}
                          {bundle.photoCount} photo{bundle.photoCount === 1 ? '' : 's'} ·{' '}
                          {bundle.careLogCount} care log{bundle.careLogCount === 1 ? '' : 's'} ·{' '}
                          {formatByteSizePure(bundle.byteSize)}
                          {stubCount > 0 ? ` · ${stubCount} linked pedigree record${stubCount === 1 ? '' : 's'}` : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                        {isConfirmDelete ? (
                          <ConfirmDeletePrompt
                            message={`Delete the offloaded animals from ${new Date(bundle.createdAtIso).toLocaleDateString('en-US')}? Their ${bundle.photoCount} photo${bundle.photoCount === 1 ? '' : 's'} and ${bundle.careLogCount} care log${bundle.careLogCount === 1 ? '' : 's'} go with them. This cannot be undone.`}
                            busy={isBusy}
                            onConfirm={() => void runArchiveAction(bundle.coldKey, onDeleteArchive, 'Could not delete the archived herd. Try again.', () => setConfirmDeleteKey(null))}
                            onCancel={() => setConfirmDeleteKey(null)}
                          />
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRestore(bundle.coldKey, true)}
                              className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                            >
                              <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                              {isBusy ? 'Restoring...' : 'Restore to Active'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRestore(bundle.coldKey, false)}
                              className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap disabled:opacity-50"
                            >
                              Restore as Archived
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              aria-busy={isBusy}
                              onClick={() => void runArchiveAction(bundle.coldKey, onDownloadArchive, 'Could not download the archived herd. Try again.')}
                              aria-label={`Download ${bundle.fileName}`}
                              className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Download</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteKey(bundle.coldKey)}
                              aria-label={`Delete offloaded animals ${bundle.fileName}`}
                              className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 pl-2 border-l border-[var(--workspace-border)]">
                      {bundle.animals.map((a) => (
                        <div
                          key={a.id}
                          className="text-base text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-1.5"
                        >
                          <strong className="text-[var(--workspace-ink)] font-medium">{a.name}</strong>
                          <span className="font-mono">({a.tattoo || 'No ID'})</span>
                          <span>·</span>
                          <span>{a.status}</span>
                          {formatBreedVariety(a.breed, a.variety) && (
                            <>
                              <span>·</span>
                              <span>{formatBreedVariety(a.breed, a.variety)}</span>
                            </>
                          )}
                          {a.buyerName && (
                            <>
                              <span>·</span>
                              <span className="privacy-sensitive">Buyer: {a.buyerName}</span>
                            </>
                          )}
                          {a.deathCause && (
                            <>
                              <span>·</span>
                              <span>Cause: {a.deathCause}</span>
                            </>
                          )}
                          {a.hasPedigreeStubInDb && (
                            <>
                              <span>·</span>
                              <span className="text-[var(--workspace-sage)] font-medium">
                                Linked pedigree record kept
                              </span>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogScrollBody>
      </div>
    </DialogShell>
  );
}
