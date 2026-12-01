/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-209, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_209: ImprovementProse = {
  summary: '`src/domain/supportBundle.ts` now exports `redactSensitiveText` and `redactDiagnosticEntry`, and both the text report and the logs JSON are built from one `buildRedactedContext`, so the two members cannot drift apart. Rules: e-mail addresses; `file://` URLs; POSIX absolute paths under the roots a browser or Android app actually reports (`/Users`, `/home`, `/data`, `/storage`, `/var`, `/tmp`, `/private`, `/opt`, `/mnt`, `/media`, `/sdcard`, `/Volumes`); Windows drive paths; telephone numbers in their separator-bearing forms; and `passphrase|password|passcode|secret|token|api key` assignments in `key=value`, `key: value`, quoted-JSON and colon-JSON shapes. Entry fields, the route, and the barn/breeder/species names in the app-state summary are redacted; ids, levels, timing, byte sizes and the app’s own `supportEmail` are deliberately kept, so the bundle still reads as evidence. The opt-in `pedigree-backup.json` copy is the user’s own export and is left intact — the contract is about `diagnostics/`. Two defects the first cut had, both caught by the new spec: a 13-digit epoch id matched as a 3-digit “country code” plus 3+3+4 digits, so the phone rule now requires separators and plain digit runs stay untouched; and `(555) 123-4567` has only 3+4 digits after the bracketed area code, which the separator rule alone missed, so a dedicated parens rule handles it. Ten cases: five on the bundle as the recipient receives it (both ZIP members opened and scanned for every raw value, with a survivor case pinning the timestamp, route, `Errors/Fatal` header and a 13-digit id), five on ring-buffer retention (60-entry cap across 65 writes, trim-to-one when the first write is refused with exactly one retry, emergency-session fallback when every local write is refused, write-time eviction of a 9-day-old entry, and an explicit prune of a pre-seeded ring confirmed through `listDiagnosticLogs`). Measured over the five diagnostic/pwa-adjacent suites: `supportBundle.ts` 83.78% → 91.89% statements, 55.69% → 69.62% branches; `crashLogger.ts` 78.0% → 79.52% statements, 60.5% → 61.89% branches. Not asserted: the 500-entry IndexedDB cap inside `pruneExpiredDiagnosticLogs`, which needs a full fake-IndexedDB harness rather than a stub.',
  userIntent: 'The support bundle is built to be e-mailed to a maintainer, but the only scrubbing on the way out was base64-image removal and truncation. A log line carrying a breeder’s e-mail, a phone number, an absolute folder path or a passphrase typed into a form went into the bundle verbatim — and the screens encourage settings-adjacent troubleshooting, which is exactly where those values are typed.',
  restorePlaybook: [
    'Redaction is export-only: the in-app log keeps full detail so the diagnostics screen still shows what happened. Do not move these rules into `logDiagnosticEvent`, which would make the app unhelpful to the person holding the phone.',
    'Order matters — paths are replaced before phones, so digit runs inside a path can never be read as a number to call. A new rule goes before the phone rules and needs a case that asserts both its marker and a survivor.',
    'Do not redact the app’s own `supportEmail`, ids, ISO timestamps or byte sizes: a bundle that ate the timestamp is worse than one with a stray word in it, and reviewers reject them.',
    'The retention constants live in `crashLogger.ts` (`MAX_RING_ENTRIES` 60, `MAX_IDB_ENTRIES` 500, 7-day default from `getDiagnosticConfig()`). Changing one needs the cap and prune cases updated in the same commit.',
  ],
};
