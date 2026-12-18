/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Guards the shared timings page. It fails when a cron or the land-queue
 *   triggers in `docs/agent/rules/TIMINGS.md` disagree with `.github/workflows/`, or when a source
 *   path the page names is gone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Static timings-page gate (`npm run verify:timings`).
 *
 * Reads `docs/agent/rules/TIMINGS.md` and checks three things:
 *   1. every row in section 5 names a workflow file that exists and a cron that workflow really has,
 *      and every workflow file with a cron is listed in section 5 with all of its crons;
 *   2. the land-queue triggers in section 4 (`push` to `queue-*` and the `*\/5 * * * *` backstop)
 *      match `.github/workflows/land-queue.yml`;
 *   3. every repo path written in backticks (docs/, .github/, scripts/, src/, prompts/, public/)
 *      still exists in the tree.
 *
 * `checkTimingsPage(root)` is the whole rule set as a pure function of a directory, so the focused
 * suite drives it against throwaway fixtures without starting a child process.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGE = 'docs/agent/rules/TIMINGS.md';
const WORKFLOW_DIR = '.github/workflows';
const LAND_QUEUE = '.github/workflows/land-queue.yml';
const LAND_QUEUE_CRON = '*/5 * * * *';
const PATH_PREFIX = /^(docs|\.github|scripts|src|prompts|public)\/[A-Za-z0-9_./-]+$/;

export interface TimingsReport {
  /** One line per problem; empty means the gate passes. */
  problems: string[];
  /** The PASS line the CLI prints. */
  summary: string;
}

function read(root: string, relPath: string): string | null {
  try {
    return fs.readFileSync(path.join(root, relPath), 'utf8');
  } catch {
    // Absence is the answer: a missing file is reported by the caller.
    return null;
  }
}

/** Every cron string a workflow file declares. */
function workflowCrons(text: string): string[] {
  const crons: string[] = [];
  for (const match of text.matchAll(/^\s*-\s*cron:\s*["']?([^"'\n]+?)["']?\s*$/gm)) {
    crons.push(match[1].trim());
  }
  return crons;
}

/** The text of one `## N.` section, up to the next `## ` heading. */
function section(page: string, number: number): string {
  const start = page.search(new RegExp(`^## ${number}\\.`, 'm'));
  if (start === -1) return '';
  const rest = page.slice(start);
  const next = rest.slice(1).search(/^## /m);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

export function checkTimingsPage(root: string = process.cwd()): TimingsReport {
  const problems: string[] = [];
  const page = read(root, PAGE);
  if (page === null) {
    return {
      problems: [`missing ${PAGE}`],
      summary: '[verify:timings] FAIL — the shared timings page is missing.',
    };
  }

  // 1. Section 5 crons against the workflow files, in both directions.
  const section5 = section(page, 5);
  const listed = new Map<string, string[]>();
  for (const line of section5.split(/\r?\n/)) {
    const match = /^\|\s*`([\w.-]+\.ya?ml)`\s*\|\s*`([^`]+)`\s*\|/.exec(line.trim());
    if (!match) continue;
    const [, file, cron] = match;
    const crons = listed.get(file) ?? [];
    crons.push(cron.trim());
    listed.set(file, crons);
  }
  if (listed.size === 0) {
    problems.push(`${PAGE} section 5 names no scheduled workflow rows`);
  }
  for (const [file, crons] of listed) {
    const relPath = `${WORKFLOW_DIR}/${file}`;
    const text = read(root, relPath);
    if (text === null) {
      problems.push(`${PAGE} names ${relPath}, which does not exist`);
      continue;
    }
    const actual = workflowCrons(text);
    for (const cron of crons) {
      if (!actual.includes(cron)) {
        problems.push(`${PAGE} says ${file} runs "${cron}", but ${relPath} does not declare that cron`);
      }
    }
  }
  const workflowDir = path.join(root, WORKFLOW_DIR);
  if (fs.existsSync(workflowDir)) {
    for (const entry of fs.readdirSync(workflowDir).sort()) {
      if (!entry.endsWith('.yml') && !entry.endsWith('.yaml')) continue;
      const text = read(root, `${WORKFLOW_DIR}/${entry}`);
      if (text === null) continue;
      const actual = workflowCrons(text);
      if (actual.length === 0) continue;
      const pageCrons = listed.get(entry) ?? [];
      if (pageCrons.length === 0) {
        problems.push(`${PAGE} section 5 does not list ${entry}, which has a cron in ${WORKFLOW_DIR}/`);
        continue;
      }
      for (const cron of actual) {
        if (!pageCrons.includes(cron)) {
          problems.push(`${WORKFLOW_DIR}/${entry} declares cron "${cron}", but ${PAGE} section 5 does not list it`);
        }
      }
    }
  }

  // 2. Land-queue triggers: push to queue-* and the */5 cron backstop.
  const section4 = section(page, 4);
  const landQueue = read(root, LAND_QUEUE);
  if (landQueue === null) {
    problems.push(`missing ${LAND_QUEUE}`);
  } else {
    if (!landQueue.includes('queue-*')) {
      problems.push(`${LAND_QUEUE} no longer triggers on push to queue-*`);
    }
    if (!workflowCrons(landQueue).includes(LAND_QUEUE_CRON)) {
      problems.push(`${LAND_QUEUE} no longer declares the "${LAND_QUEUE_CRON}" cron`);
    }
  }
  if (!section4.includes('queue-*')) {
    problems.push(`${PAGE} section 4 no longer names the queue-* push trigger`);
  }
  if (!section4.includes(LAND_QUEUE_CRON)) {
    problems.push(`${PAGE} section 4 no longer names the "${LAND_QUEUE_CRON}" land-queue cron`);
  }

  // 3. Every repo path named in backticks still exists.
  for (const match of page.matchAll(/`([^`\n]+)`/g)) {
    const token = match[1].trim();
    if (!PATH_PREFIX.test(token)) continue;
    if (token.includes('*') || token.includes('<')) continue;
    if (!fs.existsSync(path.join(root, token))) {
      problems.push(`${PAGE} names ${token}, which is gone from the tree`);
    }
  }

  return {
    problems,
    summary:
      '[verify:timings] PASS — every cron and the land-queue triggers match .github/workflows/, and every named source path exists.',
  };
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = checkTimingsPage(process.cwd());
  if (report.problems.length > 0) {
    console.error(`[verify:timings] FAIL — ${report.problems.length} problem(s):`);
    for (const problem of report.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(report.summary);
}
