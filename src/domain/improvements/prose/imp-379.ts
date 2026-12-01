/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-379, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_379: ImprovementProse = {
  summary:
    'Moves the three prose fields (`summary`, `userIntent`, `restorePlaybook`) out of the 52 `entries/imp-NNN.ts` modules into one `improvements/prose/imp-NNN.ts` each, behind a generated `prose/index.ts` that `loadImprovementsProse()` dynamic-imports — so the ledger still renders every word while the strings leave the data chunk. `ImprovementEntry` now types all three as optional, `inlineProse()` covers the frozen parts that still carry theirs until S3 and S4, and both Node scripts resolve the same map (`regen-ledgers` and `verify-improvements` pass it to the synchronous renderers). `regen:entries` now also generates and drift-checks the prose index, and `verify:entries` fails on a prose module with no entry behind it or an entry that still keeps a prose field inline. The 52-entry `IMPROVEMENTS.md` render was byte-identical before the entry itself was added; the three consumers (`DiagnosticsAndSupportPanel` download, copy and recovery JSON) read `entry.summary` through the loaded map instead of the entry. S3 then moved the same three fields out of the frozen `registry-part-01.ts` and `registry-part-02.ts` (all 34 legacy entries, IMP-001…IMP-034) into the same prose folder, keeping ids, titles, files and invariants untouched and the 367-entry ledger byte-identical; `verify:entries` now accepts a prose module that backs a frozen-part id, and the parts themselves are guarded against an inline field coming back. S4 repeated it for the remaining frozen parts (`registry-part-03`…`-05`, IMP-035…IMP-308, 274 entries), so every one of the 368 entries is now prose-free in source and the registry data chunk carries ids, titles, files and invariants only; the frozen parts still own their ids and order, and the ledger again rendered byte-identical. Measured on the build: the `improvement-registry` data chunk fell from 1,076 KiB to 970 KiB, and to 506 KiB once the frozen parts followed, and to 479 KiB after a fresh-eyes pass found eleven later entries still carrying a duplicate inline copy beside their prose module, paid for by one boot chunk (Vite\'s shared preload helper, boot 1,228 → 1,229 KiB), and the cycle baseline was re-recorded around that helper — which re-pointed IMP-298\'s pinned allowlist row to the surviving cycle shape.',
  userIntent:
    'The registry payload grows with every entry because prose is the bulk of it. Establish the seam in S1, then move the per-file entries first so the pattern — and the gate that proves the ledger did not change — is settled before the five frozen legacy parts are codemodded. A fresh-eyes pass then closed the last hole: eleven later entries kept a duplicate copy of prose they also had a module for, because the inline check matched two-space keys and those were written with four, so the check is indentation-agnostic now and the duplicates are gone. Moving the prose made `ledger-prose` the largest chunk, which quietly turned `largestChunkKiB` into a prose measurement, so the gate declares it a data chunk beside the registry: both are excluded from the code ceiling, each has a ceiling derived from the source that renders into it, and the entry chunk stays bounded by the boot-closure budget.',
  restorePlaybook: [
    'Restore the dynamic import: `loadImprovementsProse()` must read `./improvements/prose`, which is what keeps prose out of the data chunk; a static import there puts it back.',
    'Re-add the gate rather than the data: `scripts/registry-entries.ts` fails on inline prose and on a stale `prose/index.ts`, so a missing prose module is a failed check, not a silent empty ledger block.',
    'Keep `ImprovementEntry` prose optional and render through `prose?.[entry.id] ?? inlineProse(entry)`; making the fields required again forces prose back onto every entry module.',
  ],
};
