/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The security audit, the install and the missing-404 assertion can now fail,
 * and an unused dependency is gone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-532, the mechanical half of the 2026-12-02 quiet-debt audit; the
 * structural half is `docs/plans/handoff-antigravity-structural-debt.yaml`. Allocated from
 * `claims/IMP-532.json` (claimToken below). Registered through the generated `./index.ts`; do not
 * move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_532: ImprovementEntry = {
  id: 'IMP-532',
  claimToken: '0b835846-d945-4a75-bc7c-0263f609ba8b',
  title: 'The Security Audit, the Install and the 404 Assertion Can Fail',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    '.github/workflows/security-audit.yml',
    '.github/workflows/ci.yml',
    '.github/workflows/deploy-pages.yml',
    '.npmrc',
    'AGENTS.md',
    'package.json',
    'package-lock.json',
    'docs/agent/AGENT_READING_MAP.md',
    'docs/plans/handoff-quiet-debt-mechanical.yaml',
    'docs/plans/handoff-antigravity-structural-debt.yaml',
    'src/domain/improvements/claims/IMP-532.json',
    'src/domain/improvements/entries/imp-532.ts',
    'src/domain/improvements/prose/imp-532.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: '.github/workflows/security-audit.yml',
      requiredSubstrings: ['npm audit --audit-level=high'],
      forbiddenSubstrings: ['npm audit --audit-level=high || echo'],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['Missing dist/404.html', 'npm ci'],
      forbiddenSubstrings: ['npm ci || npm install', 'cp dist/index.html dist/404.html'],
    },
    {
      filePath: '.github/workflows/deploy-pages.yml',
      requiredSubstrings: ['Missing dist/404.html'],
      forbiddenSubstrings: ['cp dist/index.html dist/404.html'],
    },
    {
      filePath: '.npmrc',
      // `audit=false` is IMP-068's recorded decision for AI Studio cold installs; the audit gate in
      // CI, not the install, is where an advisory has to fail.
      requiredSubstrings: ['legacy-peer-deps=true', 'audit=false', 'fund=false'],
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['`verify:reflow-browser` also needs Chromium'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:build"'],
      forbiddenSubstrings: ['workbox-expiration'],
    },
  ],
};
