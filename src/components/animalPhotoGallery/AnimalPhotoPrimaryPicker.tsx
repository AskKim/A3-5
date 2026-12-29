/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The primary-photo prompt, Compare 2 Photos button and thumbnail strip shown with 2+ photos.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from AnimalPhotoGallery.tsx (spaghetti audit HIGH).
 */
import { ArrowDown, ArrowUp, Camera, Star } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { AnimalPhoto } from '../../domain/models';
import type { PhotoMoveDirection } from '../../domain/photoOrder';

export interface AnimalPhotoPrimaryPickerProps {
  photos: AnimalPhoto[];
  activePhoto: AnimalPhoto;
  showPrimaryPrompt: boolean;
  setShowPrimaryPrompt: Dispatch<SetStateAction<boolean>>;
  openCompare: () => void;
  setSelectedPhotoId: Dispatch<SetStateAction<string | null>>;
  handleSetPrimaryPhoto: (photoId: string) => Promise<void>;
  onMovePhoto: (photoId: string, direction: PhotoMoveDirection) => void;
}

export function AnimalPhotoPrimaryPicker({
  photos,
  activePhoto,
  showPrimaryPrompt,
  setShowPrimaryPrompt,
  openCompare,
  setSelectedPhotoId,
  handleSetPrimaryPhoto,
  onMovePhoto,
}: AnimalPhotoPrimaryPickerProps) {
  return (
              <div
                className={`p-3 rounded-xl border text-xs space-y-2 ${
                  showPrimaryPrompt
                    ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
                    : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      {showPrimaryPrompt
                        ? 'Choose Your Primary Photo (Multiple Photos Uploaded)'
                        : 'Primary Photo for Profile & Printed Pedigree'}
                    </div>
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      Tap any thumbnail below to preview it, and use Set Primary to choose the photo that
                      prints on official pedigrees.
                    </p>
                  </div>
                  {showPrimaryPrompt && (
                    <button
                      type="button"
                      onClick={() => setShowPrimaryPrompt(false)}
                      className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium"
                    >
                      Done
                    </button>
                  )}
                </div>

                <button
                  onClick={openCompare}
                  className="min-h-11 px-3 rounded border font-semibold"
                >
                  Compare 2 Photos
                </button>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {photos.map((p, idx) => {
                    const isCurrent = p.id === activePhoto.id;
                    return (
                      <div key={p.id} className="flex flex-col items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedPhotoId(p.id)}
                          className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 transition-all ${
                            isCurrent
                              ? 'border-[var(--workspace-sage)] scale-[1.02]'
                              : 'border-[var(--workspace-border)] opacity-75 hover:opacity-100'
                          }`}
                        >
                          {p.thumbnailDataUrl || p.dataUrl ? (
                            <img
                              src={p.thumbnailDataUrl || p.dataUrl}
                              alt={p.caption || `Photo ${idx + 1}`}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span
                              title="Photo metadata synced — restore ZIP backup for image"
                              className="w-full h-full flex items-center justify-center bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]"
                            >
                              <Camera className="w-4 h-4" aria-hidden="true" />
                            </span>
                          )}
                          {p.isPrimary && (
                            <span
                              title="Primary photo"
                              className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 flex items-center justify-center"
                            >
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={p.isPrimary}
                          onClick={() => {
                            void handleSetPrimaryPhoto(p.id);
                            setSelectedPhotoId(p.id);
                            setShowPrimaryPrompt(false);
                          }}
                          className={`min-h-[44px] px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap ${
                            p.isPrimary
                              ? 'text-[var(--workspace-sage)] font-semibold'
                              : 'border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                          }`}
                        >
                          {p.isPrimary ? 'Primary ★' : 'Set Primary'}
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMovePhoto(p.id, 'up')}
                            aria-label={`Move photo ${idx + 1} earlier`}
                            className="min-h-11 min-w-11 rounded-lg border border-[var(--workspace-border)] text-[var(--workspace-ink)] disabled:opacity-55 flex items-center justify-center"
                          >
                            <ArrowUp className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === photos.length - 1}
                            onClick={() => onMovePhoto(p.id, 'down')}
                            aria-label={`Move photo ${idx + 1} later`}
                            className="min-h-11 min-w-11 rounded-lg border border-[var(--workspace-border)] text-[var(--workspace-ink)] disabled:opacity-55 flex items-center justify-center"
                          >
                            <ArrowDown className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
  );
}
