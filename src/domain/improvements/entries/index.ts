/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: New fixes land here, one small file each, so two chats never edit one file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Append target for new registry entries. Each entry is its own module — `entries/imp-<id>.ts`
 * exporting one `ImprovementEntry` — and this file lists them in id order. The legacy
 * `registry-part-0N.ts` files are frozen history from here on: a new entry never appends to them,
 * so concurrent work touches disjoint files instead of one 11,000-line part plus its generated
 * ledger.
 *
 * Import order is render order, so add new imports at the end and keep ids ascending. Ids need not
 * be dense: when a merge already claimed the next number, take the one after it.
 */
import type { ImprovementEntry } from '../types';
import { IMP_310 } from './imp-310';
import { IMP_311 } from './imp-311';
import { IMP_312 } from './imp-312';
import { IMP_313 } from './imp-313';
import { IMP_314 } from './imp-314';
import { IMP_315 } from './imp-315';
import { IMP_317 } from './imp-317';

export const NEW_ENTRIES: ImprovementEntry[] = [
  IMP_310,
  IMP_311,
  IMP_312,
  IMP_313,
  IMP_314,
  IMP_315,
  IMP_317,
];
