/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-414, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_414: ImprovementProse = {
  summary:
    'Every dev load logged two WebSocket errors \u2014 `wss://<host>/?token=\u2026` answered 200 and `wss://localhost:3001/` refused \u2014 even though `server.hmr` and `server.ws` are off and `stripViteHmrClientPlugin` removes the `/@vite/client` script tag. The tag really was gone (the served HTML contains no reference), which is why the strip looked correct. The client was still arriving by another road: `@vitejs/plugin-react` makes every JSX module import `/@react-refresh`, and the refresh runtime\u2019s first line imports `injectQuery` from `/@vite/client`. So the HMR client loaded, and its start-up dials both the page host and the configured `server.port` before anything can stop it. The config now answers `/@vite/client` with a dev-only stub from a middleware registered ahead of Vite\u2019s transform middleware: it keeps the five exports (`createHotContext`, `injectQuery`, `updateStyle`, `removeStyle`, `ErrorOverlay`), returns a no-op hot context, and creates no sockets. A load of the preview host renders the workspace dashboard with an empty console \u2014 only the two font preload warnings Chrome emits for this page \u2014 and no socket request at all.',
  userIntent:
    'A console that cries wolf on every reload trains people to ignore it, and this preview deliberately runs without live reload so the iframes do not flicker. Two connection errors per load for a feature switched off is noise that hides the first real error when one appears.',
  restorePlaybook: [
    'Do not delete the HTML strip when adding the stub, and do not delete the stub when the strip is in place: the tag removal is what stops a future Vite version from re-adding it to the page, while the stub is what stops modules that import the client from dialling out.',
    'If a stub export is ever missing, the failure is a runtime `undefined is not a function` in dev only \u2014 check the real client\u2019s export list before assuming a bundling bug: today it is `ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle`.',
    'Verify with the served module, not the page: `curl /@vite/client | grep -c "new WebSocket"` must be 0, and a load of the preview host must show an empty console in the browser log.',
  ],
};
