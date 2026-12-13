/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ARBA registration number is a rabbit's recovery key. If a pedigree is
 * lost, ARBA can trace the rabbit from that number and find the pedigree, often months later, and
 * the Grand Champion number can sometimes be found from the registration number. Without either
 * number much of that is unrecoverable. So `registrationNumber` and `grandChampionNumber` are
 * identity, not layout, and they carry the same weight as the name or more.
 *
 * They live in the core animal record (`src/domain/models/herdRecords.ts`), the storage columns,
 * every backup and every export, and the profile shows them whether or not a module is on. Hiding a
 * module may remove its row from the screen and nothing else: the stored values never change, and a
 * row that comes back with its module still carries them. Any future move of either field needs the
 * proof in `src/domain/__tests__/arbaIdentityFields.test.ts` again — that check fails and names the
 * module and the field when either one can be reached only through a hideable module.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * This module exists so the rule has one machine-readable anchor and one keeper-readable sentence.
 * It is pure data: no imports, no behaviour. The ruling is kept in `docs/agent/team/DECISIONS.md`
 * under 2026-12-13, in Kim's words. Do not treat these two fields as optional display: a reader that
 * rebuilds an animal from a hand-written field list is the failure this guards (`workspaceBackupParsing`,
 * `sqliteRowMappers` and the backup-vault reader all name them explicitly).
 */

/** The two fields Kim ruled are identity, in the order the profile shows them. */
export const ARBA_IDENTITY_FIELDS = ['registrationNumber', 'grandChampionNumber'] as const;

export type ArbaIdentityField = (typeof ARBA_IDENTITY_FIELDS)[number];

/** One sentence a reader or a failing check can quote: identity, not layout. */
export const ARBA_IDENTITY_RULE =
  'The ARBA registration number and the Grand Champion number are identity, not layout: hiding may remove the row from the screen and nothing else, and moving either field needs this proof again.';
