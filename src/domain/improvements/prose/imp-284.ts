/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-284, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_284: ImprovementProse = {
  summary: '`npm run verify:pages-publication` reads `.github/workflows/deploy-pages.yml` and fails when it loses `oven-sh/setup-bun@v2`, the Bun install/build/site-identity commands, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`, the `pages: write` permission or the manual `workflow_dispatch` trigger; when any automatic push trigger appears (AI Studio codes on `main`; `release` publishes only on a manual press), or `actions/setup-node`, npm/npx, yarn/pnpm or the site-identity gate through bare Node replaces Bun; or when a `bun run <script>` names a script `package.json` no longer defines. It runs in the `npm run verify` umbrella and as its own `ci.yml` step, so a rename or cleanup that would break the live deploy fails before merge.',
  userIntent: 'In the home repository this code publishes the live Pages site on `release`, and `deploy-pages.yml` is Bun-only because an npm/Node switch broke Pages builds before. The rule existed only as a comment in the workflow and as prose in `AGENTS.md`, so a tidy-up could drop the Bun step or swap the toolchain with every other gate still green.',
  restorePlaybook: [
    'Keep Bun and the three Pages actions in `deploy-pages.yml`; if Pages ever moves to Actions-only permanently, change the workflow and this gate together in a request that names them.',
    'Never modernise the Pages path to npm/Node - that switch is what broke Pages builds before.',
  ],
};
