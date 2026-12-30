/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Preview and download a small JSON file with only the chosen animals and
 * their linked ancestors. Used by the herd bulk bar (ticked rows) and the Import/Export hub
 * (breed or selection picker).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-56 shared subset-export panel. Owns the live preview count, the optional photo toggle and the
 * download through `webFileActions`; all selection logic lives in `@domain/subsetExport`. In modal
 * mode Escape closes the preview; the parent restores focus to the opener.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import type { Animal, AnimalPhoto } from '../domain/models';
import {
  ANIMAL_SUBSET_WARNING,
  buildAnimalSubsetExport,
  collectAnimalSubsetWithAncestors,
} from '../domain/subsetExport';
import { downloadTextFile } from '../utils/webFileActions';

const BUTTON_CLASS =
  'min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 whitespace-nowrap';

interface AnimalSubsetExportPanelProps {
  /** All animals the selection resolves against (for example the active species herd). */
  animals: readonly Animal[];
  /** Stored photos to include when the keeper turns photos on. */
  photos?: readonly AnimalPhoto[];
  /** Workspace name used for the download filename. */
  workspaceName?: string;
  /** Fixed selection (for example ticked herd rows). When set, the picker is hidden. */
  fixedSelectedIds?: readonly string[];
  /** Render as a dialog preview with Escape-to-close. */
  modal?: boolean;
  onClose?: () => void;
  heading?: string;
}

export function AnimalSubsetExportPanel({
  animals,
  photos = [],
  workspaceName,
  fixedSelectedIds,
  modal = false,
  onClose,
  heading = 'Export Selected',
}: AnimalSubsetExportPanelProps) {
  const baseId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [breedFilter, setBreedFilter] = useState('');
  const [includePhotos, setIncludePhotos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fixedMode = fixedSelectedIds !== undefined;
  const selectedIds = fixedMode ? fixedSelectedIds : pickedIds;

  const breeds = useMemo(() => {
    const set = new Set<string>();
    for (const animal of animals) {
      const breed = animal.breed?.trim();
      if (breed) set.add(breed);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [animals]);

  const pickerAnimals = useMemo(() => {
    const filtered = breedFilter
      ? animals.filter((animal) => animal.breed?.trim() === breedFilter)
      : animals;
    return filtered.slice().sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  }, [animals, breedFilter]);

  const subset = useMemo(
    () => collectAnimalSubsetWithAncestors(animals, selectedIds),
    [animals, selectedIds]
  );
  const selectedCount = subset.animals.length - subset.includedAncestorCount;
  const ancestorCount = subset.includedAncestorCount;

  useEffect(() => {
    if (!modal) return;
    dialogRef.current?.focus({ preventScroll: true });
  }, [modal]);

  useEffect(() => {
    if (!modal || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modal, onClose]);

  const togglePicked = (animalId: string, checked: boolean) => {
    setStatusMessage(null);
    setPickedIds((current) => {
      if (checked) return current.includes(animalId) ? current : [...current, animalId];
      return current.filter((id) => id !== animalId);
    });
  };

  const handleDownload = async () => {
    if (busy || selectedCount === 0) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const file = buildAnimalSubsetExport(animals, selectedIds, {
        includePhotos,
        photos,
        workspaceName,
      });
      await downloadTextFile(file.filename, file.content, file.mimeType);
      const photoNote = includePhotos
        ? `, ${file.photoCount} photo${file.photoCount === 1 ? '' : 's'}`
        : ', no photos';
      setStatusMessage(
        `Exported ${file.selectedCount} selected + ${file.ancestorCount} ancestor${
          file.ancestorCount === 1 ? '' : 's'
        }${photoNote} to ${file.filename}.`
      );
    } catch (error) {
      // The failure is shown to the keeper in the status line below the Download button.
      setStatusMessage(
        error instanceof Error && error.message
          ? `Export failed: ${error.message}`
          : 'Export failed. Try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const body = (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 id={`${baseId}-heading`} className="text-sm font-semibold text-[var(--workspace-ink)]">
            {heading}
          </h3>
          <p className="text-xs text-[var(--workspace-muted)]">
            Export only the selected animals and their linked ancestor trees. The live herd is not
            changed.
          </p>
        </div>
        {modal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export preview"
            className="min-h-11 min-w-11 px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] inline-flex items-center justify-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {!fixedMode && (
        <div className="space-y-2">
          <div>
            <label
              htmlFor={`${baseId}-breed-filter`}
              className="block text-xs font-medium text-[var(--workspace-muted)] mb-1"
            >
              Breed
            </label>
            <select
              id={`${baseId}-breed-filter`}
              value={breedFilter}
              onChange={(event) => setBreedFilter(event.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
            >
              <option value="">All breeds ({animals.length})</option>
              {breeds.map((breed) => (
                <option key={breed} value={breed}>
                  {breed}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="space-y-1">
            <legend className="text-xs font-medium text-[var(--workspace-muted)] mb-1">
              Selection
            </legend>
            {pickerAnimals.length === 0 ? (
              <p className="text-xs text-[var(--workspace-muted)]">
                No animals match this breed. Add an animal in Herd first, or pick another breed
                above.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--workspace-border)] p-2 space-y-1">
                {pickerAnimals.map((animal) => {
                  const checkboxId = `${baseId}-pick-${animal.id}`;
                  return (
                    <label
                      key={animal.id}
                      htmlFor={checkboxId}
                      className="flex min-h-11 items-center gap-2 text-xs cursor-pointer"
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={selectedIds.includes(animal.id)}
                        onChange={(event) => togglePicked(animal.id, event.target.checked)}
                        className="shrink-0"
                      />
                      <span>
                        {animal.name}
                        {animal.tattoo ? ` (${animal.tattoo})` : ''}
                        {animal.breed ? ` · ${animal.breed}` : ''}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        </div>
      )}

      <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 space-y-1">
        <p className="text-xs font-semibold font-mono tabular-nums">
          {selectedCount} selected + {ancestorCount} ancestor{ancestorCount === 1 ? '' : 's'}
        </p>
        {subset.missingAncestorIds.length > 0 && (
          <p className="text-xs text-[var(--workspace-muted)]">
            {subset.missingAncestorIds.length} linked ancestor ID
            {subset.missingAncestorIds.length === 1 ? ' is' : 's are'} not in this workspace:{' '}
            {subset.missingAncestorIds.slice(0, 5).join(', ')}
            {subset.missingAncestorIds.length > 5 ? ', …' : ''}
          </p>
        )}
      </div>

      <label
        htmlFor={`${baseId}-include-photos`}
        className="flex items-start gap-2 text-xs cursor-pointer"
      >
        <input
          id={`${baseId}-include-photos`}
          type="checkbox"
          checked={includePhotos}
          onChange={(event) => setIncludePhotos(event.target.checked)}
          className="mt-0.5 shrink-0"
        />
        <span>
          Include photos (larger file)
          <span className="block text-[var(--workspace-muted)]">
            Leave unchecked to keep the file small.
          </span>
        </span>
      </label>

      <p className="text-xs text-[var(--workspace-muted)] rounded-xl border border-[var(--workspace-border)] px-3 py-2">
        {ANIMAL_SUBSET_WARNING}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={busy || selectedCount === 0}
          aria-busy={busy}
          className={BUTTON_CLASS}
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          {busy ? 'Preparing JSON Subset...' : 'Download JSON Subset'}
        </button>
        {!fixedMode && selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPickedIds([]);
              setStatusMessage(null);
            }}
            className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
          >
            Clear selection
          </button>
        )}
      </div>

      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-[var(--workspace-ink)]"
        >
          {statusMessage}
        </p>
      )}
    </div>
  );

  if (modal) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 p-3 sm:p-6 overflow-y-auto"
        role="presentation"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose?.();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${baseId}-heading`}
          tabIndex={-1}
          className="w-full max-w-lg rounded-2xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-4 sm:p-5 shadow-xl"
        >
          {body}
        </div>
      </div>
    );
  }

  return (
    <section
      id="hub-section-subset-export"
      aria-labelledby={`${baseId}-heading`}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6"
    >
      {body}
    </section>
  );
}
