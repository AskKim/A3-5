/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the dev preview budget arithmetic in `scripts/lib/chunk-budget-dev-preview.ts`.
 * The fixtures are budget trees shaped like `scripts/chunk-budget.json`: one tree carries a `devPreview`
 * branch and one tree has no dev preview block at all. The writer may move only the five dev totals,
 * and the caps helper gives a dev build its own totals plus the keeper boot size and allowance, never
 * the keeper block's numbers and never a keeper chunk allowance.
 * PART 2 — FOR AI / DEVELOPERS: Module under test is real; no file system, no mocks. The only inputs
 * are plain objects built in this file, so this suite runs in the scripts coverage shard.
 */

import { describe, expect, it } from 'vitest';
import {
  DEV_PREVIEW_NUMBER_KEYS,
  devPreviewCaps,
  recordDevPreviewBudget,
  type ChunkBudgetFile,
  type DevPreviewNumbers,
} from '../chunk-budget-dev-preview';

/** A budget tree shaped like `scripts/chunk-budget.json` with keeper leaves and a dev preview branch. */
const budgetTree = (): ChunkBudgetFile =>
  JSON.parse(
    JSON.stringify({
      chunkCount: 112,
      staticEdges: 640,
      largestChunkKiB: 370,
      precacheEntries: 133,
      precacheKiB: 4426,
      dataChunks: ['prompts-prose', 'admin'],
      dataChunkKiB: 703,
      dataPrecacheKiB: 703,
      boot: { maxChunks: 29, maxKiB: 1212, chunks: ['index', 'vendor-icons'] },
      devPreview: {
        reason: 'the owner builds ship the Admin cluster the release omits',
        margin: 'spent to its edge on purpose; the next Admin change finds its own room',
        bootAllowanceKiB: 4,
        chunkCount: 114,
        staticEdges: 660,
        largestChunkKiB: 370,
        precacheEntries: 134,
        precacheKiB: 4430,
      },
    })
  ) as ChunkBudgetFile;

/** The same budget tree with no dev preview branch anywhere in it. */
const treeWithoutDevPreview = (): ChunkBudgetFile => {
  const tree = budgetTree();
  delete tree.devPreview;
  return tree;
};

const measured = (): DevPreviewNumbers => ({
  chunkCount: 118,
  staticEdges: 669,
  largestChunkKiB: 371,
  precacheEntries: 136,
  precacheKiB: 4497,
});

const recordOptions = (overrides: Partial<Parameters<typeof recordDevPreviewBudget>[2]> = {}) => ({
  devPreviewBuild: true,
  builtBase: '/A3-5/',
  deployBase: '/A3-5/',
  distSitemapUrls: 0,
  ...overrides,
});

describe('recordDevPreviewBudget — only the dev preview tree branch moves', () => {
  it('records the five measured totals on a tree-shaped fixture and leaves every keeper leaf alone', () => {
    const before = budgetTree();
    const next = recordDevPreviewBudget(before, measured(), recordOptions());

    expect(next.devPreview).toMatchObject(measured());
    expect(next.devPreview?.reason).toBe(before.devPreview?.reason);
    expect(next.devPreview?.margin).toBe(before.devPreview?.margin);
    expect(next.devPreview?.bootAllowanceKiB).toBe(4);
    expect(next.dataChunks).toEqual(['prompts-prose', 'admin']);
    expect(next.dataChunkKiB).toBe(703);
    expect(next.dataPrecacheKiB).toBe(703);

    const { devPreview: _beforeDev, ...keeperBefore } = before;
    const { devPreview: _afterDev, ...keeperAfter } = next;
    expect(keeperAfter).toEqual(keeperBefore);
    expect(next.boot).toEqual({ maxChunks: 29, maxKiB: 1212, chunks: ['index', 'vendor-icons'] });
  });

  it('does not let stray keys in the measurement reach the keeper tree or the block', () => {
    const polluted = {
      ...measured(),
      boot: { maxChunks: 99, maxKiB: 9999, chunks: [] },
      devPreview: { hijacked: true },
    };
    const before = budgetTree();
    const next = recordDevPreviewBudget(before, polluted, recordOptions());

    expect(next.boot.maxChunks).toBe(29);
    expect(next.boot.maxKiB).toBe(1212);
    expect(next.chunkCount).toBe(112);
    expect(next.devPreview?.bootAllowanceKiB).toBe(4);
    expect('hijacked' in (next.devPreview ?? {})).toBe(false);
  });

  it('refuses a build that is not the dev preview', () => {
    expect(() =>
      recordDevPreviewBudget(budgetTree(), measured(), recordOptions({ devPreviewBuild: false }))
    ).toThrow(/not the dev preview/);
  });

  it('treats empty, bare and slash-wrapped base spellings as the same deploy base', () => {
    expect(recordDevPreviewBudget(budgetTree(), measured(), recordOptions({ builtBase: '', deployBase: '/' })).devPreview?.precacheKiB).toBe(4497);
    expect(recordDevPreviewBudget(budgetTree(), measured(), recordOptions({ builtBase: '/', deployBase: '  /  ' })).devPreview?.chunkCount).toBe(118);
    expect(recordDevPreviewBudget(budgetTree(), measured(), recordOptions({ builtBase: 'A3-5', deployBase: ' /A3-5/ ' })).devPreview?.staticEdges).toBe(669);
  });

  it('refuses a dist built for a different base than the deploy publishes at', () => {
    expect(() =>
      recordDevPreviewBudget(budgetTree(), measured(), recordOptions({ builtBase: '/', deployBase: '/A3-5/' }))
    ).toThrow(/built for \/ but the deploy publishes at \/A3-5\//);
  });

  it('refuses an unreadable, negative or fractional sitemap count', () => {
    for (const bad of [-1, 1.5, Number.NaN]) {
      expect(() =>
        recordDevPreviewBudget(budgetTree(), measured(), recordOptions({ distSitemapUrls: bad }))
      ).toThrow(/no readable sitemap/);
    }
    expect(() =>
      recordDevPreviewBudget(budgetTree(), measured(), recordOptions({ distSitemapUrls: 12 }))
    ).toThrow(/lists 12 sitemap URL\(s\), so it was built without the identity/);
  });

  it('refuses a budget tree that is not shaped like a keeper budget', () => {
    const badTrees: unknown[] = [
      null,
      'not a tree',
      42,
      { ...budgetTree(), chunkCount: undefined },
      { ...budgetTree(), staticEdges: '640' },
      { ...budgetTree(), boot: 'not a boot branch' },
      { ...budgetTree(), boot: null },
      { ...budgetTree(), boot: { maxChunks: '29', maxKiB: 1212, chunks: [] } },
      { ...budgetTree(), boot: { maxChunks: 29, maxKiB: undefined, chunks: [] } },
    ];
    for (const bad of badTrees) {
      expect(() => recordDevPreviewBudget(bad, measured(), recordOptions())).toThrow(
        /no keeper numbers to leave alone/
      );
    }
  });

  it('refuses a tree with no dev preview branch, or one whose reason or allowance is missing', () => {
    expect(() => recordDevPreviewBudget(treeWithoutDevPreview(), measured(), recordOptions())).toThrow(
      /no `devPreview` block/
    );

    const nonStringReason = budgetTree();
    (nonStringReason.devPreview as unknown as { reason: unknown }).reason = 42;
    expect(() => recordDevPreviewBudget(nonStringReason, measured(), recordOptions())).toThrow(/no `reason`/);

    const blankReason = budgetTree();
    blankReason.devPreview!.reason = '   ';
    expect(() => recordDevPreviewBudget(blankReason, measured(), recordOptions())).toThrow(/no `reason`/);

    const missingAllowance = budgetTree();
    (missingAllowance.devPreview as unknown as { bootAllowanceKiB?: unknown }).bootAllowanceKiB = '4';
    expect(() => recordDevPreviewBudget(missingAllowance, measured(), recordOptions())).toThrow(
      /no numeric `bootAllowanceKiB`/
    );

    const infiniteAllowance = budgetTree();
    infiniteAllowance.devPreview!.bootAllowanceKiB = Number.POSITIVE_INFINITY;
    expect(() => recordDevPreviewBudget(infiniteAllowance, measured(), recordOptions())).toThrow(
      /no numeric `bootAllowanceKiB`/
    );
  });

  it('refuses every measured key that is not a whole non-negative number', () => {
    for (const key of DEV_PREVIEW_NUMBER_KEYS) {
      expect(() =>
        recordDevPreviewBudget(budgetTree(), { ...measured(), [key]: 1.5 }, recordOptions())
      ).toThrow(new RegExp(`measured ${key} is not a whole non-negative number`));
      expect(() =>
        recordDevPreviewBudget(budgetTree(), { ...measured(), [key]: -1 }, recordOptions())
      ).toThrow(new RegExp(`measured ${key} is not a whole non-negative number`));
    }
    const missing = { ...measured() } as Record<string, unknown>;
    delete missing.precacheKiB;
    expect(() =>
      recordDevPreviewBudget(budgetTree(), missing as unknown as DevPreviewNumbers, recordOptions())
    ).toThrow(/measured precacheKiB is not a whole non-negative number \(undefined\)/);
  });
});

describe('devPreviewCaps — keeper branches stay keeper, dev borrows only its allowance', () => {
  it('judges a keeper build by the keeper leaves and gives it no allowance or margin', () => {
    const caps = devPreviewCaps(budgetTree(), false);
    expect(caps).toEqual({
      chunkCount: 112,
      staticEdges: 640,
      largestChunkKiB: 370,
      precacheEntries: 133,
      precacheKiB: 4426,
      bootMaxChunks: 29,
      bootMaxKiB: 1212,
      devPreview: false,
      allowanceKiB: 0,
      margin: undefined,
    });
  });

  it('judges a keeper build on a tree with no dev preview branch by the same keeper leaves', () => {
    const caps = devPreviewCaps(treeWithoutDevPreview(), false);
    expect(caps.chunkCount).toBe(112);
    expect(caps.precacheKiB).toBe(4426);
    expect(caps.bootMaxChunks).toBe(29);
    expect(caps.bootMaxKiB).toBe(1212);
    expect(caps.devPreview).toBe(false);
    expect(caps.allowanceKiB).toBe(0);
    expect(caps.margin).toBeUndefined();
  });

  it('judges a dev build by its own branch, keeper boot chunks and keeper boot size plus the allowance', () => {
    const caps = devPreviewCaps(budgetTree(), true);
    expect(caps).toEqual({
      chunkCount: 114,
      staticEdges: 660,
      largestChunkKiB: 370,
      precacheEntries: 134,
      precacheKiB: 4430,
      bootMaxChunks: 29,
      bootMaxKiB: 1216,
      devPreview: true,
      allowanceKiB: 4,
      margin: 'spent to its edge on purpose; the next Admin change finds its own room',
    });
  });

  it('never subtracts a negative allowance and leaves an absent margin undefined on a dev build', () => {
    const negative = budgetTree();
    negative.devPreview!.bootAllowanceKiB = -3;
    delete negative.devPreview!.margin;
    const caps = devPreviewCaps(negative, true);
    expect(caps.allowanceKiB).toBe(0);
    expect(caps.bootMaxKiB).toBe(1212);
    expect(caps.devPreview).toBe(true);
    expect(caps.margin).toBeUndefined();
  });

  it('refuses a tree with no keeper leaves, and refuses a dev build on a tree with no dev preview', () => {
    expect(() => devPreviewCaps(null, false)).toThrow(/no keeper numbers/);
    expect(() => devPreviewCaps({ ...budgetTree(), boot: null }, true)).toThrow(/no keeper numbers/);
    expect(() => devPreviewCaps(treeWithoutDevPreview(), true)).toThrow(/no `devPreview` block/);
  });
});
