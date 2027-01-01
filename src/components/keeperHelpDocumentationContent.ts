/**
 * PART 1 — FOR HUMANS: Keeper help documentation content.
 * PART 2 — FOR AI / DEVELOPERS: Keeper help documentation content.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  KEEPER_HELP_DOCS_PART_1,
  type KeeperHelpDoc,
} from './keeperHelpDocumentationContentPart1';
import { KEEPER_HELP_DOCS_PART_2 } from './keeperHelpDocumentationContentPart2';

export const KEEPER_HELP_DOCS: readonly KeeperHelpDoc[] = Object.freeze([
  ...KEEPER_HELP_DOCS_PART_1,
  ...KEEPER_HELP_DOCS_PART_2,
]);
