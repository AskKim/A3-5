/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The committed Admin Workflows catalog is generated, so the suite regenerates it from the YAML and
 * compares. A workflow that is added, renamed or re-annotated without `npm run workflows:write`
 * fails here instead of showing a stale sentence on the Admin page.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ADMIN_WORKFLOWS,
  ADMIN_WORKFLOW_SECTIONS,
  WORKFLOW_GROUPS,
} from '../adminWorkflows';
import { buildWorkflowEntry, classifyWorkflow, parseWorkflowSource } from '../adminWorkflowCatalog';

const WORKFLOW_DIR = path.resolve(__dirname, '../../../.github/workflows');

function workflowFiles(): string[] {
  return readdirSync(WORKFLOW_DIR)
    .filter((file) => /\.ya?ml$/.test(file))
    .sort();
}

describe('admin workflow catalog', () => {
  it('matches every file in .github/workflows, in the same order', () => {
    const expected = workflowFiles().map((file) =>
      buildWorkflowEntry(file, readFileSync(path.join(WORKFLOW_DIR, file), 'utf8'))
    );
    const byFile = new Map(ADMIN_WORKFLOWS.map((entry) => [entry.file, entry]));

    expect(ADMIN_WORKFLOWS).toHaveLength(expected.length);
    for (const entry of expected) {
      expect(byFile.get(entry.file), `missing catalog row for ${entry.file}`).toEqual(entry);
    }
  });

  it('keeps every row inside a known group and lists each group once', () => {
    const groups = ADMIN_WORKFLOW_SECTIONS.map((section) => section.group);
    expect(new Set(groups).size).toBe(groups.length);
    for (const group of groups) expect(WORKFLOW_GROUPS).toContain(group);

    const totalled = ADMIN_WORKFLOW_SECTIONS.reduce(
      (sum, section) => sum + section.entries.length,
      0
    );
    expect(totalled).toBe(ADMIN_WORKFLOWS.length);
  });

  it('reads the real name and the PART 1 paragraph, not the file name', () => {
    const ciEntry = ADMIN_WORKFLOWS.find((entry) => entry.file.endsWith('/ci.yml'));
    expect(ciEntry?.name).toBe('CI');
    expect(ciEntry?.humans).toMatch(/Runs automatically on every save\/PR/i);
    expect(ciEntry?.humans).not.toContain('PART 2');
  });

  it('classifies by the repo convention and leaves the rest to repository ops', () => {
    expect(classifyWorkflow('reusable-build.yml')).toBe('Reusable building blocks');
    expect(classifyWorkflow('ai-studio-1-launch-dev-repo.yml')).toBe('AI Studio import');
    expect(classifyWorkflow('deploy-pages.yml')).toBe('Release & distribution');
    expect(classifyWorkflow('guardrails.yml')).toBe('Checks & guardrails');
    expect(classifyWorkflow('land-queue.yml')).toBe('Repository ops & promotion');
  });

  it('stops the human paragraph at PART 2 and tolerates a missing header', () => {
    const parsed = parseWorkflowSource(
      'sample.yml',
      ['# PART 1 — FOR HUMANS: One line.', '#   Wrapped.', '# PART 2 — FOR AI', 'name: Sample'].join(
        '\n'
      )
    );
    expect(parsed).toEqual({ name: 'Sample', humans: 'One line. Wrapped.' });

    expect(parseWorkflowSource('bare.yml', 'name: Bare\non:\n  push:\n')).toEqual({
      name: 'Bare',
      humans: '',
    });
  });
});
