/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Warning list shown in the import review.
 */
import { CLASSES } from '../../hub/hubClasses';
import type { ReviewPreview } from './shared';

type ReviewWarningsSectionProps = {
  warnings: ReviewPreview['warnings'];
  replacingSampleData?: boolean;
};

export function ReviewWarningsSection(props: ReviewWarningsSectionProps) {
  const { warnings, replacingSampleData = false } = props;

  return (
    <>
          {warnings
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
            ))}
    </>
  );
}
