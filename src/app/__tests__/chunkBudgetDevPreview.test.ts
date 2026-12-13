/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the two rules around the dev preview budget. The writer records the five
 * dev numbers and cannot touch a keeper number, a boot ceiling or the block's reason. The caps helper
 * gives the dev build its own totals but the keeper's boot chunk count and the keeper boot size plus
 * the allowance, so a dev build over its block fails instead of borrowing room.
 * PART 2 — FOR AI / DEVELOPERS: Tests `scripts/lib/chunk-budget-dev-preview.ts` only — no file system,
 * no `dist/`. The script's CLI wrapper is thin enough to read.
 */
import { describe, expect, it } from 'vitest';
import {
  devPreviewCaps,
  recordDevPreviewBudget,
  type ChunkBudgetFile,
} from '../../../scripts/lib/chunk-budget-dev-preview';

const budget = (): ChunkBudgetFile =>
  JSON.parse(
    JSON.stringify({
      chunkCount: 112,
      staticEdges: 640,
      largestChunkKiB: 370,
      precacheEntries: 133,
      precacheKiB: 4426,
      dataChunks: ['prompts-prose'],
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

const measured = {
  chunkCount: 118,
  staticEdges: 669,
  largestChunkKiB: 371,
  precacheEntries: 136,
  precacheKiB: 4497,
};

describe('recordDevPreviewBudget — the dev block alone, or nothing', () => {
  it('refuses a build that is not the dev preview', () => {
    expect(() =>
      recordDevPreviewBudget(budget(), measured, {
        devPreviewBuild: false,
        builtBase: '/A3-5/',
        deployBase: '/A3-5/',
        distSitemapUrls: 0,
      })
    ).toThrow(/not the dev preview/);
  });

  it('refuses a dist built for a different base than the deploy publishes at', () => {
    // A root-base build measured 4503 KiB where the deploy's own /A3-5/ build measured 4504; the block
    // must describe the deploy's build, so the base is checked rather than remembered.
    expect(() =>
      recordDevPreviewBudget(budget(), measured, {
        devPreviewBuild: true,
        builtBase: '/',
        deployBase: '/A3-5/',
        distSitemapUrls: 0,
      })
    ).toThrow(/built for \/ but the deploy publishes at \/A3-5\//);
  });

  it('refuses a dist whose sitemap lists URLs, because the identity build empties it', () => {
    // The identity is what ships the Admin cluster, `prompts-prose` included. A dist that still lists
    // sitemap URLs was built without it, so its precache is smaller than the deploy's and must not
    // become the recorded number.
    expect(() =>
      recordDevPreviewBudget(budget(), measured, {
        devPreviewBuild: true,
        builtBase: '/A3-5/',
        deployBase: '/A3-5/',
        distSitemapUrls: 12,
      })
    ).toThrow(/lists 12 sitemap URL\(s\), so it was built without the identity/);
  });

  it('refuses when the dist has no readable sitemap, because it cannot prove its direction', () => {
    expect(() =>
      recordDevPreviewBudget(budget(), measured, {
        devPreviewBuild: true,
        builtBase: '/A3-5/',
        deployBase: '/A3-5/',
        distSitemapUrls: -1,
      })
    ).toThrow(/no readable sitemap/);
  });

  it('refuses when the block is missing, because the reason is a person’s sentence', () => {
    const withoutBlock = budget();
    delete withoutBlock.devPreview;
    expect(() => recordDevPreviewBudget(withoutBlock, measured, { devPreviewBuild: true, builtBase: '/A3-5/', deployBase: '/A3-5/', distSitemapUrls: 0 })).toThrow(
      /no `devPreview` block/
    );
  });

  it('refuses when the block lost its reason', () => {
    const noReason = budget();
    if (noReason.devPreview) noReason.devPreview.reason = ' ';
    expect(() => recordDevPreviewBudget(noReason, measured, { devPreviewBuild: true, builtBase: '/A3-5/', deployBase: '/A3-5/', distSitemapUrls: 0 })).toThrow(/no `reason`/);
  });

  it('refuses a measured value that is not a whole count', () => {
    expect(() =>
      recordDevPreviewBudget(budget(), { ...measured, chunkCount: 118.5 }, { devPreviewBuild: true, builtBase: '/A3-5/', deployBase: '/A3-5/', distSitemapUrls: 0 })
    ).toThrow(/not a whole non-negative number/);
  });

  it('writes the five dev totals and leaves every keeper value, the reason and the allowance alone', () => {
    const before = budget();
    const next = recordDevPreviewBudget(before, measured, { devPreviewBuild: true, builtBase: '/A3-5/', deployBase: '/A3-5/', distSitemapUrls: 0 });

    expect(next.devPreview).toMatchObject(measured);
    expect(next.devPreview?.reason).toBe(before.devPreview?.reason);
    expect(next.devPreview?.margin).toBe(before.devPreview?.margin);
    expect(next.devPreview?.bootAllowanceKiB).toBe(4);

    // Every keeper key, `boot` included, comes back identical — the release ceilings are not writable here.
    const { devPreview: _before, ...keeperBefore } = before;
    const { devPreview: _after, ...keeperAfter } = next;
    expect(keeperAfter).toEqual(keeperBefore);
    expect(next.boot).toEqual({ maxChunks: 29, maxKiB: 1212, chunks: ['index', 'vendor-icons'] });
    expect(next.dataChunkKiB).toBe(703);
    expect(next.dataPrecacheKiB).toBe(703);
  });

  it('ignores stray keys in the measurement, so a copy of the whole budget cannot ride in', () => {
    const polluted = { ...measured, boot: { maxChunks: 99, maxKiB: 9999, chunks: [] }, devPreview: { hijacked: true } };
    const before = budget();
    const next = recordDevPreviewBudget(before, polluted, { devPreviewBuild: true, builtBase: '/A3-5/', deployBase: '/A3-5/', distSitemapUrls: 0 });
    expect(next.boot.maxChunks).toBe(29);
    expect(next.boot.maxKiB).toBe(1212);
    expect(next.chunkCount).toBe(112);
    expect('hijacked' in (next.devPreview ?? {})).toBe(false);
  });
});

describe('devPreviewCaps — the dev direction borrows bytes, never a chunk and never a keeper number', () => {
  it('judges a keeper build by the keeper numbers and gives it no allowance', () => {
    const caps = devPreviewCaps(budget(), false);
    expect(caps).toMatchObject({
      chunkCount: 112,
      staticEdges: 640,
      largestChunkKiB: 370,
      precacheEntries: 133,
      precacheKiB: 4426,
      bootMaxChunks: 29,
      bootMaxKiB: 1212,
      devPreview: false,
      allowanceKiB: 0,
    });
  });

  it('judges a dev build by its own totals, with the keeper boot chunks and the keeper boot size plus 4 KiB', () => {
    const caps = devPreviewCaps(budget(), true);
    expect(caps).toMatchObject({
      chunkCount: 114,
      staticEdges: 660,
      largestChunkKiB: 370,
      precacheEntries: 134,
      precacheKiB: 4430,
      bootMaxChunks: 29,
      bootMaxKiB: 1216,
      devPreview: true,
      allowanceKiB: 4,
    });
    // No slack: the caps are the recorded block, so a dev build 1 KiB over it fails the ceiling test.
    expect(measured.largestChunkKiB).toBeGreaterThan(caps.largestChunkKiB);
    expect(measured.precacheKiB).toBeGreaterThan(caps.precacheKiB);
  });

  it('refuses to judge a dev build with no block instead of silently handing it the keeper numbers', () => {
    const withoutBlock = budget();
    delete withoutBlock.devPreview;
    expect(() => devPreviewCaps(withoutBlock, true)).toThrow(/no `devPreview` block/);
  });
});
