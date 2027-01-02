/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Before & After photo compare view, opened from the animal photo gallery.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loaded on demand from `AnimalPhotoGallery.tsx` by dynamic `import()` so the compare dialog stays
 * out of the keeper precache (WO-72 bundle budget). It reads stored photos only, never writes or
 * re-encodes them. The slider is a native `<input type="range">` from 0 to 100 with `aria-valuetext`;
 * It is a native `<dialog>` opened with `showModal()`: Escape closes it and the browser restores
 * focus to the Compare button. The light transitions are cut by the global
 * `prefers-reduced-motion: reduce` rule.
 */
import { useEffect, useId, useRef, useState } from 'react';
import type { AnimalPhoto } from '../domain/models';
import {
  photoCompareDateLabel,
  photoCompareDayGap,
  sortPhotosForCompare,
} from '../domain/photoCompare';

export interface PhotoCompareDialogProps {
  photos: AnimalPhoto[];
  onClose: () => void;
}

export default function PhotoCompareDialog({ photos, onClose }: PhotoCompareDialogProps) {
  const idPrefix = useId();
  const sorted = sortPhotosForCompare(photos);
  const [beforeId, setBeforeId] = useState<string>(() => sorted[0]?.id ?? '');
  const [afterId, setAfterId] = useState<string>(() => sorted[sorted.length - 1]?.id ?? '');
  const [mode, setMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [sliderValue, setSliderValue] = useState<number>(50);
  const [showDateStamp, setShowDateStamp] = useState<boolean>(false);

  const before = sorted.find((p) => p.id === beforeId) || sorted[0] || null;
  const after = sorted.find((p) => p.id === afterId) || sorted[sorted.length - 1] || null;
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  if (!before || !after) return null;

  const close = () => dialogRef.current?.close();

  const gap = photoCompareDayGap(before, after);
  const photoSrc = (photo: AnimalPhoto) => photo.dataUrl || photo.thumbnailDataUrl;
  const optionText = (photo: AnimalPhoto, index: number) =>
    `${photoCompareDateLabel(photo)} — ${photo.caption || photo.originalFileName || `Photo ${index + 1}`}`;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Compare photos"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="w-11/12 max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border border-[var(--workspace-border)] p-0 shadow-xl"
      style={{ margin: 'auto' }}
    >
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[var(--workspace-border)]">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--workspace-ink)]">
              Compare Photos
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              Pick two dated photos to view before and after.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close photo compare"
            className="min-h-[44px] min-w-[44px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold shrink-0"
          >
            Close
          </button>
        </div>

        <div className="p-3 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${idPrefix}-before`}
                className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
              >
                Before
              </label>
              <select
                id={`${idPrefix}-before`}
                value={before.id}
                onChange={(e) => setBeforeId(e.target.value)}
                className="w-full min-h-11 px-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)]"
              >
                {sorted.map((photo, index) => (
                  <option key={photo.id} value={photo.id}>
                    {optionText(photo, index)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-after`}
                className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
              >
                After
              </label>
              <select
                id={`${idPrefix}-after`}
                value={after.id}
                onChange={(e) => setAfterId(e.target.value)}
                className="w-full min-h-11 px-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)]"
              >
                {sorted.map((photo, index) => (
                  <option key={photo.id} value={photo.id}>
                    {optionText(photo, index)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Compare layout"
              className="inline-flex rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={mode === 'side-by-side'}
                onClick={() => setMode('side-by-side')}
                className={`min-h-[44px] min-w-[44px] px-3 rounded-md text-xs font-semibold ${
                  mode === 'side-by-side'
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                Side-by-Side
              </button>
              <button
                type="button"
                aria-pressed={mode === 'slider'}
                onClick={() => setMode('slider')}
                className={`min-h-[44px] min-w-[44px] px-3 rounded-md text-xs font-semibold ${
                  mode === 'slider'
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                    : 'text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                Slider
              </button>
            </div>
            <label
              htmlFor={`${idPrefix}-date-stamp`}
              className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-1 text-xs font-medium text-[var(--workspace-ink)]"
              style={{ minHeight: 44, minWidth: 44 }}
            >
              <input
                id={`${idPrefix}-date-stamp`}
                type="checkbox"
                checked={showDateStamp}
                onChange={(e) => setShowDateStamp(e.target.checked)}
                className="h-4 w-4 accent-[var(--workspace-sage)]"
              />
              Show Date Stamp
            </label>
          </div>

          <p role="status" className="text-xs text-[var(--workspace-muted)]">
            Time between:{' '}
            <span className="font-semibold text-[var(--workspace-ink)]">{gap.label}</span>
          </p>

          {mode === 'side-by-side' ? (
            <div className="grid grid-cols-2 gap-2">
              {[
                { photo: before, label: 'Before' },
                { photo: after, label: 'After' },
              ].map(({ photo, label }) => {
                const src = photoSrc(photo);
                return (
                  <figure key={label} className="min-w-0 space-y-1">
                    <div className="relative rounded-xl bg-black/20 border border-[var(--workspace-border)] overflow-hidden flex items-center justify-center min-h-[44px] max-h-[60vh]">
                      {src ? (
                        <img
                          src={src}
                          alt={`${label}: ${photo.caption || 'Animal photo'}`}
                          className="w-full h-auto max-h-[60vh] object-contain"
                          draggable={false}
                        />
                      ) : (
                        <div className="p-4 text-center text-xs text-[var(--workspace-muted)]">
                          Photo image not available on this device. Restore a backup to view it.
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-xs font-semibold">
                        {label}
                      </span>
                      {showDateStamp && (
                        <span className="absolute bottom-2.5 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-xs font-medium">
                          {photoCompareDateLabel(photo)}
                        </span>
                      )}
                    </div>
                    <figcaption className="text-xs text-[var(--workspace-muted)] truncate">
                      {photoCompareDateLabel(photo)}
                      {photo.caption ? ` · ${photo.caption}` : ''}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative rounded-xl overflow-hidden bg-black/20 border border-[var(--workspace-border)] flex items-center justify-center min-h-[320px] max-h-[60vh]">
                {photoSrc(before) ? (
                  <img
                    src={photoSrc(before)}
                    alt={`Before: ${before.caption || 'Animal photo'}`}
                    className="w-full h-auto max-h-[60vh] object-contain"
                    draggable={false}
                  />
                ) : (
                  <div className="p-4 text-center text-xs text-[var(--workspace-muted)]">
                    Before photo image not available on this device.
                  </div>
                )}
                {photoSrc(after) ? (
                  <img
                    src={photoSrc(after)}
                    alt={`After: ${after.caption || 'Animal photo'}`}
                    className="absolute inset-0 w-full h-full object-contain transition-all duration-150"
                    style={{ clipPath: `inset(0 0 0 ${100 - sliderValue}%)` }}
                    draggable={false}
                  />
                ) : (
                  <div
                    className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[var(--workspace-muted)] bg-black/20 transition-all duration-150"
                    style={{ clipPath: `inset(0 0 0 ${100 - sliderValue}%)` }}
                  >
                    After photo image not available on this device.
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bottom-0 bg-white shadow-md transition-all duration-150"
                  style={{ left: `${sliderValue}%`, width: 2 }}
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-xs font-semibold pointer-events-none">
                  Before
                </span>
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-xs font-semibold pointer-events-none">
                  After
                </span>
                {showDateStamp && (
                  <>
                    <span className="absolute bottom-2.5 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-xs font-medium pointer-events-none">
                      {photoCompareDateLabel(before)}
                    </span>
                    <span className="absolute bottom-2.5 right-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-xs font-medium pointer-events-none">
                      {photoCompareDateLabel(after)}
                    </span>
                  </>
                )}
              </div>
              <label
                htmlFor={`${idPrefix}-slider`}
                className="block text-xs font-semibold text-[var(--workspace-ink)]"
              >
                Slide to reveal the After photo (left arrow = more Before, right arrow = more After)
              </label>
              <input
                id={`${idPrefix}-slider`}
                type="range"
                min={0}
                max={100}
                step={1}
                value={sliderValue}
                onChange={(e) => setSliderValue(Number(e.target.value))}
                aria-valuetext={`${sliderValue}% After photo visible`}
                className="w-full min-h-11 accent-[var(--workspace-sage)]"
              />
            </div>
          )}
        </div>
    </dialog>
  );
}
