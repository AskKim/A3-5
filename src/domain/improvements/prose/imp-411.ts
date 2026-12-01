/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-411, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_411: ImprovementProse = {
  summary:
    'Re-importing this app\u2019s own HerdBoss transfer bundle reported "Detected 42 record(s) with parent sex mismatch" on a 161-animal herd, and the warning was real: every rabbit came back with sex Unknown, so each one with a sire or dam then failed the parent-sex rule. The export was never at fault \u2014 `animals.csv` carries a `Sex` column and the sample herd is internally consistent (zero mismatches across all 1,988 seeded animals). The loss happened in the classifier: the bundle includes `pedigree_links.csv`, and its rule used `\\bpedigree\\b`. An underscore is a word character in JavaScript, so the rule never matched the file name, the table fell through to the animals heuristic (it has `Name` and `Sire_ID`), and its 81 rows were parsed as a second herd. Those rows reuse the same `Animal_ID` values as the real animals, so they overwrote the full records in `animalsById` with sex-less copies. The pedigree rule now matches on separators instead of word boundaries, the link table classifies as `pedigree_links`, and a round trip preserves every animal\u2019s sex with no parent-sex flags.',
  userIntent:
    'A user who exports their herd and imports it back expects the herd to survive the trip. Landing in a workspace where every animal\u2019s sex is gone and 42 parent warnings are waiting is worse than a plain error, because the data looks imported and the damage is quiet \u2014 the export/import pair is the app\u2019s own advertised backup path.',
  restorePlaybook: [
    'Keep the pedigree rule\u2019s separator matching: any rule keyed on a word that can be followed by `_` (as in `pedigree_links`, `parent_links`) needs it, because `\\b` cannot see across an underscore.',
    'If a future table ever needs the animals heuristic and a link table classification both, prefer classifying it as the link table and letting it enrich the existing records rather than rebuilding them: a second pass over the same ids silently replaces richer data with a narrower row.',
    'Verify with the round trip, not the single table: `runExternalExporter(\'herdboss-transfer-bundle\', \u2026)` into `HerdBossImporter.parse` and then `analyzeWorkspaceAnimalConflicts` \u2014 a one-table fixture was exactly what hid this bug, since `animals.csv` alone parses correctly.',
  ],
};
