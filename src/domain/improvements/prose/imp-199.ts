/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-199, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_199: ImprovementProse = {
  summary: '`file_handlers` now has a consumer instead of being a promise: the incoming-file port grew a browser half that installs the one `launchQueue` consumer, buffers a cold-launch file until the hub subscribes, and materializes it as a `File` so the hub reuses the inspection/restore path it already had (no second import path). `share_target` needed a POST, which a generated Workbox worker cannot answer, so the PWA moved to `injectManifest` with a hand-written `src/sw.ts` that reproduces the previous precache, navigation fallback and font cache, parks shared files in a Cache API inbox (`src/domain/shareTargetInbox.ts`, three slots, name in a header) and 303-redirects to the import hub; the port collects and deletes those entries so a reload cannot re-import. `screenshots` are real captures of the running app at 750x1334 and 1280x720, shipped but excluded from the precache because only the install UI fetches them.',
  userIntent: 'The installed app could only receive a backup through its own file picker, so tapping a backup in a file manager or sharing one from another app did nothing even though the manifest already advertised shortcuts and deep links.',
  restorePlaybook: [
    'Never answer the share-target POST in generated mode: generateSW cannot, and the browser will show a blank page instead of the app.',
    'If the launchQueue consumer is ever removed, file_handlers must come out of the manifest in the same change, or "Open with" becomes a dead entry.',
  ],
};
