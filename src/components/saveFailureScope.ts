/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Says which part of a screen a failed save belongs to, from the words the
 * app already uses for the action ("save location R-04", "save Weight entry"). That decides where
 * the short "Not saved." line stands.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Kept beside the line, not in `@app/saveFailureNoticeStore`, on purpose: the store runs on every
 * save and sits in the boot chunk, while this table is only read by a lazily loaded screen. The
 * order is first match wins. Parts of the app that are not one of the named save areas fall
 * through to `'screen'`, so a line can never claim an area the keeper is not working in.
 */
export type SaveFailureScope =
  | 'cages'
  | 'tasks'
  | 'breeding'
  | 'animal'
  | 'care'
  | 'photos'
  | 'herd'
  | 'settings'
  | 'import'
  | 'backup'
  | 'sync'
  | 'diagnostics'
  | 'screen';

const SAVE_FAILURE_SCOPE_RULES: ReadonlyArray<readonly [RegExp, SaveFailureScope]> = [
  // The care-log form reports `save <type> entry` (for example `save Journal Note entry`); some
  // care types contain words the screen rule below also catches, so keep this form in `care`.
  [
    /^save (?:Weight Check|Show \/ Leg|Palpation|Ultrasound|Health \/ Vet|Health Score \/ BCS|Grooming & Hoof|Journal Note) entry$/i,
    'care',
  ],
  // Parts of the app outside the named save areas: the banner carries their message alone.
  [
    /shows?|feed|reservation|client|waitlist|ledger|processing log|project book|journal|mileage|judging|club|\bCRM\b|complete sale/i,
    'screen',
  ],
  // Backup Sync folder, outbox and conflict work is sync, not a file transfer.
  [
    /backup sync folder|sync vault backups|sync conflict|\bsync\b|p2p|outbox|delta sync/i,
    'sync',
  ],
  [/database health|database connection/i, 'diagnostics'],
  [/^import\b|load sqlite/i, 'import'],
  [/\bbackup\b|vault/i, 'backup'],
  // Before tasks: the post-birth and outcome chores belong to the breeding record.
  [/breeding|litter|post-birth/i, 'breeding'],
  [/cage|location|hutch/i, 'cages'],
  [/photo|caption/i, 'photos'],
  [/care log|\bentry\b|wool/i, 'care'],
  [/\bchores?\b|\btasks?\b|\.ics/i, 'tasks'],
  [/animal\(s\)|selected animal|safety copy|herd bundle|conflict|offload animals/i, 'herd'],
  [
    /workspace preferences|workspace setup|species|memo pad|cards|factory defaults|animal data|sample data|testing|database|stock to|target weight curve/i,
    'settings',
  ],
  [/^save /i, 'animal'],
];

/** The area that owns a failed save, from the action label the reporter already carries. */
export function saveFailureScopeFor(actionLabel: string): SaveFailureScope {
  for (const [pattern, scope] of SAVE_FAILURE_SCOPE_RULES) {
    if (pattern.test(actionLabel)) return scope;
  }
  return 'screen';
}
