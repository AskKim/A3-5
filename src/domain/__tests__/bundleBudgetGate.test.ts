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
  DEPLOY_OAUTH_PLACEHOLDER,
  budgetAskLines,
  budgetBuildEnv,
  budgetDirections,
  budgetFailureLine,
  budgetOverages,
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

  it('lists every over-ceiling number in the dev preview direction with its count name, number and ceiling', () => {
    const stderr = [
      '[verify:chunks] FAIL — 3 bundle budget failure(s):',
      '  - precache size: 4960KiB exceeds the 4955KiB budget — biggest file: sql-wasm-Bu87Kycj.wasm (673 KiB)',
      '  - chunk count: 116 exceeds the 115 budget',
      '  - boot closure size: 1216KiB exceeds the 1213KiB budget — biggest file: index-X.js (371 KiB)',
    ].join('\n');

    const lines = budgetFailureLine('dev preview (base /A3-5/)', stderr).split('\n');

    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('dev precache: 4960KiB exceeds the 4955KiB budget');
    expect(lines[1]).toContain('dev chunks: 116 exceeds the 115 budget');
    expect(lines[2]).toContain('dev boot: 1216KiB exceeds the 1213KiB budget');
  });

  it('lists keeper boot and chunk ceilings with the keeper direction and count names', () => {
    const stderr = [
      '[verify:chunks] FAIL — 2 bundle budget failure(s):',
      '  - boot closure size: 1216KiB exceeds the 1213KiB budget — biggest file: index-K.js (371 KiB)',
      '  - chunk count: 108 exceeds the 107 budget',
    ].join('\n');

    const lines = budgetFailureLine('keeper (base /)', stderr).split('\n');

    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('keeper boot: 1216KiB exceeds the 1213KiB budget');
    expect(lines[1]).toContain('keeper chunks: 108 exceeds the 107 budget');
    expect(lines.join('\n')).not.toContain('dev ');
  });

  it('reports unlisted boot chunks as grouping/allowlist issues instead of size ceilings', () => {
    const stderr = [
      '[verify:chunks] FAIL — 1 bundle budget failure(s):',
      '  - boot closure gained 1 chunk(s) — lazy-load them or declare them: routePaths',
    ].join('\n');

    const line = budgetFailureLine('keeper (base /)', stderr);

    expect(line).toBe(
      'keeper boot: unlisted boot chunk(s): routePaths (not over size ceiling — group in vite.config.ts or lazy-load)'
    );
    expect(line).not.toContain('biggest file');
    expect(line.length).toBeLessThanOrEqual(140);
  });

  it('prints the required ask format with the overage in bytes and KiB and the smallest raise', () => {
    const stderr = [
      '[verify:chunks] FAIL — 2 bundle budget failure(s):',
      '  - precache size: 4771KiB exceeds the 4768KiB budget — biggest file: archiveAndImport.worker-U7CPWP16.js (334 KiB)',
      '  - boot closure size: 1216KiB exceeds the 1213KiB budget — biggest file: index-K.js (371 KiB)',
    ].join('\n');

    const overages = budgetOverages(stderr);
    expect(overages).toEqual([
      { what: 'precache size', measuredKiB: 4771, ceilingKiB: 4768, overKiB: 3, overBytes: 3072 },
      { what: 'boot closure size', measuredKiB: 1216, ceilingKiB: 1213, overKiB: 3, overBytes: 3072 },
    ]);

    const ask = budgetAskLines('keeper (base /)', stderr).join('\n');
    expect(ask).toContain('ASK FORMAT');
    expect(ask).toContain('load it only when its screen opens');
    expect(ask).toContain('Overage (keeper (base /), precache size): over by 3 KiB (3072 bytes');
    expect(ask).toContain('measured 4771 KiB against the 4768 KiB ceiling');
    expect(ask).toContain('Options tried (keeper (base /), precache size)');
    expect(ask).toContain('saved ___ B (___ KiB)');
    expect(ask).toContain('Smallest raise that would work (keeper (base /), precache size): 4768 → 4771 KiB (+3 KiB = 3072 bytes)');
    expect(ask).toContain('A raise is its own request, never part of a feature landing.');
  });

  it('prints no ask when the only failure is not a size overage', () => {
    expect(budgetAskLines('keeper (base /)', '  - chunk count: 116 exceeds the 115 budget')).toEqual([]);
    expect(budgetAskLines('keeper (base /)', '')).toEqual([]);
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

  it('builds the dev preview with the deploy OAuth id size and keeps it out of the keeper build', () => {
    const [dev, keeper] = budgetDirections('AskKim/A3-5');
    const baseEnv = { PATH: '/bin', VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID: '', DEV_PAGES_REPO: 'stale' };
    const devEnv = budgetBuildEnv(dev, 'AskKim/A3-5', baseEnv);
    const keeperEnv = budgetBuildEnv(keeper, 'AskKim/A3-5', baseEnv);

    expect(DEPLOY_OAUTH_PLACEHOLDER).toHaveLength(72);
    expect(devEnv.DEV_PAGES_REPO).toBe('AskKim/A3-5');
    expect(devEnv.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID).toBe(DEPLOY_OAUTH_PLACEHOLDER);
    expect(keeperEnv.DEV_PAGES_REPO).toBeUndefined();
    expect(keeperEnv.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID).toBeUndefined();
    expect(
      budgetBuildEnv(dev, 'AskKim/A3-5', { ...baseEnv, VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID: 'real-id' })
        .VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID
    ).toBe('real-id');
  });
});
