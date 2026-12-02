/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three things this project trusts but could not check now check themselves:
 * the dev preview's styles, the OCR engine that ships outside npm, and every path the project's map
 * promises exists. A hidden-module link also says why it did not open, instead of looking broken.
 * PART 2 — FOR AI / DEVELOPERS: IMP-577, the audit follow-ups from the knowledge-base pass.
 *
 * Four instruments, each closing a hole the evaluation named:
 *
 * 1. The dev HMR stub is a string `vite.config.ts` serves as `/@vite/client`; it was extracted to
 *    `src/app/devHmrClientStub.ts` so `devHmrClientStub.test.ts` can evaluate the exact bytes and
 *    fail when `updateStyle`/`removeStyle` stop injecting styles (the IMP-566 defect, which no gate
 *    saw because it exists only under `vite serve`).
 * 2. `gateScriptsFailClosed.test.ts` spawned `npx tsx`, which fails on the supported Node 26 with
 *    `Class extends value undefined`; it now runs the local `node_modules/.bin/tsx`, so the three
 *    negative gate tests pass on both majors instead of turning red on the runtime that ships.
 * 3. The OCR engine lives under `public/ocr/` because `ocr-parser` is a hidden module and
 *    `MODULE_BUILD_PAYLOADS` deletes it from `dist/`. That kept it outside npm review and every
 *    hash check, so `scripts/hidden-payload-manifest.ts` now records each payload file's owner,
 *    bytes and SHA-256 in `scripts/hidden-payload-manifest.json`, `payloads:write` regenerates it,
 *    and `verify:module-hidability` fails on an unlisted, changed, missing or stale file. The
 *    knowledge base renders the same manifest, so the exception is visible where the dependency
 *    table is read.
 * 4. `scripts/knowledge-base.ts` now audits the backticked repo paths the map cites
 *    (`auditCitedPaths`): a rename that leaves a dead `src/...` path fails the render instead of
 *    being trusted because the render is fresh. `CITED_PATH_EXCEPTIONS` holds the gitignored
 *    `sites/public` staging folder with its reason.
 *
 * Plus the user-facing half: `?route=` for a screen this build will not open used to be dropped
 * silently, so `src/hooks/workspaceStore/deepLinkRouteNotice.ts` explains it once — "switched off"
 * when the module is hidden, "cannot be opened from a link alone" when it needs a preselected
 * record — and startup hydration shows that sentence unless a more specific landing message exists.
 *
 * Environment: `verify:reflow-browser` reported BLOCKED here for a missing `libglib-2.0.so.0`.
 * `docs/agent/BROWSER_GATES_ROOTLESS.md` records the rootless deb extraction that makes the gate
 * run (24 measurements, 12 link-openable routes x 2 viewports, PASS on this tree).
 */
import type { ImprovementEntry } from '../types';

export const IMP_577: ImprovementEntry = {
  id: 'IMP-577',
  claimToken: '9e7ad174-a315-4428-b0d6-a4f90ca501e6',
  title: 'The Dev Preview, the Hidden Engine and the Map Now Check Themselves',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/hidden-payload-manifest.ts',
    'scripts/hidden-payload-manifest.json',
    'scripts/verify-module-hidability.ts',
    'scripts/knowledge-base.ts',
    'src/app/devHmrClientStub.ts',
    'src/app/__tests__/devHmrClientStub.test.ts',
    'src/app/__tests__/hiddenPayloadManifest.test.ts',
    'src/hooks/workspaceStore/deepLinkRouteNotice.ts',
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/hooks/__tests__/deepLinkRouteNotice.test.ts',
    'src/domain/__tests__/gateScriptsFailClosed.test.ts',
    'vite.config.ts',
    'docs/agent/BROWSER_GATES_ROOTLESS.md',
    'src/domain/improvements/entries/imp-577.ts',
    'src/domain/improvements/prose/imp-577.ts',
    'src/domain/improvements/claims/IMP-577.json',
  ],
  invariants: [
    {
      filePath: 'src/app/devHmrClientStub.ts',
      requiredSubstrings: [
        'export const VITE_HMR_CLIENT_STUB_SOURCE',
        'export const updateStyle = (id, content) => {',
        "el.setAttribute('data-vite-dev-id', id);",
      ],
      forbiddenSubstrings: ['export const updateStyle = noop'],
    },
    {
      filePath: 'scripts/hidden-payload-manifest.ts',
      requiredSubstrings: ['export function auditManifest', 'sha256', "MANIFEST_PATH = 'scripts/hidden-payload-manifest.json'"],
    },
    {
      filePath: 'scripts/verify-module-hidability.ts',
      requiredSubstrings: ['auditManifest(ROOT)'],
    },
    {
      filePath: 'scripts/knowledge-base.ts',
      requiredSubstrings: ['auditCitedPaths(rendered)', 'CITED_PATH_EXCEPTIONS'],
    },
    {
      filePath: 'src/hooks/workspaceStore/deepLinkRouteNotice.ts',
      requiredSubstrings: ['export function explainUnavailableRouteHint', 'cannot be opened from a link alone'],
    },
    {
      filePath: 'src/domain/__tests__/gateScriptsFailClosed.test.ts',
      requiredSubstrings: ["path.join(REPO, 'node_modules', '.bin'"],
      forbiddenSubstrings: ["execFileSync('npx'"],
    },
    {
      filePath: 'docs/agent/BROWSER_GATES_ROOTLESS.md',
      requiredSubstrings: ['verify:reflow-browser', 'LD_LIBRARY_PATH', 'FONTCONFIG_FILE', 'dpkg-deb'],
    },
  ],
};
