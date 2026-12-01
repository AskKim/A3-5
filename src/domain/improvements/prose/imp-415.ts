/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-415, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_415: ImprovementProse = {
  summary:
    '`verify:agent-config` gains three checks and one invariant. (1e) Any file the gate trusts — the eight platform files, the three close-out prompts, the three binding documents and every `prompts/*.md` — fails on a merge-conflict marker, reporting `path:line`, because a conflicted rule file holds both sides of a disagreement no platform can resolve and every needle check passes anyway: the markers arrive with the text they surround. On 2026-12-01 four files (`.clinerules`, `.windsurfrules`, `.roorules`, `.cursor/rules/project.mdc`) reached `main` carrying `<<<<<<< HEAD` blocks and this gate stayed green. (1d) `prompts/README.md` is new and gated by `RULES_INDEX`: it names `master_system_prompt.md` as the binding file, marks the three `_old_` copies and the sibling task prompts as archival, and therefore answers the question four identically named files could not. A new `rules-load` invariant requires `npm run rules:load` in all eight platform files, so the dirty-tree check added earlier can no longer fail a platform whose own file never taught the command. `rules:load` prints a nine-line `CORE` of the rules that bite in the first few tool calls before it prints the protocol, and labels it a summary rather than a substitute.',
  userIntent:
    'The owner asked what had allowed a session to work for hundreds of tool calls without opening `prompts/master_system_prompt.md`, and then pointed out that the gate built in response never touched three of the reasons given: nothing marked the file as binding among its own superseded copies, sixty-eight kilobytes of rules is a reason to skip reading them, and a gate that reads for keywords cannot tell a document from two documents stapled together. The last one was not hypothetical — the landing that added the gate left conflict markers in four platform rule files, and the gate called them green.',
  restorePlaybook: [
    'Never resolve a rule-file conflict by keeping one side: the sides are usually bullets that both belong (`Landing Authority` and `Release Are Owner-Only` are not alternatives). Reconcile to the union, then re-run `verify:agent-config`.',
    'Keep the marker sweep over every path the gate reads, not just the eight platform files: the archive-and-close-out paths are the ones nothing else parses.',
    'Keep `CORE` a summary with the documents named. If it grows into a fourth rulebook, the folder has the same problem the index was written to solve.',
    'Do not add `prompts/README.md` to `RULES_CHAIN`: that list feeds the rules receipt, and the index is not one of the loaded documents — a fourth receipt entry fails every session that ran `rules:load` before the index existed.',
    'When a platform file is added, it inherits every invariant including `rules-load`; add the command line in the same commit or the gate fails with a message naming the file.',
  ],
};
