/**
 * PART 1 — FOR HUMANS: Deferred media notice shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: Deferred media notice shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Deferred media notice shown in the import review.
 */
import { ImageOff } from 'lucide-react';
import { CLASSES } from '../../hub/hubClasses';
import { formatByteSizePure } from '../../../domain/imageOptimizationSpec';
import type { ExternalImporterBindings } from '../useExternalImporterBindings';
import type { ReviewPreview } from './shared';

type DeferredMediaSectionProps = Pick<
  ExternalImporterBindings,
  'notePhotoFilenames' | 'setNotePhotoFilenames'
> & { preview: ReviewPreview };

export const DeferredMediaSection = ({ notePhotoFilenames, setNotePhotoFilenames, preview }: DeferredMediaSectionProps) => (
          preview.deferredMediaCount > 0 && (
            <div className={`p-3 ${CLASSES.m} ${CLASSES.a} space-y-2 text-base`}>
              <div className="flex items-start gap-2">
                <ImageOff
                  className="w-4 h-4 text-[var(--workspace-muted)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-[var(--workspace-muted)]">
                  <strong className="font-mono text-[var(--workspace-ink)]">
                    {preview.deferredMediaCount}
                  </strong>{' '}
                  additional media file{preview.deferredMediaCount === 1 ? '' : 's'} (
                  {formatByteSizePure(preview.deferredMediaBytes)}) had no matching animal tag/ID or
                  used a non-image format and will be skipped cleanly.
                </p>
              </div>

              <label className={`flex items-start gap-2 cursor-pointer select-none ${CLASSES.b}`}>
                <input
                  type="checkbox"
                  checked={notePhotoFilenames}
                  onChange={(e) => setNotePhotoFilenames(e.target.checked)}
                  className={`mt-0.5 ${CLASSES.t}`}
                />
                <span>
                  Append original archive photo filenames to animal text notes as a reference
                  breadcrumb
                </span>
              </label>
            </div>
          )
);
