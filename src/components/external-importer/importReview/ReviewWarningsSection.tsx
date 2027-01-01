/**
 * PART 1 — FOR HUMANS: Warning list shown in the import review.
 * PART 2 — FOR AI / DEVELOPERS: Warning list shown in the import review.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Warning list shown in the import review.
 */
import { CLASSES } from '../../hub/hubClasses';
import type { ReviewPreview } from './shared';

type ReviewWarningsSectionProps = {
  preview: ReviewPreview;
  replacingSampleData?: boolean;
};

export const ReviewWarningsSection = ({ preview, replacingSampleData }: ReviewWarningsSectionProps) => (
          preview.warnings
            .filter(
              (w) =>
                !(
                  replacingSampleData &&
                  /^(?:Nothing new (?:will be|was) added|No new animals will be added):/i.test(w)
                )
            )
            .map((w) => (
              <div
                key={w}
                className={`p-3 rounded-xl ${CLASSES.c} text-base`}
              >
                {w}
              </div>
            ))
);
