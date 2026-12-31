/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Re-exports ownership attribution helpers from `@askkim/pedigree-ownership`.
 * PART 2 — FOR AI / DEVELOPERS: Thin wrapper preserving the `moduleHiderIds.ts` build-stub path
 * (`src/domain/ownershipAttribution`) while eliminating the duplicate implementation.
 */

export {
  formatOwnershipAttribution,
  isValidOwnershipReturnDate,
  normalizeOwnershipArrangement,
  ownershipLine,
  type OwnershipArrangement,
} from '@askkim/pedigree-ownership/source/src/domain/ownershipAttribution.ts';
