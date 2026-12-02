/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-577, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for the audit pass: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders these words without them riding in the data
 * chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_577: ImprovementProse = {
  summary:
    'Closed the audit follow-ups the knowledge-base pass left open. (1) The dev HMR stub moved out of `vite.config.ts` into `src/app/devHmrClientStub.ts`, so `devHmrClientStub.test.ts` evaluates the exact string Vite serves and fails when `updateStyle`/`removeStyle` stop injecting styles — the IMP-566 defect that no gate could see because it exists only under `vite serve`. (2) `gateScriptsFailClosed.test.ts` no longer spawns `npx tsx` (which fails on the supported Node 26 with `Class extends value undefined`); it runs the local `node_modules/.bin/tsx`, so the three fail-closed tests pass on 24 and 26 instead of turning red on the runtime that ships. (3) The OCR engine ships from `public/ocr/` because `ocr-parser` is a hidden module and `MODULE_BUILD_PAYLOADS` deletes it from `dist/`, which kept it outside npm review: `scripts/hidden-payload-manifest.ts` records each vendored file with its owning module, byte count and SHA-256, `npm run payloads:write` regenerates `scripts/hidden-payload-manifest.json`, and `verify:module-hidability` audits it — an unlisted file, a changed hash, a missing file, a wrong owner or a stale entry all fail. The knowledge base renders the same manifest next to the dependency table. (4) `scripts/knowledge-base.ts` audits the backticked repo paths the map cites (`auditCitedPaths`): a rename that leaves a dead `src/...` path fails the render, with a one-entry `CITED_PATH_EXCEPTIONS` for the gitignored `sites/public` staging folder. (5) `?route=` into a screen this build will not open used to be dropped silently; `src/hooks/workspaceStore/deepLinkRouteNotice.ts` explains it ("switched off on this device" for a hidden module, "cannot be opened from a link alone" when it needs a preselected record) and startup hydration shows that sentence when the landing has no more specific message. (6) `verify:reflow-browser` had only ever been reported BLOCKED here for a missing `libglib-2.0.so.0`; `docs/agent/BROWSER_GATES_ROOTLESS.md` records the private-apt/deb-extraction recipe that makes it run without root, and the gate passes on this tree with 24 measurements (12 link-openable routes × 2 viewports).',
  userIntent:
    'Do the audit follow-ups rather than leaving them as advice: make the dev-only CSS path, the hidden engine, the map\'s own claims and the browser gate check themselves, and stop a refused deep link from looking broken.',
  restorePlaybook: [
    'The HMR stub is the string `VITE_HMR_CLIENT_STUB_SOURCE`, imported by `vite.config.ts` and served at `/@vite/client`. Keep `updateStyle`/`removeStyle` real — Vite\'s dev CSS transform injects through them, so a no-op silently unsticks the whole dev preview — and keep the exports real ES exports, because the test strips `export ` rather than the server rewriting the bytes.',
    'A hidden module that owns files under `public/` keeps its `MODULE_BUILD_PAYLOADS` row and its manifest entry together: change the files, run `npm run payloads:write`, review the hash diff, commit both. `verify:module-hidability` fails closed on a missing manifest, so do not delete the JSON to silence a mismatch.',
    'A new cited path in a chapter must exist (`auditCitedPaths`). The only exception is `sites/public`, gitignored staging that the Pages workflow creates; anything else belongs in the tree or out of the prose.',

    'The deep-link notice explains a refusal, never a valid hint: do not move the allowlist or the module veto into it. `explainUnavailableRouteHint` returns null for an unknown name so a typo stays quiet.',
    'Do not spawn gate scripts with `npx tsx`; use `node_modules/.bin/tsx` (or `npm run <gate>`), or the tests fail on Node 26 before the script runs.',
    'On a rootless host, `docs/agent/BROWSER_GATES_ROOTLESS.md` is the way to run `verify:reflow-browser`; a `BLOCKED` result is a host limitation, never permission to skip the gate or narrow its route set.',
  ],
};
