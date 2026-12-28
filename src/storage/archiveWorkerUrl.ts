/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The address of the background archive worker. In a built app the build
 * replaces this file with the worker chunk it emitted beside the other chunks; in tests and the
 * dev server it resolves the worker source URL directly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `vite.config.ts` (`archiveWorkerUrlPlugin`) loads this module during a build and returns
 * `import.meta.ROLLDOWN_FILE_URL_<ref>` for an emitted chunk of `archiveAndImport.worker.ts`, so
 * the worker is a normal chunk in the app graph and shares its modules with the main chunks.
 */

export default new URL('./archiveAndImport.worker.ts', import.meta.url).href;
