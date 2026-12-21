/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The build hands the app one module it does not write by hand: the whole
 *   `/prompts/` folder, gzipped. This file tells the type checker what that module is, so the
 *   Prompts Directory can read it like any other import. There is no code here and nothing to run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ambient types for the modules a build plugin supplies, so `tsc` reads them instead of guessing.
 * Each one has a real producer; keep the name here equal to the constant in that producer, or the
 * import fails to resolve in `vite.config.ts` and in the screen that reads it.
 */

/**
 * The whole `/prompts/` markdown corpus as one base64 gzip payload.
 *
 * Produced by `scripts/vite-plugin-prompts-prose.ts`, which reads the files at build time. The
 * Prompts Directory inflates it once when its chunk loads.
 */
declare module 'virtual:prompts-prose' {
  const base64GzipCorpus: string;
  export default base64GzipCorpus;
}

/**
 * The Admin rescue payload: the owner register rows and the operator markdown pages as one base64
 * gzip payload. Produced by `scripts/vite-plugin-prompts-prose.ts`; the Admin screen inflates it
 * once when its chunk loads.
 */
declare module 'virtual:admin-data' {
  const base64GzipAdminData: string;
  export default base64GzipAdminData;
}

/** The compile-time Admin module status written by `vite.config.ts` from `isDevPreviewRepo()`. */
declare const __PEDIGREE_ADMIN_STATUS__: 'active' | 'hidden';
