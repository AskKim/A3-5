/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A check that every module can actually leave the build. A module with no
 * screen, no payload, no stub and no named sharing reason would keep shipping after its switch was
 * turned off — that is how the OCR parser shipped for two runs — so the gate refuses it, and a new
 * module cannot be added without saying which of the four it is.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `verify:module-hidability` — static, no `dist/`, so it runs in the `verify:gates` chain and in CI
 * before the build. Reads `MODULE_STATUS`'s id lists, the route folder, `MODULE_BUILD_PAYLOADS`,
 * `MODULE_BUILD_STUBS` (resolving every declared path) and `MODULE_SHARED_CODE`, then asks
 * `moduleHidabilityGaps()` whether each id has a declared way out.
 *
 * It also resolves each stub path here rather than at build time: a stub that names no file would
 * fail the production build, and a static gate that fails in two seconds is a better place to learn
 * it. A route-less id with a payload, a stub *and* a shared entry is legal — the payload and stub
 * cover what the module owns alone and the shared entry records what stays.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  MODULE_BUILD_PAYLOADS,
  MODULE_BUILD_STUBS,
  MODULE_MOUNTED_PANELS,
} from '../src/app/moduleHiderIds';
import { MODULE_SHARED_CODE } from '../src/app/moduleSharedCode';
import { auditManifest, auditProvenanceNotices, readManifest } from './hidden-payload-manifest';
import { loadRouteSources, resolveStubModule } from './hidden-omission-plan';
import { moduleHidabilityGaps } from './module-hidability';

const ROOT = process.cwd();
const ALL_IDS: readonly string[] = [...FRAMEWORK_MODULE_IDS, ...CONTENT_MODULE_IDS];
const failures: string[] = [];

const routeIds = loadRouteSources(ROOT).map((file) => file.routeId);
const payloadIds = Object.keys(MODULE_BUILD_PAYLOADS);
const stubIds = Object.keys(MODULE_BUILD_STUBS);
const mountedPanelIds = Object.keys(MODULE_MOUNTED_PANELS);

for (const id of stubIds) {
  for (const stub of MODULE_BUILD_STUBS[id as keyof typeof MODULE_BUILD_STUBS] ?? []) {
    if (resolveStubModule(ROOT, stub.modulePath) === null) {
      failures.push(
        `\`${id}\` declares a stub for "${stub.modulePath}", but no module is there — fix the path or delete the row.`
      );
    }
  }
}

for (const id of mountedPanelIds) {
  for (const stub of MODULE_MOUNTED_PANELS[id as keyof typeof MODULE_MOUNTED_PANELS] ?? []) {
    if (resolveStubModule(ROOT, stub.modulePath) === null) {
      failures.push(
        `\`${id}\` declares a mounted panel for "${stub.modulePath}" in MODULE_MOUNTED_PANELS, but no module is there — fix the path or delete the row.`
      );
    }
  }
}

// The payload a hidden module owns leaves the build, so its bytes leave the review too. The manifest
// is that review: a changed vendored file, a recorded upstream that disagrees with PAYLOAD_UPSTREAM,
// or a provenance that THIRD_PARTY_NOTICES.md does not state all fail until someone fixes it on purpose.
failures.push(...auditManifest(ROOT), ...auditProvenanceNotices(ROOT));

failures.push(
  ...moduleHidabilityGaps({
    ids: ALL_IDS,
    routeIds,
    payloadIds,
    stubIds,
    mountedPanelIds,
    shared: MODULE_SHARED_CODE,
    fileExists: (repoPath) => fs.existsSync(path.resolve(ROOT, repoPath)),
  })
);

if (failures.length > 0) {
  console.error(`[verify:module-hidability] FAIL — ${failures.length} problem(s):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

const sharedCount = Object.keys(MODULE_SHARED_CODE).length;
const payloadFileCount = Object.keys(readManifest(ROOT)?.files ?? {}).length;
console.log(
  `[verify:module-hidability] PASS — ${ALL_IDS.length} registered modules: ${routeIds.length} screens, ` +
    `${payloadIds.length} payload owner(s) (${payloadFileCount} vendored file(s) hashed and traced to an upstream package/version), ${stubIds.length} stub owner(s), ${mountedPanelIds.length} MODULE_MOUNTED_PANELS owner(s), ${sharedCount} declared shared-code module(s); ` +
    `every module has a way out of the build.`
);
