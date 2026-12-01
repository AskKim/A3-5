/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-198, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_198: ImprovementProse = {
  summary: 'The `dev` script is plain `vite` again, so `vite.config.ts` is the single source of the dev server settings and the port comes from `PORT` (`PORT=4310 npm run dev` verified serving 4310, not 3001). Because `server.hmr` and `server.ws` are deliberately false here, a dev-only `strip-vite-hmr-client` plugin now removes the `/@vite/client` tag that Vite still injects: with HMR off, that client only opens a `vite-hmr` WebSocket against the configured port, which fails whenever the server had to take a different one. Nothing in `src/` uses `import.meta.hot`, and file watching is off too, so the tag had no job. The two console errors that survive belong to the preview harness rather than to this codebase: the served HTML contains no `WebSocket` and no `@vite/client` tag at all, and the sockets carry a harness-issued token.',
  userIntent: 'A copy of this repository could not run beside another dev server. `npm run dev` pinned `--port=3000` in the script, which overrode `vite.config.ts`, so a busy port silently moved the listener to 3001 while the config, the docs and the Vite client all still spoke about 3000. That is the shape of a checkout locked to its original machine: not a URL in the app, but a port nobody can change without editing tracked files.',
  restorePlaybook: [
    'Do not put `--port` or `--host` back into the `dev` script; set `PORT` instead, or change the default in `vite.config.ts` where host and port already live.',
    'If HMR is ever turned back on, the strip plugin must go in the same change, or the app will run without its client.',
    'The remaining preview WebSocket errors come from the harness bridging its own reload socket to port 3000; check that the served HTML has no `@vite/client` script before blaming the app.',
  ],
};
