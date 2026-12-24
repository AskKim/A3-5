/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Selects the whole input on focus so the keeper can type straight over the old value.
 * PART 2 — FOR AI / DEVELOPERS: Shared focus callback for numeric and date inputs.
 */
import type { FocusEvent } from 'react';

export const selectAllOnFocus = (event: FocusEvent<HTMLInputElement>) => {
  event.currentTarget.select();
};
