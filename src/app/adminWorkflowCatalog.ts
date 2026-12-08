/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the one human paragraph at the top of each GitHub workflow file, and
 * decides which family of work that workflow belongs to, so the Admin Workflows page can show the
 * same sentences a keeper would find when opening the file on GitHub.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Parsing and grouping for the Admin Workflows catalog (`src/app/adminWorkflows.ts`).
 *
 * Why this file exists at all: the browser cannot read `.github/workflows/` (no filesystem, no
 * same-origin fetch for repo files), so the catalog is generated data. The script
 * (`scripts/workflow-catalog.ts`, `npm run workflows:write`) and the drift test
 * (`src/app/__tests__/adminWorkflowsCatalog.test.ts`) both call the functions here, so the parse
 * rules have exactly one home and a generated file cannot quietly disagree with the YAML.
 *
 * Layer: `@app` only — no DOM, no React, no Node built-ins. The script does the file reading.
 */

/** The families of work the workflows fall into, in the order the Admin page lists them. */
export const WORKFLOW_GROUPS = [
  'Checks & guardrails',
  'Release & distribution',
  'Repository ops & promotion',
  'Reusable building blocks',
  'AI Studio import',
] as const;

export type WorkflowGroup = (typeof WORKFLOW_GROUPS)[number];

/** One `.github/workflows/*.yml` file, reduced to what the page shows. */
export interface AdminWorkflowEntry {
  /** Repo-relative path, e.g. `.github/workflows/ci.yml`. */
  readonly file: string;
  /** The workflow's `name:` value (falls back to the file stem when a file has none). */
  readonly name: string;
  readonly group: WorkflowGroup;
  /** The `PART 1 — FOR HUMANS` paragraph, joined onto one line. Empty when the file has none. */
  readonly humans: string;
}

const RELEASE_WORKFLOWS = new Set([
  'release.yml',
  'deploy-pages.yml',
  'build-android-apk.yml',
  'promote-to-pedigree.yml',
]);

const CHECK_WORKFLOWS = new Set([
  'ci.yml',
  'ci-reusable.yml',
  'codeql.yml',
  'guardrails.yml',
  'preflight.yml',
  'security-audit.yml',
]);

/**
 * Which family a workflow belongs to. Filename rules first (the `reusable-` and `ai-studio-`
 * prefixes are the repo's own convention), then the two named sets, then the remaining repository
 * operations. A new workflow lands in "Repository ops & promotion" until it is named here, which
 * is the honest default: those are the workflows that move code between repos and branches.
 */
export function classifyWorkflow(fileName: string): WorkflowGroup {
  const stem = fileName.replace(/\.ya?ml$/, '');
  if (stem.startsWith('ai-studio-')) return 'AI Studio import';
  if (stem.startsWith('reusable-')) return 'Reusable building blocks';
  if (RELEASE_WORKFLOWS.has(fileName)) return 'Release & distribution';
  if (CHECK_WORKFLOWS.has(fileName)) return 'Checks & guardrails';
  return 'Repository ops & promotion';
}

const PART_ONE = /^#\s*PART 1\s*[—–-]\s*FOR HUMANS:\s?(.*)$/;
const PART_TWO = /^#\s*PART 2\s*[—–-]/;
const NAME = /^name:\s*(.+?)\s*$/;

/**
 * Reads the workflow `name:` and the `PART 1 — FOR HUMANS` paragraph out of one YAML source.
 *
 * The paragraph runs from the `PART 1` line to the `PART 2` line (or the first line that is not a
 * comment), because that is how every workflow header in this repo is written. Continuation lines
 * keep their indentation stripped so the sentence reads as one paragraph, not as a ragged block.
 */
export function parseWorkflowSource(
  fileName: string,
  source: string
): Pick<AdminWorkflowEntry, 'name' | 'humans'> {
  const lines = source.split(/\r?\n/);
  let name = fileName.replace(/\.ya?ml$/, '');
  let nameFound = false;
  let inPartOne = false;
  const paragraph: string[] = [];

  // One pass, because the header comment sits above `name:` in every file here: stopping at the
  // `PART 2` line would leave every workflow showing its filename instead of its real name.
  for (const line of lines) {
    if (!nameFound) {
      const nameMatch = NAME.exec(line);
      if (nameMatch) {
        name = nameMatch[1].replace(/^['"]|['"]$/g, '');
        nameFound = true;
        continue;
      }
    }

    if (!inPartOne) {
      const partOne = PART_ONE.exec(line);
      if (partOne) {
        inPartOne = true;
        if (partOne[1].trim()) paragraph.push(partOne[1].trim());
      }
      continue;
    }

    if (PART_TWO.test(line)) {
      inPartOne = false;
      continue;
    }
    if (!line.startsWith('#')) {
      inPartOne = false;
      continue;
    }
    const text = line.replace(/^#\s?/, '').trim();
    if (text) paragraph.push(text);
  }

  const humans = paragraph.join(' ').replace(/\s+/g, ' ').trim();
  return { name, humans };
}

/** Turns a filename plus its YAML source into the catalog entry the page renders. */
export function buildWorkflowEntry(
  fileName: string,
  source: string
): AdminWorkflowEntry {
  const { name, humans } = parseWorkflowSource(fileName, source);
  return {
    file: `.github/workflows/${fileName}`,
    name,
    group: classifyWorkflow(fileName),
    humans,
  };
}

/**
 * Groups entries in the fixed `WORKFLOW_GROUPS` order, alphabetical by name inside each group.
 * Groups with no entries are dropped, so the page never renders an empty heading.
 */
export function groupWorkflows(
  entries: readonly AdminWorkflowEntry[]
): readonly { readonly group: WorkflowGroup; readonly entries: readonly AdminWorkflowEntry[] }[] {
  return WORKFLOW_GROUPS.map((group) => ({
    group,
    entries: entries
      .filter((entry) => entry.group === group)
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((section) => section.entries.length > 0);
}
