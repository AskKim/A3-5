/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-193, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_193: ImprovementProse = {
  summary: 'The catalog is now path-aware: entries keep their `relativePath` (`prompts/preflight/uni/run/audit.md`) instead of collapsing to a bare filename, so two files with the same name cannot collide and the screen can say where a prompt lives. `isCataloguedPromptPath` decides what counts as a prompt — everything `.md` under `/prompts`, minus the `read/`, `templates/`, `scripts/` and `manifest/` companions, `*-readme.md`, `*-wiring.md` and `*.schema.json.md` — and the same rule now drives the bundled `import.meta.glob` and the Vite disk scanner, which both walk the tree recursively. Preflight steps read well without hand-written copy because summaries fall back to the `- **Purpose:**` line or the `> **Part 1 — For A Human**` brief (skipping HTML comment blocks and metadata headers), and `whenToUse` names the `Step ID` and its track; the launcher, release runner and human-review guide get curated descriptions. 31 entries: 7 root prompts, 21 step prompts and 3 preflight runners/doc-prompts; the audit reports under `reports/` are excluded, because a step writes them rather than running them.',
  userIntent: 'The Prompts Directory exists to show what prompts this repository has, but it only globbed the top level of `/prompts`. Every preflight step prompt lives under `prompts/preflight/uni/`, so twenty-two working prompts were invisible on that screen — including the hygiene step that had just moved there.',
  restorePlaybook: [
    'Keep the glob recursive and keep `isCataloguedPromptPath` as the single selection rule. Widening or narrowing one without the other is how the screen and the disk scan start disagreeing.',
    'The readmes (`read/`, `*-readme.md`), the pristine launcher template and the JSON schema doc are excluded on purpose: they are documentation companions, and listing them would show one preflight step three times.',
    'A new prompt added under `prompts/preflight/uni/` needs no code change — it appears on the next build or Force Refresh. Only the inventory test needs the new path added.',
    'If a new preflight file deserves better copy than the fallback, add a `CURATED_PROMPT_DESCRIPTIONS` entry keyed by its full `relativePath` (`prompts/preflight/uni/…`).',
  ],
};
