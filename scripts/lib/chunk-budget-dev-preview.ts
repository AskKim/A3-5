/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The arithmetic behind the two builds' budgets, in one place a test can reach.
 * The keeper build reads the numbers at the top of `chunk-budget.json`. The owner's dev preview ships
 * the Admin cluster the release omits — since Kim's 2026-12-17 ruling (ADMIN-DEV-BULLETPROOF-1)
 * the Admin cluster and DevelopmentRouteView are precached in both directions that emit them — and it
 * also precaches the prompts prose a keeper build drops,
 * so it reads its own `devPreview` block and the keeper boot size plus the one allowance written
 * beside it. `recordDevPreviewBudget` is the only writer of that block,
 * and it refuses every way it could touch a keeper number.
 * PART 2 — FOR AI / DEVELOPERS: Pure, no file system. `verify-chunk-graph.ts` calls both functions;
 * `src/app/__tests__/chunkBudgetDevPreview.test.ts` proves the refusals and the isolation.
 */

/** The five totals a dev preview build re-measures. Nothing else in the block is machine-written. */
export const DEV_PREVIEW_NUMBER_KEYS = [
  'chunkCount',
  'staticEdges',
  'largestChunkKiB',
  'precacheEntries',
  'precacheKiB',
] as const;

export type DevPreviewNumbers = Record<(typeof DEV_PREVIEW_NUMBER_KEYS)[number], number>;

export interface DevPreviewBlock extends DevPreviewNumbers {
  /** Why this build has a budget of its own, in words, written by a person. */
  reason: string;
  /** The only extra boot the dev direction may take, in KiB. A keeper build never reads it. */
  bootAllowanceKiB: number;
  /** The deliberate position: the allowance is spent to its edge, and what the next change must do. */
  margin?: string;
}

export interface ChunkBudgetFile {
  chunkCount: number;
  staticEdges: number;
  largestChunkKiB: number;
  precacheEntries: number;
  precacheKiB: number;
  boot: { maxChunks: number; maxKiB: number; chunks: string[] };
  devPreview?: DevPreviewBlock;
  [key: string]: unknown;
}

export interface BudgetCaps extends DevPreviewNumbers {
  /** Boot chunk count: the keeper number in both directions — a new boot chunk fails everywhere. */
  bootMaxChunks: number;
  /** Boot size ceiling, which is the only number the dev direction may move, by its allowance. */
  bootMaxKiB: number;
  devPreview: boolean;
  allowanceKiB: number;
  margin?: string;
}

const isKeeperBudget = (value: unknown): value is ChunkBudgetFile => {
  if (typeof value !== 'object' || value === null) return false;
  const budget = value as Partial<ChunkBudgetFile>;
  return (
    DEV_PREVIEW_NUMBER_KEYS.every((key) => typeof budget[key] === 'number') &&
    typeof budget.boot === 'object' &&
    budget.boot !== null &&
    typeof budget.boot.maxChunks === 'number' &&
    typeof budget.boot.maxKiB === 'number'
  );
};

/** A key-order-insensitive copy, so "unchanged" means unchanged in value, not in formatting. */
const stable = (value: unknown): string => JSON.stringify(value, Object.keys(value ?? {}).sort());

/**
 * Replace the five `devPreview` totals and nothing else.
 *
 * Refuses (throws) when this build is not the dev preview, when the dist does not prove the identity
 * (its sitemap still lists URLs, or cannot be read), when the block is missing, when its reason or
 * allowance is missing, or when a measured number is not a whole non-negative count. The keeper
 * numbers, `boot` and every other key come back exactly as they went in — and that is checked, not
 * assumed, because the one thing a writer of a budget must never do is move a release ceiling.
 */
/** `A3-5` and `/A3-5` and `/A3-5/` are one base; `/` stays `/`. */
const normalisedBase = (base: string): string => {
  const trimmed = base.trim();
  if (trimmed === '' || trimmed === '/') return '/';
  return `/${trimmed.replace(/^\/+/, '').replace(/\/+$/, '')}/`;
};

export function recordDevPreviewBudget(
  budget: unknown,
  measured: DevPreviewNumbers,
  options: { devPreviewBuild: boolean; builtBase: string; deployBase: string; distSitemapUrls: number }
): ChunkBudgetFile {
  if (!options.devPreviewBuild) {
    throw new Error(
      'REFUSED — this build is not the dev preview (DEV_PAGES_REPO does not name this repository), so there is no `devPreview` block to record. Build the dev preview direction, or use --write-budget for the keeper numbers.'
    );
  }
  // The block exists to describe the build the deploy publishes, and its precache size depends on the
  // base: every prerendered page carries the base in its canonical and asset URLs. Recording a root-base
  // build put 4503 KiB in the block while the deploy's own `/A3-5/` build measured 4504, and the Merge
  // Train's bundle-budget step quarantined the landing for that one KiB. The base is checked here, not
  // remembered by the reader.
  const builtBase = normalisedBase(options.builtBase);
  const deployBase = normalisedBase(options.deployBase);
  if (builtBase !== deployBase) {
    throw new Error(
      `REFUSED — this dist was built for ${builtBase} but the deploy publishes at ${deployBase}, so its precache is not the deploy's size. Build the deploy direction first (\`npx vite build --base ${deployBase}\` with DEV_PAGES_REPO set), then re-run this flag on that dist.`
    );
  }
  // The identity is what decides whether the Admin cluster (and so `prompts-prose`) ships at all, so a
  // dist built without it measures a smaller precache than the deploy publishes. The variable at record
  // time is not proof of the dist: `dist/` can be older than the shell that runs this. The identity
  // empties `sitemap.xml`, so the artifact says it itself. On 2026-12-13 a dev block was trusted from a
  // build whose shape did not match, and the Merge Train measured 1 KiB more than the recorded number.
  if (!Number.isInteger(options.distSitemapUrls) || options.distSitemapUrls < 0) {
    throw new Error(
      'REFUSED — this dist carries no readable sitemap, so it cannot prove it was built as the dev preview. Rebuild it with the identity set (`GITHUB_REPOSITORY=<owner/repo> DEV_PAGES_REPO=<owner/repo> npx vite build --base /<repo>/`), then re-run this flag on that dist.'
    );
  }
  if (options.distSitemapUrls > 0) {
    throw new Error(
      `REFUSED — this dist lists ${options.distSitemapUrls} sitemap URL(s), so it was built without the identity. The identity is what precaches the prompts prose a keeper build drops, so this dist's precache is smaller than the deploy's. Rebuild with \`GITHUB_REPOSITORY=<owner/repo> DEV_PAGES_REPO=<owner/repo> npx vite build --base /<repo>/\`, then re-run this flag on that dist.`
    );
  }
  if (!isKeeperBudget(budget)) {
    throw new Error(
      'REFUSED — chunk-budget.json has no keeper numbers to leave alone, so this flag cannot prove it touched only the dev preview block.'
    );
  }
  const block = budget.devPreview;
  if (!block) {
    throw new Error(
      'REFUSED — chunk-budget.json has no `devPreview` block. Add it with its `reason` and `bootAllowanceKiB` by hand first; a writer must not invent the reason a build is allowed extra boot.'
    );
  }
  if (typeof block.reason !== 'string' || block.reason.trim().length === 0) {
    throw new Error(
      'REFUSED — the `devPreview` block has no `reason`. The reason is written by a person and this flag never writes or deletes it.'
    );
  }
  if (typeof block.bootAllowanceKiB !== 'number' || !Number.isFinite(block.bootAllowanceKiB)) {
    throw new Error(
      'REFUSED — the `devPreview` block has no numeric `bootAllowanceKiB`. The allowance is a decision, not a measurement; this flag never writes it.'
    );
  }
  for (const key of DEV_PREVIEW_NUMBER_KEYS) {
    const value = measured[key];
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`REFUSED — measured ${key} is not a whole non-negative number (${String(value)}).`);
    }
  }

  const next: ChunkBudgetFile = {
    ...budget,
    devPreview: {
      ...block,
      chunkCount: measured.chunkCount,
      staticEdges: measured.staticEdges,
      largestChunkKiB: measured.largestChunkKiB,
      precacheEntries: measured.precacheEntries,
      precacheKiB: measured.precacheKiB,
    },
  };

  // Belt and braces: build the two keeper halves independently and compare them. The spread above
  // cannot move a keeper key, and this refuses to write if a future edit makes it able to.
  const { devPreview: _beforeDev, ...keeperBefore } = budget;
  const { devPreview: _afterDev, ...keeperAfter } = next;
  if (stable(keeperBefore) !== stable(keeperAfter)) {
    throw new Error(
      'REFUSED — recording the dev preview block would change a keeper number. This flag writes only inside `devPreview`.'
    );
  }
  return next;
}

/**
 * The caps a build is judged against.
 *
 * Keeper: its own numbers and its own boot ceiling. Dev preview: its own totals, the *keeper* boot
 * chunk count and allowlist, and the keeper boot size plus the allowance. The allowance is added,
 * never substituted for the keeper number, so the block can never become the release's budget.
 */
export function devPreviewCaps(budget: unknown, devPreviewBuild: boolean): BudgetCaps {
  if (!isKeeperBudget(budget)) {
    throw new Error('chunk-budget.json has no keeper numbers, so no build can be judged against it.');
  }
  const block = budget.devPreview;
  if (devPreviewBuild && !block) {
    throw new Error(
      'this dist was built as the dev preview (DEV_PAGES_REPO names this repository) but chunk-budget.json has no `devPreview` block, so there is no recorded budget for it'
    );
  }
  const allowanceKiB = devPreviewBuild && block ? Math.max(0, block.bootAllowanceKiB) : 0;
  const source: DevPreviewNumbers = devPreviewBuild && block ? block : budget;
  return {
    chunkCount: source.chunkCount,
    staticEdges: source.staticEdges,
    largestChunkKiB: source.largestChunkKiB,
    precacheEntries: source.precacheEntries,
    precacheKiB: source.precacheKiB,
    bootMaxChunks: budget.boot.maxChunks,
    bootMaxKiB: budget.boot.maxKiB + allowanceKiB,
    devPreview: Boolean(devPreviewBuild && block),
    allowanceKiB,
    margin: devPreviewBuild && block ? block.margin : undefined,
  };
}
