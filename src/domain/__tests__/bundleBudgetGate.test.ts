/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * What the Merge Train says when a branch would land over a bundle ceiling.
 *
 * The train writes one 140-character line as the quarantine reason, so the first failure line is
 * what a reader gets: it has to be the ceiling, the measurement and the file. A failure with no
 * named ceiling must say so instead of reporting an empty success.
 */
import { describe, expect, it } from 'vitest';
import {
  isReusableKeeperManifest,
  previewBase,
  summariseBudgetFailure,
} from '../../../scripts/verify-bundle-budget.ts';

describe('bundle budget gate', () => {
  it('turns the first measured overage into one line naming the ceiling, the value and the file', () => {
    const stderr = [
      '[verify:chunks] FAIL — 3 bundle budget failure(s):',
      '  - largest chunk (index-DV9uNUWA.js): 380KiB exceeds the 378KiB budget — biggest file: index-DV9uNUWA.js (380 KiB)',
      '  - precache size: 4771KiB exceeds the 4768KiB budget — biggest file: archiveAndImport.worker-U7CPWP16.js (334 KiB)',
      '[verify:chunks] Budgets are measured, not aspirational: justify a raise in the commit that does it.',
    ].join('\n');

    const reason = summariseBudgetFailure(stderr);

    expect(reason).toBe(
      'largest chunk (index-DV9uNUWA.js): 380KiB exceeds the 378KiB budget — biggest file: index-DV9uNUWA.js (380 KiB)'
    );
    expect(reason.length).toBeLessThanOrEqual(140);
  });

  it('says a ceiling failed when the check exits red without a failure line', () => {
    expect(summariseBudgetFailure('')).toBe('the bundle budget check failed without naming a ceiling');
    expect(summariseBudgetFailure('[verify:chunks] PASS — nothing here')).toBe(
      'the bundle budget check failed without naming a ceiling'
    );
  });

  it('reuses only a keeper release dist, never the dev preview or an audit build', () => {
    expect(isReusableKeeperManifest({ auditBuild: false, devPreview: false })).toBe(true);
    // The dev preview also says auditBuild: false but carries Admin and its 114 chunks.
    expect(isReusableKeeperManifest({ auditBuild: false, devPreview: true })).toBe(false);
    expect(isReusableKeeperManifest({ auditBuild: true, devPreview: false })).toBe(false);
    // A manifest written before devPreview was recorded cannot prove it is keeper.
    expect(isReusableKeeperManifest({ auditBuild: false })).toBe(false);
    expect(isReusableKeeperManifest(null)).toBe(false);
  });

  it('builds the base the deploy publishes at, from the repository name', () => {
    const saved = process.env.BASE_PATH;
    delete process.env.BASE_PATH;
    try {
      expect(previewBase('AskKim/A3-5')).toBe('/A3-5/');
      expect(previewBase('AskKim/Pedigree')).toBe('/Pedigree/');
    } finally {
      if (saved !== undefined) process.env.BASE_PATH = saved;
    }
  });
});
