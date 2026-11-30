/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-342 (S4 of handoff-repo-ergonomics, the closing slice). Registered
 * through `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_342: ImprovementEntry = {
  id: 'IMP-342',
  title: 'Boot Relock, Handoff Index, Generated Inventory Counts and Sweep Hygiene: the S4 Tools',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  summary:
    'Adds the four small tools S4 closes with. `npm run relock:boot` names the boot-locked file whose bytes changed, prints the old and new SHA-256 and, with `--write`, pins it in `BOOT_ENTRY_LOCK_CHECKSUMS` and in the inventory, replacing a hand-hash-and-paste step every sanctioned boot edit needed. `npm run handoff:list` prints each open plan as title, next action, last-touching commit and blocker, so a new chat resumes without reading long YAMLs; `plans:claim list` stays the hold/heartbeat view. `verify:inventory` compares every count in `EXTRACTION_INVENTORY.md` with `moduleCatalog` and fails on a stale bullet, repairing a header that said 121 files / 32 engine / 89 domain against a tree of 158 / 34 / 124, plus stale entry bullets for deleted modules and a §3 bullet for a deleted facade. `verify:sweep-hygiene` refuses a fixed `/tmp/<name>` in `scripts/` and a `.nvmrc` that disagrees with `engines.node`.',
  userIntent:
    'Remove the four manual steps the plan named, each of which had already produced a wrong number in the repo, and make their rules gates instead of prose.',
  files: [
    'scripts/relock-boot.ts',
    'scripts/handoff-list.ts',
    'scripts/verify-inventory.ts',
    'scripts/verify-sweep-hygiene.ts',
    'scripts/README.md',
    'package.json',
    '.github/workflows/ci.yml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: [
        '"relock:boot"',
        '"handoff:list"',
        '"verify:inventory"',
        '"verify:sweep-hygiene"',
        'npm run verify:inventory',
        'npm run verify:sweep-hygiene',
      ],
      rationale:
        'The two gates must stay in the chain they police, and the two tools are reached by the names the docs give; `verify:sweep-parity` refuses a chain gate CI never runs, so the ci.yml half is enforced beside this.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:inventory', 'npm run verify:sweep-hygiene'],
      rationale:
        'CI runs both gates, so a stale inventory count or a fixed /tmp path fails a pull request rather than a sweep nobody repeats.',
    },
    {
      filePath: 'scripts/verify-inventory.ts',
      requiredSubstrings: ['buildModuleCatalog', 'Non-Test Files', '--write'],
      rationale:
        'The counts come from the catalog that already feeds MODULES.md; a re-typed number is the drift this gate exists to catch.',
    },
    {
      filePath: 'scripts/relock-boot.ts',
      requiredSubstrings: ['BOOT_ENTRY_LOCK_CHECKSUMS', '--write'],
      rationale:
        'Read-only by default and opt-in to write, so a stale hash is reported with its replacement instead of being silently pinned.',
    },
    {
      filePath: 'scripts/verify-sweep-hygiene.ts',
      requiredSubstrings: ['mkdtemp', 'engines.node'],
      rationale:
        'A named /tmp file is what made one sweep report another process result, and the Node range is what CI and the package must agree on.',
    },
  ],
  restorePlaybook: [
    'Ranked follow-ups this handoff handed off (in order of value per run): (1) LEGACY REGISTRY EMIGRATION — move the ~230 entries out of `registry-part-01..05` into `entries/`, one gate run per part, with a decision per entry about its inline rationales; wait until the per-entry write path has been stable for a release. (2) LAZY REGISTRY PROSE — prose is 338 KiB of 1,020 KiB of registry source (33%), so move `summary`, `userIntent` and `restorePlaybook` behind a lazily resolved per-id module, but change the synchronous ledger render first, because that is the blocker. (3) SUITE ISOLATION — `isolate: false` measured 126s against 185s with 16 of 228 files red on shared module state (fake-indexeddb, module singletons, timers); triage file by file before it ships. (4) PARSED STRUCTURAL GATES — convert the old substring-token guards to parsed assertions with a new `requiredCommands` invariant kind, writing the Pages and release wiring ones around the rule that those files are never edited. (5) INVENTORY NARRATIVE — the counts are generated now, but the classification sections are still hand-written; decide whether the narrative stays hand-maintained before generating more of it.',
    'Not started and deliberately not planned in detail: publishing the extracted package, the starter template, and the sql.js to sqlite-wasm OPFS swap. They live in `handoff-engine-extraction.yaml`; this plan only made pursuing them cheaper.',
    'After a sanctioned boot edit: `npm run relock:boot` to see the new hash, `npm run relock:boot -- --write` to pin it in both places, then `npm run build && npm run verify:chunks`.',
    'After moving or deleting a module: `npx tsx scripts/verify-inventory.ts --write` rewrites the counts, but the gate still fails until the section bullet is added or deleted — the list is what the count is counted from.',
    'When picking up a plan: `npm run handoff:list` for title, next action, last commit and blocker; `npm run plans:claim -- list` for who holds what and how stale the heartbeat is.',
  ],
  decidedOn: '2026-11-30',
  claimToken: '0b3c21f6-42f9-47d0-a7bc-486a18ed11dd',
};
