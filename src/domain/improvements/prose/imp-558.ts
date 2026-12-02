/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-558, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for the knowledge-base pass: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders these words without them riding in
 * the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_558: ImprovementProse = {
  summary:
    'Added `KNOWLEDGE_BASE.md` (one rendered map for a human reader and an assistant), nine chapters under `docs/knowledge/`, and `scripts/knowledge-base.ts` with `knowledge:write` / `verify:knowledge-base`. The render splices live facts into the chapters at `<!-- KB:GENERATED:NAME -->` markers: repository footprint, route table, SQLite table list, every dependency with its purpose and reach, the npm script inventory, the gate chain, the module split and the newest dated ledger entries. The gate re-renders in memory and fails when the committed file differs, when a chapter lacks `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS`, or when a declared dependency or SQLite table has no written purpose; it is wired into `verify:gates` and `ci.yml`. The route table now also carries `DEEP_LINKABLE_ROUTE_NAMES` and `MODULE_STATUS`, because `?route=crm` lands on the dashboard while `?route=herd` opens, and nothing in the table used to say why. The same pass opened the dev server in a real browser and found it served every screen unstyled: `stubViteHmrClientPlugin` replaces `/@vite/client`, and every dev CSS import injects its sheet through `updateStyle` from that module, which the stub had stubbed to a no-op. Production was unaffected because it links a real stylesheet. The stub now keeps a `Map` of `data-vite-dev-id` style elements and updates or removes them; a reload showed the dark paper-and-forest theme, Fraunces headings and Plus Jakarta body text, with zero console errors across twenty route loads at 1024 px and 390 px and no horizontal overflow.',
  userIntent:
    'Let a new reader (person or assistant) understand the whole project from one document that cannot quietly go stale, and let a developer trust that the preview they are styling is the app they will ship.',
  restorePlaybook: [
    'The prose is the source: edit `docs/knowledge/*.md`, then run `npm run knowledge:write`. Never hand-edit `KNOWLEDGE_BASE.md`; `verify:knowledge-base` compares the render byte for byte and names the missing purpose when a dependency or SQLite table is new.',
    'A new chapter must be added to `CHAPTERS` in `scripts/knowledge-base.ts`, carry both audience halves (Part 1 first) and be indexed in `docs/README.md`; `audit:docs --check` also requires that index entry.',
    'Keep generated facts generated. If a number can drift with the tree (a count, a route, a table, a script), add a generator and a marker rather than writing the number into prose; a hand-copied count is the one kind of fact this gate cannot catch.',
    'The dev HMR stub must keep `updateStyle` and `removeStyle` real even though HMR is off: CSS injection in dev is part of Vite\'s module contract, not a hot-update feature. The forbidden-substring invariant fails the build if they become no-ops again.',
    'When evaluating the front end, inspect the authenticated preview origin from `cloud_show_dev_server` (the raw `*-3006.agent37.app` host answers 401), and remember the first visit to a heavy route compiles hundreds of modules: Import/Export took over five seconds before it replaced its loading line.',
  ],
};
