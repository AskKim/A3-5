/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rebuilds the list the Admin Workflows page shows from the real workflow
 * files, so the page cannot describe a workflow that was renamed or deleted. Run it with
 * `npm run workflows:write` after adding, renaming or re-annotating a workflow. Run
 * `npm run verify:workflows-catalog` to check the committed page without vitest: it exits 1 and
 * names `npm run workflows:write` when the page is stale.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Generator and gate for `src/app/adminWorkflows.ts`. Reads `.github/workflows/*.yml` through
 * `scripts/lib/workflowCatalog.ts`, writes the entries as committed data the browser can import
 * (the app cannot read the repo at runtime), and re-parses the same files to decide freshness.
 * `src/app/__tests__/adminWorkflowsCatalog.test.ts` uses the same comparison, so the drift test and
 * the gate have one definition of fresh.
 *
 * Usage: `tsx scripts/workflow-catalog.ts [--write | --gate]`. Without flags it prints the catalog.
 * `--gate` (npm script `verify:workflows-catalog`, in `scripts/gates.json`) never writes a file; it
 * exits 0 when fresh and 1 with the exact fix command when stale.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { WORKFLOW_GROUPS } from '../src/app/adminWorkflowCatalog';
import { ADMIN_WORKFLOWS } from '../src/app/adminWorkflows';
import {
  compareWorkflowCatalog,
  readWorkflowCatalog,
  renderWorkflowModule,
  WORKFLOW_CATALOG_TARGET,
} from './lib/workflowCatalog';

const entries = readWorkflowCatalog();
const rendered = renderWorkflowModule(entries);

if (process.argv.includes('--write')) {
  if (process.env.A35_BASELINE_WRITE !== '1') {
    console.error('[workflow-catalog] FAIL — baseline was not rewritten: --write requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
    process.exit(1);
  }
  writeFileSync(WORKFLOW_CATALOG_TARGET, rendered, 'utf8');
  console.log(
    `[workflows:write] Wrote src/app/adminWorkflows.ts (${entries.length} workflows, ${WORKFLOW_GROUPS.length} group slots).`
  );
} else if (process.argv.includes('--gate')) {
  const problems = compareWorkflowCatalog(ADMIN_WORKFLOWS, entries);
  const committedText = readFileSync(WORKFLOW_CATALOG_TARGET, 'utf8');
  if (committedText !== rendered) {
    problems.push('src/app/adminWorkflows.ts text differs from what the generator would write');
  }
  if (problems.length > 0) {
    console.error('[workflows-catalog] FAIL — src/app/adminWorkflows.ts is stale:');
    for (const problem of problems) console.error(`[workflows-catalog]   ${problem}`);
    console.error('[workflows-catalog] Fix: npm run workflows:write');
    process.exitCode = 1;
  } else {
    console.log(
      `[workflows-catalog] PASS — src/app/adminWorkflows.ts matches .github/workflows (${entries.length} workflows).`
    );
  }
} else {
  process.stdout.write(rendered);
}
