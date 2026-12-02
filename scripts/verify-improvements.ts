/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the improvement registry still holds together and that IMPROVEMENTS.md matches it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Automated CLI Drift Verifier (`scripts/verify-improvements.ts`).
 *
 * Reads all tracked files from disk and runs `evaluateImprovementInvariants` from
 * `src/domain/improvementRegistry.ts`. Exits non-zero if a GitHub sync or merge
 * accidentally removed or reverted any logged improvement.
 */

import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  evaluateImprovementInvariants,
  findImprovementIdViolations,
  findImprovementLedgerOptInViolations,
  findDuplicateInvariants,
  findImprovementLedgerPinViolations,
  formatImprovementsMarkdown,
  IMPROVEMENTS_REGISTRY,
  loadImprovementsProse,
} from '../src/domain/improvementRegistry';
import { auditGranularity } from '../src/domain/improvements/granularity';
import {
  collectUsedRationaleKeys,
  evaluateRegistryBudget,
  type RegistryBudget,
  type RegistryBudgetMeasures,
} from '../src/domain/improvements/registryBudget';
import { INVARIANT_RATIONALES } from '../src/domain/improvements/rationales';
import { evaluateLedgerContract, evaluateLedgerFreshness } from '../src/domain/ledgerContract';

const LEDGER_PATH = 'IMPROVEMENTS.md';
const REGISTRY_DIR = 'src/domain/improvements';
const BUDGET_PATH = 'src/domain/improvements/budget.json';
const WRITE_BUDGET = process.argv.includes('--write-budget');

/**
 * Measures the eager registry payload and the ledger, exactly what the budget caps.
 *
 * Entry modules and the frozen parts are the eager payload; `prose/`, `rationales.ts` and
 * `claims/` are lazy or operational and are deliberately not counted.
 */
async function measureRegistryBudget(
  rootDir: string,
  rationales: typeof INVARIANT_RATIONALES
): Promise<RegistryBudgetMeasures> {
  const registryDir = resolve(rootDir, REGISTRY_DIR);
  let eagerBytes = 0;

  for (const file of await readdir(resolve(registryDir, 'entries'))) {
    if (!file.endsWith('.ts') || file === 'index.ts') continue;
    eagerBytes += (await stat(resolve(registryDir, 'entries', file))).size;
  }
  for (const file of await readdir(registryDir)) {
    if (!/^registry-part-\d+\.ts$/.test(file)) continue;
    eagerBytes += (await stat(resolve(registryDir, file))).size;
  }

  let largestEntryBytes = 0;
  let inlineRationaleBytes = 0;
  for (const entry of IMPROVEMENTS_REGISTRY) {
    largestEntryBytes = Math.max(largestEntryBytes, JSON.stringify(entry).length);
    for (const invariant of entry.invariants) {
      if (!invariant.rationale) continue;
      inlineRationaleBytes += invariant.rationale.length;
    }
  }
  const used = collectUsedRationaleKeys(IMPROVEMENTS_REGISTRY);
  const deadRationaleKeys = Object.keys(rationales).filter((key) => !used.has(key)).length;
  const ledgerBytes = ledgerBytesOf(await readFile(resolve(rootDir, LEDGER_PATH), 'utf8'));

  return {
    entryCount: IMPROVEMENTS_REGISTRY.length,
    eagerBytes,
    largestEntryBytes,
    ledgerBytes,
    inlineRationaleBytes,
    deadRationaleKeys,
  };
}

/** The bytes the ledger occupies, which is its file size on disk (UTF-8, no BOM here). */
function ledgerBytesOf(markdown: string): number {
  return Buffer.byteLength(markdown, 'utf8');
}

async function main() {
  const rootDir = process.cwd();
  // Same lazy index the app loads; the render functions stay synchronous and take the map.
  const prose = await loadImprovementsProse();
  const uniquePaths = new Set<string>();

  for (const entry of IMPROVEMENTS_REGISTRY) {
    for (const inv of entry.invariants) {
      uniquePaths.add(inv.filePath.replace(/^\/+/, ''));
    }
  }

  const filesByPath: Record<string, string | undefined> = {};

  await Promise.all(
    Array.from(uniquePaths).map(async (relPath) => {
      try {
        filesByPath[relPath] = await readFile(resolve(rootDir, relPath), 'utf8');
      } catch {
        filesByPath[relPath] = undefined;
      }
    })
  );

  const report = evaluateImprovementInvariants(
    filesByPath,
    IMPROVEMENTS_REGISTRY,
    INVARIANT_RATIONALES,
    prose
  );
  const optInViolations = [
    ...findImprovementLedgerOptInViolations(IMPROVEMENTS_REGISTRY),
    ...findImprovementLedgerPinViolations(IMPROVEMENTS_REGISTRY),
  ];
  const idViolations = findImprovementIdViolations(IMPROVEMENTS_REGISTRY);

  console.log(
    `[verify:improvements] Checked ${report.totalEntries} improvements across ${report.totalFilesChecked} files.`
  );

  let ledgerMarkdown: string | undefined;
  try {
    ledgerMarkdown = await readFile(resolve(rootDir, LEDGER_PATH), 'utf8');
  } catch {
    ledgerMarkdown = undefined;
  }
  const ledgerReport = evaluateLedgerContract(ledgerMarkdown ?? '', 'improvements');
  const ledgerViolations = [
    ...(ledgerMarkdown === undefined
      ? [{ heading: LEDGER_PATH, issue: `ledger file is missing from ${rootDir}` }]
      : []),
    ...ledgerReport.violations,
  ];

  const freshnessViolations =
    ledgerMarkdown === undefined
      ? []
      : evaluateLedgerFreshness(
          ledgerMarkdown,
          formatImprovementsMarkdown(undefined, INVARIANT_RATIONALES, prose)
        );

  const budget = JSON.parse(await readFile(resolve(rootDir, BUDGET_PATH), 'utf8')) as RegistryBudget;
  const measures = await measureRegistryBudget(rootDir, INVARIANT_RATIONALES);
  const budgetViolations = evaluateRegistryBudget(measures, budget);
  if (WRITE_BUDGET) {
    const recorded: RegistryBudget = {
      recordedEntryCount: measures.entryCount,
      eagerBytesAtRecord: measures.eagerBytes,
      eagerBytesPerExtraEntry: budget.eagerBytesPerExtraEntry,
      largestEntryBytes: measures.largestEntryBytes,
      ledgerBytesAtRecord: measures.ledgerBytes,
      ledgerBytesPerExtraEntry: budget.ledgerBytesPerExtraEntry,
      inlineRationaleBytes: measures.inlineRationaleBytes,
      deadRationaleKeys: measures.deadRationaleKeys,
    };
    await writeFile(resolve(rootDir, BUDGET_PATH), `${JSON.stringify(recorded, null, 2)}\n`);
    console.log(`[verify:improvements] Budget re-recorded from the measured tree in ${BUDGET_PATH}.`);
  } else {
    console.log(
      `[verify:improvements] Registry budget: ${measures.entryCount} entries, ${measures.eagerBytes} B eager, largest entry ${measures.largestEntryBytes} B, ledger ${measures.ledgerBytes} B, ${measures.inlineRationaleBytes} B inline rationale, ${measures.deadRationaleKeys} dead rationale key(s).`
    );
  }

  const granularity = auditGranularity(IMPROVEMENTS_REGISTRY, {
    today: new Date().toISOString().slice(0, 10),
  });
  if (granularity.todayCount === 0) {
    console.log('[verify:improvements] Granularity: no entries are dated today, so there is nothing to fold.');
  } else if (granularity.warnings.length === 0) {
    console.log(
      `[verify:improvements] Granularity: ${granularity.todayCount} entr${
        granularity.todayCount === 1 ? 'y' : 'ies'
      } dated ${granularity.today}, none a slice of an entry already logged.`
    );
  } else {
    console.log(
      `[verify:improvements] Granularity (advisory — never fails the gate): ${granularity.todayCount} entries dated ${granularity.today}.`
    );
    for (const warning of granularity.warnings) {
      console.log(`  - [${warning.entryId}] ${warning.title}: ${warning.issue}`);
    }
    if (granularity.omitted > 0) {
      console.log(`  …and ${granularity.omitted} more of the same kind.`);
    }
  }

  if (
    report.ok &&
    ledgerViolations.length === 0 &&
    optInViolations.length === 0 &&
    idViolations.length === 0 &&
    freshnessViolations.length === 0 &&
    budgetViolations.length === 0
  ) {
    const duplicates = findDuplicateInvariants(IMPROVEMENTS_REGISTRY);
    if (duplicates.length > 0) {
      const sharedInvariants = duplicates.reduce((sum, d) => sum + d.entryIds.length - 1, 0);
      console.log(
        `[verify:improvements] ${duplicates.length} invariant definition(s) are pinned by more than one entry (${sharedInvariants} repeated check(s)); each is evaluated once and reported against every owner.`
      );
    }
    console.log(
      `[verify:improvements] PASS — all ${report.passedCount}/${report.totalEntries} tracked improvements are intact.`
    );
    console.log(
      `[verify:improvements] Ledger contract: ${LEDGER_PATH} header intact, ${ledgerReport.contractEntries} contract-shaped entr${
        ledgerReport.contractEntries === 1 ? 'y' : 'ies'
      }, ${ledgerReport.totalEntries - ledgerReport.contractEntries} grandfathered.`
    );
    console.log(
      `[verify:improvements] Ledger freshness: ${LEDGER_PATH} matches a fresh render of src/domain/improvementRegistry.ts (${ledgerReport.totalEntries} entries).`
    );
    process.exit(0);
  }

  if (report.violations.length > 0) {
    console.error(
      `[verify:improvements] FAIL — detected ${report.violations.length} drift violation(s):`
    );
    for (const v of report.violations) {
      console.error(`\n  [${v.entryId}] ${v.title}`);
      console.error(`    File: ${v.filePath}`);
      console.error(`    Issue: ${v.issue}`);
      console.error('    Restore Playbook:');
      v.restorePlaybook.forEach((step, idx) => {
        console.error(`      ${idx + 1}. ${step}`);
      });
    }
  }

  if (ledgerViolations.length > 0) {
    console.error(
      `[verify:improvements] FAIL — ${ledgerViolations.length} append-only ledger contract violation(s) in ${LEDGER_PATH}:`
    );
    for (const v of ledgerViolations) {
      console.error(`  - ${v.heading}: ${v.issue}`);
    }
    console.error(
      '    Restore the header from `formatLedgerHeader(\'improvements\')` in src/domain/ledgerContract.ts and shape new entries as documented there.'
    );
  }

  if (optInViolations.length > 0) {
    console.error(
      `[verify:improvements] FAIL — ${optInViolations.length} improvement ledger opt-in violation${
        optInViolations.length === 1 ? '' : 's'
      } (unpinned legacy, or an invalid ledger value) in src/domain/improvementRegistry.ts:`
    );
    for (const v of optInViolations) {
      console.error(`  - [${v.entryId}] ${v.title}: ${v.issue}`);
    }
    console.error(
      '    Fix: a new entry sets `decidedOn` (plus `status`/`rejected` where relevant); only LEGACY_IMPROVEMENT_ENTRY_IDS may stay legacy. `decidedOn` must be a real YYYY-MM-DD calendar date, and `supersededBy` must name an existing entry.'
    );
  }

  if (idViolations.length > 0) {
    console.error(
      `[verify:improvements] FAIL — ${idViolations.length} improvement id violation${
        idViolations.length === 1 ? '' : 's'
      } in src/domain/improvements/registry-part-*.ts:`
    );
    for (const v of idViolations) {
      console.error(`  - [${v.entryId}] ${v.title}: ${v.issue}`);
    }
    console.error(
      '    Fix: ids are merge anchors and a merged entry is never renumbered — take the next free number, skip at most ten in a row, and never reuse one.'
    );
  }

  if (budgetViolations.length > 0) {
    console.error(
      `[verify:improvements] FAIL — ${budgetViolations.length} registry budget violation(s):`
    );
    for (const v of budgetViolations) {
      console.error(`  - ${v.measure}: ${v.issue}`);
    }
    console.error(
      '    Fix: a measured change is recorded in the commit that causes it (`npm run verify:improvements -- --write-budget`); keep entry prose in improvements/prose/ and rationale prose in improvements/rationales.ts.'
    );
  }

  if (freshnessViolations.length > 0) {
    console.error(
      `[verify:improvements] FAIL — ${freshnessViolations.length} freshness drift(s) between ${LEDGER_PATH} and src/domain/improvementRegistry.ts:`
    );
    for (const v of freshnessViolations) {
      console.error(`  - ${v.heading}: ${v.issue}`);
    }
    console.error(
      '    Fix: `npm run regen:ledgers` — the registry is the source of truth; appended entries are preserved.'
    );
  }

  process.exit(1);
}

void main();
