/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-188, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_188: ImprovementProse = {
  summary: 'Adds Track B item 0 to `prompts/preflight/uni/run/core-hygiene.md`: the repository declares its own author identity in `package.json` `author`, and that declared identity is deliberate public attribution rather than PII, so it must not be flagged, anonymized or stripped from the git config, commit authors, trailer lines or the docs that cite it, and the remediation phase may not rewrite existing authorship. `@users.noreply.github.com` is GitHub\'s privacy relay, so no private mailbox is exposed. The carve-out is expressed as a field reference, never as a name, so the same prompt stays correct in a repository with a different owner. The exemption is scoped to the repository\'s own declared author: third-party names, addresses and handles stay in scope. Preflight does not restate it: those steps point at this prompt instead (IMP-190), so the exemption is written once, and PRM-008\'s invariants require both the exemption and the `package.json` `author` reference, so restoring the prompt cannot silently drop either.',
  userIntent: 'The hygiene and preflight checks require every human name, email and personal handle to be scrubbed, but the repository has to author its own commits as somebody: a future audit following `core-hygiene.md` Track B literally would redact the maintainer identity, rewrite authorship, or report the owner as a PII finding, and hardcoding one maintainer inside a reusable prompt would make every other repository exempt the wrong person.',
  restorePlaybook: [
    'The identity lives in `package.json` `author` and nowhere else. The prompts and preflight steps reference the field, so a change of maintainer is one metadata edit, never a prompt rewrite.',
    'Never restore a literal name into the prompt: it is reused across repositories, and a hardcoded maintainer would exempt the wrong person while looking correct here.',
    'Never satisfy a PII finding by editing commit authorship or the local git config — the exemption exists precisely so attribution survives an audit.',
    'The carve-out is repeated in three preflight files because each one is read on its own; if the exemption wording changes, update `core-hygiene.md` and all three together.',
  ],
};
