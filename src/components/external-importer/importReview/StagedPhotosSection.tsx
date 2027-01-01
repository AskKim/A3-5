/**
 * PART 1 — FOR HUMANS: Photo optimisation notice and progress shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: Photo optimisation notice and progress shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Photo optimisation notice and progress shown in the import review.
 */
import { Camera } from 'lucide-react';
import { CLASSES } from '../../hub/hubClasses';
import {
  formatByteSizePure,
  IMAGE_OPTIMIZATION_PRESETS,
  ImageOptimizationPresetId,
} from '../../../domain/imageOptimizationSpec';
import { ImageCompressionNotice } from '../../ImageCompressionNotice';
import type { ExternalImporterBindings } from '../useExternalImporterBindings';
import { SEMIBOLD_INK, type ReviewPreview } from './shared';

type StagedPhotosSectionProps = Pick<
  ExternalImporterBindings,
  | 'importAndOptimizePhotos'
  | 'setImportAndOptimizePhotos'
  | 'importPreset'
  | 'setImportPreset'
  | 'photoProgress'
  | 'rawStagedPhotoBytes'
> & { preview: ReviewPreview };

const MONO_INK = 'font-mono text-[var(--workspace-ink)]';

export const StagedPhotosSection = ({ importAndOptimizePhotos, setImportAndOptimizePhotos, importPreset, setImportPreset, photoProgress, rawStagedPhotoBytes, preview }: StagedPhotosSectionProps) => (
          preview.stagedPhotos.length > 0 && (
            <div className={`p-3.5 ${CLASSES.m} border border-[var(--workspace-sage)]/50 space-y-3 text-base`}>
              <div className="flex items-start gap-2.5">
                <Camera
                  className={`w-4 h-4 ${CLASSES.n} mt-0.5`}
                  aria-hidden="true"
                />
                <div className="space-y-1 min-w-0 flex-1">
                  <div className={SEMIBOLD_INK}>
                    Incoming Animal Photos Ready to Optimize ({preview.stagedPhotos.length})
                  </div>
                  <p className={CLASSES.N}>
                    Matched{' '}
                    <strong className={MONO_INK}>
                      {preview.stagedPhotos.length}
                    </strong>{' '}
                    photo{preview.stagedPhotos.length === 1 ? '' : 's'} (
                    {formatByteSizePure(rawStagedPhotoBytes)} raw)
                    {preview.animalsWithMultipleImagesCount > 0 && (
                      <>
                        , including{' '}
                        <strong className={MONO_INK}>
                          {preview.animalsWithMultipleImagesCount}
                        </strong>{' '}
                        animal{preview.animalsWithMultipleImagesCount === 1 ? '' : 's'} with{' '}
                        <strong>multiple gallery photos</strong>
                      </>
                    )}
                    . Each image is automatically resized, stripped of camera metadata, and WebP
                    compressed with a fast herd-list thumbnail.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className={`flex items-center gap-2 cursor-pointer select-none text-base ${CLASSES.R}`}>
                  <input
                    type="checkbox"
                    checked={importAndOptimizePhotos}
                    onChange={(e) => setImportAndOptimizePhotos(e.target.checked)}
                    className={CLASSES.t}
                  />
                  <span>Optimize &amp; import matched animal photos</span>
                </label>

                {importAndOptimizePhotos && (
                  <div className="flex items-center gap-2">
                    <span className={CLASSES.b}>Compression:</span>
                    <select
                      value={importPreset}
                      onChange={(e) =>
                        setImportPreset(e.target.value as ImageOptimizationPresetId)
                      }
                      aria-label="Importer photo compression preset"
                      className={`min-h-[44px] px-2.5 py-1 ${CLASSES.A} border ${CLASSES.f} font-medium`}
                    >
                      {Object.values(IMAGE_OPTIMIZATION_PRESETS).map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label} ({preset.typicalSizeHint})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {importAndOptimizePhotos && <ImageCompressionNotice />}

              {photoProgress && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-base font-mono">
                    <span>
                      Optimizing photo {photoProgress.completed} of {photoProgress.total}...
                    </span>
                    <span className="text-[var(--workspace-sage)]">
                      Saved {formatByteSizePure(photoProgress.savedBytesSoFar)}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Optimizing imported animal photos"
                    aria-valuenow={Math.round(
                      (photoProgress.completed / Math.max(1, photoProgress.total)) * 100
                    )}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 rounded-full bg-[var(--workspace-subtle)] overflow-hidden"
                  >
                    <div
                      className="h-full bg-[var(--workspace-sage)] transition-all duration-150"
                      style={{
                        width: `${Math.round(
                          (photoProgress.completed / Math.max(1, photoProgress.total)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )
);
