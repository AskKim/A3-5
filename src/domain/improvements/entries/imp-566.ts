/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The project now has one written map of itself that fails the checks when it falls behind the code, and the preview you develop in shows its real colours again.
 * PART 2 — FOR AI / DEVELOPERS: IMP-566, the knowledge base (`KNOWLEDGE_BASE.md`, `docs/knowledge/`, `scripts/knowledge-base.ts`) plus the dev-only CSS injection fix in the stub HMR client.
 *
 * The knowledge base renders nine hand-written chapters with live facts spliced in at
 * `<!-- KB:GENERATED:NAME -->` markers (dependencies, routes, SQLite tables, scripts, gates, module
 * split, newest ledger entries). `npm run verify:knowledge-base` re-renders in memory and fails when
 * the committed render differs, so a new dependency, route, table or script cannot silently outdate
 * it. The generator also fails when a chapter lacks either audience half, or when a declared
 * dependency / SQLite table has no written purpose.
 *
 * The same pass found that `npm run dev` served the whole app unstyled: `stubViteHmrClientPlugin`
 * replaces `/@vite/client`, and every dev CSS import injects its sheet through that module's
 * `updateStyle`. The stub had made `updateStyle`/`removeStyle` no-ops, so the styles never reached
 * the document while the production build (which links a real stylesheet) was fine. The stub now
 * keeps a `Map` of injected `<style data-vite-dev-id>` elements and updates/removes them, which is
 * the only HMR behaviour the dev preview actually needs.
 *
 * Route rows in the generated table now carry the deep-link allowlist and the `MODULE_STATUS` word,
 * because a reader could not tell why `?route=crm` lands on the dashboard while `?route=herd` opens.
 */
import type { ImprovementEntry } from '../types';

export const IMP_566: ImprovementEntry = {
  id: 'IMP-566',
  claimToken: '376dd037-9918-49f1-b3a0-244d47d8b0cb',
  title: 'The Project Describes Itself, and the Dev Preview Is Styled',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'vite.config.ts',
    'scripts/knowledge-base.ts',
    'KNOWLEDGE_BASE.md',
    'docs/knowledge/02-frontend.md',
    'docs/knowledge/09-evaluation-and-review.md',
    'src/domain/improvements/entries/imp-566.ts',
    'src/domain/improvements/prose/imp-566.ts',
    'src/domain/improvements/claims/IMP-566.json',
  ],
  invariants: [
    {
      // The stub text moved out of the plugin and into this module, so the served string and the
      // tested one cannot drift; the behaviour it pins is unchanged.
      filePath: 'src/app/devHmrClientStub.ts',
      requiredSubstrings: [
        'export const updateStyle = (id, content) => {',
        "el.setAttribute('data-vite-dev-id', id);",
        'styleElements.set(id, el);',
      ],
      forbiddenSubstrings: ['export const updateStyle = noop;'],
    },
    {
      filePath: 'scripts/knowledge-base.ts',
      requiredSubstrings: [
        'DEEP_LINKABLE_ROUTE_NAMES',
        'MODULE_STATUS',
        'verify:knowledge-base',
      ],
    },
    {
      filePath: 'docs/knowledge/09-evaluation-and-review.md',
      requiredSubstrings: ['PART 1 — FOR HUMANS', 'PART 2 — FOR AI / DEVELOPERS'],
    },
  ],
};
