/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-194, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_194: ImprovementProse = {
  summary: '`prompts/preflight/*` moved into `prompts/preflight/uni/*` (launcher, release runner, wiring guide, readme, human-review guide, config, schemas, shell exporters, `manifest/`, `scripts/`, `templates/`), and `run-uni/` inside it became `run/`. The move is mechanical but every path that named the old tree moved with it: the generator root and lint root (`prompts/preflight/uni`), `run/` for the step folder and its `read/` mates, manifest step `file` values (`run/audit.md`), launcher/release/wiring/clean-template renderings, `package.json` preflight scripts, `.github/workflows/preflight.yml`, the matcher in `vite.config.ts` (already recursive), the catalogue paths and curated descriptions, the ledger entries, `AGENTS.md`, the workflows guide and the prompt-registry invariants. Regenerated with `npm run preflight:gen -- --write` and verified by `npm run preflight:lint`. The Prompts Directory rule did not become "include the whole preflight folder": it still lists prompts only, so `run/`, the launcher, release runner and human-review guide appear, while `read/`, `templates/`, `scripts/`, `manifest/`, `*-readme.md`, `*-wiring.md` and `*.schema.json.md` stay out — 29 entries, now with the `uni/` paths.',
  userIntent: 'The preflight had grown into a pile of loose files, step prompts, readmes, scripts, schemas and a template sitting directly in `prompts/preflight/`, mixed in with the prompts folder itself. One folder holding one `uni` kit makes the boundary obvious: everything a sweep needs is inside `uni/`, and the step prompts live in a folder actually called `run`.',
  restorePlaybook: [
    'Move the whole tree back together, never a piece: `prompts/preflight/uni/*` is one kit and every script path is written against it.',
    'After any move, run `npm run preflight:gen -- --write` (regenerates launcher, release runner, wiring, clean template), then `npm run preflight:lint`, then `npm run regen:ledgers`.',
    '`package.json` preflight scripts, `.github/workflows/preflight.yml` and `AGENTS.md` each name the tree explicitly — they are the three places that break silently outside the linter.',
    'Do not turn the Prompts Directory into "everything under preflight": the exclusion rules are what keep readmes, the clean template and the JSON schema doc from being listed as prompts.',
  ],
};
