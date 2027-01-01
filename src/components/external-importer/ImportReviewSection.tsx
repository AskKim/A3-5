/**
 * PART 1 — FOR HUMANS: Import review sections entry. The view bodies live in ImportReviewSectionBody.
 * PART 2 — FOR AI / DEVELOPERS: Import review sections entry. The view bodies live in ImportReviewSectionBody.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Import review sections entry. The view bodies live in ImportReviewSectionBody.
 */
import type { ComponentProps } from 'react';
import { ImportMappingSection } from './ImportMappingSection';
import { ImportReviewSectionBody } from './ImportReviewSectionBody';

export function ImportReviewSection(props: ComponentProps<typeof ImportReviewSectionBody>) {
  return <ImportReviewSectionBody {...props} />;
}

/** Both preview sections load together on the first staged preview, not with the Hub screen. */
export function ImportPreviewSections({
  mapping,
  review,
}: {
  mapping: ComponentProps<typeof ImportMappingSection>;
  review: ComponentProps<typeof ImportReviewSection>;
}) {
  return (
    <>
      <ImportMappingSection {...mapping} />
      <ImportReviewSection {...review} />
    </>
  );
}
