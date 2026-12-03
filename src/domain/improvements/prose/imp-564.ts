/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-564.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_564: ImprovementProse = {
  summary:
    'The builder documents an "RFC 5545 compliant" calendar, but it joined every property into one CRLF line with no folding: a 300-character description produced a 312-octet DESCRIPTION line against the 75-octet cap in RFC 5545 §3.1, which strict importers truncate or drop. Lines are now folded at 75 octets with a single-space continuation, split on code points rather than bytes so a multi-byte character is never cut, and the round trip back to the input text is asserted. The same pass fixed the timestamp: `formatUtcStamp` stripped `-` and `:` from any input, so an offset value reached the file as `DTSTAMP:20261201T100000+0200Z` — neither a valid UTC form nor a valid local-with-offset form, and two hours wrong for a +02:00 caller; an offset or zoned value is now normalised through `Date` before the separators go. The first pass fixed only the content-agnostic `@features/ics-calendar` builder, while the `.ics` card in the hub, the Settings hand-off buttons and the breeding/scheduler hooks all download `buildIcsCalendarForTasks` from `src/domain/calendarExport.ts` — a second, separately written builder — so the fold never reached a file a user actually received. Folding now lives once in `@engine/codecs/textFormats` (`foldIcsContentLines`) and both builders call it, and the shipped task feed asserts every emitted line against the octet cap. Two docs that credited `pedigreeCalendarClient.ts` with binding the `ics-calendar` feature are corrected: that file is the Google Calendar transport plus the task payload builder, while the feature is bound only by `buildPedigreeTasksIcsFeed` in `pedigreeAppWiring.ts`. That adapter is tested but has no screen caller, and the feed the app ships is the domain builder, so `moduleSharedCode` and the Admin chart no longer claim breeding and the scheduler call the feature.',
  userIntent:
    'A calendar feed exists to be read by another program. A file that only looks right in the app that wrote it, and loses the description or the timestamp everywhere else, is a broken export even though nothing in this app complained.',
  restorePlaybook: [
    'Fold on code points, never on byte offsets: the "folds multi-byte text without splitting a code point" case fails on any byte-level split and on a `TextDecoder` that sees a replacement character.',
    'Folding is asserted on the emitted text, not on a helper, so a future writer that stops using `foldContentLines` fails the octet-length loop.',
    'The event body itself is untouched: `escapeIcsText`, the alarm durations and the UID hash are the same calls as before, which keeps every existing export byte-identical apart from folding and stamps.',
    'Both builders fold through the one engine helper. A local copy in either file is exactly how the first fix landed on the builder with no production caller; the shipped-path test fails if `calendarExport.ts` stops folding, and the engine test fails if the helper splits a code point.',
  ],
};
