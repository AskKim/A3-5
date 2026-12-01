/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-156, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_156: ImprovementProse = {
  summary: 'Sixteen `@app/ports` re-export the storage capability each remaining screen needs — storage protection, local sync channels, the off-thread worker, OPFS, device capability detection, freeze coordination, PWA updates, storage probes, photo hydration, weather, vet documents, feed-tag OCR, pedigree OCR, passphrase crypto, the LAN channel and SQLite cache purging — and every component imports the port instead of the storage singleton. The coupling ledger is now `[]`, so the burn-down ratchet is closed rather than merely smaller.',
  userIntent: 'The last 31 component→storage runtime edges still sat in the two hub screens and a handful of single-capability stragglers, so `scripts/ui-storage-coupling-budget.json` could never reach empty and the `/engine` extraction was blocked behind it.',
  restorePlaybook: [
    'Never import `src/storage/*` from `src/components/*` at runtime: add the capability to an `@app/ports` module and import that instead (type-only imports are already exempt).',
    'Regenerate the ledger with `npx tsx scripts/audit-layers.ts --write-ui-budget` after a migration; an empty file is the goal, and `verify:layers` fails if the file is stale in either direction.',
  ],
};
