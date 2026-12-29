/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print-preview logo and summary hook: loads, optimizes and remembers the breeder logo.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exposes logo state, summary copy and the logo-load error for the preview modal.
 */

import React, { useMemo, useRef, useState } from 'react';
import { isImageFileLike, sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import { getImageOptimizerPort } from '../../app/ports/imageOptimizer';
import type { PrintPreviewFileError, PrintPreviewModalProps } from './shared';

export function usePrintPreviewLogoSummary(
  props: PrintPreviewModalProps,
  isMountedRef: { current: boolean },
  dismissFileActionError: () => void,
  setFileActionError: (error: PrintPreviewFileError | null) => void
) {
  const {
    breederLogoDataUrl,
    pedigreePrintOptions,
    onChangePedigreePrintOptions,
    onUpdateBreederLogo,
  } = props;
  const [logoUploading, setLogoUploading] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const copiedSummaryTimerRef = useRef<number | null>(null);
  const effectiveBreederLogoUrl = useMemo(
    () =>
      sanitizeSafeRasterImageDataUrl(
        pedigreePrintOptions?.breederLogoDataUrl !== undefined
          ? pedigreePrintOptions.breederLogoDataUrl
          : breederLogoDataUrl
      ),
    [pedigreePrintOptions?.breederLogoDataUrl, breederLogoDataUrl]
  );

  const handleUploadPreviewLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onChangePedigreePrintOptions || !pedigreePrintOptions) return;
    dismissFileActionError();
    const showLogoError = () => {
      if (isMountedRef.current) {
        setFileActionError({
          action: 'download',
          title: 'Could Not Load Farm Logo',
          detail:
            'Choose a JPG or PNG logo image.',
        });
      }
    };
    if (!isImageFileLike(file)) {
      showLogoError();
      return;
    }
    setLogoUploading(true);
    try {
      const optimized = await getImageOptimizerPort().optimizeImageFile(file, 'compact');
      const nextUrl = sanitizeSafeRasterImageDataUrl(
        optimized.thumbnailDataUrl || optimized.dataUrl
      );
      if (!nextUrl) {
        throw new Error('Could not process the selected logo image.');
      }
      onUpdateBreederLogo?.(nextUrl);
      onChangePedigreePrintOptions({
        ...pedigreePrintOptions,
        showBreederLogo: true,
        breederLogoDataUrl: nextUrl,
      });
    } catch {
      // Surfaced to user via setFileActionError when still mounted.
      showLogoError();
    } finally {
      if (isMountedRef.current) {
        setLogoUploading(false);
      }
    }
  };

  return {
    effectiveBreederLogoUrl,
    logoUploading,
    logoInputRef,
    copiedSummary,
    setCopiedSummary,
    copiedSummaryTimerRef,
    handleUploadPreviewLogo,
  };
}
